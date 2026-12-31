import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { paymentConfig } from "../../config/payment";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { decryptSecret, encryptSecret } from "../../utils/crypto";
import { writeAuditLog } from "../../utils/auditLogger";

const router = Router();

router.use(authMiddleware, roleMiddleware(["admin"]));

function maskSecret(val: string | null | undefined): string {
  const plain = decryptSecret(val);
  if (!plain) return "";
  if (plain.length <= 8) return "****";
  return `${plain.slice(0, 4)}••••${plain.slice(-4)}`;
}

function computeGatewayStatus(setting: {
  paymentProvider: string;
  midtransClientKey: string | null;
  midtransServerKey: string | null;
  xenditSecretKey: string | null;
  xenditCallbackToken: string | null;
}): "configured" | "incomplete" | "manual" {
  if (setting.paymentProvider === "manual_qris") return "manual";
  if (setting.paymentProvider === "midtrans") {
    const hasServer = Boolean(decryptSecret(setting.midtransServerKey) || paymentConfig.serverKey);
    const hasClient = Boolean(setting.midtransClientKey?.trim() || paymentConfig.clientKey);
    return hasServer && hasClient ? "configured" : "incomplete";
  }
  if (setting.paymentProvider === "xendit") {
    const hasSecret = Boolean(decryptSecret(setting.xenditSecretKey));
    const hasToken = Boolean(decryptSecret(setting.xenditCallbackToken));
    return hasSecret && hasToken ? "configured" : "incomplete";
  }
  return "manual";
}

function serializeSettings(
  storeId: string,
  row: {
    paymentProvider: string;
    paymentEnvironment: string;
    midtransMerchantId: string | null;
    midtransClientKey: string | null;
    midtransServerKey: string | null;
    xenditPublicKey: string | null;
    xenditSecretKey: string | null;
    xenditCallbackToken: string | null;
    webhookSecret: string | null;
    isStoreOpen: boolean;
    enableSelfOrder: boolean;
    updatedAt?: Date | null;
  }
) {
  const hasDbMidtransServer = Boolean(decryptSecret(row.midtransServerKey));
  const hasEnvMidtransFallback = !hasDbMidtransServer && Boolean(paymentConfig.serverKey);

  return {
    storeId,
    paymentProvider: row.paymentProvider as "midtrans" | "xendit" | "manual_qris",
    paymentEnvironment: row.paymentEnvironment as "sandbox" | "production",
    midtransMerchantId: row.midtransMerchantId || "",
    midtransClientKey:
      (row.midtransClientKey || "").trim() ||
      (hasEnvMidtransFallback ? paymentConfig.clientKey : ""),
    hasMidtransServerKey: hasDbMidtransServer || Boolean(paymentConfig.serverKey),
    midtransServerKeyMasked: hasDbMidtransServer
      ? maskSecret(row.midtransServerKey)
      : hasEnvMidtransFallback
      ? `${maskSecret(paymentConfig.serverKey)} (env)`
      : "",
    xenditPublicKey: row.xenditPublicKey || "",
    hasXenditSecretKey: Boolean(decryptSecret(row.xenditSecretKey)),
    xenditSecretKeyMasked: maskSecret(row.xenditSecretKey),
    hasXenditCallbackToken: Boolean(decryptSecret(row.xenditCallbackToken)),
    xenditCallbackTokenMasked: maskSecret(row.xenditCallbackToken),
    hasWebhookSecret: Boolean(decryptSecret(row.webhookSecret) || paymentConfig.webhookSecret),
    webhookSecretMasked: maskSecret(row.webhookSecret),
    isStoreOpen: row.isStoreOpen,
    enableSelfOrder: row.enableSelfOrder,
    gatewayStatus: computeGatewayStatus(row),
    webhookUrls: {
      midtrans: "/api/v1/payments/webhook",
      xendit: "/api/v1/payments/webhook/xendit",
    },
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
  };
}

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const existing = await prisma.storeSetting.findUnique({
      where: { storeId: req.storeId },
    });

    const fallback = existing ?? {
      paymentProvider: paymentConfig.provider === "midtrans" ? "midtrans" : "manual_qris",
      paymentEnvironment: paymentConfig.isProduction ? "production" : "sandbox",
      midtransMerchantId: null,
      midtransClientKey: null,
      midtransServerKey: null,
      xenditPublicKey: null,
      xenditSecretKey: null,
      xenditCallbackToken: null,
      webhookSecret: null,
      isStoreOpen: true,
      enableSelfOrder: true,
      updatedAt: null,
    };

    res.json({ settings: serializeSettings(req.storeId, fallback) });
  })
);

const updateSettingsSchema = z.object({
  payment_provider: z.enum(["midtrans", "xendit", "manual_qris"]),
  payment_environment: z.enum(["sandbox", "production"]),
  midtrans_merchant_id: z.string().max(120).optional().nullable(),
  midtrans_client_key: z.string().max(255).optional().nullable(),
  midtrans_server_key: z.string().max(255).optional().nullable(),
  clear_midtrans_server_key: z.boolean().optional(),
  xendit_public_key: z.string().max(255).optional().nullable(),
  xendit_secret_key: z.string().max(255).optional().nullable(),
  clear_xendit_secret_key: z.boolean().optional(),
  xendit_callback_token: z.string().max(255).optional().nullable(),
  clear_xendit_callback_token: z.boolean().optional(),
  webhook_secret: z.string().max(255).optional().nullable(),
  clear_webhook_secret: z.boolean().optional(),
  is_store_open: z.boolean().optional(),
  enable_self_order: z.boolean().optional(),
});

router.put(
  "/",
  asyncHandler(async (req, res) => {
    const parsed = updateSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Validasi pengaturan toko gagal.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const d = parsed.data;
    const existing = await prisma.storeSetting.findUnique({
      where: { storeId: req.storeId },
    });

    const resolveEncryptedSecret = (
      incoming: string | null | undefined,
      shouldClear: boolean | undefined,
      current: string | null | undefined
    ): string | null => {
      if (shouldClear) return null;
      if (typeof incoming === "string" && incoming.trim() !== "") {
        return encryptSecret(incoming.trim());
      }
      return current ?? null;
    };

    const nextData = {
      paymentProvider: d.payment_provider,
      paymentEnvironment: d.payment_environment,
      midtransMerchantId:
        d.midtrans_merchant_id !== undefined
          ? d.midtrans_merchant_id?.trim() || null
          : existing?.midtransMerchantId ?? null,
      midtransClientKey:
        d.midtrans_client_key !== undefined
          ? d.midtrans_client_key?.trim() || null
          : existing?.midtransClientKey ?? null,
      midtransServerKey: resolveEncryptedSecret(
        d.midtrans_server_key,
        d.clear_midtrans_server_key,
        existing?.midtransServerKey
      ),
      xenditPublicKey:
        d.xendit_public_key !== undefined
          ? d.xendit_public_key?.trim() || null
          : existing?.xenditPublicKey ?? null,
      xenditSecretKey: resolveEncryptedSecret(
        d.xendit_secret_key,
        d.clear_xendit_secret_key,
        existing?.xenditSecretKey
      ),
      xenditCallbackToken: resolveEncryptedSecret(
        d.xendit_callback_token,
        d.clear_xendit_callback_token,
        existing?.xenditCallbackToken
      ),
      webhookSecret: resolveEncryptedSecret(
        d.webhook_secret,
        d.clear_webhook_secret,
        existing?.webhookSecret
      ),
      isStoreOpen: d.is_store_open ?? existing?.isStoreOpen ?? true,
      enableSelfOrder: d.enable_self_order ?? existing?.enableSelfOrder ?? true,
    };

    const saved = await prisma.storeSetting.upsert({
      where: { storeId: req.storeId },
      update: nextData,
      create: {
        storeId: req.storeId,
        ...nextData,
      },
    });

    await writeAuditLog(req, {
      action: "SETTINGS_UPDATE",
      entity: "settings",
      entityId: req.storeId,
      summary: `Memperbarui pengaturan toko & payment gateway (provider=${saved.paymentProvider}, env=${saved.paymentEnvironment}, toko=${saved.isStoreOpen ? "buka" : "tutup"}, selfOrder=${saved.enableSelfOrder ? "aktif" : "nonaktif"}).`,
    });

    res.json({
      message: "Pengaturan toko & payment gateway berhasil disimpan (kredensial terenkripsi AES-256-GCM).",
      settings: serializeSettings(req.storeId, saved),
    });
  })
);

router.post(
  "/test-payment",
  asyncHandler(async (req, res) => {
    const row = await prisma.storeSetting.findUnique({
      where: { storeId: req.storeId },
    });

    const provider =
      row?.paymentProvider || (paymentConfig.provider === "midtrans" ? "midtrans" : "manual_qris");
    const env =
      row?.paymentEnvironment || (paymentConfig.isProduction ? "production" : "sandbox");
    const checks: Array<{ label: string; ok: boolean; detail: string }> = [];

    if (provider === "manual_qris") {
      checks.push({
        label: "Mode Manual / Konfirmasi Kasir",
        ok: true,
        detail: "Konfirmasi pembayaran dilakukan manual oleh Admin/Kasir terautentikasi.",
      });
      res.json({ ok: true, status: "ready", checks });
      return;
    }

    if (provider === "midtrans") {
      const serverKey = (decryptSecret(row?.midtransServerKey) || paymentConfig.serverKey || "").trim();
      const clientKey = (row?.midtransClientKey || paymentConfig.clientKey || "").trim();
      const expectedServerPrefix = env === "sandbox" ? "SB-Mid-server-" : "Mid-server-";
      const expectedClientPrefix = env === "sandbox" ? "SB-Mid-client-" : "Mid-client-";

      checks.push({
        label: "Midtrans Server Key",
        ok: Boolean(serverKey),
        detail: serverKey
          ? serverKey.startsWith(expectedServerPrefix)
            ? `Format valid & tersimpan terenkripsi untuk environment ${env}.`
            : `Tersimpan, namun prefix tidak sesuai ${env} (diharapkan "${expectedServerPrefix}...").`
          : "Belum diisi. Wajib diisi untuk memverifikasi webhook Midtrans.",
      });

      checks.push({
        label: "Midtrans Client Key",
        ok: Boolean(clientKey),
        detail: clientKey
          ? clientKey.startsWith(expectedClientPrefix)
            ? `Format valid untuk environment ${env}.`
            : `Tersimpan, namun prefix tidak sesuai ${env} (diharapkan "${expectedClientPrefix}...").`
          : "Belum diisi. Dibutuhkan saat integrasi Snap/UI pembayaran.",
      });

      checks.push({
        label: "Webhook URL Siap Dipakai",
        ok: true,
        detail: "Arahkan Payment Notification URL di dashboard Midtrans ke /api/v1/payments/webhook.",
      });

      const prefixMismatch =
        (serverKey && !serverKey.startsWith(expectedServerPrefix)) ||
        (clientKey && !clientKey.startsWith(expectedClientPrefix));
      const allPresent = Boolean(serverKey && clientKey);

      res.json({
        ok: allPresent && !prefixMismatch,
        status: !allPresent ? "incomplete" : prefixMismatch ? "warning" : "ready",
        checks,
      });
      return;
    }

    // Xendit
    const secretKey = decryptSecret(row?.xenditSecretKey).trim();
    const callbackToken = decryptSecret(row?.xenditCallbackToken).trim();
    const expectedPrefix = env === "sandbox" ? "xnd_development_" : "xnd_production_";

    checks.push({
      label: "Xendit Secret API Key",
      ok: Boolean(secretKey),
      detail: secretKey
        ? secretKey.startsWith(expectedPrefix)
          ? `Format valid & tersimpan terenkripsi untuk environment ${env}.`
          : `Tersimpan, namun prefix tidak sesuai ${env} (diharapkan "${expectedPrefix}...").`
        : "Belum diisi. Wajib diisi untuk membuat tagihan/QRIS dinamis Xendit.",
    });

    checks.push({
      label: "Xendit Callback Verification Token",
      ok: Boolean(callbackToken),
      detail: callbackToken
        ? "Token verifikasi webhook (x-callback-token) telah terpasang & terenkripsi."
        : "Belum diisi. Wajib diisi agar webhook Xendit tidak ditolak (403).",
    });

    checks.push({
      label: "Webhook URL Siap Dipakai",
      ok: true,
      detail: "Arahkan Callback URL di dashboard Xendit ke /api/v1/payments/webhook/xendit.",
    });

    const prefixMismatch = Boolean(secretKey && !secretKey.startsWith(expectedPrefix));
    const allPresent = Boolean(secretKey && callbackToken);

    res.json({
      ok: allPresent && !prefixMismatch,
      status: !allPresent ? "incomplete" : prefixMismatch ? "warning" : "ready",
      checks,
    });
  })
);

export default router;
