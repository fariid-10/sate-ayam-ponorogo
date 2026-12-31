-- CreateEnum
CREATE TYPE "CateringPaymentStatus" AS ENUM ('BELUM_DP', 'DP_LUNAS', 'LUNAS');

-- CreateEnum
CREATE TYPE "CateringOrderStatus" AS ENUM ('BARU', 'DIPERSIAPKAN', 'SELESAI', 'DIBATALKAN');

-- AlterEnum
ALTER TYPE "StockMutationType" ADD VALUE 'penyesuaian_opname';

-- CreateTable
CREATE TABLE "catering_orders" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "user_id" INTEGER NOT NULL,
    "kode_pesanan" TEXT NOT NULL,
    "nama_pemesan" TEXT NOT NULL,
    "no_whatsapp" TEXT,
    "nama_acara" TEXT NOT NULL,
    "tanggal_acara" DATE NOT NULL,
    "waktu_acara" TEXT,
    "lokasi_pengiriman" TEXT,
    "rincian_paket" TEXT NOT NULL,
    "jumlah_porsi" INTEGER NOT NULL DEFAULT 1,
    "total_harga" INTEGER NOT NULL,
    "uang_muka_dp" INTEGER NOT NULL DEFAULT 0,
    "status_bayar" "CateringPaymentStatus" NOT NULL DEFAULT 'BELUM_DP',
    "status_pesanan" "CateringOrderStatus" NOT NULL DEFAULT 'BARU',
    "catatan" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "catering_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "user_id" INTEGER,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" TEXT,
    "summary" TEXT NOT NULL,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "catering_orders_kode_pesanan_key" ON "catering_orders"("kode_pesanan");

-- CreateIndex
CREATE INDEX "catering_orders_store_id_tanggal_acara_idx" ON "catering_orders"("store_id", "tanggal_acara");

-- CreateIndex
CREATE INDEX "audit_logs_store_id_created_at_idx" ON "audit_logs"("store_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_store_id_entity_idx" ON "audit_logs"("store_id", "entity");

-- AddForeignKey
ALTER TABLE "catering_orders" ADD CONSTRAINT "catering_orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

