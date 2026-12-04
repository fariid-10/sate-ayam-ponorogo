import { Router } from "express";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";

const router = Router();

router.use(authMiddleware, roleMiddleware(["admin"]));

router.get("/summary", async (req, res) => {
  const dari = typeof req.query.dari === "string" && req.query.dari !== "" ? req.query.dari : undefined;
  const sampai = typeof req.query.sampai === "string" && req.query.sampai !== "" ? req.query.sampai : undefined;

  const sales = await prisma.sale.findMany({
    where: {
      storeId: req.storeId,
      ...(dari || sampai
        ? {
            tanggalTransaksi: {
              ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
              ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
    },
    include: { user: { select: { name: true } }, items: { include: { product: true } } },
    orderBy: { tanggalTransaksi: "desc" },
  });

  const expenses = await prisma.expense.findMany({
    where: {
      storeId: req.storeId,
      ...(dari || sampai
        ? {
            tanggalPengeluaran: {
              ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
              ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
    },
    orderBy: { tanggalPengeluaran: "desc" },
  });

  const totalRevenue = sales.reduce((acc, s) => acc + s.totalPemasukan, 0);
  const totalExpense = expenses.reduce((acc, e) => acc + e.nominal, 0);

  if (req.query.format === "csv") {
    const header = "Nomor Invoice,Tanggal,Metode Pembayaran,Total Pemasukan,Operator,Catatan\n";
    const rows = sales
      .map(
        (s) =>
          `"${s.nomorInvoice}","${s.tanggalTransaksi.toISOString().slice(0, 10)}","${s.metodePembayaran}",${s.totalPemasukan},"${s.user?.name ?? "Admin"}","${(s.catatan ?? "").replace(/"/g, '""')}"`
      )
      .join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="laporan-penjualan-sate-mas-yudi.csv"');
    res.send(header + rows);
    return;
  }

  res.json({
    totalRevenue,
    totalExpense,
    netProfit: totalRevenue - totalExpense,
    salesCount: sales.length,
    expensesCount: expenses.length,
  });
});

export default router;
