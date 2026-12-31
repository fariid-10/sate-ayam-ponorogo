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
    waktuBuka: Date;
    waktuTutup: Date | null;
    modalAwal: number;
    kasAkhirFisik: number | null;
    catatanShift: string | null;
    user?: { id: number; name: string };
  }
>(shift: T) {
  const windowEnd = shift.waktuTutup ?? new Date();
  const sales = await prisma.sale.findMany({
    where: {
      storeId: shift.storeId,
      createdAt: {
        gte: shift.waktuBuka,
        lte: windowEnd,
      },
    },
    select: {
      metodePembayaran: true,
      totalPemasukan: true,
    },
  });

  const cashSales = sales
    .filter((s) => s.metodePembayaran === "Tunai")
    .reduce((acc, s) => acc + s.totalPemasukan, 0);
  const nonCashSales = sales
    .filter((s) => s.metodePembayaran !== "Tunai")
    .reduce((acc, s) => acc + s.totalPemasukan, 0);
  const totalSales = cashSales + nonCashSales;
  const expectedCash = shift.modalAwal + cashSales;
  const discrepancy =
    shift.kasAkhirFisik !== null ? shift.kasAkhirFisik - expectedCash : null;

  return {
    ...shift,
    cashSales,
    nonCashSales,
    totalSales,
    txCount: sales.length,
    expectedCash,
    discrepancy,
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

// Cashier Shift Management (POS & Admin)
router.get("/shifts/current", authMiddleware, asyncHandler(async (req, res) => {
  const activeShiftRaw = await prisma.cashierShift.findFirst({
    where: { storeId: req.storeId, waktuTutup: null },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { waktuBuka: "desc" },
  });

  const historyRaw = await prisma.cashierShift.findMany({
    where: { storeId: req.storeId },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { waktuBuka: "desc" },
    take: 10,
  });

  const [activeShift, history] = await Promise.all([
    activeShiftRaw ? enrichShiftWithSales(activeShiftRaw) : Promise.resolve(null),
    Promise.all(historyRaw.map((s) => enrichShiftWithSales(s))),
  ]);

  const recap = activeShift
    ? {
        cashToday: activeShift.cashSales,
        nonCashToday: activeShift.nonCashSales,
        totalTransactions: activeShift.txCount,
      }
    : {
        cashToday: 0,
        nonCashToday: 0,
        totalTransactions: 0,
      };

  res.json({
    activeShift,
    history,
    recap,
  });
}));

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
        include: { user: { select: { id: true, name: true } } },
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
        include: { user: { select: { id: true, name: true } } },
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
  const modalAwal = Math.max(0, Number(req.body?.modal_awal || 0));
  const catatanShift = typeof req.body?.catatan_shift === "string" ? req.body.catatan_shift.slice(0, 255) : null;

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
      modalAwal,
      catatanShift,
    },
  });

  res.status(201).json({ message: "Shift kasir berhasil dibuka.", shift });
}));

router.post("/shifts/:id/close", authMiddleware, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const kasAkhirFisik = Math.max(0, Number(req.body?.kas_akhir_fisik || 0));
  const catatanShift = typeof req.body?.catatan_shift === "string" ? req.body.catatan_shift.slice(0, 255) : null;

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

  const shift = await prisma.cashierShift.update({
    where: { id },
    data: {
      waktuTutup: new Date(),
      kasAkhirFisik,
      ...(catatanShift ? { catatanShift } : {}),
    },
  });

  res.json({ message: "Shift kasir berhasil ditutup.", shift });
}));

export default router;
