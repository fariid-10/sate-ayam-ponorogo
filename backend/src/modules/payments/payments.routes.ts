import crypto from "crypto";
import { Router } from "express";
import { prisma } from "../../config/database";
import { paymentConfig } from "../../config/payment";
import { posRealtime } from "../../config/socket";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { createRateLimiter } from "../../middlewares/rateLimiter";
import { asyncHandler } from "../../utils/asyncHandler";
import { decryptSecret } from "../../utils/crypto";
import { verifyMidtransSignature } from "../../utils/signature";
import { finalizeCustomerOrderToSale } from "../sales/saleCompletion.service";

const router = Router();

const statusPollLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  keyPrefix: "pay-status",
});

const webhookLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  keyPrefix: "pay-webhook",
});

async function settleOrderPayment(orderId: number, providerLabel: string) {
  const order = await prisma.customerOrder.findUnique({ where: { id: orderId } });
  if (!order) return null;

  let warningNote: string | null = null;
  if (order.saleId === null) {
    try {
      await finalizeCustomerOrderToSale(order.id, null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memotong stok BOM otomatis.";
      if (msg.startsWith("SHORTAGE:") || msg.startsWith("VALIDATION:")) {
        warningNote = `[PERINGATAN STOK ${providerLabel}] ${msg.replace(/^(SHORTAGE:|VALIDATION:)/, "")}`;
      } else {
        throw err;
      }
    }
  }

  const nextCatatan = warningNote
    ? [order.catatan, warningNote].filter(Boolean).join(" | ").slice(0, 500)
    : order.catatan;

  const updated = await prisma.customerOrder.update({
    where: { id: order.id },
    data: {
      statusBayar: true,
      statusPesanan: order.statusPesanan === "MENUNGGU_BAYAR" ? "DIPROSES" : order.statusPesanan,
      ...(warningNote ? { catatan: nextCatatan } : {}),
    },
    include: { items: { include: { product: true } } },
  });

  posRealtime.broadcast({
    type: "PAYMENT_CONFIRMED",
    storeId: updated.storeId,
    payload: updated,
    timestamp: new Date().toISOString(),
  });

  return { updated, warningNote };
}

// Poll status bayar & dapur customer (tanpa membocorkan noWhatsapp)
router.get("/status/:nomorAntrean", statusPollLimiter, asyncHandler(async (req, res) => {
  const order = await prisma.customerOrder.findUnique({
    where: { nomorAntrean: req.params.nomorAntrean },
    select: {
      id: true,
      nomorAntrean: true,
      namaPelanggan: true,
      tipePesanan: true,
      nomorMeja: true,
      waktuAmbil: true,
      statusPesanan: true,
      statusBayar: true,
      totalBayar: true,
      metodePembayaran: true,
      paymentProvider: true,
      qrisReference: true,
      qrisPayload: true,
      paymentUrl: true,
      paymentExpiredAt: true,
      saleId: true,
      createdAt: true,
      items: {
        select: {
          id: true,
          qty: true,
          hargaSatuan: true,
          subtotal: true,
          product: {
            select: {
              namaProduk: true,
            },
          },
        },
      },
    },
  });

  if (!order) {
    res.status(404).json({ message: "Data pembayaran tidak ditemukan." });
    return;
  }

  res.json({ payment: order });
}));

// Konfirmasi pembayaran manual QRIS — WAJIB Admin atau Kasir terautentikasi
router.post(
  "/confirm/:nomorAntrean",
  authMiddleware,
  roleMiddleware(["admin", "kasir"]),
  asyncHandler(async (req, res) => {
    const order = await prisma.customerOrder.findFirst({
      where: { nomorAntrean: req.params.nomorAntrean, storeId: req.storeId },
    });

    if (!order) {
      res.status(404).json({ message: "Pesanan tidak ditemukan." });
      return;
    }

    if (order.statusPesanan === "DIBATALKAN") {
      res.status(422).json({ message: "Pesanan yang sudah dibatalkan tidak dapat dikonfirmasi." });
      return;
    }

    const settled = await settleOrderPayment(order.id, "MANUAL");
    if (!settled) {
      res.status(404).json({ message: "Pesanan tidak ditemukan." });
      return;
    }

    res.json({
      message: settled.warningNote
        ? `Pembayaran terkonfirmasi, namun ada kendala stok: ${settled.warningNote}`
        : "Pembayaran QRIS terkonfirmasi, invoice penjualan dibuat & stok terpotong.",
      order: settled.updated,
    });
  })
);

// Webhook Midtrans (Per-tenant secret terenkripsi di store_settings + anti-tampering nominal)
router.post("/webhook", webhookLimiter, asyncHandler(async (req, res) => {
  const { order_id, status_code, gross_amount, signature_key, transaction_status } = req.body ?? {};

  if (!order_id || !status_code || !gross_amount || !signature_key) {
    res.status(400).json({ message: "Payload webhook Midtrans tidak lengkap." });
    return;
  }

  const order = await prisma.customerOrder.findUnique({
    where: { nomorAntrean: String(order_id) },
  });

  if (!order) {
    res.status(404).json({ message: "Pesanan tidak ditemukan." });
    return;
  }

  const storeSetting = await prisma.storeSetting.findUnique({ where: { storeId: order.storeId } });

  const secret = (
    decryptSecret(storeSetting?.midtransServerKey) ||
    decryptSecret(storeSetting?.webhookSecret) ||
    paymentConfig.serverKey ||
    paymentConfig.webhookSecret ||
    ""
  ).trim();

  if (!secret) {
    res.status(403).json({ message: "Secret webhook Midtrans belum dikonfigurasi." });
    return;
  }

  if (
    !verifyMidtransSignature(
      String(order_id),
      String(status_code),
      String(gross_amount),
      String(signature_key),
      secret
    )
  ) {
    res.status(403).json({ message: "Signature webhook Midtrans tidak valid." });
    return;
  }

  // Anti-tampering amount validation
  const grossNumber = Math.round(Number(gross_amount));
  if (!Number.isFinite(grossNumber) || grossNumber !== order.totalBayar) {
    res.status(422).json({
      message: "Nominal pembayaran tidak sesuai dengan total tagihan pesanan.",
    });
    return;
  }

  if (transaction_status === "settlement" || transaction_status === "capture") {
    await settleOrderPayment(order.id, "MIDTRANS");
  }

  res.json({ received: true });
}));

// Webhook Xendit (Verifikasi x-callback-token terenkripsi + anti-tampering nominal)
router.post("/webhook/xendit", webhookLimiter, asyncHandler(async (req, res) => {
  const callbackTokenHeader = String(req.headers["x-callback-token"] || "");
  const body = req.body ?? {};
  const externalId = String(body.external_id || body.reference_id || body.data?.reference_id || "").trim();
  const status = String(body.status || body.data?.status || "").toUpperCase();

  if (!externalId) {
    res.status(400).json({ message: "external_id / reference_id tidak ditemukan pada payload Xendit." });
    return;
  }

  const order = await prisma.customerOrder.findUnique({
    where: { nomorAntrean: externalId },
  });
  if (!order) {
    res.status(404).json({ message: "Pesanan tidak ditemukan." });
    return;
  }

  const storeSetting = await prisma.storeSetting.findUnique({
    where: { storeId: order.storeId },
  });

  const expectedToken = decryptSecret(storeSetting?.xenditCallbackToken).trim();
  if (!expectedToken || !callbackTokenHeader) {
    res.status(403).json({ message: "Callback token Xendit tidak valid atau belum dikonfigurasi." });
    return;
  }

  const expectedBuf = Buffer.from(expectedToken);
  const actualBuf = Buffer.from(callbackTokenHeader);
  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    res.status(403).json({ message: "Callback token Xendit tidak cocok." });
    return;
  }

  // Anti-tampering amount check when amount field is supplied by Xendit
  const rawAmount = body.paid_amount ?? body.amount ?? body.data?.amount;
  if (rawAmount !== undefined && rawAmount !== null && rawAmount !== "") {
    const paidNumber = Math.round(Number(rawAmount));
    if (!Number.isFinite(paidNumber) || paidNumber !== order.totalBayar) {
      res.status(422).json({
        message: "Nominal pembayaran Xendit tidak sesuai dengan total tagihan pesanan.",
      });
      return;
    }
  }

  if (status === "PAID" || status === "SUCCEEDED" || status === "COMPLETED" || status === "SETTLED") {
    await settleOrderPayment(order.id, "XENDIT");
  }

  res.json({ received: true });
}));

export default router;
