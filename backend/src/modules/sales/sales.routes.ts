import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { posRealtime } from "../../config/socket";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { createAtomicSaleInTx } from "./saleCompletion.service";

const router = Router();

router.use(authMiddleware);

router.get("/", async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
  const perPage = 15;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const metode =
    typeof req.query.metode_pembayaran === "string" && req.query.metode_pembayaran !== ""
      ? (req.query.metode_pembayaran as "Tunai" | "QRIS" | "Transfer")
      : undefined;
  const dari = typeof req.query.dari === "string" && req.query.dari !== "" ? req.query.dari : undefined;
  const sampai = typeof req.query.sampai === "string" && req.query.sampai !== "" ? req.query.sampai : undefined;

  const where = {
    storeId: req.storeId,
    ...(search
      ? {
          OR: [
            { nomorInvoice: { contains: search, mode: "insensitive" as const } },
            { catatan: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(metode ? { metodePembayaran: metode } : {}),
    ...(dari || sampai
      ? {
          tanggalTransaksi: {
            ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
            ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
          },
        }
      : {}),
  };

  const [agg, rawSales] = await Promise.all([
    prisma.sale.aggregate({
      where,
      _sum: { totalPemasukan: true },
      _count: { _all: true },
    }),
    prisma.sale.findMany({
      where,
      include: {
        user: { select: { id: true, name: true } },
        items: { include: { product: { select: { id: true, namaProduk: true } } } },
      },
      orderBy: [{ tanggalTransaksi: "desc" }, { id: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);

  const totalFilteredCount = agg._count._all;
  const totalFilteredRevenue = agg._sum.totalPemasukan ?? 0;

  const data = rawSales.map((s) => ({
    id: s.id,
    nomor_invoice: s.nomorInvoice,
    tanggal_transaksi: s.tanggalTransaksi.toISOString().slice(0, 10),
    total_pemasukan: s.totalPemasukan,
    metode_pembayaran: s.metodePembayaran,
    catatan: s.catatan,
    created_at: s.createdAt,
    user: s.user,
    items: s.items.map((it) => ({
      id: it.id,
      product_id: it.productId,
      qty_terjual: it.qtyTerjual,
      harga_satuan: it.hargaSatuan,
      subtotal: it.subtotal,
      product: it.product ? { id: it.product.id, nama_produk: it.product.namaProduk } : null,
    })),
  }));

  res.json({
    sales: {
      data,
      total: totalFilteredCount,
      current_page: page,
      last_page: Math.max(1, Math.ceil(totalFilteredCount / perPage)),
      per_page: perPage,
    },
    totalFilteredRevenue,
    totalFilteredCount,
  });
});

router.get("/shift-history", async (req, res) => {
  const activeShift = await prisma.cashierShift.findFirst({
    where: { storeId: req.storeId, waktuTutup: null },
    orderBy: { waktuBuka: "desc" },
    select: { id: true, waktuBuka: true },
  });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const sales = await prisma.sale.findMany({
    where: activeShift
      ? {
          storeId: req.storeId,
          OR: [{ shiftId: activeShift.id }, { shiftId: null, createdAt: { gte: activeShift.waktuBuka } }],
        }
      : {
          storeId: req.storeId,
          createdAt: { gte: todayStart },
        },
    include: {
      user: { select: { id: true, name: true } },
      items: { include: { product: { select: { id: true, namaProduk: true } } } },
      voidRequests: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  res.json({
    activeShiftId: activeShift?.id ?? null,
    sales: sales.map((s) => ({
      id: s.id,
      nomor_invoice: s.nomorInvoice,
      tanggal_transaksi: s.tanggalTransaksi.toISOString().slice(0, 10),
      total_pemasukan: s.totalPemasukan,
      metode_pembayaran: s.metodePembayaran,
      tipe_pesanan: s.tipePesanan,
      nama_pelanggan: s.namaPelanggan,
      uang_diterima: s.uangDiterima,
      kembalian: s.kembalian,
      is_voided: s.isVoided,
      void_status: s.voidRequests[0]?.status ?? null,
      catatan: s.catatan,
      created_at: s.createdAt,
      user: s.user,
      items: s.items.map((it) => ({
        id: it.id,
        product_id: it.productId,
        qty_terjual: it.qtyTerjual,
        harga_satuan: it.hargaSatuan,
        subtotal: it.subtotal,
        product: it.product ? { id: it.product.id, nama_produk: it.product.namaProduk } : null,
      })),
    })),
  });
});

router.get("/void-requests", roleMiddleware(["admin"]), async (req, res) => {
  const requests = await prisma.voidRequest.findMany({
    where: { storeId: req.storeId },
    include: {
      sale: { select: { id: true, nomorInvoice: true, totalPemasukan: true, metodePembayaran: true } },
      requester: { select: { id: true, name: true } },
      approver: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  res.json({ voidRequests: requests });
});

router.post("/void-requests/:id/resolve", roleMiddleware(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    action: z.enum(["APPROVED", "REJECTED"]),
    admin_note: z.string().max(255).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ message: "Aksi persetujuan void tidak valid." });
    return;
  }

  const existing = await prisma.voidRequest.findFirst({
    where: { id, storeId: req.storeId, status: "PENDING" },
  });
  if (!existing) {
    res.status(404).json({ message: "Permintaan void tidak ditemukan atau sudah diproses." });
    return;
  }

  const resolved = await prisma.$transaction(async (tx) => {
    const updatedReq = await tx.voidRequest.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.action,
        approvedBy: req.user!.id,
        adminNote: parsed.data.admin_note?.trim() || null,
        resolvedAt: new Date(),
      },
    });
    if (parsed.data.action === "APPROVED") {
      await tx.sale.update({
        where: { id: existing.saleId },
        data: { isVoided: true },
      });
    }
    return updatedReq;
  });

  res.json({
    message:
      parsed.data.action === "APPROVED"
        ? "Permintaan void disetujui dan transaksi ditandai VOID."
        : "Permintaan void ditolak.",
    voidRequest: resolved,
  });
});

router.post("/:id/void-request", async (req, res) => {
  const saleId = Number(req.params.id);
  const schema = z.object({
    alasan: z.string().trim().min(5, "Alasan void wajib diisi minimal 5 karakter.").max(255),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({
      message: "Alasan permintaan void belum valid.",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const sale = await prisma.sale.findFirst({
    where: { id: saleId, storeId: req.storeId },
  });
  if (!sale) {
    res.status(404).json({ message: "Transaksi tidak ditemukan." });
    return;
  }
  if (sale.isVoided) {
    res.status(400).json({ message: "Transaksi ini sudah berstatus VOID." });
    return;
  }
  const pending = await prisma.voidRequest.findFirst({
    where: { saleId: sale.id, status: "PENDING" },
  });
  if (pending) {
    res.status(400).json({ message: "Permintaan void untuk transaksi ini sudah diajukan dan menunggu Admin." });
    return;
  }

  const created = await prisma.voidRequest.create({
    data: {
      storeId: req.storeId,
      saleId: sale.id,
      requestedBy: req.user!.id,
      alasan: parsed.data.alasan,
    },
  });

  res.status(201).json({
    message: "Permintaan Void berhasil dikirim ke Admin untuk ditinjau.",
    voidRequest: created,
  });
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const sale = await prisma.sale.findFirst({
    where: { id, storeId: req.storeId },
    include: {
      user: { select: { id: true, name: true } },
      items: {
        include: {
          product: {
            include: { compositions: { include: { inventoryItem: true } } },
          },
        },
      },
    },
  });

  if (!sale) {
    res.status(404).json({ message: "Transaksi penjualan tidak ditemukan." });
    return;
  }

  res.json({
    sale: {
      id: sale.id,
      nomor_invoice: sale.nomorInvoice,
      tanggal_transaksi: sale.tanggalTransaksi.toISOString().slice(0, 10),
      total_pemasukan: sale.totalPemasukan,
      metode_pembayaran: sale.metodePembayaran,
      catatan: sale.catatan,
      created_at: sale.createdAt,
      user: sale.user,
      items: sale.items.map((it) => ({
        id: it.id,
        product_id: it.productId,
        qty_terjual: it.qtyTerjual,
        harga_satuan: it.hargaSatuan,
        subtotal: it.subtotal,
        product: it.product
          ? {
              id: it.product.id,
              nama_produk: it.product.namaProduk,
            }
          : null,
      })),
    },
  });
});

const saleSchema = z.object({
  tanggal_transaksi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal transaksi tidak valid."),
  metode_pembayaran: z.enum(["Tunai", "QRIS", "Transfer"]),
  catatan: z.string().max(255).nullable().optional(),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive("Pilih produk."),
        qty_terjual: z.coerce.number().int().min(1, "Minimal qty 1."),
      })
    )
    .min(1, "Tambahkan minimal 1 item produk terjual."),
});

router.post("/", async (req, res) => {
  const parsed = saleSchema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "items");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors });
    return;
  }

  try {
    const createdSale = await prisma.$transaction(async (tx) => {
      return createAtomicSaleInTx(tx, {
        storeId: req.storeId,
        userId: req.user!.id,
        tanggalTransaksi: parsed.data.tanggal_transaksi,
        metodePembayaran: parsed.data.metode_pembayaran,
        catatan: parsed.data.catatan,
        items: parsed.data.items,
      });
    });

    posRealtime.broadcast({
      type: "SALE_CREATED",
      storeId: req.storeId,
      payload: { id: createdSale.id, nomorInvoice: createdSale.nomorInvoice, totalPemasukan: createdSale.totalPemasukan },
      timestamp: new Date().toISOString(),
    });

    res.status(201).json({
      message: `Transaksi ${createdSale.nomorInvoice} berhasil disimpan dan stok bahan otomatis terpotong.`,
      sale: {
        id: createdSale.id,
        nomor_invoice: createdSale.nomorInvoice,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan transaksi.";
    if (msg.startsWith("SHORTAGE:") || msg.startsWith("VALIDATION:")) {
      const clean = msg.replace(/^(SHORTAGE:|VALIDATION:)/, "");
      res.status(422).json({
        message: clean,
        errors: { items: [clean] },
      });
      return;
    }
    res.status(500).json({ message: msg });
  }
});

export default router;
