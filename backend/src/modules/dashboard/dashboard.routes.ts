import { Router } from "express";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { formattedStock } from "../../utils/currency";

const router = Router();

router.use(authMiddleware, roleMiddleware(["admin"]));

router.get("/", asyncHandler(async (req, res) => {
  const now = new Date();
  const currentYear = req.query.year ? parseInt(String(req.query.year), 10) || now.getFullYear() : now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1..12

  const prevMonthDate = new Date(Date.UTC(now.getFullYear(), now.getMonth() - 1, 1));
  const prevYear = prevMonthDate.getUTCFullYear();
  const prevMonth = prevMonthDate.getUTCMonth() + 1;

  const [allSales, allExpenses, allInventory, recentSalesRaw, activeOnlineOrdersCount, activeShift] = await Promise.all([
    prisma.sale.findMany({
      where: { storeId: req.storeId },
      include: { items: { include: { product: true } } },
    }),
    prisma.expense.findMany({
      where: { storeId: req.storeId },
    }),
    prisma.inventoryItem.findMany({
      where: { storeId: req.storeId },
    }),
    prisma.sale.findMany({
      where: { storeId: req.storeId },
      include: {
        user: { select: { id: true, name: true } },
        items: { include: { product: { select: { id: true, namaProduk: true } } } },
      },
      orderBy: [{ tanggalTransaksi: "desc" }, { id: "desc" }],
      take: 6,
    }),
    prisma.customerOrder.count({
      where: {
        storeId: req.storeId,
        statusPesanan: { in: ["MENUNGGU_BAYAR", "DIPROSES", "SIAP_DIAMBIL"] },
      },
    }),
    prisma.cashierShift.findFirst({
      where: { storeId: req.storeId, waktuTutup: null },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { waktuBuka: "desc" },
    }),
  ]);

  let pemasukanBulanIni = 0;
  let pemasukanBulanLalu = 0;
  let todayIncome = 0;
  let todayTxCount = 0;
  let todaySkewersSold = 0;

  const todayYmd = `${now.getFullYear()}-${String(currentMonth).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const yearsSet = new Set<number>();
  const monthlySalesSum = new Array<number>(12).fill(0);
  const monthlySalesCount = new Array<number>(12).fill(0);
  // Monday (0) .. Sunday (6)
  const weeklyTotals = new Array<number>(7).fill(0);
  const weeklyCounts = new Array<number>(7).fill(0);
  const yearlyMap = new Map<number, { total: number; count: number }>();

  const paymentRaw: Record<"Tunai" | "QRIS" | "Transfer", { total: number; count: number }> = {
    Tunai: { total: 0, count: 0 },
    QRIS: { total: 0, count: 0 },
    Transfer: { total: 0, count: 0 },
  };

  const productMonthAgg = new Map<
    number,
    { nama_produk: string; kategori: string; total_qty: number; total_omzet: number }
  >();

  for (const s of allSales) {
    const ymd = s.tanggalTransaksi.toISOString().slice(0, 10);
    const y = Number(ymd.slice(0, 4));
    const m = Number(ymd.slice(5, 7)); // 1..12

    yearsSet.add(y);

    const prevYearAgg = yearlyMap.get(y) ?? { total: 0, count: 0 };
    yearlyMap.set(y, { total: prevYearAgg.total + s.totalPemasukan, count: prevYearAgg.count + 1 });

    if (y === now.getFullYear() && m === currentMonth) {
      pemasukanBulanIni += s.totalPemasukan;
      paymentRaw[s.metodePembayaran].total += s.totalPemasukan;
      paymentRaw[s.metodePembayaran].count += 1;

      for (const item of s.items) {
        if (!item.product) continue;
        const curr = productMonthAgg.get(item.productId) ?? {
          nama_produk: item.product.namaProduk,
          kategori: item.product.kategori,
          total_qty: 0,
          total_omzet: 0,
        };
        curr.total_qty += item.qtyTerjual;
        curr.total_omzet += item.subtotal;
        productMonthAgg.set(item.productId, curr);
      }
    }

    if (y === prevYear && m === prevMonth) {
      pemasukanBulanLalu += s.totalPemasukan;
    }

    if (ymd === todayYmd) {
      todayIncome += s.totalPemasukan;
      todayTxCount += 1;
      for (const item of s.items) {
        todaySkewersSold += item.qtyTerjual;
      }
    }

    if (y === currentYear) {
      monthlySalesSum[m - 1] += s.totalPemasukan;
      monthlySalesCount[m - 1] += 1;

      const dt = new Date(`${ymd}T00:00:00Z`);
      const jsDow = dt.getUTCDay(); // 0=Sun, 1=Mon..6=Sat
      const monIdx = jsDow === 0 ? 6 : jsDow - 1; // 0=Senin .. 6=Minggu
      weeklyTotals[monIdx] += s.totalPemasukan;
      weeklyCounts[monIdx] += 1;
    }
  }

  let pengeluaranBulanIni = 0;
  let pengeluaranBulanLalu = 0;
  const monthlyExpenseSum = new Array<number>(12).fill(0);

  for (const e of allExpenses) {
    const ymd = e.tanggalPengeluaran.toISOString().slice(0, 10);
    const y = Number(ymd.slice(0, 4));
    const m = Number(ymd.slice(5, 7));

    if (y === now.getFullYear() && m === currentMonth) {
      pengeluaranBulanIni += e.nominal;
    }
    if (y === prevYear && m === prevMonth) {
      pengeluaranBulanLalu += e.nominal;
    }
    if (y === currentYear) {
      monthlyExpenseSum[m - 1] += e.nominal;
    }
  }

  const labaBersihBulanIni = pemasukanBulanIni - pengeluaranBulanIni;
  const labaBersihBulanLalu = pemasukanBulanLalu - pengeluaranBulanLalu;

  const pemasukanDelta =
    pemasukanBulanLalu > 0
      ? Math.round(((pemasukanBulanIni - pemasukanBulanLalu) / pemasukanBulanLalu) * 1000) / 10
      : null;
  const pengeluaranDelta =
    pengeluaranBulanLalu > 0
      ? Math.round(((pengeluaranBulanIni - pengeluaranBulanLalu) / pengeluaranBulanLalu) * 1000) / 10
      : null;
  const labaDelta =
    labaBersihBulanLalu !== 0
      ? Math.round(((labaBersihBulanIni - labaBersihBulanLalu) / Math.abs(labaBersihBulanLalu)) * 1000) / 10
      : null;

  const serializedInv = allInventory.map((i) => {
    const stok = Number(i.stokTersedia);
    const min = Number(i.batasMinimum);
    return {
      id: i.id,
      kode_item: i.kodeItem,
      nama_item: i.namaItem,
      kategori: i.kategori,
      satuan: i.satuan,
      stok_tersedia: stok,
      batas_minimum: min,
      harga_modal_per_satuan: i.hargaModalPerSatuan,
      is_low_stock: stok <= min,
      formatted_stok: formattedStock(stok, i.satuan),
      formatted_minimum: formattedStock(min, i.satuan),
    };
  });

  const lowStockItems = serializedInv
    .filter((i) => i.is_low_stock)
    .sort((a, b) => {
      const ra = a.batas_minimum > 0 ? a.stok_tersedia / a.batas_minimum : 0;
      const rb = b.batas_minimum > 0 ? b.stok_tersedia / b.batas_minimum : 0;
      return ra - rb;
    });

  const allInventorySnapshot = [...serializedInv].sort((a, b) => {
    const aLow = a.is_low_stock ? 0 : 1;
    const bLow = b.is_low_stock ? 0 : 1;
    if (aLow !== bLow) return aLow - bLow;
    if (a.kategori !== b.kategori) return a.kategori.localeCompare(b.kategori);
    return a.nama_item.localeCompare(b.nama_item);
  });

  const availableYears =
    yearsSet.size > 0 ? Array.from(yearsSet).sort((a, b) => b - a) : [now.getFullYear()];

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const monthFullNames = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const weeklyLabels = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

  const sortedYears = Array.from(yearlyMap.keys()).sort((a, b) => a - b);
  const yearlyLabels = sortedYears.map(String);
  const yearlyTotals = sortedYears.map((y) => yearlyMap.get(y)!.total);
  const yearlyCounts = sortedYears.map((y) => yearlyMap.get(y)!.count);

  // Auto-Insights Calculation (100% identical to DashboardController.php)
  const peakWeeklyVal = weeklyTotals.length > 0 ? Math.max(...weeklyTotals) : 0;
  const peakWeeklyIdx = peakWeeklyVal > 0 ? weeklyTotals.indexOf(peakWeeklyVal) : -1;
  const activeWeekly = weeklyTotals.filter((v) => v > 0);
  const avgWeeklyVal =
    activeWeekly.length > 0
      ? Math.round(activeWeekly.reduce((a, b) => a + b, 0) / activeWeekly.length)
      : 0;
  const weeklyUplift =
    avgWeeklyVal > 0 && peakWeeklyVal > 0
      ? Math.round(((peakWeeklyVal - avgWeeklyVal) / avgWeeklyVal) * 1000) / 10
      : 0;

  const peakMonthlyVal = monthlySalesSum.length > 0 ? Math.max(...monthlySalesSum) : 0;
  const peakMonthlyIdx = peakMonthlyVal > 0 ? monthlySalesSum.indexOf(peakMonthlyVal) : -1;
  const activeMonths = monthlySalesSum.filter((v) => v > 0);
  const avgMonthlyVal =
    activeMonths.length > 0
      ? Math.round(activeMonths.reduce((a, b) => a + b, 0) / activeMonths.length)
      : 0;
  const monthlyUplift =
    avgMonthlyVal > 0 && peakMonthlyVal > 0
      ? Math.round(((peakMonthlyVal - avgMonthlyVal) / avgMonthlyVal) * 1000) / 10
      : 0;

  const peakYearlyVal = yearlyTotals.length > 0 ? Math.max(...yearlyTotals) : 0;
  const peakYearlyIdx = peakYearlyVal > 0 ? yearlyTotals.indexOf(peakYearlyVal) : -1;

  const insights = {
    mingguan: {
      periode: peakWeeklyIdx >= 0 ? weeklyLabels[peakWeeklyIdx] : "Belum ada data",
      total: peakWeeklyVal,
      transaksi: peakWeeklyIdx >= 0 ? weeklyCounts[peakWeeklyIdx] : 0,
      uplift: weeklyUplift,
      rekomendasi:
        peakWeeklyIdx >= 0
          ? `Hari ${weeklyLabels[peakWeeklyIdx]} mencatat puncak omzet tertinggi (+${weeklyUplift}% di atas rata-rata harian). Disarankan menambah stok produksi Sate Ayam Daging & Kulit 1 hari sebelumnya.`
          : "Belum tersedia data transaksi untuk periode ini.",
    },
    bulanan: {
      periode: peakMonthlyIdx >= 0 ? `${monthFullNames[peakMonthlyIdx]} ${currentYear}` : "Belum ada data",
      total: peakMonthlyVal,
      transaksi: peakMonthlyIdx >= 0 ? monthlySalesCount[peakMonthlyIdx] : 0,
      uplift: monthlyUplift,
      rekomendasi:
        peakMonthlyIdx >= 0
          ? `Bulan ${monthFullNames[peakMonthlyIdx]} ${currentYear} adalah puncak penjualan tertinggi (+${monthlyUplift}% dari rata-rata bulanan). Pastikan pasokan bahan baku utama & bungkus besek ditingkatkan menjelang periode ini.`
          : "Belum tersedia data transaksi bulanan untuk tahun ini.",
    },
    tahunan: {
      periode: peakYearlyIdx >= 0 ? `Tahun ${yearlyLabels[peakYearlyIdx]}` : "Belum ada data",
      total: peakYearlyVal,
      transaksi: peakYearlyIdx >= 0 ? yearlyCounts[peakYearlyIdx] : 0,
      uplift: null,
      rekomendasi:
        peakYearlyIdx >= 0
          ? `Tahun ${yearlyLabels[peakYearlyIdx]} membukukan akumulasi omzet terbesar sebesar Rp ${peakYearlyVal.toLocaleString("id-ID")} dari ${yearlyCounts[peakYearlyIdx].toLocaleString("id-ID")} transaksi. Gunakan rasio pertumbuhan ini untuk proyeksi kapasitas dapur.`
          : "Belum tersedia data perbandingan tahunan.",
    },
  };

  const totalPaymentSum =
    paymentRaw.Tunai.total + paymentRaw.QRIS.total + paymentRaw.Transfer.total || 1;
  const paymentBreakdown = {
    Tunai: {
      total: paymentRaw.Tunai.total,
      transaksi: paymentRaw.Tunai.count,
      persentase: Math.round((paymentRaw.Tunai.total / totalPaymentSum) * 1000) / 10,
    },
    QRIS: {
      total: paymentRaw.QRIS.total,
      transaksi: paymentRaw.QRIS.count,
      persentase: Math.round((paymentRaw.QRIS.total / totalPaymentSum) * 1000) / 10,
    },
    Transfer: {
      total: paymentRaw.Transfer.total,
      transaksi: paymentRaw.Transfer.count,
      persentase: Math.round((paymentRaw.Transfer.total / totalPaymentSum) * 1000) / 10,
    },
  };

  const topProducts = Array.from(productMonthAgg.values())
    .sort((a, b) => b.total_qty - a.total_qty)
    .slice(0, 4);

  const recentSales = recentSalesRaw.map((s) => ({
    id: s.id,
    nomor_invoice: s.nomorInvoice,
    tanggal_transaksi: s.tanggalTransaksi.toISOString().slice(0, 10),
    total_pemasukan: s.totalPemasukan,
    metode_pembayaran: s.metodePembayaran,
    total_qty: s.items.reduce((acc, it) => acc + it.qtyTerjual, 0),
    user: s.user,
  }));

  res.json({
    currentYear,
    availableYears,
    currentMonthLabel: `${monthFullNames[currentMonth - 1]} ${now.getFullYear()}`,
    pemasukanBulanIni,
    pengeluaranBulanIni,
    labaBersihBulanIni,
    pemasukanDelta,
    pengeluaranDelta,
    labaDelta,
    lowStockCount: lowStockItems.length,
    lowStockItems,
    todayIncome,
    todayTxCount,
    todaySkewersSold,
    activeOnlineOrdersCount,
    activeShift,
    paymentBreakdown,
    topProducts,
    recentSales,
    allInventorySnapshot,
    chartData: {
      monthLabels: monthNames,
      incomeMonthly: monthlySalesSum,
      expenseMonthly: monthlyExpenseSum,
      weekly: {
        labels: weeklyLabels,
        totals: weeklyTotals,
        counts: weeklyCounts,
      },
      monthly: {
        labels: monthNames,
        totals: monthlySalesSum,
        counts: monthlySalesCount,
      },
      yearly: {
        labels: yearlyLabels,
        totals: yearlyTotals,
        counts: yearlyCounts,
      },
    },
    insights,
  });
}));

export default router;
