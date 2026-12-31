import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { writeAuditLog } from "../../utils/auditLogger";

const router = Router();

router.use(authMiddleware, roleMiddleware(["admin"]));

router.get("/", async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
  const perPage = 15;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const kategori = typeof req.query.kategori === "string" ? req.query.kategori : "";
  const dari = typeof req.query.dari === "string" && req.query.dari !== "" ? req.query.dari : "";
  const sampai = typeof req.query.sampai === "string" && req.query.sampai !== "" ? req.query.sampai : "";

  const where = {
    storeId: req.storeId,
    ...(search
      ? {
          OR: [
            { namaPengeluaran: { contains: search, mode: "insensitive" as const } },
            { keterangan: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(kategori ? { kategori } : {}),
    ...(dari || sampai
      ? {
          tanggalPengeluaran: {
            ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
            ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
          },
        }
      : {}),
  };

  const [agg, rawExpenses] = await Promise.all([
    prisma.expense.aggregate({
      where,
      _sum: { nominal: true },
      _count: { _all: true },
    }),
    prisma.expense.findMany({
      where,
      include: { user: { select: { id: true, name: true } } },
      orderBy: [{ tanggalPengeluaran: "desc" }, { id: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);

  const totalFilteredCount = agg._count._all;
  const totalFilteredNominal = agg._sum.nominal ?? 0;

  res.json({
    expenses: {
      data: rawExpenses.map((e) => ({
        id: e.id,
        nama_pengeluaran: e.namaPengeluaran,
        kategori: e.kategori,
        nominal: e.nominal,
        tanggal_pengeluaran: e.tanggalPengeluaran.toISOString().slice(0, 10),
        keterangan: e.keterangan,
        user: e.user,
      })),
      total: totalFilteredCount,
      current_page: page,
      last_page: Math.max(1, Math.ceil(totalFilteredCount / perPage)),
      per_page: perPage,
    },
    totalFilteredNominal,
    totalFilteredCount,
  });
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const expense = await prisma.expense.findFirst({
    where: { id, storeId: req.storeId },
  });
  if (!expense) {
    res.status(404).json({ message: "Catatan pengeluaran tidak ditemukan." });
    return;
  }
  res.json({
    expense: {
      id: expense.id,
      nama_pengeluaran: expense.namaPengeluaran,
      kategori: expense.kategori,
      nominal: expense.nominal,
      tanggal_pengeluaran: expense.tanggalPengeluaran.toISOString().slice(0, 10),
      keterangan: expense.keterangan,
    },
  });
});

const expenseSchema = z.object({
  nama_pengeluaran: z.string().min(1, "Nama pengeluaran wajib diisi.").max(160),
  kategori: z.enum(["Bahan Baku", "Operasional", "Perlengkapan", "Lainnya"]),
  nominal: z.coerce.number().int().min(1, "Nominal harus lebih dari 0."),
  tanggal_pengeluaran: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
  keterangan: z.string().max(1000).nullable().optional(),
});

router.post("/", async (req, res) => {
  const parsed = expenseSchema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "nama_pengeluaran");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors });
    return;
  }

  const created = await prisma.expense.create({
    data: {
      storeId: req.storeId,
      userId: req.user!.id,
      namaPengeluaran: parsed.data.nama_pengeluaran.trim(),
      kategori: parsed.data.kategori,
      nominal: parsed.data.nominal,
      tanggalPengeluaran: new Date(`${parsed.data.tanggal_pengeluaran}T00:00:00.000Z`),
      keterangan: parsed.data.keterangan?.trim() || null,
    },
  });

  res.status(201).json({
    message: `Pengeluaran "${created.namaPengeluaran}" berhasil dicatat.`,
  });
});

router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = expenseSchema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "nama_pengeluaran");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors });
    return;
  }

  const target = await prisma.expense.findFirst({ where: { id, storeId: req.storeId } });
  if (!target) {
    res.status(404).json({ message: "Catatan pengeluaran tidak ditemukan." });
    return;
  }

  const updated = await prisma.expense.update({
    where: { id },
    data: {
      namaPengeluaran: parsed.data.nama_pengeluaran.trim(),
      kategori: parsed.data.kategori,
      nominal: parsed.data.nominal,
      tanggalPengeluaran: new Date(`${parsed.data.tanggal_pengeluaran}T00:00:00.000Z`),
      keterangan: parsed.data.keterangan?.trim() || null,
    },
  });

  await writeAuditLog(req, {
    action: "EXPENSE_UPDATE",
    entity: "expense",
    entityId: updated.id,
    summary: `Memperbarui pengeluaran "${updated.namaPengeluaran}" (Rp ${target.nominal.toLocaleString("id-ID")} → Rp ${updated.nominal.toLocaleString("id-ID")}, kategori ${updated.kategori}).`,
  });

  res.json({
    message: `Pengeluaran "${updated.namaPengeluaran}" berhasil diperbarui.`,
  });
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const target = await prisma.expense.findFirst({ where: { id, storeId: req.storeId } });
  if (!target) {
    res.status(404).json({ message: "Catatan pengeluaran tidak ditemukan." });
    return;
  }

  await prisma.expense.delete({ where: { id } });
  await writeAuditLog(req, {
    action: "EXPENSE_DELETE",
    entity: "expense",
    entityId: target.id,
    summary: `Menghapus pengeluaran "${target.namaPengeluaran}" sebesar Rp ${target.nominal.toLocaleString("id-ID")}.`,
  });
  res.json({ message: `Pengeluaran "${target.namaPengeluaran}" berhasil dihapus.` });
});

export default router;
