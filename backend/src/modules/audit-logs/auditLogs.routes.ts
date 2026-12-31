import { Router } from "express";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

router.use(authMiddleware, roleMiddleware(["admin"]));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const perPage = 25;
    const entity = typeof req.query.entity === "string" && req.query.entity.trim() !== ""
      ? req.query.entity.trim()
      : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const dari = typeof req.query.dari === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.dari)
      ? req.query.dari
      : undefined;
    const sampai = typeof req.query.sampai === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.sampai)
      ? req.query.sampai
      : undefined;

    const where = {
      storeId: req.storeId,
      ...(entity ? { entity } : {}),
      ...(search
        ? {
            OR: [
              { summary: { contains: search, mode: "insensitive" as const } },
              { action: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
      ...(dari || sampai
        ? {
            createdAt: {
              ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
              ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
    };

    const [total, rawLogs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * perPage,
        take: perPage,
      }),
    ]);

    res.json({
      logs: {
        data: rawLogs,
        total,
        current_page: page,
        last_page: Math.max(1, Math.ceil(total / perPage)),
        per_page: perPage,
      },
    });
  })
);

export default router;
