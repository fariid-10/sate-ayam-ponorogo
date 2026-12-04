import crypto from "crypto";
import { paymentConfig } from "../config/payment";

export function createWebhookSignature(orderId: string, statusCode: string, grossAmount: string): string {
  const raw = `${orderId}${statusCode}${grossAmount}${paymentConfig.webhookSecret}`;
  return crypto.createHash("sha512").update(raw).digest("hex");
}

export function verifyWebhookSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  signatureKey: string
): boolean {
  const expected = createWebhookSignature(orderId, statusCode, grossAmount);
  if (expected.length !== signatureKey.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureKey));
}
