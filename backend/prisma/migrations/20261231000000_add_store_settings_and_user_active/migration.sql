-- AlterTable
ALTER TABLE "users" ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "store_settings" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "payment_provider" TEXT NOT NULL DEFAULT 'manual_qris',
    "payment_environment" TEXT NOT NULL DEFAULT 'sandbox',
    "midtrans_merchant_id" TEXT,
    "midtrans_client_key" TEXT,
    "midtrans_server_key" TEXT,
    "xendit_public_key" TEXT,
    "xendit_secret_key" TEXT,
    "xendit_callback_token" TEXT,
    "webhook_secret" TEXT,
    "is_store_open" BOOLEAN NOT NULL DEFAULT true,
    "enable_self_order" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "store_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "store_settings_store_id_key" ON "store_settings"("store_id");
