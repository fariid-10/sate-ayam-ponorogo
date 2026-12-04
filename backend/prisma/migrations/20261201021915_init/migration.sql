-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('admin', 'kasir');

-- CreateEnum
CREATE TYPE "InventoryCategory" AS ENUM ('tusukan', 'bumbu', 'kemasan');

-- CreateEnum
CREATE TYPE "InventoryUnit" AS ENUM ('tusuk', 'kg', 'pcs');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('Tunai', 'QRIS', 'Transfer');

-- CreateEnum
CREATE TYPE "StockMutationType" AS ENUM ('masuk', 'keluar_penjualan', 'produksi_dapur', 'rusak_basi');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('MENUNGGU_BAYAR', 'DIPROSES', 'SIAP_DIAMBIL', 'SELESAI', 'DIBATALKAN');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_verified_at" TIMESTAMP(3),
    "password" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'admin',
    "remember_token" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_items" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "kode_item" TEXT NOT NULL,
    "nama_item" TEXT NOT NULL,
    "kategori" "InventoryCategory" NOT NULL,
    "satuan" "InventoryUnit" NOT NULL,
    "stok_tersedia" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "batas_minimum" DECIMAL(12,4) NOT NULL DEFAULT 0,
    "harga_modal_per_satuan" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inventory_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "nama_produk" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "harga_jual" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "deskripsi" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_compositions" (
    "id" SERIAL NOT NULL,
    "product_id" INTEGER NOT NULL,
    "inventory_item_id" INTEGER NOT NULL,
    "jumlah_pakai" DECIMAL(10,4) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_compositions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "user_id" INTEGER NOT NULL,
    "nomor_invoice" TEXT NOT NULL,
    "tanggal_transaksi" DATE NOT NULL,
    "total_pemasukan" INTEGER NOT NULL,
    "metode_pembayaran" "PaymentMethod" NOT NULL,
    "catatan" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sale_items" (
    "id" SERIAL NOT NULL,
    "sale_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "qty_terjual" INTEGER NOT NULL,
    "harga_satuan" INTEGER NOT NULL,
    "subtotal" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sale_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "user_id" INTEGER NOT NULL,
    "nama_pengeluaran" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "nominal" INTEGER NOT NULL,
    "tanggal_pengeluaran" DATE NOT NULL,
    "keterangan" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_logs" (
    "id" SERIAL NOT NULL,
    "inventory_item_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "jenis_mutasi" "StockMutationType" NOT NULL,
    "jumlah" DECIMAL(12,4) NOT NULL,
    "keterangan" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stock_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_orders" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "nomor_antrean" TEXT NOT NULL,
    "nama_pelanggan" TEXT NOT NULL,
    "no_whatsapp" TEXT,
    "tipe_pesanan" TEXT NOT NULL DEFAULT 'Dine-in',
    "metode_pembayaran" "PaymentMethod" NOT NULL DEFAULT 'QRIS',
    "status_pesanan" "OrderStatus" NOT NULL DEFAULT 'MENUNGGU_BAYAR',
    "status_bayar" BOOLEAN NOT NULL DEFAULT false,
    "qris_reference" TEXT,
    "total_bayar" INTEGER NOT NULL,
    "catatan" TEXT,
    "sale_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_order_items" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "qty" INTEGER NOT NULL,
    "harga_satuan" INTEGER NOT NULL,
    "subtotal" INTEGER NOT NULL,

    CONSTRAINT "customer_order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cashier_shifts" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "user_id" INTEGER NOT NULL,
    "waktu_buka" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "waktu_tutup" TIMESTAMP(3),
    "modal_awal" INTEGER NOT NULL DEFAULT 0,
    "kas_akhir_fisik" INTEGER,
    "catatan_shift" TEXT,

    CONSTRAINT "cashier_shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "landing_contents" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "hero_tagline" TEXT NOT NULL DEFAULT 'Cita Rasa Autentik Jawa Timur',
    "hero_title" TEXT NOT NULL DEFAULT 'Sate Ayam Ponorogo Mas Yudi',
    "hero_desc" TEXT NOT NULL,
    "whatsapp_no" TEXT NOT NULL DEFAULT '6285850125627',
    "alamat_rumah" TEXT NOT NULL,
    "alamat_lapak" TEXT NOT NULL,
    "maps_pacet" TEXT NOT NULL DEFAULT 'https://maps.app.goo.gl/qQEKK8RTYV8iDsER6',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "landing_contents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_store_id_idx" ON "users"("store_id");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_items_kode_item_key" ON "inventory_items"("kode_item");

-- CreateIndex
CREATE INDEX "inventory_items_store_id_idx" ON "inventory_items"("store_id");

-- CreateIndex
CREATE INDEX "products_store_id_idx" ON "products"("store_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_compositions_product_id_inventory_item_id_key" ON "product_compositions"("product_id", "inventory_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_nomor_invoice_key" ON "sales"("nomor_invoice");

-- CreateIndex
CREATE INDEX "sales_tanggal_transaksi_idx" ON "sales"("tanggal_transaksi");

-- CreateIndex
CREATE INDEX "sales_store_id_idx" ON "sales"("store_id");

-- CreateIndex
CREATE INDEX "expenses_tanggal_pengeluaran_idx" ON "expenses"("tanggal_pengeluaran");

-- CreateIndex
CREATE INDEX "expenses_store_id_idx" ON "expenses"("store_id");

-- CreateIndex
CREATE UNIQUE INDEX "customer_orders_nomor_antrean_key" ON "customer_orders"("nomor_antrean");

-- CreateIndex
CREATE INDEX "customer_orders_store_id_status_pesanan_idx" ON "customer_orders"("store_id", "status_pesanan");

-- CreateIndex
CREATE INDEX "cashier_shifts_store_id_idx" ON "cashier_shifts"("store_id");

-- CreateIndex
CREATE UNIQUE INDEX "landing_contents_store_id_key" ON "landing_contents"("store_id");

-- AddForeignKey
ALTER TABLE "product_compositions" ADD CONSTRAINT "product_compositions_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_compositions" ADD CONSTRAINT "product_compositions_inventory_item_id_fkey" FOREIGN KEY ("inventory_item_id") REFERENCES "inventory_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_logs" ADD CONSTRAINT "stock_logs_inventory_item_id_fkey" FOREIGN KEY ("inventory_item_id") REFERENCES "inventory_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_logs" ADD CONSTRAINT "stock_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_order_items" ADD CONSTRAINT "customer_order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "customer_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_order_items" ADD CONSTRAINT "customer_order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cashier_shifts" ADD CONSTRAINT "cashier_shifts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
