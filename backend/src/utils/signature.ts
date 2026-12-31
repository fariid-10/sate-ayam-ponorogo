import crypto from "crypto";
import { paymentConfig } from "../config/payment";

export function createWebhookSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  secretOverride?: string
): string {
  const secret = secretOverride || paymentConfig.webhookSecret;
  const raw = `${orderId}${statusCode}${grossAmount}${secret}`;
  return crypto.createHash("sha512").update(raw).digest("hex");
}

export function verifyMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  signatureKey: string,
  secret?: string
): boolean {
  const expected = createWebhookSignature(orderId, statusCode, grossAmount, secret);
  if (expected.length !== signatureKey.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureKey));
}

export function verifyWebhookSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  signatureKey: string
): boolean {
  return verifyMidtransSignature(orderId, statusCode, grossAmount, signatureKey);
}
