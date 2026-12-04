# Panduan Handoff & Menjalankan Proyek — Sate Ayam Ponorogo Mas Yudi

Dokumen ini disusun sebagai panduan serah-terima teknis agar anggota tim lain dapat langsung menyalakan, mengembangkan, dan memelihara aplikasi **Sate Ayam Ponorogo Mas Yudi** tanpa perlu menebak konfigurasi database, port, maupun struktur kode.

---

## 1. Ringkasan Arsitektur Monorepo

Seluruh proyek dibangun dalam satu bahasa (**TypeScript**) dengan pembagian dua aplikasi utama:

| Folder | Teknologi | Fungsi | Port Default |
| :--- | :--- | :--- | :--- |
| `frontend/` | Next.js 16 (App Router), React 19, Tailwind CSS v4, Chart.js 4 | Website Pelanggan, Self-Order QRIS, Terminal Kasir POS, & Panel Admin (Monokrom) | `3000` |
| `backend/` | Node.js, Express 4, Zod, Prisma ORM, JWT + Cookie, SSE | REST API (`/api/v1`), Autentikasi, Logika BOM Stok, CMS Website, & Artikel | `4000` |
| `docker-compose.yml` | PostgreSQL 16 Alpine | Database PostgreSQL terisolasi di port host **`5433`** | `5433` (host) -> `5432` (container) |

> Catatan penting: Port host database sengaja diatur ke **`5433`** (`5433:5432` di `docker-compose.yml`) agar tidak bentrok dengan instalasi PostgreSQL lokal Windows yang umumnya memakai port `5432`.

---

## 2. Prasyarat Sistem

Pastikan perangkat pengembang sudah memasang:

1. **Node.js** versi `20.x` atau lebih baru (`npm` ikut terpasang).
2. **Docker Desktop** (direkomendasikan agar database PostgreSQL langsung siap pakai di port `5433`) **atau** PostgreSQL `15+` lokal.
3. **Git** untuk manajemen branch antar tim.

---

## 3. Cara Menjalankan di Komputer Lokal (Direkomendasikan)

Jalankan perintah berikut dari folder root `sate-ayam-ponorogo`:

### Langkah 1 — Salin File Konfigurasi Environment

Windows PowerShell:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env.local
```

macOS / Linux / Git Bash:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Pastikan isi `backend/.env` menggunakan port `5433`:

```env
DATABASE_URL="postgresql://postgres:password123@localhost:5433/db_sate_mas_yudi?schema=public"
```

Pastikan isi `frontend/.env.local` mengarah ke backend lokal:

```env
NEXT_PUBLIC_API_URL=/api/v1
BACKEND_INTERNAL_URL=http://localhost:4000
NEXT_PUBLIC_STORE_NAME="Sate Ayam Ponorogo Mas Yudi"
NEXT_PUBLIC_STORE_ID="sate-mas-yudi"
```

### Langkah 2 — Nyalakan Database PostgreSQL

```bash
docker compose up -d postgres
```

Tunggu beberapa detik hingga container `sate_mas_yudi_db` berstatus sehat/siap menerima koneksi.

### Langkah 3 — Install Dependensi Backend & Frontend

```bash
npm --prefix backend install
npm --prefix frontend install
```

### Langkah 4 — Generate Prisma Client, Migrasi Skema, & Isi Data Awal

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

Penjelasan mode seeder di `backend/prisma/seed.ts`:

- **`npm run db:seed` (Mode Bersih Default):**
  Hanya membuat 2 akun login awal (**Admin** dan **Kasir**) serta 1 data default `landing_contents`. Seluruh tabel operasional (`inventory_items`, `products`, `sales`, `expenses`, `stock_logs`, `customer_orders`, `cashier_shifts`, `website_articles`) dibiarkan **kosong** agar pengelola dapat mengisi data asli tanpa data dummy.
- **`npm --prefix backend run prisma:seed -- --with-demo` (Opsional Mode Demo):**
  Jika tim ingin menguji grafik atau kasir dengan data contoh langsung (bahan baku, menu BOM, histori transaksi/pengeluaran, dan artikel contoh), jalankan perintah ini.

### Langkah 5 — Jalankan Backend & Frontend di 2 Terminal Terpisah

**Terminal 1 — Backend API (`http://localhost:4000`):**

```bash
npm run dev:backend
```

Tunggu hingga muncul log bahwa server Express sudah aktif di port `4000`.

**Terminal 2 — Frontend Next.js (`http://localhost:3000`):**

```bash
npm run dev:frontend
```

> Catatan: Jangan hanya menjalankan `npm run dev:frontend` tanpa `npm run dev:backend`. Halaman `/login`, `/dashboard`, `/cms`, dan API Self-Order membutuhkan backend aktif di port `4000`.

---

## 4. Opsi Alternatif: Jalankan Semua Layanan via Docker Compose

Jika ingin menyalakan PostgreSQL, Backend, dan Frontend sekaligus tanpa dua terminal:

```bash
docker compose up --build -d
```

Layanan akan aktif di:
- **Frontend Web:** `http://localhost:3000`
- **Backend API Health:** `http://localhost:4000/api/health`
- **PostgreSQL Host:** `localhost:5433`

Catatan: Jika baru pertama kali menjalankan stack Docker penuh, jalankan migrasi dan seed ke dalam database terlebih dahulu:

```bash
npm run db:migrate
npm run db:seed
```

---

## 5. Daftar Akun & Peta Halaman Utama

### Akun Default Hasil Seeder

| Peran | Email | Kata Sandi | Redirect Setelah Login |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@satemasyudi.com` | `password123` | `/dashboard` |
| **Kasir POS** | `kasir@satemasyudi.com` | `password123` | `/terminal` |

### Peta Rute Aplikasi (`http://localhost:3000`)

| Area | URL / Route | Fungsi Utama |
| :--- | :--- | :--- |
| **Pelanggan** | `/` | Landing Page utama (dinamis dari CMS + daftar artikel terbaru) |
| Pelanggan | `/artikel/[slug]` | Halaman baca artikel website beserta CTA WhatsApp |
| Pelanggan | `/cart` | Pemesanan mandiri (Self-Order) & fallback pesan via WhatsApp |
| Pelanggan | `/payment` | Halaman pembayaran & pelacakan antrean |
| **Autentikasi** | `/login`, `/register`, `/forgot-password` | Login tunggal Admin & Kasir |
| **Admin** | `/dashboard` | Ringkasan KPI, grafik Chart.js (Arus Kas, Tren Mingguan/Bulanan/Tahunan, Auto-Insight), panduan mulai cepat |
| Admin | `/cms` | **Pusat Kontrol Website** (WhatsApp, Hero, Lokasi & Google Maps, Artikel CRUD, Tentang, Keunggulan, Menu & Paket) |
| Admin | `/settings` | Pengaturan sistem, tambah akun Admin/Kasir baru, dan hapus akun |
| Admin | `/inventory`, `/inventory/create`, `/stock-logs` | Master stok bahan/tusukan/kemasan & kartu mutasi stok |
| Admin | `/products`, `/products/create` | Daftar menu jual & komposisi Bill of Materials (BOM) |
| Admin | `/sales`, `/sales/create` | Riwayat transaksi penjualan (append-only) & input penjualan |
| Admin | `/expenses`, `/expenses/create` | Catatan pengeluaran bahan baku & operasional |
| Admin | `/profile` | Ubah nama, email, dan kata sandi akun aktif |
| **Kasir POS** | `/terminal`, `/orders`, `/shift` | Terminal kasir cepat, antrean self-order real-time (SSE), buka/tutup shift kasir |

---

## 6. Panduan Singkat Fitur Kontrol Website (`/cms`) & Akun (`/settings`)

Login sebagai **Admin**, lalu buka menu **Kelola Website -> Kontrol Website (`/cms`)**:

1. **Tab Utama & WhatsApp:**
   - Atur nama toko, nomor WhatsApp tujuan (contoh `6285745201053` atau `0857...` yang dinormalisasi otomatis menjadi digit internasional), teks tombol, pesan WA order default, pesan WA reservasi, teks Hero, serta jam buka Footer.
   - Tersedia tombol **Uji Link WhatsApp** langsung untuk memastikan tautan `https://wa.me/...` mengarah ke nomor yang tepat.
2. **Tab Lokasi & Google Maps:**
   - Tambah, ubah, urutkan, atau hapus cabang lokasi (misalnya `Lapak Utama Pacet`, `Titik Mojosari`).
   - Tempel link Google Maps biasa (`https://maps.google.com/...`), lalu klik **Auto-Embed** jika belum mengisi URL iframe embed secara manual.
   - Tampilan peta pelanggan di `/` tetap mempertahankan zoom interaktif (hover zoom + tombol `+`, `-`, dan `Reset`).
3. **Tab Artikel Website:**
   - Buat, edit, unggah gambar sampul langsung dari komputer atau HP (tersimpan di `backend/uploads/` dan dilayani lewat `/uploads/...`), publikasikan (`Terbit`), simpan sebagai `Draft`, atau hapus artikel dari panel admin.
   - Artikel berstatus `Terbit` otomatis tampil di seksi artikel pada halaman `/` dan dapat dibaca di `/artikel/[slug]`.
4. **Tab Tentang & Keunggulan + Menu & Paket Website:**
   - Ubah logo usaha, foto hero beranda, foto Tentang Kami, foto sorotan menu, foto tiap varian menu, dan foto paket khusus langsung lewat unggah file dari komputer/HP, lengkap dengan keterangan fungsi tiap blok.
5. **Pengaturan Akun (`/settings`):**
   - Tambah akun **Admin** atau **Kasir** baru langsung dari form, serta hapus akun lain jika sudah tidak dipakai (akun yang sedang dipakai login dilindungi agar tidak terhapus sendiri).

---

## 7. Pembagian Wilayah Kerja Tim (3 Developer)

1. **Developer 1 (Customer & Landing Page):**
   - `frontend/src/app/(customer)/`
   - `frontend/src/components/customer/`
   - `frontend/src/lib/cmsDefaults.ts` & `cmsServer.ts`
2. **Developer 2 (Kasir POS, Self-Order & Real-time Queue):**
   - `frontend/src/app/(pos)/`
   - `frontend/src/components/pos/`
   - `frontend/src/hooks/usePaymentPoll.ts` & `useRealtimePos.ts`
   - `backend/src/modules/orders/` & `backend/src/modules/payments/`
3. **Developer 3 (Admin Dashboard, Inventori BOM, Keuangan & CMS):**
   - `frontend/src/app/(admin)/`
   - `frontend/src/components/admin/`
   - `backend/src/modules/{auth,profile,dashboard,inventory,products,sales,expenses,landing-cms,reports}/`

### Pemeriksaan Wajib Sebelum Push / Merge

```bash
npm --prefix backend run typecheck
npm --prefix backend run build
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run build
```

---

## 8. Troubleshooting Cepat

- **Error `500` saat Login atau memanggil API dari Browser:**
  Periksa apakah server Backend (`npm run dev:backend` di port `4000`) sudah berjalan. Proxy Next.js di `/api/v1/*` akan mengembalikan `500` jika backend di `http://localhost:4000` mati.
- **Error `503 Database tidak dapat dijangkau` dari Backend:**
  Periksa apakah Docker container PostgreSQL sedang aktif (`docker ps`) dan `DATABASE_URL` di `backend/.env` sudah memakai port `5433`.
- **Migrasi Prisma gagal / bentrok port `5432`:**
  Pastikan tidak ada `localhost:5432` di `backend/.env`. Seluruh koneksi dari komputer host harus menuju `localhost:5433` sesuai pemetaan port di `docker-compose.yml`.
- **Mengosongkan Ulang Database ke Kondisi Awal Bersih:**
  Jalankan reset migrasi Prisma lalu seed bersih:
  ```bash
  npx --prefix backend prisma migrate reset --force
  npm run db:seed
  ```
