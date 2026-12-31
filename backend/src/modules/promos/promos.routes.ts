import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { createRateLimiter } from "../../middlewares/rateLimiter";
import { asyncHandler } from "../../utils/asyncHandler";
import { writeAuditLog } from "../../utils/auditLogger";

const router = Router();

const publicPromoLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  keyPrefix: "promos-public",
});

function parseOptionalDate(val: string | null | undefined, endOfDay = false): Date | null {
  if (!val || !val.trim()) return null;
  const trimmed = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  }
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d;
}

function serializePromo(p: {
  id: number;
  storeId: string;
  badge: string;
  title: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
  startsAt: Date | null;
  endsAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: p.id,
    badge: p.badge,
    title: p.title,
    description: p.description,
    is_active: p.isActive,
    sort_order: p.sortOrder,
    starts_at: p.startsAt ? p.startsAt.toISOString() : null,
    ends_at: p.endsAt ? p.endsAt.toISOString() : null,
    created_at: p.createdAt.toISOString(),
    updated_at: p.updatedAt.toISOString(),
  };
}

// Public active promos for Customer Self-Order (/cart PromoSlider)
router.get(
  "/public",
  publicPromoLimiter,
  asyncHandler(async (req, res) => {
    const now = new Date();
    const promos = await prisma.promoBanner.findMany({
      where: {
        storeId: req.storeId,
        isActive: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: [{ sortOrder: "asc" }, { id: "desc" }],
      take: 10,
    });

    res.json({ promos: promos.map(serializePromo) });
  })
);

// Admin-only CRUD below
router.use(authMiddleware, roleMiddleware(["admin"]));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const promos = await prisma.promoBanner.findMany({
      where: { storeId: req.storeId },
      orderBy: [{ sortOrder: "asc" }, { id: "desc" }],
    });
    res.json({ promos: promos.map(serializePromo) });
  })
);

const createSchema = z.object({
  badge: z.string().trim().min(2, "Badge minimal 2 karakter.").max(50),
  title: z.string().trim().min(3, "Judul promo minimal 3 karakter.").max(120),
  description: z.string().trim().min(5, "Deskripsi promo minimal 5 karakter.").max(400),
  is_active: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(999).optional().default(0),
  starts_at: z.string().trim().optional().nullable(),
  ends_at: z.string().trim().optional().nullable(),
});

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Data promo banner belum lengkap.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const startsAt = parseOptionalDate(parsed.data.starts_at, false);
    const endsAt = parseOptionalDate(parsed.data.ends_at, true);

    if (startsAt && endsAt && endsAt < startsAt) {
      res.status(422).json({
        message: "Tanggal berakhir promo tidak boleh lebih awal dari tanggal mulai.",
      });
      return;
    }

    const created = await prisma.promoBanner.create({
      data: {
        storeId: req.storeId,
        badge: parsed.data.badge,
        title: parsed.data.title,
        description: parsed.data.description,
        isActive: parsed.data.is_active,
        sortOrder: parsed.data.sort_order,
        startsAt,
        endsAt,
      },
    });

    await writeAuditLog(req, {
      action: "PROMO_CREATE",
      entity: "promo",
      entityId: created.id,
      summary: `Menambahkan banner promo "${created.title}" (${created.isActive ? "Aktif" : "Nonaktif"}).`,
    });

    res.status(201).json({
      message: "Promo banner berhasil ditambahkan.",
      promo: serializePromo(created),
    });
  })
);

const updateSchema = z.object({
  badge: z.string().trim().min(2).max(50).optional(),
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(5).max(400).optional(),
  is_active: z.boolean().optional(),
  sort_order: z.coerce.number().int().min(0).max(999).optional(),
  starts_at: z.string().trim().optional().nullable(),
  ends_at: z.string().trim().optional().nullable(),
});

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "ID promo tidak valid." });
      return;
    }

    const existing = await prisma.promoBanner.findFirst({
      where: { id, storeId: req.storeId },
    });
    if (!existing) {
      res.status(404).json({ message: "Promo banner tidak ditemukan." });
      return;
    }

    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Data perubahan promo tidak valid.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const nextStartsAt =
      parsed.data.starts_at !== undefined
        ? parseOptionalDate(parsed.data.starts_at, false)
        : existing.startsAt;
    const nextEndsAt =
      parsed.data.ends_at !== undefined
        ? parseOptionalDate(parsed.data.ends_at, true)
        : existing.endsAt;

    if (nextStartsAt && nextEndsAt && nextEndsAt < nextStartsAt) {
      res.status(422).json({
        message: "Tanggal berakhir promo tidak boleh lebih awal dari tanggal mulai.",
      });
      return;
    }

    const updated = await prisma.promoBanner.update({
      where: { id },
      data: {
        ...(parsed.data.badge !== undefined ? { badge: parsed.data.badge } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.is_active !== undefined ? { isActive: parsed.data.is_active } : {}),
        ...(parsed.data.sort_order !== undefined ? { sortOrder: parsed.data.sort_order } : {}),
        ...(parsed.data.starts_at !== undefined ? { startsAt: nextStartsAt } : {}),
        ...(parsed.data.ends_at !== undefined ? { endsAt: nextEndsAt } : {}),
      },
    });

    await writeAuditLog(req, {
      action: "PROMO_UPDATE",
      entity: "promo",
      entityId: updated.id,
      summary: `Memperbarui banner promo "${updated.title}" (status: ${updated.isActive ? "Aktif" : "Nonaktif"}).`,
    });

    res.json({
      message: "Promo banner berhasil diperbarui.",
      promo: serializePromo(updated),
    });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "ID promo tidak valid." });
      return;
    }

    const existing = await prisma.promoBanner.findFirst({
      where: { id, storeId: req.storeId },
    });
    if (!existing) {
      res.status(404).json({ message: "Promo banner tidak ditemukan." });
      return;
    }

    await prisma.promoBanner.delete({ where: { id } });

    await writeAuditLog(req, {
      action: "PROMO_DELETE",
      entity: "promo",
      entityId: id,
      summary: `Menghapus banner promo "${existing.title}".`,
    });

    res.json({ message: "Promo banner berhasil dihapus." });
  })
);

export default router;
