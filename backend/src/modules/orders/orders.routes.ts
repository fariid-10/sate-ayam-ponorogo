import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { posRealtime } from "../../config/socket";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { formatYmd, generateQueueNumber } from "../../utils/invoiceGen";

const router = Router();

// Server-Sent Events (SSE) real-time listener for POS Terminal (Orang 2)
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

// Public Customer Self-Order Checkout (Orang 1)
router.post("/checkout", async (req, res) => {
  const schema = z.object({
    nama_pelanggan: z.string().min(1, "Nama pemesan wajib diisi.").max(100),
    no_whatsapp: z.string().max(25).optional().nullable(),
    tipe_pesanan: z.enum(["Dine-in", "Takeaway"]).default("Dine-in"),
    metode_pembayaran: z.enum(["Tunai", "QRIS", "Transfer"]).default("QRIS"),
    catatan: z.string().max(255).optional().nullable(),
    items: z
      .array(
        z.object({
          product_id: z.coerce.number().int().positive(),
          qty: z.coerce.number().int().min(1),
        })
      )
      .min(1, "Keranjang pesanan masih kosong."),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(422).json({ message: "Data pesanan belum lengkap.", errors: parsed.error.flatten().fieldErrors });
    return;
  }

  const productIds = parsed.data.items.map((i) => i.product_id);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, storeId: req.storeId, isActive: true },
  });
  const prodMap = new Map(products.map((p) => [p.id, p]));

  let totalBayar = 0;
  const orderItemsData: Array<{ productId: number; qty: number; hargaSatuan: number; subtotal: number }> = [];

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
  }

  const now = new Date();
  const prefix = `ANT-${formatYmd(now)}-`;
  const lastOrder = await prisma.customerOrder.findFirst({
    where: { nomorAntrean: { startsWith: prefix } },
    orderBy: { nomorAntrean: "desc" },
    select: { nomorAntrean: true },
  });

  const nomorAntrean = generateQueueNumber(now, lastOrder?.nomorAntrean ?? null);
  const isCash = parsed.data.metode_pembayaran === "Tunai";

  const order = await prisma.customerOrder.create({
    data: {
      storeId: req.storeId,
      nomorAntrean,
      namaPelanggan: parsed.data.nama_pelanggan.trim(),
      noWhatsapp: parsed.data.no_whatsapp?.trim() || null,
      tipePesanan: parsed.data.tipe_pesanan,
      metodePembayaran: parsed.data.metode_pembayaran,
      statusPesanan: isCash ? "DIPROSES" : "MENUNGGU_BAYAR",
      statusBayar: false,
      qrisReference: `QRIS-${nomorAntrean}`,
      totalBayar,
      catatan: parsed.data.catatan?.trim() || null,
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
});

// Public check single order by queue number (for Customer Payment status page)
router.get("/track/:nomorAntrean", async (req, res) => {
  const order = await prisma.customerOrder.findUnique({
    where: { nomorAntrean: req.params.nomorAntrean },
    include: { items: { include: { product: true } } },
  });
  if (!order) {
    res.status(404).json({ message: "Pesanan tidak ditemukan." });
    return;
  }
  res.json({ order });
});

// Protected POS Endpoints (Orang 2)
router.get("/", authMiddleware, async (req, res) => {
  const status = typeof req.query.status === "string" && req.query.status !== ""
    ? (req.query.status as "MENUNGGU_BAYAR" | "DIPROSES" | "SIAP_DIAMBIL" | "SELESAI" | "DIBATALKAN")
    : undefined;

  const orders = await prisma.customerOrder.findMany({
    where: {
      storeId: req.storeId,
      ...(status ? { statusPesanan: status } : {}),
    },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  res.json({ orders });
});

router.patch("/:id/status", authMiddleware, async (req, res) => {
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

  const updated = await prisma.customerOrder.update({
    where: { id },
    data: {
      statusPesanan: parsed.data.status_pesanan,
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

  res.json({ message: "Status pesanan diperbarui.", order: updated });
});

// Cashier Shift Management (Orang 2 — /shift)
router.get("/shifts/current", authMiddleware, async (req, res) => {
  const activeShift = await prisma.cashierShift.findFirst({
    where: { storeId: req.storeId, waktuTutup: null },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { waktuBuka: "desc" },
  });

  const history = await prisma.cashierShift.findMany({
    where: { storeId: req.storeId },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { waktuBuka: "desc" },
    take: 10,
  });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todaySales = await prisma.sale.findMany({
    where: { storeId: req.storeId, createdAt: { gte: todayStart } },
  });

  const cashToday = todaySales
    .filter((s) => s.metodePembayaran === "Tunai")
    .reduce((acc, s) => acc + s.totalPemasukan, 0);
  const nonCashToday = todaySales
    .filter((s) => s.metodePembayaran !== "Tunai")
    .reduce((acc, s) => acc + s.totalPemasukan, 0);

  res.json({
    activeShift,
    history,
    recap: {
      cashToday,
      nonCashToday,
      totalTransactions: todaySales.length,
    },
  });
});

router.post("/shifts/open", authMiddleware, async (req, res) => {
  const modalAwal = Math.max(0, Number(req.body?.modal_awal || 0));
  const catatanShift = typeof req.body?.catatan_shift === "string" ? req.body.catatan_shift : null;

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
});

router.post("/shifts/:id/close", authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const kasAkhirFisik = Math.max(0, Number(req.body?.kas_akhir_fisik || 0));
  const catatanShift = typeof req.body?.catatan_shift === "string" ? req.body.catatan_shift : null;

  const shift = await prisma.cashierShift.update({
    where: { id },
    data: {
      waktuTutup: new Date(),
      kasAkhirFisik,
      ...(catatanShift ? { catatanShift } : {}),
    },
  });

  res.json({ message: "Shift kasir berhasil ditutup.", shift });
});

export default router;
