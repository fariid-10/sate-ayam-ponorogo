import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { posRealtime } from "../../config/socket";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { createRateLimiter } from "../../middlewares/rateLimiter";
import { asyncHandler } from "../../utils/asyncHandler";
import { writeAuditLog } from "../../utils/auditLogger";
import { formatYmd, generateInvoiceNumber, generateQueueNumber } from "../../utils/invoiceGen";
import { calculateShiftCashSummary } from "../../utils/shiftCalc";
import { finalizeCustomerOrderToSale } from "../sales/saleCompletion.service";

const router = Router();

const checkoutLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  keyPrefix: "order-checkout",
  message: "Terlalu banyak percobaan pemesanan dari perangkat ini. Silakan coba lagi nanti.",
});

const trackLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  keyPrefix: "order-track",
});

const storeStatusLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 180,
  keyPrefix: "store-status",
});

const ALLOWED_ORDER_TRANSITIONS: Record<string, string[]> = {
  MENUNGGU_BAYAR: ["DIPROSES", "DIBATALKAN"],
  DIPROSES: ["SIAP_DIAMBIL", "SELESAI", "DIBATALKAN"],
  SIAP_DIAMBIL: ["SELESAI"],
  SELESAI: [],
  DIBATALKAN: [],
};

async function enrichShiftWithSales<
  T extends {
    id: number;
    storeId: string;
    userId: number;
    userKodeAkun?: string | null;
    closedById?: number | null;
    closedByKodeAkun?: string | null;
    waktuBuka: Date;
    waktuTutup: Date | null;
    modalAwal: number;
    kasAkhirFisik: number | null;
    pettyCashTotal?: number;
    catatanShift: string | null;
    user?: { id: number; name: string; kodeAkun?: string | null };
    closedBy?: { id: number; name: string; kodeAkun?: string | null } | null;
  }
>(shift: T) {
  const windowEnd = shift.waktuTutup ?? new Date();
  const [sales, pettyAgg] = await Promise.all([
    prisma.sale.findMany({
      where: {
        storeId: shift.storeId,
        isVoided: false,
        OR: [
          { shiftId: shift.id },
          {
            shiftId: null,
            createdAt: {
              gte: shift.waktuBuka,
              lte: windowEnd,
            },
          },
        ],
      },
      select: {
        metodePembayaran: true,
        totalPemasukan: true,
      },
    }),
    prisma.shiftExpense.aggregate({
      where: { shiftId: shift.id },
      _sum: { nominal: true },
    }),
  ]);

  const cashSales = sales
    .filter((s) => s.metodePembayaran === "Tunai")
    .reduce((acc, s) => acc + s.totalPemasukan, 0);
  const nonCashSales = sales
    .filter((s) => s.metodePembayaran !== "Tunai")
    .reduce((acc, s) => acc + s.totalPemasukan, 0);
  const pettyCashTotal = pettyAgg._sum.nominal ?? shift.pettyCashTotal ?? 0;

  // SINGLE SOURCE OF TRUTH: kas_seharusnya = modal_awal + penjualan_tunai - kas_keluar
  const summary = calculateShiftCashSummary({
    modalAwal: shift.modalAwal,
    cashSales,
    nonCashSales,
    pettyCashTotal,
    kasAkhirFisik: shift.kasAkhirFisik,
  });

  return {
    ...shift,
    userKodeAkun: shift.userKodeAkun ?? shift.user?.kodeAkun ?? null,
    closedByKodeAkun: shift.closedByKodeAkun ?? shift.closedBy?.kodeAkun ?? null,
    cashSales: summary.cashSales,
    nonCashSales: summary.nonCashSales,
    totalSales: summary.totalSales,
    pettyCashTotal: summary.pettyCashTotal,
    txCount: sales.length,
    expectedCash: summary.expectedCash,
    variance: summary.variance,
    discrepancy: summary.discrepancy,
  };
}

// Server-Sent Events (SSE) real-time listener for POS Terminal
router.get("/stream", authMiddleware, (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: "CONNECTED", storeId: req.storeId })}\n\n`);
  posRealtime.addClient(req.storeId, res);

  req.on("close", () => {
    posRealtime.removeClient(req.storeId, res);
  });
});

// Public store status check (no secrets exposed)
router.get("/store-status", storeStatusLimiter, asyncHandler(async (req, res) => {
  const setting = await prisma.storeSetting.findUnique({
    where: { storeId: req.storeId },
    select: {
      isStoreOpen: true,
      enableSelfOrder: true,
      paymentProvider: true,
    },
  });

  res.json({
    isStoreOpen: setting?.isStoreOpen ?? true,
    enableSelfOrder: setting?.enableSelfOrder ?? true,
    paymentProvider: setting?.paymentProvider ?? "manual_qris",
  });
}));

// Public Customer Self-Order Checkout
router.post("/checkout", checkoutLimiter, asyncHandler(async (req, res) => {
  const setting = await prisma.storeSetting.findUnique({
    where: { storeId: req.storeId },
    select: { isStoreOpen: true, enableSelfOrder: true, paymentProvider: true },
  });
  if (setting && (!setting.isStoreOpen || !setting.enableSelfOrder)) {
    res.status(403).json({
      message: !setting.isStoreOpen
        ? "Maaf, toko sedang tutup sementara dan belum menerima pesanan baru."
        : "Fitur pemesanan online (Self-Order) sedang dinonaktifkan sementara.",
    });
    return;
  }

  const schema = z.object({
    nama_pelanggan: z.string().trim().min(1, "Nama pemesan wajib diisi.").max(100),
    no_whatsapp: z.string().trim().max(25).optional().nullable(),
    tipe_pesanan: z.enum(["Dine-in", "Takeaway"]).default("Dine-in"),
    nomor_meja: z.string().trim().max(20).optional().nullable(),
    waktu_ambil: z.string().trim().max(40).optional().nullable(),
    metode_pembayaran: z.enum(["Tunai", "QRIS", "Transfer"]).default("QRIS"),
    catatan: z.string().trim().max(255).optional().nullable(),
    items: z
      .array(
        z.object({
          product_id: z.coerce.number().int().positive(),
          qty: z.coerce.number().int().min(1).max(200, "Maksimal 200 qty per item."),
        })
      )
      .min(1, "Keranjang pesanan masih kosong.")
      .max(30, "Maksimal 30 jenis menu per pesanan."),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ message: "Data pesanan belum lengkap.", errors: parsed.error.flatten().fieldErrors });
    return;
  }

  if (parsed.data.tipe_pesanan === "Dine-in" && !parsed.data.nomor_meja?.trim()) {
    res.status(422).json({ message: "Nomor meja wajib diisi untuk pesanan Dine-in." });
    return;
  }
  if (parsed.data.tipe_pesanan === "Takeaway" && !parsed.data.no_whatsapp?.trim()) {
    res.status(422).json({ message: "No. WhatsApp wajib diisi untuk pesanan Bungkus / Takeaway." });
    return;
  }

  const productIds = Array.from(new Set(parsed.data.items.map((i) => i.product_id)));
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, storeId: req.storeId, isActive: true },
    include: { compositions: { include: { inventoryItem: true } } },
  });
  const prodMap = new Map(products.map((p) => [p.id, p]));

  let totalBayar = 0;
  const orderItemsData: Array<{ productId: number; qty: number; hargaSatuan: number; subtotal: number }> = [];
  const requiredInventory = new Map<number, { namaItem: string; satuan: string; stok: number; needed: number }>();

  for (const row of parsed.data.items) {
    const prod = prodMap.get(row.product_id);
    if (!prod) {
      res.status(422).json({ message: `Produk #${row.product_id} tidak aktif atau tidak ditemukan.` });
      return;
    }
    const subtotal = prod.hargaJual * row.qty;
    totalBayar += subtotal;
    orderItemsData.push({
      productId: prod.id,
      qty: row.qty,
      hargaSatuan: prod.hargaJual,
      subtotal,
    });

    for (const comp of prod.compositions) {
      if (!comp.inventoryItem) continue;
      const need = Number(comp.jumlahPakai) * row.qty;
      if (need <= 0) continue;
      const curr = requiredInventory.get(comp.inventoryItemId) ?? {
        namaItem: comp.inventoryItem.namaItem,
        satuan: comp.inventoryItem.satuan,
        stok: Number(comp.inventoryItem.stokTersedia),
        needed: 0,
      };
      curr.needed += need;
      requiredInventory.set(comp.inventoryItemId, curr);
    }
  }

  // Pre-validate BOM stock availability so customer cannot order sold-out items
  for (const item of requiredInventory.values()) {
    if (item.needed > item.stok + 1e-9) {
      res.status(422).json({
        message: `Maaf, stok bahan "${item.namaItem}" tidak mencukupi untuk pesanan ini (tersedia ${item.stok} ${item.satuan}). Silakan kurangi jumlah atau pilih menu lain.`,
      });
      return;
    }
  }

  const now = new Date();
  const prefix = `ANT-${formatYmd(now)}-`;
  const lastOrder = await prisma.customerOrder.findFirst({
    where: { nomorAntrean: { startsWith: prefix } },
    orderBy: { nomorAntrean: "desc" },
    select: { nomorAntrean: true },
  });

  const nomorAntrean = generateQueueNumber(now, lastOrder?.nomorAntrean ?? null);

  // Note: Live Midtrans/Xendit QRIS charge integration is intentionally deferred until
  // Kasir POS & Customer Self-Service UI/UX are finalized by the team.
  // All new self-orders (including Tunai) enter MENUNGGU_BAYAR so cashier confirms payment
  // and atomically creates Sale + cuts BOM stock when moving to DIPROSES.
  const order = await prisma.customerOrder.create({
    data: {
      storeId: req.storeId,
      nomorAntrean,
      namaPelanggan: parsed.data.nama_pelanggan,
      noWhatsapp: parsed.data.no_whatsapp?.trim() || null,
      tipePesanan: parsed.data.tipe_pesanan,
      nomorMeja: parsed.data.tipe_pesanan === "Dine-in" ? (parsed.data.nomor_meja?.trim() || null) : null,
      waktuAmbil: parsed.data.tipe_pesanan === "Takeaway" ? (parsed.data.waktu_ambil?.trim() || "Secepatnya") : null,
      metodePembayaran: parsed.data.metode_pembayaran,
      paymentProvider: setting?.paymentProvider ?? "manual_qris",
      statusPesanan: "MENUNGGU_BAYAR",
      statusBayar: false,
      qrisReference: `QRIS-${nomorAntrean}`,
      totalBayar,
      catatan: parsed.data.catatan || null,
      items: { create: orderItemsData },
    },
    include: { items: { include: { product: true } } },
  });

  posRealtime.broadcast({
    type: "NEW_ORDER",
    storeId: req.storeId,
    payload: order,
    timestamp: new Date().toISOString(),
  });

  res.status(201).json({ message: "Pesanan berhasil dibuat.", order });
}));

// Public check single order by queue number (PII noWhatsapp masked/omitted)
router.get("/track/:nomorAntrean", trackLimiter, asyncHandler(async (req, res) => {
  const order = await prisma.customerOrder.findUnique({
    where: { nomorAntrean: req.params.nomorAntrean },
    include: { items: { include: { product: true } } },
  });
  if (!order) {
    res.status(404).json({ message: "Pesanan tidak ditemukan." });
    return;
  }

  res.json({
    order: {
      ...order,
      noWhatsapp: null,
    },
  });
}));

// Protected POS & Admin Endpoints
router.get("/", authMiddleware, asyncHandler(async (req, res) => {
  const status = typeof req.query.status === "string" && req.query.status !== ""
    ? (req.query.status as "MENUNGGU_BAYAR" | "DIPROSES" | "SIAP_DIAMBIL" | "SELESAI" | "DIBATALKAN")
    : undefined;
  const todayOnly = req.query.today === "true";

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const orders = await prisma.customerOrder.findMany({
    where: {
      storeId: req.storeId,
      ...(status ? { statusPesanan: status } : {}),
      ...(todayOnly ? { createdAt: { gte: startOfToday } } : {}),
    },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
    take: todayOnly ? 100 : 50,
  });

  res.json({ orders });
}));

// Catering settlement queue for Kasir POS (read-only list of active unsettled catering orders)
router.get(
  "/catering-queue",
  authMiddleware,
  roleMiddleware(["admin", "kasir"]),
  asyncHandler(async (req, res) => {
    const rawOrders = await prisma.cateringOrder.findMany({
      where: {
        storeId: req.storeId,
        statusPesanan: { not: "DIBATALKAN" },
        sale: null,
      },
      orderBy: [{ tanggalAcara: "asc" }, { id: "asc" }],
      take: 100,
    });

    const orders = rawOrders.map((o) => ({
      id: o.id,
      kodePesanan: o.kodePesanan,
      namaPemesan: o.namaPemesan,
      noWhatsapp: o.noWhatsapp,
      namaAcara: o.namaAcara,
      tanggalAcara: o.tanggalAcara.toISOString(),
      waktuAcara: o.waktuAcara,
      lokasiPengiriman: o.lokasiPengiriman,
      rincianPaket: o.rincianPaket,
      jumlahPorsi: o.jumlahPorsi,
      totalHarga: o.totalHarga,
      uangMukaDp: o.uangMukaDp,
      sisaBayar: Math.max(0, o.totalHarga - o.uangMukaDp),
      statusBayar: o.statusBayar,
      statusPesanan: o.statusPesanan,
      catatan: o.catatan,
    }));

    res.json({ orders });
  })
);

// Settle Catering Order at Kasir POS -> creates Sale record idempotently WITHOUT cutting daily BOM stock
router.post(
  "/catering/:id/settle",
  authMiddleware,
  roleMiddleware(["admin", "kasir"]),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "ID pesanan catering tidak valid." });
      return;
    }

    const schema = z.object({
      metode_pembayaran: z.enum(["Tunai", "QRIS", "Transfer"]),
      catatan: z.string().trim().max(255).optional().nullable(),
      mark_completed: z.boolean().optional().default(true),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({ message: "Metode pembayaran pelunasan tidak valid." });
      return;
    }

    let result: {
      sale: { id: number; nomorInvoice: string; totalPemasukan: number; metodePembayaran: string; tanggalTransaksi: Date; catatan: string | null };
      catering: {
        id: number;
        kodePesanan: string;
        namaPemesan: string;
        namaAcara: string;
        rincianPaket: string;
        jumlahPorsi: number;
        totalHarga: number;
        uangMukaDp: number;
        statusBayar: string;
        statusPesanan: string;
      };
    };

    try {
      result = await prisma.$transaction(async (tx) => {
        const catering = await tx.cateringOrder.findFirst({
          where: { id, storeId: req.storeId },
          include: { sale: true },
        });

        if (!catering) {
          throw new Error("NOT_FOUND:Pesanan catering tidak ditemukan.");
        }
        if (catering.statusPesanan === "DIBATALKAN") {
          throw new Error("INVALID:Pesanan catering yang dibatalkan tidak dapat dilunasi.");
        }
        if (catering.sale) {
          throw new Error("CONFLICT:Pesanan catering ini sudah tercatat di Penjualan.");
        }

        const now = new Date();
        const invPrefix = `INV-${formatYmd(now)}-`;
        const lastSale = await tx.sale.findFirst({
          where: { nomorInvoice: { startsWith: invPrefix } },
          orderBy: { nomorInvoice: "desc" },
          select: { nomorInvoice: true },
        });
        const nomorInvoice = generateInvoiceNumber(now, lastSale?.nomorInvoice ?? null);

        const baseNote = `Pelunasan Catering ${catering.kodePesanan} — ${catering.namaAcara} (${catering.namaPemesan}, ${catering.jumlahPorsi} porsi)`;
        const finalNote = parsed.data.catatan?.trim()
          ? `${baseNote} | ${parsed.data.catatan.trim()}`
          : baseNote;

        const createdSale = await tx.sale.create({
          data: {
            storeId: req.storeId,
            userId: req.user!.id,
            cateringOrderId: catering.id,
            nomorInvoice,
            tanggalTransaksi: now,
            totalPemasukan: catering.totalHarga,
            metodePembayaran: parsed.data.metode_pembayaran,
            catatan: finalNote.slice(0, 500),
          },
        });

        const updatedCatering = await tx.cateringOrder.update({
          where: { id: catering.id },
          data: {
            uangMukaDp: catering.totalHarga,
            statusBayar: "LUNAS",
            ...(parsed.data.mark_completed ? { statusPesanan: "SELESAI" } : {}),
          },
        });

        return {
          sale: createdSale,
          catering: updatedCatering,
        };
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.startsWith("NOT_FOUND:")) {
        res.status(404).json({ message: msg.slice("NOT_FOUND:".length) });
        return;
      }
      if (msg.startsWith("INVALID:")) {
        res.status(422).json({ message: msg.slice("INVALID:".length) });
        return;
      }
      if (msg.startsWith("CONFLICT:")) {
        res.status(409).json({ message: msg.slice("CONFLICT:".length) });
        return;
      }
      throw err;
    }

    await writeAuditLog(req, {
      action: "CATERING_SETTLE",
      entity: "catering",
      entityId: result.catering.id,
      summary: `Pelunasan catering ${result.catering.kodePesanan} (${result.catering.namaAcara}) dicatat ke invoice ${result.sale.nomorInvoice} sebesar Rp ${result.sale.totalPemasukan.toLocaleString("id-ID")} (${result.sale.metodePembayaran}) tanpa potong stok BOM harian.`,
    });

    res.json({
      message: `Pelunasan catering berhasil dicatat ke invoice ${result.sale.nomorInvoice} (tanpa potong stok harian).`,
      sale: {
        id: result.sale.id,
        nomor_invoice: result.sale.nomorInvoice,
        total_pemasukan: result.sale.totalPemasukan,
        metode_pembayaran: result.sale.metodePembayaran,
      },
      catering: {
        id: result.catering.id,
        kodePesanan: result.catering.kodePesanan,
        statusBayar: result.catering.statusBayar,
        statusPesanan: result.catering.statusPesanan,
      },
      receipt: {
        judulStruk: "KWITANSI PELUNASAN CATERING",
        nomorInvoice: result.sale.nomorInvoice,
        tanggal: new Date().toISOString(),
        kasir: req.user?.name || "Kasir",
        metode: result.sale.metodePembayaran,
        pelanggan: result.catering.namaPemesan,
        infoLokasi: result.catering.namaAcara,
        catatan: `Kode Catering: ${result.catering.kodePesanan} (tanpa potong stok harian)`,
        items: [
          {
            nama: `${result.catering.rincianPaket} (${result.catering.jumlahPorsi} porsi)`,
            qty: 1,
            harga: result.catering.totalHarga,
            subtotal: result.catering.totalHarga,
          },
        ],
        total: result.catering.totalHarga,
      },
    });
  })
);

router.patch("/:id/status", authMiddleware, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    status_pesanan: z.enum(["MENUNGGU_BAYAR", "DIPROSES", "SIAP_DIAMBIL", "SELESAI", "DIBATALKAN"]),
    status_bayar: z.boolean().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ message: "Status pesanan tidak valid." });
    return;
  }

  const target = await prisma.customerOrder.findFirst({
    where: { id, storeId: req.storeId },
  });
  if (!target) {
    res.status(404).json({ message: "Pesanan tidak ditemukan." });
    return;
  }

  const nextStatus = parsed.data.status_pesanan;
  if (nextStatus !== target.statusPesanan) {
    const allowedNext = ALLOWED_ORDER_TRANSITIONS[target.statusPesanan] || [];
    if (!allowedNext.includes(nextStatus)) {
      res.status(422).json({
        message: `Transisi status dari ${target.statusPesanan} ke ${nextStatus} tidak diizinkan.`,
      });
      return;
    }
  }

  if (nextStatus === "DIBATALKAN" && target.saleId !== null) {
    res.status(422).json({
      message: "Pesanan yang sudah tercatat di Penjualan & terpotong stok tidak dapat dibatalkan.",
    });
    return;
  }

  let saleNote = "";
  if (
    (nextStatus === "DIPROSES" || nextStatus === "SELESAI") &&
    target.saleId === null
  ) {
    try {
      const finalized = await finalizeCustomerOrderToSale(id, req.user!.id);
      if (!finalized.alreadyFinalized && finalized.nomorInvoice) {
        saleNote = ` Invoice ${finalized.nomorInvoice} dibuat & stok BOM otomatis terpotong.`;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memotong stok bahan.";
      if (msg.startsWith("SHORTAGE:") || msg.startsWith("VALIDATION:")) {
        res.status(422).json({
          message: msg.replace(/^(SHORTAGE:|VALIDATION:)/, ""),
        });
        return;
      }
      throw err;
    }
  }

  const updated = await prisma.customerOrder.update({
    where: { id },
    data: {
      statusPesanan: nextStatus,
      ...(typeof parsed.data.status_bayar === "boolean" ? { statusBayar: parsed.data.status_bayar } : {}),
    },
    include: { items: { include: { product: true } } },
  });

  posRealtime.broadcast({
    type: "ORDER_UPDATED",
    storeId: req.storeId,
    payload: updated,
    timestamp: new Date().toISOString(),
  });

  res.json({
    message: `Status pesanan diperbarui.${saleNote}`,
    order: updated,
  });
}));

async function getDefaultOpeningCash(storeId: string): Promise<number> {
  const content = await prisma.landingContent.findUnique({
    where: { storeId },
    select: { defaultOpeningCash: true },
  });
  return content?.defaultOpeningCash ?? 200000;
}

function stripBlindShiftFields<T extends Record<string, unknown>>(shift: T, isAdmin: boolean): Partial<T> {
  if (isAdmin) return shift;
  const copy = { ...shift };
  delete copy.expectedCash;
  delete copy.variance;
  delete copy.discrepancy;
  delete copy.cashSales;
  delete copy.nonCashSales;
  delete copy.totalSales;
  delete copy.txCount;
  delete copy.selisih;
  return copy;
}

// Cashier Shift Management (POS & Admin — Anti-Fraud & Blind Closing)
router.get("/shifts/current", authMiddleware, asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === "admin";
  const defaultOpeningCash = await getDefaultOpeningCash(req.storeId);

  const activeShiftRaw = await prisma.cashierShift.findFirst({
    where: { storeId: req.storeId, waktuTutup: null },
    include: {
      user: { select: { id: true, name: true, kodeAkun: true } },
      closedBy: { select: { id: true, name: true, kodeAkun: true } },
      shiftExpenses: {
        include: { user: { select: { id: true, name: true, kodeAkun: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { waktuBuka: "desc" },
  });

  const historyRaw = await prisma.cashierShift.findMany({
    where: { storeId: req.storeId },
    include: {
      user: { select: { id: true, name: true, kodeAkun: true } },
      closedBy: { select: { id: true, name: true, kodeAkun: true } },
      shiftExpenses: {
        include: { user: { select: { id: true, name: true, kodeAkun: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { waktuBuka: "desc" },
    take: 15,
  });

  const [activeEnriched, historyEnriched] = await Promise.all([
    activeShiftRaw ? enrichShiftWithSales(activeShiftRaw) : Promise.resolve(null),
    Promise.all(historyRaw.map((s) => enrichShiftWithSales(s))),
  ]);

  let recap: {
    cashToday: number;
    nonCashToday: number;
    totalTransactions: number;
    pettyCashToday: number;
  } | null = null;

  if (isAdmin) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayPetty = await prisma.shiftExpense.aggregate({
      where: { storeId: req.storeId, createdAt: { gte: todayStart } },
      _sum: { nominal: true },
    });
    recap = activeEnriched
      ? {
          cashToday: activeEnriched.cashSales,
          nonCashToday: activeEnriched.nonCashSales,
          totalTransactions: activeEnriched.txCount,
          pettyCashToday: todayPetty._sum.nominal ?? 0,
        }
      : {
          cashToday: 0,
          nonCashToday: 0,
          totalTransactions: 0,
          pettyCashToday: todayPetty._sum.nominal ?? 0,
        };
  }

  res.json({
    activeShift: activeEnriched ? stripBlindShiftFields(activeEnriched, isAdmin) : null,
    history: historyEnriched.map((h) => stripBlindShiftFields(h, isAdmin)),
    defaultOpeningCash,
    recap,
  });
}));

router.put(
  "/shifts/config",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      default_opening_cash: z.coerce.number().int().min(0, "Modal awal minimal Rp 0."),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({ message: "Nominal modal awal default tidak valid." });
      return;
    }

    const updated = await prisma.landingContent.updateMany({
      where: { storeId: req.storeId },
      data: { defaultOpeningCash: parsed.data.default_opening_cash },
    });

    if (updated.count === 0) {
      res.status(404).json({ message: "Konfigurasi toko tidak ditemukan." });
      return;
    }

    res.json({
      message: "Standar modal kas awal berhasil diperbarui.",
      defaultOpeningCash: parsed.data.default_opening_cash,
    });
  })
);

// Admin Shift History with Date Range & Cash Reconciliation
router.get(
  "/shifts/history",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const dari = typeof req.query.dari === "string" && req.query.dari !== "" ? req.query.dari : undefined;
    const sampai = typeof req.query.sampai === "string" && req.query.sampai !== "" ? req.query.sampai : undefined;

    const [activeShiftRaw, historyRaw] = await Promise.all([
      prisma.cashierShift.findFirst({
        where: { storeId: req.storeId, waktuTutup: null },
        include: {
          user: { select: { id: true, name: true, kodeAkun: true } },
          closedBy: { select: { id: true, name: true, kodeAkun: true } },
          shiftExpenses: {
            include: { user: { select: { id: true, name: true, kodeAkun: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { waktuBuka: "desc" },
      }),
      prisma.cashierShift.findMany({
        where: {
          storeId: req.storeId,
          ...(dari || sampai
            ? {
                waktuBuka: {
                  ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
                  ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
                },
              }
            : {}),
        },
        include: {
          user: { select: { id: true, name: true, kodeAkun: true } },
          closedBy: { select: { id: true, name: true, kodeAkun: true } },
          shiftExpenses: {
            include: { user: { select: { id: true, name: true, kodeAkun: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { waktuBuka: "desc" },
        take: 30,
      }),
    ]);

    const [activeShift, history] = await Promise.all([
      activeShiftRaw ? enrichShiftWithSales(activeShiftRaw) : Promise.resolve(null),
      Promise.all(historyRaw.map((s) => enrichShiftWithSales(s))),
    ]);

    res.json({ activeShift, history });
  })
);

router.post("/shifts/open", authMiddleware, asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === "admin";
  const defaultOpeningCash = await getDefaultOpeningCash(req.storeId);
  const catatanShift =
    typeof req.body?.catatan_shift === "string" && req.body.catatan_shift.trim() !== ""
      ? req.body.catatan_shift.trim().slice(0, 255)
      : null;

  // Anti-Fraud: Kasir cannot override opening cash; locked to admin default
  const modalAwal = isAdmin
    ? Math.max(0, Math.round(Number(req.body?.modal_awal ?? defaultOpeningCash)))
    : defaultOpeningCash;

  const existing = await prisma.cashierShift.findFirst({
    where: { storeId: req.storeId, waktuTutup: null },
  });
  if (existing) {
    res.status(400).json({ message: "Masih ada shift kasir yang sedang aktif." });
    return;
  }

  const shift = await prisma.cashierShift.create({
    data: {
      storeId: req.storeId,
      userId: req.user!.id,
      userKodeAkun: req.user!.kodeAkun ?? null,
      modalAwal,
      catatanShift,
    },
    include: { user: { select: { id: true, name: true, kodeAkun: true } } },
  });

  res.status(201).json({
    message: "Shift kasir berhasil dibuka.",
    shift: stripBlindShiftFields(shift, isAdmin),
  });
}));

router.post("/shifts/:id/expenses", authMiddleware, asyncHandler(async (req, res) => {
  const shiftId = Number(req.params.id);
  const schema = z.object({
    kategori: z.enum(["Gas LPG", "Es Batu", "Plastik & Kemasan", "Bahan Tambahan", "Operasional Laci"]),
    nominal: z.coerce.number().int().positive("Nominal pengeluaran harus lebih dari 0."),
    keterangan: z.string().trim().min(3, "Keterangan pengeluaran wajib diisi minimal 3 karakter.").max(255),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({
      message: "Data pengeluaran laci belum valid.",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const shift = await prisma.cashierShift.findFirst({
    where: { id: shiftId, storeId: req.storeId, waktuTutup: null },
  });

  if (!shift) {
    res.status(404).json({ message: "Shift aktif tidak ditemukan atau sudah ditutup." });
    return;
  }

  if (req.user?.role !== "admin" && shift.userId !== req.user?.id) {
    res.status(403).json({
      message: "Akses ditolak: Anda hanya dapat mencatat pengeluaran laci pada shift milik Anda sendiri.",
    });
    return;
  }

  const expense = await prisma.$transaction(async (tx) => {
    const created = await tx.shiftExpense.create({
      data: {
        storeId: req.storeId,
        shiftId: shift.id,
        userId: req.user!.id,
        userKodeAkun: req.user!.kodeAkun ?? null,
        kategori: parsed.data.kategori,
        nominal: parsed.data.nominal,
        keterangan: parsed.data.keterangan,
      },
      include: { user: { select: { id: true, name: true, kodeAkun: true } } },
    });

    await tx.cashierShift.update({
      where: { id: shift.id },
      data: { pettyCashTotal: { increment: parsed.data.nominal } },
    });

    return created;
  });

  res.status(201).json({
    message: "Pengeluaran kas laci berhasil dicatat ke audit log.",
    expense,
  });
}));

router.post("/shifts/:id/close", authMiddleware, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const isAdmin = req.user?.role === "admin";
  const schema = z.object({
    kas_akhir_fisik: z.coerce.number().int().min(0, "Setoran uang fisik tidak boleh negatif."),
    catatan_shift: z.string().max(255).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ message: "Input setoran uang fisik laci tidak valid." });
    return;
  }

  const target = await prisma.cashierShift.findFirst({
    where: { id, storeId: req.storeId },
  });
  if (!target) {
    res.status(404).json({ message: "Shift kasir tidak ditemukan." });
    return;
  }
  if (target.waktuTutup !== null) {
    res.status(422).json({ message: "Shift kasir ini sudah ditutup sebelumnya." });
    return;
  }

  if (!isAdmin && target.userId !== req.user?.id) {
    res.status(403).json({
      message: "Akses ditolak: Anda hanya dapat menutup shift milik akun Anda sendiri.",
    });
    return;
  }

  const closedShift = await prisma.$transaction(async (tx) => {
    const [cashSalesAgg, pettyAgg] = await Promise.all([
      tx.sale.aggregate({
        where: {
          storeId: req.storeId,
          metodePembayaran: "Tunai",
          isVoided: false,
          OR: [
            { shiftId: target.id },
            { shiftId: null, createdAt: { gte: target.waktuBuka } },
          ],
        },
        _sum: { totalPemasukan: true },
      }),
      tx.shiftExpense.aggregate({
        where: { shiftId: target.id },
        _sum: { nominal: true },
      }),
    ]);

    const summary = calculateShiftCashSummary({
      modalAwal: target.modalAwal,
      cashSales: cashSalesAgg._sum.totalPemasukan ?? 0,
      nonCashSales: 0,
      pettyCashTotal: pettyAgg._sum.nominal ?? 0,
      kasAkhirFisik: parsed.data.kas_akhir_fisik,
    });

    return tx.cashierShift.update({
      where: { id },
      data: {
        waktuTutup: new Date(),
        closedById: req.user!.id,
        closedByKodeAkun: req.user!.kodeAkun ?? null,
        kasAkhirFisik: parsed.data.kas_akhir_fisik,
        expectedCash: summary.expectedCash,
        variance: summary.variance,
        pettyCashTotal: summary.pettyCashTotal,
        ...(parsed.data.catatan_shift?.trim()
          ? { catatanShift: parsed.data.catatan_shift.trim() }
          : {}),
      },
      include: {
        user: { select: { id: true, name: true, kodeAkun: true } },
        closedBy: { select: { id: true, name: true, kodeAkun: true } },
      },
    });
  });

  res.json({
    message: isAdmin
      ? "Shift kasir berhasil ditutup dan rekonsiliasi selisih kas telah dihitung."
      : "Shift berhasil ditutup (Blind Closing). Laporan setoran fisik Anda telah dikirim ke Admin.",
    shift: stripBlindShiftFields(closedShift, isAdmin),
  });
}));

export default router;
