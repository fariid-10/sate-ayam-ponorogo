# Roadmap Pengembangan Customer Self-Service (Pesan di Dalam & Pesan di Luar)

> [!WARNING]
> **PENUNDAAN PENGUJIAN QRIS LIVE (MIDTRANS / XENDIT):** Pengujian integrasi API QRIS Live (Core API Midtrans / Xendit Dynamic QR) serta mekanisme fallback otomatis gateway sengaja **DITUNDA** sampai seluruh penyempurnaan UI/UX sisi Kasir POS dan Customer Self-Service dari tim selesai difinalisasi. Kolom database (`paymentProvider`, `qrisPayload`, `paymentUrl`, `paymentExpiredAt`) sudah disiapkan, dan selama masa tunggu pelanggan menggunakan alur QRIS/Tunai konfirmasi kasir yang stabil.

> [!NOTE]
> **Status Fase 3 (Sudah Selesai):**
> - Endpoint publik `GET /api/v1/orders/store-status` + banner otomatis Toko Tutup / Self-Order Nonaktif dengan fallback WhatsApp di `/cart`.
> - Mode **Dine-In (QR Meja `?mode=dine-in&meja=XX`)** & **Takeaway (WA wajib + Estimasi Waktu Ambil)**.
> - Validasi ketersediaan stok BOM (`is_available`, `max_qty`) di katalog publik `/products/public` **tanpa membocorkan `harga_modal_per_satuan`**.
> - Perbaikan alur `Tunai`: masuk `MENUNGGU_BAYAR` agar kasir mengonfirmasi dulu sebelum `Sale` & potong stok BOM.
> - `PromoSlider` terhubung ke CRUD Admin (`/promos` ↔ `GET /api/v1/promos/public`).
> - `/payment`: **Stepper Status Pesanan Live (4 Tahap)**, rincian item, lokasi meja/jam ambil, dan simpan nomor antrean aktif di `sessionStorage`.

Dokumen ini merancang alur **Customer Self-Service** (`/cart` & `/payment`) agar sinkron 100% dengan **Admin** (stok BOM, status buka/tutup toko, pengaturan Midtrans/Xendit) dan **Kasir POS** (rincian produk yang dibeli pelanggan selalu masuk jelas ke antrean `/orders`).

---

## 1. Dua Skenario Utama Self-Service

```mermaid
flowchart TB
    CUST["Pelanggan Akses /cart<br/>(atau Scan QR Meja / Link dari WA)"]
    GATE{"Cek Pengaturan Admin<br/>isStoreOpen & enableSelfOrder"}

    CUST --> GATE
    GATE -->|"Tutup / Nonaktif"| CLOSED["Tampilkan Banner Tutup<br/>+ Fallback Chat WhatsApp"]
    GATE -->|"Buka"| MODE{"Pilih Mode Pesanan"}

    MODE -->|"Pesan di Dalam (Dine-In)"| DINE["Isi Nama + Nomor Meja<br/>(Otomatis dari ?meja=XX)"]
    MODE -->|"Pesan di Luar (Takeaway / Pick-up)"| TAKE["Isi Nama + No. WA + Estimasi Jam Ambil"]

    DINE & TAKE --> CART["Pilih Menu dari Katalog Produk Aktif<br/>(Tersinkronisasi dengan Stok BOM)"]
    CART --> CHECKOUT["POST /api/v1/orders/checkout<br/>(Simpan CustomerOrder + CustomerOrderItem)"]

    CHECKOUT -->|"Tunai"| CASH["Arahkan ke Kasir dengan No. Antrean<br/>Masuk /orders Kasir (Belum Bayar)"]
    CHECKOUT -->|"QRIS (Fase 3 Live)"| QRIS["/payment: QR Dinamis Midtrans/Xendit<br/>Poll Status + Webhook Otomatis"]

    CASH & QRIS --> POS["Antrean Kasir POS (/orders)<br/>Menampilkan Daftar Produk Lengkap + Qty + Catatan"]
```

---

## 2. Kondisi Saat Ini (Yang Sudah Jalan)

- **Endpoint Publik Aktif:**
  - `GET /api/v1/products/public` — mengambil produk aktif (`isActive = true`) dari database.
  - `POST /api/v1/orders/checkout` — sudah memvalidasi `StoreSetting.isStoreOpen` & `enableSelfOrder` (`403` jika tutup/nonaktif), membatasi rate limit (`10 req / 10 menit`), membatasi maksimal 30 baris menu & qty 200 per item, dan mem-broadcast `NEW_ORDER` real-time ke Kasir POS.
  - `GET /api/v1/orders/track/:nomorAntrean` — sudah menyembunyikan `noWhatsapp` pelanggan (anti-scraping PII).
  - `GET /api/v1/payments/status/:nomorAntrean` — polling status lunas & status dapur.
- **Keamanan Pembayaran:** Tombol simulasi bayar publik di `/payment` sudah dihapus. Konfirmasi manual hanya bisa dilakukan oleh Admin/Kasir terautentikasi, dan webhook Midtrans/Xendit backend sudah siap dengan enkripsi AES-256-GCM + validasi nominal.

---

## 3. Rencana Pengembangan Detail

### A. Status Buka/Tutup Toko Real-Time di Halaman `/cart`
- Tambah endpoint publik ringan `GET /api/v1/orders/store-status` yang hanya mengembalikan:
  ```json
  {
    "isStoreOpen": true,
    "enableSelfOrder": true,
    "paymentProvider": "midtrans"
  }
  ```
  *(Tanpa pernah membocorkan kredensial/secret apa pun.)*
- Jika `isStoreOpen === false` atau `enableSelfOrder === false`, halaman `/cart` langsung menampilkan info jam buka & tombol fallback **Pesan via WhatsApp**, tanpa memaksa pelanggan mengisi keranjang dulu lalu ditolak saat checkout.

### B. Alur "Pesan di Dalam (Dine-In)" vs "Pesan di Luar (Takeaway / Pick-up)"
1. **Pesan di Dalam (Dine-In):**
   - Mendukung **QR Meja** (mis. `/cart?mode=dine-in&meja=04`) yang otomatis memilih tab *Dine-In* dan mengisi nomor meja.
   - Input wajib minimal: `Nama Pemesan` & `Nomor Meja` (opsional `No. WhatsApp` bila ingin nota/panggilan).
   - Pilihan bayar: **QRIS** (bayar langsung dari meja) atau **Tunai di Kasir** (tunjukkan nomor antrean).
2. **Pesan di Luar (Takeaway / Pick-up):**
   - Input wajib: `Nama Pemesan`, `No. WhatsApp` (dibutuhkan kasir/admin untuk konfirmasi bila pesanan siap atau ada kendala), dan pilihan **Estimasi Waktu Ambil** (`Secepatnya`, atau jam tertentu).
   - Tetap tersedia tombol fallback **Kirim Pesanan via WhatsApp** jika pelanggan lebih nyaman memesan lewat chat (menggunakan nomor WA yang diatur di `/cms`).
3. **Skema Tambahan Ringan (`backend/prisma/schema.prisma`):**
   - Tambah field opsional pada `CustomerOrder`:
     - `nomorMeja String? @map("nomor_meja")`
     - `waktuAmbil String? @map("waktu_ambil")`
     - `paymentUrl String? @map("payment_url")` *(untuk Snap/Invoice link Midtrans/Xendit)*
     - `qrisPayload String? @db.Text @map("qris_payload")` *(untuk QR string dinamis)*
     - `paymentExpiredAt DateTime? @map("payment_expired_at")`

### C. Sinkronisasi List Produk yang Dibeli ke Kasir POS
Setiap pesanan yang dikirim pelanggan **wajib** menyimpan rincian terstruktur di `customer_order_items` (`productId`, `qty`, `hargaSatuan`, `subtotal`):
- Di `/cart`: hanya tampilkan produk `isActive = true`; hitung estimasi **sisa porsi maksimal** dari stok bahan resep BOM (backend mengembalikan `isAvailable` & `maxQty` opsional agar pelanggan tidak memesan menu yang bahannya habis).
- Di **Kasir POS (`/orders`)**: selalu tampilkan daftar lengkap produk yang dibeli, qty, catatan bumbu/pedas, nomor meja (Dine-In) atau jam ambil (Takeaway), serta status bayar sehingga kasir dan dapur tidak pernah salah menyiapkan.
- Di **Admin (`/online-orders` & `/customers`)**: histori pesanan & nomor WA otomatis teragregasi ke direktori pelanggan repeat order.

### D. Integrasi QRIS Live Midtrans / Xendit di `/payment` (Fase 3)
Memanfaatkan kredensial terenkripsi yang sudah bisa diatur Admin di `/settings`:
1. Saat `POST /api/v1/orders/checkout` dengan metode `QRIS` dan `paymentProvider !== "manual_qris"`:
   - **Midtrans:** backend mendekripsi `midtransServerKey`, memanggil API **Core API QRIS** (`sandbox` / `production` sesuai `paymentEnvironment`) dengan `order_id = nomorAntrean` dan `gross_amount = totalBayar`, lalu menyimpan `qrisPayload` / `paymentUrl` dan `paymentExpiredAt`.
   - **Xendit:** backend mendekripsi `xenditSecretKey`, memanggil API **Xendit QR Codes / Invoices** dengan `external_id = nomorAntrean` dan `amount = totalBayar`, lalu menyimpan `qrisPayload` / `paymentUrl` dan `paymentExpiredAt`.
   - **Mode Manual (`manual_qris`):** menampilkan instruksi pembayaran di kasir / konfirmasi manual Admin atau Kasir.
2. Halaman `/payment?order=ANT-...`:
   - Merender QR code asli dari `qrisPayload` (atau tombol buka `paymentUrl`) + hitung mundur kedaluwarsa (`paymentExpiredAt`).
   - Melakukan polling `GET /api/v1/payments/status/:nomorAntrean` tiap beberapa detik.
   - Begitu **Webhook Midtrans / Xendit** masuk (dengan verifikasi signature/token + anti-tampering nominal), status otomatis berubah menjadi **Lunas**, invoice `Sale` dibuat otomatis, stok BOM terpotong, dan kartu pesanan langsung naik ke antrean **Sedang Dibakar** di Kasir POS.
3. **Catatan Pembayaran Kadaluarsa:** Tambahkan tombol *"Buat Pesanan Ulang"* bila QRIS melewati batas waktu `paymentExpiredAt`.

### E. Pengalaman Pelanggan Tambahan (Opsional)
- **Stepper Status Pesanan Live** di `/payment`: `Menunggu Bayar` → `Sedang Dibakar` → `Siap Diambil` → `Selesai`.
- **Simpan Nomor Antrean Terakhir** di `sessionStorage` agar pelanggan yang tidak sengaja menutup tab browser bisa langsung melihat status pesanannya lagi.
- **Manajemen Promo (`PromoSlider`):** Dikelola Admin di Fase 3 bila fitur diskon/voucher diaktifkan.

---

## 4. Urutan Pengerjaan yang Disarankan
1. Endpoint `GET /api/v1/orders/store-status` & banner status buka/tutup di `/cart`.
2. Dukungan `nomorMeja` (QR Meja `?mode=dine-in&meja=XX`), `waktuAmbil`, & validasi ketersediaan stok BOM di `/cart`.
3. Stepper pelacakan status dapur live + simpan nomor antrean terakhir di `/payment`.
4. **Fase 3:** Integrasi live API QRIS Midtrans & Xendit memakai kredensial terenkripsi dari `store_settings`.
