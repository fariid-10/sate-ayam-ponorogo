# Roadmap Pengembangan Role Kasir POS (`/terminal`, `/orders`, `/shift`)

> [!WARNING]
> **PENUNDAAN PENGUJIAN QRIS LIVE (MIDTRANS / XENDIT):** Pengujian integrasi API QRIS Live serta mekanisme fallback otomatis gateway sengaja **DITUNDA** sampai seluruh penyempurnaan UI/UX sisi Kasir POS dan Customer Self-Service dari tim selesai difinalisasi. Saat ini alur konfirmasi pembayaran QRIS tetap berjalan aman lewat tombol kasir yang terkunci autentikasi (`POST /api/v1/payments/confirm/:nomorAntrean`).

> [!NOTE]
> **Status Fase 3 (Sudah Selesai):**
> - `/orders`: badge **Meja #XX** / **Ambil XX:XX**, badge `LUNAS`/`BELUM BAYAR`, peringatan merah `[PERINGATAN STOK ...]`, tombol **Konfirmasi Lunas QRIS**, tab **Selesai Hari Ini**, dan cetak **Tiket Dapur / Struk Thermal**.
> - `/terminal`: banner pengingat buka shift aktif, indikator stok BOM (`Habis` / `Sisa N`), preset tunai cepat (`Uang Pas`, `20rb`, `50rb`, `100rb`) + kembalian besar, serta tab **Tagihan Catering** (`GET /orders/catering-queue` & `POST /orders/catering/:id/settle` — mencatat `Sale` idempoten & kwitansi **tanpa memotong stok BOM harian**).
> - `ReceiptThermal.tsx`: cetak thermal terisolasi via `<iframe>` dengan opsi lebar kertas **`58mm` / `80mm`**.

Dokumen ini merancang pengembangan sisi **Kasir POS** agar selaras penuh dengan backend & panel **Admin** (Fase 1 + Fase 2) serta **Customer Self-Service**.

---

## 1. Alur Kerja Terpadu Kasir ↔ Customer ↔ Admin

```mermaid
flowchart LR
    subgraph Cust["Customer Self-Service"]
        IN["Pesan di Dalam (Dine-In)<br/>No. Meja + Item Produk"]
        OUT["Pesan di Luar (Takeaway)<br/>Jam Ambil + WA + Item Produk"]
    end

    subgraph POS["Area Kasir POS"]
        ORD["Antrean Pesanan (/orders)<br/>Real-time SSE + List Produk"]
        TERM["Terminal Kasir (/terminal)<br/>Walk-in + Konversi Catering"]
        SHF["Shift & Kas (/shift)<br/>Buka / Tutup Shift"]
    end

    subgraph Admin["Panel Admin"]
        CAT["Catering (/customers)<br/>Status LUNAS / DP"]
        SALE["Penjualan & Stok BOM<br/>(/sales, /inventory)"]
        REC["Rekap Shift & Selisih<br/>(/shifts)"]
    end

    IN & OUT -->|"POST /orders/checkout<br/>(CustomerOrderItem lengkap)"| ORD
    ORD -->|"Terima & Potong Stok"| SALE
    CAT -.->|"Kandidat tagihan lunas"| TERM
    TERM -->|"POST /sales + Cetak Struk"| SALE
    SHF -->|"expectedCash vs kasAkhirFisik"| REC
```

---

## 2. Kondisi Saat Ini (Yang Sudah Jalan)

- **Autentikasi & Proteksi:** Akun `kasir` dibuat & dikelola penuh oleh **Admin** di `/settings`. Saat login, kasir otomatis diarahkan ke `/terminal` dan diblokir dari semua rute Admin.
- **Terminal Kasir (`/terminal`):** Grid menu aktif (`products`), keranjang transaksi, input pembayaran Tunai/QRIS/Transfer, touch numpad, pemotongan stok BOM atomik via `POST /api/v1/sales`, dan cetak struk thermal.
- **Antrean Pesanan (`/orders`):** Terhubung SSE real-time (`/api/v1/orders/stream`), kolom `MENUNGGU_BAYAR`, `DIPROSES`, `SIAP_DIAMBIL`, notifikasi suara, serta sinkronisasi otomatis ke `Sale` + potong stok BOM saat diproses.
- **Shift & Kas (`/shift`):** Buka shift dengan `modalAwal`, rekap penjualan tunai/non-tunai **sesuai rentang waktu shift aktif**, tutup shift dengan `kasAkhirFisik`, dan otomatis terhitung `discrepancy` (selisih kas) yang langsung tampil di `/shifts` Admin.

---

## 3. Rencana Pengembangan Kasir POS (Menyelaraskan Admin & Self-Service)

### A. Tampilan Rincian Produk Lengkap di Antrean Pesanan (`/orders`)
Karena pelanggan *Self-Service* memesan langsung (baik dari dalam maupun luar outlet), kasir **wajib** selalu melihat daftar produk yang dibeli secara jelas dan bebas salah kirim:
- **Identitas Kanal & Lokasi:**
  - `Dine-In`: tampilkan badge **Meja #XX** (menunggu field `tableNumber` pada `CustomerOrder`).
  - `Takeaway`: tampilkan badge **Ambil Jam XX:XX** & nama pemesan.
- **Checklist Item Produk per Kartu Antrean:**
  - Nama produk lengkap, kuantitas besar/tebal (`2x`), harga satuan & subtotal.
  - Catatan khusus per pesanan (mis. *"pedas sedang, bumbu pisah"*).
  - Status bayar jelas: `LUNAS (QRIS Midtrans/Xendit)` vs `BELUM BAYAR (Tunai di Kasir)`.
  - Tombol **Cetak Tiket Dapur / Struk** langsung dari kartu antrean.
- **Peringatan Stok Kurang dari Webhook:**
  - Jika pembayaran QRIS sukses dari webhook tetapi ada `[PERINGATAN STOK ...]`, tampilkan badge merah mencolok di kartu antrean agar kasir segera koordinasi ke dapur/Admin.

### B. Pencatatan Pesanan Catering → Invoice Penjualan & Struk di Kasir
Sesuai arahan Anda, **Admin cukup mencatat/menerima pesanan catering beserta DP di `/customers`**, sedangkan pencatatan masuk ke **Penjualan / Struk final** ditangani di area **Kasir**:
- Tambah tab atau panel **"Tagihan Catering"** di `/terminal` atau `/orders`:
  - Memanggil endpoint baru khusus Kasir/Admin: `GET /api/v1/customers/catering?status_bayar=DP_LUNAS,LUNAS` (read-only list catering siap dilunasi/dicatat).
  - Menampilkan `kodePesanan`, `namaPemesan`, `namaAcara`, `tanggalAcara`, `rincianPaket`, `totalHarga`, `uangMukaDp`, dan `sisaBayar`.
  - Tombol **"Proses Pelunasan & Catat Penjualan"**:
    1. Menandai pembayaran akhir di `catering_orders` (`LUNAS`, `uangMukaDp = totalHarga`).
    2. Membuat record `Sale` / invoice resmi (dengan relasi `cateringOrderId` opsional agar idempoten dan tidak dobel!) sesuai metode bayar pelunasan (`Tunai`/`QRIS`/`Transfer`).
    3. Mencetak **Struk Thermal / Kwitansi Pelunasan Catering** untuk diserahkan ke pemesan.

### C. Penguatan Alur Operasional Terminal Kasir (`/terminal`)
1. **Validasi Shift Aktif:** Tampilkan peringatan (atau kunci transaksi tunai) jika kasir belum membuka shift di `/shift` agar semua uang tunai masuk hitungan rekonsiliasi `/shifts` Admin.
2. **Pratinjau Ketersediaan Stok BOM:** Tampilkan badge `"Stok Menipis"` / `"Habis"` pada kartu menu di `/terminal` berdasarkan komposisi resep BOM agar kasir tidak gagal checkout di depan pelanggan.
3. **Konfirmasi Pembayaran QRIS Manual (Selama Mode Manual):** Tombol konfirmasi lunas di `/orders` memanggil `POST /api/v1/payments/confirm/:nomorAntrean` (sudah terkunci auth Admin/Kasir) — dan otomatis berganti menjadi status *read-only Lunas* ketika QRIS Live Midtrans/Xendit aktif di Fase 3.
4. **Hitung Kembalian & Uang Pas Cepat:** Preset nominal cepat (`Uang Pas`, `Rp20.000`, `Rp50.000`, `Rp100.000`) + kalkulasi kembalian besar dan jelas di layar kasir.

### D. Perbaikan Kecil Hak Akses & Sinkronisasi
- Pastikan kasir **tidak** dapat membatalkan pesanan yang sudah lunas/tercatat di `Sale` (sudah dijaga state machine backend di `orders.routes.ts`).
- Tambah filter riwayat *"Pesanan Selesai Hari Ini"* di `/orders` agar kasir bisa cetak ulang struk bila pelanggan meminta.
- Dukungan printer thermal ESC/POS (via browser print `58mm`/`80mm` CSS di `ReceiptThermal.tsx` sebagai standar universal lintas perangkat HP/tablet/PC).

---

## 4. Kontrak API Tambahan yang Dibutuhkan Saat Implementasi Kasir

| Method | Endpoint | Akses | Fungsi |
| --- | --- | --- | --- |
| `GET` | `/orders/catering-queue` | Kasir/Admin | Daftar pesanan catering aktif untuk pelunasan & pencatatan penjualan di POS. |
| `POST` | `/orders/catering/:id/settle` | Kasir/Admin | Melunasi pesanan catering, membuat invoice `Sale` secara idempoten, & mengembalikan data struk. |
| `POST` | `/payments/confirm/:nomorAntrean` | Kasir/Admin | Sudah tersedia & terkunci auth. |
| `PATCH` | `/orders/:id/status` | Kasir/Admin | Sudah tersedia dengan state machine & pemotongan stok BOM atomik. |

---

## 5. Urutan Pengerjaan yang Disarankan
1. Rapikan tampilan rincian produk + cetak tiket dapur di `/orders` & tambah filter *Selesai Hari Ini*.
2. Tambah field opsional `tableNumber` & `pickupTime` bersama sisi Customer Self-Service.
3. Implementasi alur **Pelunasan Catering → Penjualan & Struk** di Kasir POS (tambah FK opsional `cateringOrderId` idempoten di `sales`).
4. Penguatan UX `/terminal` (banner shift aktif, preset uang pas, indikator stok habis dari BOM).
