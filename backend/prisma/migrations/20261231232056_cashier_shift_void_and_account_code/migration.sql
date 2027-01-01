-- CreateEnum
CREATE TYPE "VoidStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "cashier_shifts" ADD COLUMN     "closed_by_id" INTEGER,
ADD COLUMN     "closed_by_kode_akun" TEXT,
ADD COLUMN     "expected_cash" INTEGER,
ADD COLUMN     "petty_cash_total" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "user_kode_akun" TEXT,
ADD COLUMN     "variance" INTEGER;

-- AlterTable
ALTER TABLE "landing_contents" ADD COLUMN     "default_opening_cash" INTEGER NOT NULL DEFAULT 200000;

-- AlterTable
ALTER TABLE "sales" ADD COLUMN     "is_voided" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "kembalian" INTEGER,
ADD COLUMN     "nama_pelanggan" TEXT,
ADD COLUMN     "shift_id" INTEGER,
ADD COLUMN     "tipe_pesanan" TEXT NOT NULL DEFAULT 'Dine-in',
ADD COLUMN     "uang_diterima" INTEGER,
ADD COLUMN     "user_kode_akun" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "kode_akun" TEXT;

-- CreateTable
CREATE TABLE "shift_expenses" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "shift_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "user_kode_akun" TEXT,
    "kategori" TEXT NOT NULL,
    "nominal" INTEGER NOT NULL,
    "keterangan" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shift_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "void_requests" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "sale_id" INTEGER NOT NULL,
    "requested_by" INTEGER NOT NULL,
    "approved_by" INTEGER,
    "alasan" TEXT NOT NULL,
    "status" "VoidStatus" NOT NULL DEFAULT 'PENDING',
    "admin_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),

    CONSTRAINT "void_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "shift_expenses_store_id_shift_id_idx" ON "shift_expenses"("store_id", "shift_id");

-- CreateIndex
CREATE INDEX "void_requests_store_id_status_idx" ON "void_requests"("store_id", "status");

-- CreateIndex
CREATE INDEX "sales_shift_id_idx" ON "sales"("shift_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_kode_akun_key" ON "users"("kode_akun");

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "cashier_shifts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cashier_shifts" ADD CONSTRAINT "cashier_shifts_closed_by_id_fkey" FOREIGN KEY ("closed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_expenses" ADD CONSTRAINT "shift_expenses_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "cashier_shifts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shift_expenses" ADD CONSTRAINT "shift_expenses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "void_requests" ADD CONSTRAINT "void_requests_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "void_requests" ADD CONSTRAINT "void_requests_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "void_requests" ADD CONSTRAINT "void_requests_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
