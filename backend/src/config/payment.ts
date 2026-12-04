export interface PaymentGatewayConfig {
  provider: "midtrans" | "manual_qris";
  serverKey: string;
  clientKey: string;
  webhookSecret: string;
  isProduction: boolean;
}

export const paymentConfig: PaymentGatewayConfig = {
  provider: process.env.MIDTRANS_SERVER_KEY ? "midtrans" : "manual_qris",
  serverKey: process.env.MIDTRANS_SERVER_KEY || "",
  clientKey: process.env.MIDTRANS_CLIENT_KEY || "",
  webhookSecret: process.env.WEBHOOK_SIGNATURE_SECRET || "sate-mas-yudi-webhook-secret",
  isProduction: process.env.NODE_ENV === "production",
};
