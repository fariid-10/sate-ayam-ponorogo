import { Router } from "express";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

router.use(authMiddleware, roleMiddleware(["admin"]));

function csvCell(val: unknown): string {
  const s = String(val ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

function parseDateRange(reqQuery: Record<string, unknown>) {
  const dari = typeof reqQuery.dari === "string" && /^\d{4}-\d{2}-\d{2}$/.test(reqQuery.dari) ? reqQuery.dari : undefined;
  const sampai = typeof reqQuery.sampai === "string" && /^\d{4}-\d{2}-\d{2}$/.test(reqQuery.sampai) ? reqQuery.sampai : undefined;
  return { dari, sampai };
}

async function computeSummary(storeId: string, dari?: string, sampai?: string) {
  const [sales, expenses] = await Promise.all([
    prisma.sale.findMany({
      where: {
        storeId,
        ...(dari || sampai
          ? {
              tanggalTransaksi: {
                ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
                ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
              },
            }
          : {}),
      },
      include: {
        user: { select: { name: true } },
        items: {
          include: {
            product: {
              include: {
                compositions: { include: { inventoryItem: true } },
              },
            },
          },
        },
      },
      orderBy: [{ tanggalTransaksi: "desc" }, { id: "desc" }],
    }),
    prisma.expense.findMany({
      where: {
        storeId,
        ...(dari || sampai
          ? {
              tanggalPengeluaran: {
                ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
                ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
              },
            }
          : {}),
      },
      include: { user: { select: { name: true } } },
      orderBy: [{ tanggalPengeluaran: "desc" }, { id: "desc" }],
    }),
  ]);

  let totalRevenue = 0;
  let estimatedHpp = 0;

  const paymentRaw: Record<"Tunai" | "QRIS" | "Transfer", { total: number; transaksi: number }> = {
    Tunai: { total: 0, transaksi: 0 },
    QRIS: { total: 0, transaksi: 0 },
    Transfer: { total: 0, transaksi: 0 },
  };

  const productAgg = new Map<
    number,
    { nama_produk: string; kategori: string; qty: number; omzet: number; hpp: number }
  >();

  for (const s of sales) {
    totalRevenue += s.totalPemasukan;
    paymentRaw[s.metodePembayaran].total += s.totalPemasukan;
    paymentRaw[s.metodePembayaran].transaksi += 1;

    for (const item of s.items) {
      let unitHpp = 0;
      if (item.product) {
        for (const comp of item.product.compositions) {
          unitHpp += Number(comp.jumlahPakai) * Number(comp.inventoryItem?.hargaModalPerSatuan ?? 0);
        }
      }
      const lineHpp = Math.round(unitHpp * item.qtyTerjual);
      estimatedHpp += lineHpp;

      const curr = productAgg.get(item.productId) ?? {
        nama_produk: item.product?.namaProduk || `Produk #${item.productId}`,
        kategori: item.product?.kategori || "-",
        qty: 0,
        omzet: 0,
        hpp: 0,
      };
      curr.qty += item.qtyTerjual;
      curr.omzet += item.subtotal;
      curr.hpp += lineHpp;
      productAgg.set(item.productId, curr);
    }
  }

  const totalExpense = expenses.reduce((acc, e) => acc + e.nominal, 0);
  const grossProfit = totalRevenue - estimatedHpp;
  const netProfit = totalRevenue - totalExpense;
  const grossMarginPct = totalRevenue > 0 ? Math.round((grossProfit / totalRevenue) * 1000) / 10 : 0;
  const netMarginPct = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 1000) / 10 : 0;

  const totalPayDenom = totalRevenue || 1;
  const paymentBreakdown = {
    Tunai: {
      total: paymentRaw.Tunai.total,
      transaksi: paymentRaw.Tunai.transaksi,
      persentase: Math.round((paymentRaw.Tunai.total / totalPayDenom) * 1000) / 10,
    },
    QRIS: {
      total: paymentRaw.QRIS.total,
      transaksi: paymentRaw.QRIS.transaksi,
      persentase: Math.round((paymentRaw.QRIS.total / totalPayDenom) * 1000) / 10,
    },
    Transfer: {
      total: paymentRaw.Transfer.total,
      transaksi: paymentRaw.Transfer.transaksi,
      persentase: Math.round((paymentRaw.Transfer.total / totalPayDenom) * 1000) / 10,
    },
  };

  const expenseMap = new Map<string, { kategori: string; total: number; count: number }>();
  for (const e of expenses) {
    const curr = expenseMap.get(e.kategori) ?? { kategori: e.kategori, total: 0, count: 0 };
    curr.total += e.nominal;
    curr.count += 1;
    expenseMap.set(e.kategori, curr);
  }
  const expenseByCategory = Array.from(expenseMap.values()).sort((a, b) => b.total - a.total);

  const allProducts = Array.from(productAgg.values())
    .map((p) => ({ ...p, labaKotor: p.omzet - p.hpp }))
    .sort((a, b) => b.omzet - a.omzet);

  const topProducts = allProducts.slice(0, 8);

  return {
    sales,
    expenses,
    allProducts,
    summary: {
      dari: dari || null,
      sampai: sampai || null,
      totalRevenue,
      estimatedHpp,
      grossProfit,
      grossMarginPct,
      totalExpense,
      netProfit,
      netMarginPct,
      salesCount: sales.length,
      expensesCount: expenses.length,
      paymentBreakdown,
      expenseByCategory,
      topProducts,
    },
  };
}

router.get("/summary", asyncHandler(async (req, res) => {
  const { dari, sampai } = parseDateRange(req.query as Record<string, unknown>);
  const { sales, summary } = await computeSummary(req.storeId, dari, sampai);

  if (req.query.format === "csv") {
    const header = "Nomor Invoice,Tanggal,Metode Pembayaran,Total Pemasukan,Operator,Catatan\n";
    const rows = sales
      .map(
        (s) =>
          [
            csvCell(s.nomorInvoice),
            csvCell(s.tanggalTransaksi.toISOString().slice(0, 10)),
            csvCell(s.metodePembayaran),
            s.totalPemasukan,
            csvCell(s.user?.name ?? "Admin"),
            csvCell(s.catatan ?? ""),
          ].join(",")
      )
      .join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="laporan-sales-${req.storeId}.csv"`
    );
    res.send(`\uFEFF${header}${rows}`);
    return;
  }

  res.json(summary);
}));

router.get("/statement", asyncHandler(async (req, res) => {
  const { dari, sampai } = parseDateRange(req.query as Record<string, unknown>);
  const [{ sales, expenses, allProducts, summary }, landing] = await Promise.all([
    computeSummary(req.storeId, dari, sampai),
    prisma.landingContent.findUnique({
      where: { storeId: req.storeId },
      select: {
        storeName: true,
        alamatLapak: true,
        alamatRumah: true,
        whatsappDisplay: true,
      },
    }),
  ]);

  const docStart = (dari || "ALL").replace(/-/g, "");
  const docEnd = (sampai || "ALL").replace(/-/g, "");
  const documentNumber = `LK-${docStart}-${docEnd}`;

  const salesLedger = [...sales].reverse().map((s) => {
    const totalQty = s.items.reduce((acc, item) => acc + item.qtyTerjual, 0);
    const itemsSummary = s.items
      .map((item) => `${item.product?.namaProduk || `Produk #${item.productId}`} x${item.qtyTerjual}`)
      .join(", ");
    return {
      id: s.id,
      nomorInvoice: s.nomorInvoice,
      tanggalTransaksi: s.tanggalTransaksi.toISOString(),
      metodePembayaran: s.metodePembayaran,
      totalPemasukan: s.totalPemasukan,
      operator: s.user?.name ?? "Admin",
      catatan: s.catatan ?? null,
      totalQty,
      itemsSummary,
    };
  });

  const expensesLedger = [...expenses].reverse().map((e) => ({
    id: e.id,
    tanggalPengeluaran: e.tanggalPengeluaran.toISOString(),
    namaPengeluaran: e.namaPengeluaran,
    kategori: e.kategori,
    nominal: e.nominal,
    operator: e.user?.name ?? "Admin",
    keterangan: e.keterangan ?? null,
  }));

  res.json({
    documentNumber,
    generatedAt: new Date().toISOString(),
    printedBy: {
      name: req.user?.name ?? "Administrator",
      email: req.user?.email ?? "",
    },
    store: {
      storeId: req.storeId,
      name: landing?.storeName || "Sate Ayam Ponorogo Mas Yudi",
      address: landing?.alamatLapak || landing?.alamatRumah || "",
      phone: landing?.whatsappDisplay || "",
    },
    summary,
    allProducts,
    salesLedger,
    expensesLedger,
  });
}));

router.get("/export", asyncHandler(async (req, res) => {
  const type = String(req.query.type || "sales");
  const { dari, sampai } = parseDateRange(req.query as Record<string, unknown>);

  let csv = "";
  let filename = `laporan-${type}-${req.storeId}.csv`;

  if (type === "expenses") {
    const { expenses } = await computeSummary(req.storeId, dari, sampai);
    const header = "Tanggal,Nama Pengeluaran,Kategori,Nominal,Operator,Keterangan\n";
    const rows = expenses
      .map((e) =>
        [
          csvCell(e.tanggalPengeluaran.toISOString().slice(0, 10)),
          csvCell(e.namaPengeluaran),
          csvCell(e.kategori),
          e.nominal,
          csvCell(e.user?.name ?? "Admin"),
          csvCell(e.keterangan ?? ""),
        ].join(",")
      )
      .join("\n");
    csv = header + rows;
  } else if (type === "stock-logs") {
    const logs = await prisma.stockLog.findMany({
      where: {
        inventoryItem: { storeId: req.storeId },
        ...(dari || sampai
          ? {
              createdAt: {
                ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
                ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
              },
            }
          : {}),
      },
      include: {
        inventoryItem: true,
        user: { select: { name: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    const header = "Waktu,Kode Item,Nama Item,Jenis Mutasi,Jumlah,Satuan,Operator,Keterangan\n";
    const rows = logs
      .map((l) =>
        [
          csvCell(l.createdAt.toISOString()),
          csvCell(l.inventoryItem?.kodeItem ?? ""),
          csvCell(l.inventoryItem?.namaItem ?? ""),
          csvCell(l.jenisMutasi),
          Number(l.jumlah),
          csvCell(l.inventoryItem?.satuan ?? ""),
          csvCell(l.user?.name ?? "Sistem"),
          csvCell(l.keterangan ?? ""),
        ].join(",")
      )
      .join("\n");
    csv = header + rows;
  } else if (type === "pnl") {
    const { summary } = await computeSummary(req.storeId, dari, sampai);
    const lines = [
      "Metrik,Nilai",
      `${csvCell("Periode Dari")},${csvCell(summary.dari ?? "Semua")}`,
      `${csvCell("Periode Sampai")},${csvCell(summary.sampai ?? "Semua")}`,
      `${csvCell("Total Omzet (Penjualan)")},${summary.totalRevenue}`,
      `${csvCell("Jumlah Transaksi Penjualan")},${summary.salesCount}`,
      `${csvCell("Estimasi HPP (BOM)")},${summary.estimatedHpp}`,
      `${csvCell("Laba Kotor (Omzet - HPP)")},${summary.grossProfit}`,
      `${csvCell("Margin Kotor (%)")},${summary.grossMarginPct}`,
      `${csvCell("Total Pengeluaran Operasional")},${summary.totalExpense}`,
      `${csvCell("Jumlah Catatan Pengeluaran")},${summary.expensesCount}`,
      `${csvCell("Laba Bersih (Omzet - Pengeluaran)")},${summary.netProfit}`,
      `${csvCell("Margin Bersih (%)")},${summary.netMarginPct}`,
      "",
      "Metode Pembayaran,Total,Transaksi,Persentase (%)",
      `Tunai,${summary.paymentBreakdown.Tunai.total},${summary.paymentBreakdown.Tunai.transaksi},${summary.paymentBreakdown.Tunai.persentase}`,
      `QRIS,${summary.paymentBreakdown.QRIS.total},${summary.paymentBreakdown.QRIS.transaksi},${summary.paymentBreakdown.QRIS.persentase}`,
      `Transfer,${summary.paymentBreakdown.Transfer.total},${summary.paymentBreakdown.Transfer.transaksi},${summary.paymentBreakdown.Transfer.persentase}`,
      "",
      "Kategori Pengeluaran,Total,Jumlah Catatan",
      ...summary.expenseByCategory.map((c) => `${csvCell(c.kategori)},${c.total},${c.count}`),
    ];
    csv = lines.join("\n");
  } else {
    filename = `laporan-sales-${req.storeId}.csv`;
    const { sales } = await computeSummary(req.storeId, dari, sampai);
    const header = "Nomor Invoice,Tanggal,Metode Pembayaran,Total Pemasukan,Operator,Catatan\n";
    const rows = sales
      .map((s) =>
        [
          csvCell(s.nomorInvoice),
          csvCell(s.tanggalTransaksi.toISOString().slice(0, 10)),
          csvCell(s.metodePembayaran),
          s.totalPemasukan,
          csvCell(s.user?.name ?? "Admin"),
          csvCell(s.catatan ?? ""),
        ].join(",")
      )
      .join("\n");
    csv = header + rows;
  }

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(`\uFEFF${csv}`);
}));

export default router;
