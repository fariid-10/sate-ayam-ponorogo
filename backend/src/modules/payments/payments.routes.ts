import { Router } from "express";
import { prisma } from "../../config/database";
import { posRealtime } from "../../config/socket";
import { verifyWebhookSignature } from "../../utils/signature";

const router = Router();

// Poll status bayar QRIS customer (dipanggil oleh usePaymentPoll.ts)
router.get("/status/:nomorAntrean", async (req, res) => {
  const order = await prisma.customerOrder.findUnique({
    where: { nomorAntrean: req.params.nomorAntrean },
    select: {
      id: true,
      nomorAntrean: true,
      statusPesanan: true,
      statusBayar: true,
      totalBayar: true,
      metodePembayaran: true,
      qrisReference: true,
    },
  });

  if (!order) {
    res.status(404).json({ message: "Data pembayaran tidak ditemukan." });
    return;
  }

  res.json({ payment: order });
});

// Simulasi konfirmasi pembayaran QRIS di mode development / kasir
router.post("/confirm/:nomorAntrean", async (req, res) => {
  const order = await prisma.customerOrder.findUnique({
    where: { nomorAntrean: req.params.nomorAntrean },
  });

  if (!order) {
    res.status(404).json({ message: "Pesanan tidak ditemukan." });
    return;
  }

  const updated = await prisma.customerOrder.update({
    where: { id: order.id },
    data: {
      statusBayar: true,
      statusPesanan: order.statusPesanan === "MENUNGGU_BAYAR" ? "DIPROSES" : order.statusPesanan,
    },
  });

  posRealtime.broadcast({
    type: "PAYMENT_CONFIRMED",
    storeId: updated.storeId,
    payload: updated,
    timestamp: new Date().toISOString(),
  });

  res.json({ message: "Pembayaran QRIS terkonfirmasi.", order: updated });
});

// Webhook Payment Gateway (Midtrans / Xendit compatible)
router.post("/webhook", async (req, res) => {
  const { order_id, status_code, gross_amount, signature_key, transaction_status } = req.body ?? {};

  if (!order_id || !status_code || !gross_amount || !signature_key) {
    res.status(400).json({ message: "Payload webhook tidak lengkap." });
    return;
  }

  if (!verifyWebhookSignature(String(order_id), String(status_code), String(gross_amount), String(signature_key))) {
    res.status(403).json({ message: "Signature webhook tidak valid." });
    return;
  }

  if (transaction_status === "settlement" || transaction_status === "capture") {
    const updated = await prisma.customerOrder.update({
      where: { nomorAntrean: String(order_id) },
      data: { statusBayar: true, statusPesanan: "DIPROSES" },
    });

    posRealtime.broadcast({
      type: "PAYMENT_CONFIRMED",
      storeId: updated.storeId,
      payload: updated,
      timestamp: new Date().toISOString(),
    });
  }

  res.json({ received: true });
});

export default router;
