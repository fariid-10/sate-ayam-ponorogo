import { PrismaClient, InventoryCategory, InventoryUnit, PaymentMethod, StockMutationType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Deterministic PRNG matching DatabaseSeeder.php
function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return {
    nextInt(min: number, max: number): number {
      state = (state * 1664525 + 1013904223) >>> 0;
      const ratio = state / 0x100000000;
      return Math.floor(ratio * (max - min + 1)) + min;
    },
  };
}

async function main() {
  console.log("[Seed] Memulai proses seeding database PostgreSQL (Sate Ayam Ponorogo Mas Yudi)...");

  const hashedPassword = await bcrypt.hash("password123", 12);

  // 0. Seed Admin & Kasir Users (matching AdminSeeder.php + role support)
  const admin = await prisma.user.upsert({
    where: { email: "admin@satemasyudi.com" },
    update: {
      name: "Admin Mas Yudi",
      password: hashedPassword,
      role: "admin",
      emailVerifiedAt: new Date(),
    },
    create: {
      name: "Admin Mas Yudi",
      email: "admin@satemasyudi.com",
      password: hashedPassword,
      role: "admin",
      emailVerifiedAt: new Date(),
      storeId: "sate-mas-yudi",
    },
  });

  await prisma.user.upsert({
    where: { email: "kasir@satemasyudi.com" },
    update: {
      name: "Kasir Outlet Pacet",
      password: hashedPassword,
      role: "kasir",
      emailVerifiedAt: new Date(),
    },
    create: {
      name: "Kasir Outlet Pacet",
      email: "kasir@satemasyudi.com",
      password: hashedPassword,
      role: "kasir",
      emailVerifiedAt: new Date(),
      storeId: "sate-mas-yudi",
    },
  });

  // Seed default Landing CMS content
  await prisma.landingContent.upsert({
    where: { storeId: "sate-mas-yudi" },
    update: {},
    create: {
      storeId: "sate-mas-yudi",
      heroTagline: "Cita Rasa Autentik Jawa Timur",
      heroTitle: "Sate Ayam Ponorogo",
      heroDesc:
        "Daging diiris pipih memanjang khas Ponorogo yang lembut, dimarinasi bumbu rempah tradisi dan disiram bumbu kacang gurih beraroma sangrai otentik.",
      whatsappNo: "6285850125627",
      alamatRumah: "Perum. Grand Mansion B4 No.50 Kalipuro, Pungging, Mojosari, Mojokerto, Jawa Timur",
      alamatLapak: "Lapak Sate Ponorogo Mas Yudi, Kawasan Wisata Pacet, Mojokerto, Jawa Timur",
      mapsPacet: "https://maps.app.goo.gl/qQEKK8RTYV8iDsER6",
    },
  });

  const withDemo = process.argv.includes("--with-demo");
  if (!withDemo) {
    console.log("[Seed] Mode bersih selesai (hanya akun Admin/Kasir & profil CMS toko, tanpa data dummy).");
    console.log("   Gunakan 'npm run db:seed -- --with-demo' jika suatu saat butuh mengisi data simulasi 14 bulan.");
    return;
  }

  // Clean existing operational data for idempotent demo re-seeding
  await prisma.saleItem.deleteMany({});
  await prisma.sale.deleteMany({});
  await prisma.expense.deleteMany({});
  await prisma.stockLog.deleteMany({});
  await prisma.productComposition.deleteMany({});
  await prisma.customerOrderItem.deleteMany({});
  await prisma.customerOrder.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.inventoryItem.deleteMany({});

  // 1. Seed 6 primary inventory items (100% identical to DatabaseSeeder.php)
  const itemsData: Array<{
    kodeItem: string;
    namaItem: string;
    kategori: InventoryCategory;
    satuan: InventoryUnit;
    stokTersedia: number;
    batasMinimum: number;
    hargaModalPerSatuan: number;
  }> = [
    {
      kodeItem: "SAT-DGG",
      namaItem: "Sate Ayam Daging",
      kategori: "tusukan",
      satuan: "tusuk",
      stokTersedia: 3000.0,
      batasMinimum: 300.0,
      hargaModalPerSatuan: 1500,
    },
    {
      kodeItem: "SAT-KLT",
      namaItem: "Sate Ayam Kulit",
      kategori: "tusukan",
      satuan: "tusuk",
      stokTersedia: 1500.0,
      batasMinimum: 200.0,
      hargaModalPerSatuan: 1100,
    },
    {
      kodeItem: "BMB-KCG",
      namaItem: "Bumbu Kacang",
      kategori: "bumbu",
      satuan: "kg",
      stokTersedia: 25.0,
      batasMinimum: 5.0,
      hargaModalPerSatuan: 32000,
    },
    {
      kodeItem: "GUL-KLP",
      namaItem: "Gula Kelapa",
      kategori: "bumbu",
      satuan: "kg",
      stokTersedia: 15.0,
      batasMinimum: 3.0,
      hargaModalPerSatuan: 24000,
    },
    {
      kodeItem: "BMB-MRN",
      namaItem: "Bumbu Marinasi",
      kategori: "bumbu",
      satuan: "pcs",
      stokTersedia: 50.0,
      batasMinimum: 10.0,
      hargaModalPerSatuan: 15000,
    },
    {
      kodeItem: "KMS-BSK",
      namaItem: "Bungkus Besek",
      kategori: "kemasan",
      satuan: "pcs",
      stokTersedia: 500.0,
      batasMinimum: 50.0,
      hargaModalPerSatuan: 2500,
    },
  ];

  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const inventory: Record<string, { id: number; kodeItem: string }> = {};

  for (const data of itemsData) {
    const item = await prisma.inventoryItem.create({
      data: {
        ...data,
        storeId: "sate-mas-yudi",
      },
    });
    inventory[item.kodeItem] = item;

    await prisma.stockLog.create({
      data: {
        inventoryItemId: item.id,
        userId: admin.id,
        jenisMutasi: item.kategori === "tusukan" ? "produksi_dapur" : "masuk",
        jumlah: data.stokTersedia,
        keterangan: "Stok awal & produksi dapur operasional",
        createdAt: twoDaysAgo,
        updatedAt: twoDaysAgo,
      },
    });
  }

  // 2. Seed products & Bill of Materials (product_compositions)
  const paketCampur = await prisma.product.create({
    data: { namaProduk: "Paket Sate Campur 10 Tusuk", kategori: "Paket Sate", hargaJual: 28000, isActive: true },
  });
  const paketDaging = await prisma.product.create({
    data: { namaProduk: "Paket Sate Full Daging 10 Tusuk", kategori: "Paket Sate", hargaJual: 32000, isActive: true },
  });
  const sateDaging = await prisma.product.create({
    data: { namaProduk: "Sate Ayam Daging (Per Tusuk)", kategori: "Satuan", hargaJual: 3000, isActive: true },
  });
  const sateKulit = await prisma.product.create({
    data: { namaProduk: "Sate Ayam Kulit (Per Tusuk)", kategori: "Satuan", hargaJual: 2500, isActive: true },
  });
  const bumbuEkstra = await prisma.product.create({
    data: { namaProduk: "Ekstra Bumbu Kacang", kategori: "Pelengkap", hargaJual: 5000, isActive: true },
  });

  const compositions: Array<[number, number, number]> = [
    [paketCampur.id, inventory["SAT-DGG"].id, 7.0],
    [paketCampur.id, inventory["SAT-KLT"].id, 3.0],
    [paketCampur.id, inventory["BMB-KCG"].id, 0.06],
    [paketCampur.id, inventory["GUL-KLP"].id, 0.015],
    [paketCampur.id, inventory["KMS-BSK"].id, 1.0],

    [paketDaging.id, inventory["SAT-DGG"].id, 10.0],
    [paketDaging.id, inventory["BMB-KCG"].id, 0.06],
    [paketDaging.id, inventory["GUL-KLP"].id, 0.015],
    [paketDaging.id, inventory["KMS-BSK"].id, 1.0],

    [sateDaging.id, inventory["SAT-DGG"].id, 1.0],
    [sateDaging.id, inventory["BMB-KCG"].id, 0.006],
    [sateDaging.id, inventory["GUL-KLP"].id, 0.0015],

    [sateKulit.id, inventory["SAT-KLT"].id, 1.0],
    [sateKulit.id, inventory["BMB-KCG"].id, 0.006],
    [sateKulit.id, inventory["GUL-KLP"].id, 0.0015],

    [bumbuEkstra.id, inventory["BMB-KCG"].id, 0.05],
    [bumbuEkstra.id, inventory["GUL-KLP"].id, 0.01],
  ];

  await prisma.productComposition.createMany({
    data: compositions.map(([productId, inventoryItemId, jumlahPakai]) => ({
      productId,
      inventoryItemId,
      jumlahPakai,
    })),
  });

  // 3. Deterministic 14-month sales & expenses (matching DatabaseSeeder.php)
  const rng = createSeededRandom(20261117);
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const startDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 14, 1));
  const methods: PaymentMethod[] = ["Tunai", "QRIS", "Transfer"];

  let invoiceCounter = 1;
  const cursor = new Date(startDate.getTime());

  while (cursor <= today) {
    const jsDay = cursor.getUTCDay(); // 0=Sun .. 6=Sat
    const isoDay = jsDay === 0 ? 7 : jsDay; // 1=Mon .. 7=Sun
    const dayMultiplier =
      isoDay === 6 ? 1.85 : isoDay === 7 ? 1.65 : isoDay === 5 ? 1.35 : isoDay === 1 ? 0.85 : 1.0;

    const month = cursor.getUTCMonth() + 1;
    const monthMultiplier = [12, 6, 7].includes(month)
      ? 1.2
      : [4, 5, 11].includes(month)
      ? 1.12
      : month === 2
      ? 0.9
      : 1.0;

    const yearGrowth = cursor.getUTCFullYear() === today.getUTCFullYear() ? 1.12 : 1.0;
    const txCount = isoDay >= 5 ? rng.nextInt(2, 3) : rng.nextInt(1, 2);

    const yyyy = cursor.getUTCFullYear();
    const mm = String(month).padStart(2, "0");
    const dd = String(cursor.getUTCDate()).padStart(2, "0");
    const datePart = `${yyyy}${mm}${dd}`;

    for (let t = 0; t < txCount; t++) {
      const invoiceNo = `INV-${datePart}-${String(invoiceCounter++).padStart(4, "0")}`;
      const method = methods[rng.nextInt(0, 2)];

      const itemsForSale: Array<{
        productId: number;
        qtyTerjual: number;
        hargaSatuan: number;
        subtotal: number;
      }> = [];
      let totalPemasukan = 0;

      const paketQty = Math.max(2, Math.round(rng.nextInt(6, 15) * dayMultiplier * monthMultiplier * yearGrowth));
      const chosenPaket = rng.nextInt(0, 10) < 7 ? paketCampur : paketDaging;
      const subPaket = paketQty * chosenPaket.hargaJual;
      itemsForSale.push({
        productId: chosenPaket.id,
        qtyTerjual: paketQty,
        hargaSatuan: chosenPaket.hargaJual,
        subtotal: subPaket,
      });
      totalPemasukan += subPaket;

      if (rng.nextInt(0, 10) < 8) {
        const qtyDaging = Math.max(5, Math.round(rng.nextInt(10, 35) * dayMultiplier));
        const subDaging = qtyDaging * sateDaging.hargaJual;
        itemsForSale.push({
          productId: sateDaging.id,
          qtyTerjual: qtyDaging,
          hargaSatuan: sateDaging.hargaJual,
          subtotal: subDaging,
        });
        totalPemasukan += subDaging;
      }

      if (rng.nextInt(0, 10) < 6) {
        const qtyKulit = Math.max(5, Math.round(rng.nextInt(8, 25) * dayMultiplier));
        const subKulit = qtyKulit * sateKulit.hargaJual;
        itemsForSale.push({
          productId: sateKulit.id,
          qtyTerjual: qtyKulit,
          hargaSatuan: sateKulit.hargaJual,
          subtotal: subKulit,
        });
        totalPemasukan += subKulit;
      }

      if (rng.nextInt(0, 10) < 4) {
        const qtyBumbu = rng.nextInt(2, 8);
        const subBumbu = qtyBumbu * bumbuEkstra.hargaJual;
        itemsForSale.push({
          productId: bumbuEkstra.id,
          qtyTerjual: qtyBumbu,
          hargaSatuan: bumbuEkstra.hargaJual,
          subtotal: subBumbu,
        });
        totalPemasukan += subBumbu;
      }

      const txTimestamp = new Date(
        Date.UTC(yyyy, cursor.getUTCMonth(), cursor.getUTCDate(), rng.nextInt(11, 21), rng.nextInt(0, 59), 0)
      );

      await prisma.sale.create({
        data: {
          storeId: "sate-mas-yudi",
          userId: admin.id,
          nomorInvoice: invoiceNo,
          tanggalTransaksi: new Date(`${yyyy}-${mm}-${dd}T00:00:00.000Z`),
          totalPemasukan,
          metodePembayaran: method,
          catatan: t === 0 ? "Penjualan shift siang" : "Penjualan shift malam",
          createdAt: txTimestamp,
          updatedAt: txTimestamp,
          items: {
            create: itemsForSale.map((item) => ({
              ...item,
              createdAt: txTimestamp,
              updatedAt: txTimestamp,
            })),
          },
        },
      });
    }

    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  // 4. Seed realistic operational & raw-material expenses
  const expenseTemplates: Array<[string, string, number, number]> = [
    ["Belanja Daging Ayam Fillet & Kulit", "Bahan Baku", 1850000, 2600000],
    ["Belanja Kacang Tanah & Gula Kelapa", "Bahan Baku", 650000, 1150000],
    ["Belanja Arang Batok & Gas LPG", "Operasional", 420000, 680000],
    ["Restock Bungkus Besek & Tusuk Bambu", "Perlengkapan", 350000, 580000],
    ["Listrik, Air & Kebersihan Outlet", "Operasional", 550000, 750000],
    ["Upah Harian & Lembur Dapur", "Operasional", 1200000, 1800000],
    ["Biaya Perawatan Alat Panggang", "Lainnya", 150000, 350000],
  ];

  const expenseRows: Array<{
    storeId: string;
    userId: number;
    namaPengeluaran: string;
    kategori: string;
    nominal: number;
    tanggalPengeluaran: Date;
    keterangan: string;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  const monthCursor = new Date(startDate.getTime());
  while (monthCursor <= today) {
    const y = monthCursor.getUTCFullYear();
    const m = monthCursor.getUTCMonth();
    const lastDayOfMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const isCurrentMonth = y === today.getUTCFullYear() && m === today.getUTCMonth();
    const daysInMonth = isCurrentMonth ? today.getUTCDate() : lastDayOfMonth;

    for (let w = 0; w < 4; w++) {
      const day = Math.min(daysInMonth, 2 + w * 7);
      const expDate = new Date(Date.UTC(y, m, day));
      if (expDate > today) break;

      const tpl = expenseTemplates[0];
      expenseRows.push({
        storeId: "sate-mas-yudi",
        userId: admin.id,
        namaPengeluaran: `${tpl[0]} (Pekan ${w + 1})`,
        kategori: tpl[1],
        nominal: Math.round(rng.nextInt(tpl[2], tpl[3]) / 10000) * 10000,
        tanggalPengeluaran: expDate,
        keterangan: "Pengadaan rutin bahan baku utama sate ayam Ponorogo",
        createdAt: new Date(Date.UTC(y, m, day, 9, 30)),
        updatedAt: new Date(Date.UTC(y, m, day, 9, 30)),
      });

      if (w % 2 === 0) {
        const tpl2 = expenseTemplates[1];
        expenseRows.push({
          storeId: "sate-mas-yudi",
          userId: admin.id,
          namaPengeluaran: tpl2[0],
          kategori: tpl2[1],
          nominal: Math.round(rng.nextInt(tpl2[2], tpl2[3]) / 10000) * 10000,
          tanggalPengeluaran: expDate,
          keterangan: "Stok bumbu kacang & gula kelapa dapur",
          createdAt: new Date(Date.UTC(y, m, day, 10, 15)),
          updatedAt: new Date(Date.UTC(y, m, day, 10, 15)),
        });
      }
    }

    for (const idx of [2, 3, 4, 5, 6]) {
      const tpl = expenseTemplates[idx];
      const day = Math.min(daysInMonth, rng.nextInt(3, Math.max(3, daysInMonth)));
      const expDate = new Date(Date.UTC(y, m, day));
      if (expDate > today) continue;

      expenseRows.push({
        storeId: "sate-mas-yudi",
        userId: admin.id,
        namaPengeluaran: tpl[0],
        kategori: tpl[1],
        nominal: Math.round(rng.nextInt(tpl[2], tpl[3]) / 10000) * 10000,
        tanggalPengeluaran: expDate,
        keterangan: "Biaya operasional bulanan outlet",
        createdAt: new Date(Date.UTC(y, m, day, 14, 0)),
        updatedAt: new Date(Date.UTC(y, m, day, 14, 0)),
      });
    }

    monthCursor.setUTCMonth(monthCursor.getUTCMonth() + 1);
  }

  await prisma.expense.createMany({ data: expenseRows });

  // 5. Recent stock logs
  const recentLogs: Array<[number, StockMutationType, number, string, number]> = [
    [inventory["SAT-DGG"].id, "produksi_dapur", 2000.0, "Produksi tusukan pagi untuk persiapan akhir pekan", 18],
    [inventory["SAT-KLT"].id, "produksi_dapur", 800.0, "Produksi sate kulit tambahan shift siang", 16],
    [inventory["BMB-KCG"].id, "masuk", 10.0, "Penggilingan batch bumbu kacang segar", 12],
    [inventory["SAT-KLT"].id, "rusak_basi", 15.0, "Sortir tusukan rusak saat proses pembakaran", 5],
  ];

  for (const [itemId, jenisMutasi, jumlah, keterangan, hoursAgo] of recentLogs) {
    const ts = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
    await prisma.stockLog.create({
      data: {
        inventoryItemId: itemId,
        userId: admin.id,
        jenisMutasi,
        jumlah,
        keterangan,
        createdAt: ts,
        updatedAt: ts,
      },
    });
  }

  console.log("[Seed] Seeding selesai. Akun default: admin@satemasyudi.com / password123");
}

main()
  .catch((e) => {
    console.error("[Seed] Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
