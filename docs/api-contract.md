# Kontrak API — UMKM POS Ecosystem (Sate Ayam Ponorogo Mas Yudi)

Dokumen ini menjadi kesepakatan antarmuka REST API (`/api/v1`) dan struktur JSON antara **Orang 1 (Customer Self-Order & Landing Page)**, **Orang 2 (Kasir POS & Real-time Queue)**, dan **Orang 3 (Admin Dashboard, Inventori BOM, Kontrol Website & Analitik)**.

---

## Konvensi Umum

- **Base URL Lokal (via Next.js Rewrite Proxy):** `/api/v1` (diteruskan otomatis ke `http://localhost:4000/api/v1`)
- **Multi-Tenant Header:** `x-store-id: sate-mas-yudi` (dikirim otomatis oleh `frontend/src/services/apiClient.ts`)
- **Autentikasi:** Cookie `httpOnly` `sate_auth_token` **atau** header `Authorization: Bearer <token>`
- **Format Error Validasi (`422 Unprocessable Entity`):**
  ```json
  {
    "message": "Terdapat kesalahan pada input.",
    "errors": {
      "nama_field": ["Pesan kesalahan spesifik dalam Bahasa Indonesia."]
    }
  }
  ```

---

## 1. Modul Autentikasi, Pengguna & Profil (`/api/v1/auth` & `/api/v1/profile`)

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | Publik | Login tunggal Admin & Kasir (`email`, `password`, `remember`) |
| `POST` | `/auth/register` | Publik | Registrasi akun kasir baru |
| `POST` | `/auth/forgot-password` | Publik | Permintaan instruksi reset password |
| `POST` | `/auth/logout` | Semua | Hapus sesi cookie `sate_auth_token` |
| `GET` | `/auth/me` | Login | Ambil profil aktif + `lowStockBadgeCount` untuk badge sidebar |
| `GET` | `/auth/users` | Admin | Daftar seluruh akun Admin & Kasir toko |
| `POST` | `/auth/users` | Admin | Tambah akun baru (`name`, `email`, `password`, `role`: `admin` \| `kasir`) |
| `DELETE` | `/auth/users/:id` | Admin | Hapus akun pengguna lain (menolak penghapusan akun sendiri yang sedang login) |
| `PATCH` | `/profile` | Login | Perbarui `name` & `email` pengguna |
| `PUT` | `/profile/password` | Login | Ubah password (`current_password`, `password`, `password_confirmation`) |

---

## 2. Wilayah Orang 1 & 3 — Kontrol Website (CMS), Artikel & Katalog Publik

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/landing-cms` | Publik | Ambil konten website lengkap (toko, logo, foto hero, teks CTA, WhatsApp nomor/display/pesan default & reservasi, footer jam buka, lokasi & Google Maps embed/link, tentang kami, keunggulan, menu showcase & foto menu) |
| `PUT` | `/landing-cms` | Admin | Simpan pembaruan konten website & normalisasi nomor WhatsApp (`62...`) |
| `POST` | `/landing-cms/upload-image` | Admin | Unggah gambar langsung dari komputer/HP (validasi base64 JPG/PNG/WebP/GIF maks 5 MB -> menghasilkan URL `/uploads/...`) |
| `GET` | `/landing-cms/articles/public` | Publik | Daftar artikel berstatus `PUBLISHED` untuk landing page (`/`) |
| `GET` | `/landing-cms/articles/public/:slug` | Publik | Detail artikel publik berdasarkan `slug` untuk halaman `/artikel/[slug]` |
| `GET` | `/landing-cms/articles` | Admin | Daftar seluruh artikel (`DRAFT` dan `PUBLISHED`) beserta filter pencarian/status |
| `POST` | `/landing-cms/articles` | Admin | Buat artikel baru (`title`, `slug` opsional otomatis, `category`, `excerpt`, `content`, `coverImage`, `status`) |
| `PUT` | `/landing-cms/articles/:id` | Admin | Perbarui konten, gambar sampul, kategori, atau status terbit artikel |
| `DELETE` | `/landing-cms/articles/:id` | Admin | Hapus artikel secara permanen |
| `GET` | `/products/public` | Publik | Daftar menu aktif untuk halaman Self-Order (`/cart`) |

---

## 3. Wilayah Orang 1 & 2 — Self-Order, QRIS Auto-Payment & Kasir POS

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders/checkout` | Publik | Buat pesanan mandiri pelanggan -> menghasilkan `nomorAntrean` (`ANT-YYYYMMDD-XXX`) & memicu event SSE `NEW_ORDER` |
| `GET` | `/orders/track/:nomorAntrean` | Publik | Lacak detail pesanan pelanggan |
| `GET` | `/payments/status/:nomorAntrean` | Publik | Polling ringan (`usePaymentPoll`) status lunas QRIS & status dapur |
| `POST` | `/payments/webhook` | Webhook | Endpoint callback Midtrans/Xendit (validasi SHA-512 `signature_key`) -> otomatis potong stok BOM & buat invoice penjualan |
| `POST` | `/payments/confirm/:nomorAntrean` | Demo/Kasir | Konfirmasi lunas QRIS & potong stok otomatis |
| `GET` | `/orders/stream` | Kasir/Admin | Server-Sent Events (`EventSource`) notifikasi pesanan real-time (`useRealtimePos`) |
| `GET` | `/orders` | Kasir/Admin | Daftar antrean pesanan (`MENUNGGU_BAYAR`, `DIPROSES`, `SIAP_DIAMBIL`) |
| `PATCH` | `/orders/:id/status` | Kasir/Admin | Ubah tahap pesanan (transisi ke `DIPROSES` otomatis memotong stok bahan resep secara atomik) |
| `GET` | `/orders/shifts/current` | Kasir/Admin | Status shift kasir aktif + rekap kas tunai & non-tunai hari ini |
| `POST` | `/orders/shifts/open` | Kasir/Admin | Buka shift kasir (`modal_awal`, `catatan_shift`) |
| `POST` | `/orders/shifts/:id/close` | Kasir/Admin | Tutup shift kasir (`kas_akhir_fisik`, `catatan_shift`) |

---

## 4. Wilayah Orang 3 — Dashboard Analitik, Inventori BOM, Penjualan & Pengeluaran

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/dashboard?year=2026` | Admin | KPI bulanan (MoM), data grafik Pemasukan vs Pengeluaran, tren Mingguan/Bulanan/Tahunan, Auto-Insight, snapshot stok & 6 penjualan terbaru |
| `GET` | `/inventory` | Admin | Daftar item stok bahan & tusukan (`search`, `kategori`, `status=low`, `page`) + 4 metrik ringkasan |
| `GET` | `/inventory/all` | Admin | Seluruh daftar bahan untuk dropdown resep BOM |
| `POST` | `/inventory` | Admin | Tambah item stok baru + catat log stok awal |
| `PUT` | `/inventory/:id` | Admin | Edit spesifikasi item & catat selisih koreksi otomatis ke `stock_logs` |
| `DELETE` | `/inventory/:id` | Admin | Hapus item stok (ditolak `422` bila masih dipakai di resep produk) |
| `POST` | `/inventory/:id/adjust-stock` | Admin | Input mutasi `produksi_dapur`, `masuk`, atau `rusak_basi` (validasi stok cukup dengan row-locking) |
| `GET` | `/inventory/logs` | Admin | Kartu stok & audit trail mutasi (`inventory_item_id`, `jenis_mutasi`, `dari`, `sampai`, `page`) |
| `GET` | `/products` | Admin | Daftar produk beserta resep BOM, HPP, dan margin |
| `POST` | `/products` | Admin | Buat produk baru + daftar `compositions` (`inventory_item_id`, `jumlah_pakai`) |
| `PUT` | `/products/:id` | Admin | Perbarui produk & sinkronisasi ulang seluruh baris resep BOM |
| `DELETE` | `/products/:id` | Admin | Hapus produk (ditolak `422` bila sudah memiliki riwayat transaksi penjualan) |
| `GET` | `/sales` | Kasir/Admin | Riwayat penjualan bersifat **permanen / append-only** (`search`, `metode_pembayaran`, `dari`, `sampai`) |
| `POST` | `/sales` | Kasir/Admin | Catat transaksi penjualan baru, validasi kecukupan stok BOM dengan `SELECT ... FOR UPDATE`, potong stok otomatis, dan tulis `stock_logs` |
| `GET` | `/sales/:id` | Kasir/Admin | Detail rincian invoice penjualan |
| `GET` | `/expenses` | Admin | Daftar pengeluaran operasional & bahan baku |
| `POST` | `/expenses` | Admin | Catat pengeluaran baru |
| `PUT` | `/expenses/:id` | Admin | Perbarui catatan pengeluaran |
| `DELETE` | `/expenses/:id` | Admin | Hapus catatan pengeluaran |
| `GET` | `/reports/export?type=sales` | Admin | Unduh laporan transaksi format CSV/Excel |
