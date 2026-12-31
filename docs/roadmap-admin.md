# Daftar Fitur & Arsitektur Role Admin (Selesai Fase 1 + Hardening + Fase 2)

Dokumen ini merangkum seluruh fitur **Role Admin** yang telah selesai dibangun, lapisan keamanan yang melindungi panel, serta backlog lanjutan untuk **Fase 3**.

---

## 1. Status & Prinsip Arsitektur

- **Model Produk:** Dedicated Instance per UMKM (**Non-SaaS** — 1 domain + 1 database PostgreSQL + 1 volume `/uploads` terpisah + skema maintenance). Route `/saas` dan `/register` publik sudah dihapus.
- **Tema UI:** **Clean Light Professional** (latar `#F8FAFC`, sidebar/topbar/kartu putih bersih, batas `neutral-200`, aksen charcoal `neutral-900`, badge semantik halus).
- **Akses Login:** Manual melalui `/login` (tidak dipasang tautan di Header/Footer publik).
- **Stok & Lokasi:** 1 dapur/inventori terpusat (tidak dipecah per titik jual Pacet/Mojosari).
- **Custom Landing Page (`/cms`):** Tetap utuh sepenuhnya untuk memudahkan kustomisasi teks, gambar, artikel, nomor WhatsApp, dan peta lokasi pada landing page publik (`LandingEditorForm.tsx` tidak diubah atau dihapus).

---

## 2. Peta Lengkap Fitur & Rute Role Admin

| Grup Sidebar | Rute | Fitur Utama | Status |
| --- | --- | --- | --- |
| **Ringkasan** | `/dashboard` | Strip *Operasional Hari Ini* (omzet, transaksi, item terjual, pesanan online aktif, status shift kasir), 4 KPI bulanan (MoM), grafik `Pemasukan vs Pengeluaran`, tren Mingguan/Bulanan/Tahunan + Auto-Insight, *Proporsi Metode Pembayaran*, *Menu Terlaris Bulan Ini*, snapshot stok, dan 6 transaksi terakhir. | Selesai |
| **Ringkasan** | `/reports` | Ringkasan Laba Rugi (Omzet, Estimasi HPP BOM, Laba Kotor + Margin %, Pengeluaran Kas, Laba Bersih + Margin %), preset tanggal (`Hari Ini`, `7 Hari`, `Bulan Ini`, `Tahun Ini`), breakdown metode bayar & kategori pengeluaran, top 8 performa produk, **Export 4 jenis CSV** (`Laba Rugi`, `Penjualan`, `Pengeluaran`, `Mutasi Stok`), dan **Cetak / PDF**. | Selesai |
| **Operasional** | `/online-orders` | Monitor pesanan Self-Order pelanggan (`MENUNGGU_BAYAR`, `DIPROSES`, `SIAP_DIAMBIL`, `SELESAI`, `DIBATALKAN`), tombol chat WA pelanggan, indikator sinkronisasi `Sale #...`, serta aksi transisi status otomatis memotong stok BOM secara atomik & idempoten. | Selesai |
| **Operasional** | `/customers` | **2 Tab:** (1) **Catering & Pre-Order** — 4 KPI (*Acara Mendatang*, *Total Nilai*, *DP Masuk*, *Sisa Piutang*), CRUD jadwal acara (Besek/Box Rapat/Live-Grill), kalkulasi live sisa bayar, link WA, proteksi hapus (hanya `BARU`/`DIBATALKAN`); (2) **Riwayat Pelanggan** — direktori repeat order dari Self-Order & Catering lengkap dengan tombol **Chat WA**. *(Pencatatan penjualan final / struk dilakukan di Kasir POS.)* | Selesai |
| **Operasional** | `/shifts` | Banner shift kasir berjalan, riwayat shift per rentang tanggal, perhitungan `Kas Seharusnya` (`modalAwal + cashSales`) vs `Kas Fisik`, dan badge **Selisih Kas** (`Pas`, `Lebih`, `Kurang`). | Selesai |
| **Inventori & Menu** | `/inventory` | CRUD bahan baku/tusukan/bumbu/kemasan, badge jumlah stok kritis di sidebar, modal input *Produksi Dapur* / *Stok Masuk* / *Rusak-Basi*, serta opsi **"Catat sekaligus sebagai Pengeluaran Bahan Baku"** saat *Stok Masuk*. | Selesai |
| **Inventori & Menu** | `/opname` | Form **Stock Opname Periodik** massal: input stok fisik aktual vs stok sistem, hitung live jumlah item berselisih & estimasi nilai selisih (Rp), tombol *Isi Sama Seperti Sistem*, transaksi atomik `SELECT ... FOR UPDATE` ke mutasi khusus `penyesuaian_opname`, plus tabel riwayat opname terbaru. | Selesai |
| **Inventori & Menu** | `/stock-logs` | Kartu stok & riwayat mutasi lengkap (`masuk`, `produksi_dapur`, `keluar_penjualan`, `rusak_basi`, `penyesuaian_opname` dengan tanda `+`/`-` akurat), filter item/jenis/tanggal, dan **Export CSV**. | Selesai |
| **Inventori & Menu** | `/products` | CRUD menu jual & resep **Bill of Materials (BOM)**, kalkulasi HPP & margin otomatis, peringatan **Margin Negatif / Tipis (`< 20%`)**, serta **toggle cepat Aktif / Nonaktif** langsung dari tabel. | Selesai |
| **Keuangan** | `/sales` | Riwayat invoice penjualan permanen (*append-only*), detail invoice (`/sales/[id]`), form input transaksi manual/backdate (`/sales/create`) dengan validasi kecukupan stok BOM real-time, dan **Export CSV**. | Selesai |
| **Keuangan** | `/expenses` | CRUD pengeluaran bahan baku & operasional, ringkasan filter, dan **Export CSV**. | Selesai |
| **Website & Pengaturan** | `/cms` | Pusat kustomisasi landing page publik: WhatsApp tujuan & pesan default, Hero, Intro, Lokasi & Google Maps Auto-Embed, CRUD Artikel (`Draft`/`Terbit`), Tentang Kami, Keunggulan, Menu Showcase, & unggah gambar (`/uploads`). | Utuh |
| **Website & Pengaturan** | `/settings` | **2 Tab:** (1) **Pembayaran & Operasional** — toggle *Toko Buka* & *Self-Order*, pilihan provider **Midtrans / Xendit / Manual**, `Sandbox`/`Production`, penyimpanan kredensial **terenkripsi AES-256-GCM** (ditampilkan masked), copy Webhook URL, & tombol **Uji Konfigurasi**; (2) **Akun Admin & Kasir** — tambah akun, edit nama/email/role, reset password, nonaktifkan/aktifkan akun (`isActive`), dan hapus aman (ditolak jika punya histori transaksi). | Selesai |
| **Website & Pengaturan** | `/audit-logs` | Audit trail read-only untuk memantau setiap perubahan sensitif (akun, pengaturan, stock opname, produk, pengeluaran, catering): waktu, pelaku, badge modul, aksi, ringkasan perubahan, IP address, filter & paginasi. | Selesai |
| **Profil & Pintasan** | `/profile`, `/terminal` | Edit profil/password akun aktif (otomatis mencabut sesi di perangkat lain saat ganti password), tautan **Lihat Website Publik** (`/`), dan **Buka Terminal POS** (`/terminal`). | Selesai |

---

## 3. Lapisan Keamanan yang Aktif

1. **Revokasi Sesi Instan (`tokenVersion`):** Logout, ganti password, reset password, ubah role, atau nonaktifkan akun langsung mematikan semua token lama (`401`).
2. **Enkripsi AES-256-GCM At-Rest:** Kredensial Midtrans & Xendit di `store_settings` dienkripsi sebelum masuk PostgreSQL.
3. **Anti Brute-Force & Rate Limiter:** Lockout login 15 menit setelah 5 gagal per IP+email (20 per IP), serta rate limit di API umum, checkout, tracking, polling, webhook, dan forgot-password.
4. **Anti-XSS Cookie-Only:** Autentikasi 100% via `httpOnly; SameSite=Lax` cookie same-origin (`/api/v1`) dengan `COOKIE_SECURE=true` saat HTTPS produksi.
5. **Edge JWT & Role Gate (`proxy.ts`):** Memverifikasi struktur JWT, `exp`, signature HS256 (bila `JWT_SECRET` diset di frontend), serta memblokir role `kasir` dari semua rute Admin.
6. **Hardening Pembayaran & Server:** `POST /api/v1/payments/confirm/:nomorAntrean` terkunci khusus Admin/Kasir; webhook Midtrans & Xendit memvalidasi signature + kecocokan nominal `totalBayar`; security headers, CORS allowlist ketat, limit body JSON `1mb` (`10mb` khusus upload gambar), dan healthcheck DB real (`SELECT 1`) di `/api/v1/health`.

---

## 4. Paket Deploy & Maintenance per-UMKM

- `docker-compose.yml` (lokal/staging dengan volume `uploads_data:/app/uploads` persisten).
- `deploy/docker-compose.client.yml` (stack terisolasi per UMKM: `postgres`, `backend`, `frontend`).
- `deploy/.env.client.example` (template environment & secret unik per klien).
- `deploy/backup-client.sh` (backup harian `pg_dump` + arsip `uploads/` retensi 14 hari).
- `docs/deployment-per-umkm.md` (SOP onboarding < 15 menit & update Core Repo).

---

## 5. Status Fase 3 & Backlog Lanjutan

> [!WARNING]
> **PENUNDAAN PENGUJIAN QRIS LIVE (MIDTRANS / XENDIT):** Pengujian & aktivasi QRIS Live serta fallback otomatis gateway sengaja **DITUNDA** sampai seluruh penyempurnaan UI/UX sisi Kasir POS dan Customer Self-Service dari tim selesai difinalisasi.

- **Selesai di Fase 3:**
  1. **CRUD Promo & Banner (`/promos`)** terhubung langsung ke `PromoSlider` di `/cart` lengkap dengan jadwal tayang, urutan, pratinjau live, dan audit log (`promo`).
  2. **Sinkronisasi Opsional Menu Aktif → `/cms`** (tombol non-destruktif *"Tarik dari Menu Aktif"* di tab Menu Showcase).
  3. **Export PDF Laporan Keuangan Formal A4** (`/reports`) berbasis tabel akuntansi lengkap + pratinjau terisolasi.
  4. **Pelunasan Catering di Kasir POS** (`Sale.cateringOrderId` idempoten tanpa potong stok BOM harian) & tampilan metadata aman di `/sales/[id]`.
  5. **Arsip Dokumentasi Lama** (`PROJECT_OVERVIEW.md` & `.pdf` → `docs/legacy/`).
- **Menunggu UI/UX Tim Kasir & Customer Selesai:**
  1. **Aktivasi & Pengujian QRIS Live Midtrans / Xendit End-to-End** memakai kredensial terenkripsi di `/settings` + fallback otomatis ke `manual_qris`.
