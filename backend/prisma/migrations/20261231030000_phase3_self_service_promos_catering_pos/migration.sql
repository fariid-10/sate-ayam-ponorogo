-- AlterTable customer_orders (Phase 3 self-service & future QRIS live readiness)
ALTER TABLE "customer_orders"
  ADD COLUMN "nomor_meja" TEXT,
  ADD COLUMN "waktu_ambil" TEXT,
  ADD COLUMN "payment_provider" TEXT,
  ADD COLUMN "qris_payload" TEXT,
  ADD COLUMN "payment_url" TEXT,
  ADD COLUMN "payment_expired_at" TIMESTAMP(3);

-- AlterTable sales (Idempotent link to settled catering orders without cutting daily BOM stock)
ALTER TABLE "sales"
  ADD COLUMN "catering_order_id" INTEGER;

CREATE UNIQUE INDEX "sales_catering_order_id_key" ON "sales"("catering_order_id");

ALTER TABLE "sales"
  ADD CONSTRAINT "sales_catering_order_id_fkey"
  FOREIGN KEY ("catering_order_id") REFERENCES "catering_orders"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable promo_banners (Admin CRUD for /cart PromoSlider)
CREATE TABLE "promo_banners" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "badge" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "starts_at" TIMESTAMP(3),
    "ends_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promo_banners_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "promo_banners_store_id_is_active_sort_order_idx"
  ON "promo_banners"("store_id", "is_active", "sort_order");

-- Initial default promo banners matching existing PromoSlider copy
INSERT INTO "promo_banners" ("store_id", "badge", "title", "description", "is_active", "sort_order", "created_at", "updated_at")
VALUES
  (
    'sate-mas-yudi',
    'Favorit Keluarga',
    'Paket Sate Besek Bambu Oleh-Oleh',
    'Higienis beralas daun pisang dengan bumbu kacang sangrai terpisah, tahan perjalanan luar kota.',
    true,
    1,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  ),
  (
    'sate-mas-yudi',
    'Pesan Mandiri Cepat',
    'Dine-in Tanpa Antre di Lapak Pacet',
    'Pilih menu langsung dari HP Anda dan bayar praktis via QRIS atau Tunai di kasir.',
    true,
    2,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  );
