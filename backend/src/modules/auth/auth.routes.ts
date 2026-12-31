import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../config/database";
import {
  authMiddleware,
  extractRequestToken,
  getAuthCookieOptions,
  signAuthToken,
  verifyRawToken,
} from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import {
  checkLoginLockout,
  createRateLimiter,
  getClientIp,
  recordLoginFailure,
  recordLoginSuccess,
} from "../../middlewares/rateLimiter";
import { asyncHandler } from "../../utils/asyncHandler";
import { writeAuditLog } from "../../utils/auditLogger";
import { formatAccountCode } from "../../utils/shiftCalc";

const router = Router();

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid.").max(160),
  password: z.string().min(1, "Password wajib diisi.").max(200),
  remember: z.boolean().optional().default(false),
});

const forgotPasswordLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyPrefix: "forgot-pw",
  message: "Terlalu banyak permintaan. Hubungi administrator toko untuk reset kata sandi.",
});

router.post("/login", asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "email");
      fieldErrors[key] = [...(fieldErrors[key] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors: fieldErrors });
    return;
  }

  const { email, password, remember } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();
  const clientIp = getClientIp(req);

  const lockout = checkLoginLockout(clientIp, normalizedEmail);
  if (lockout.locked) {
    res.setHeader("Retry-After", String(lockout.retryAfterSeconds));
    const mins = Math.ceil(lockout.retryAfterSeconds / 60);
    res.status(429).json({
      message: `Terlalu banyak percobaan login gagal. Coba kembali dalam ${mins} menit.`,
      errors: {
        email: [`Terlalu banyak percobaan login gagal. Coba kembali dalam ${mins} menit.`],
      },
    });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

  if (!user || !(await bcrypt.compare(password, user.password))) {
    recordLoginFailure(clientIp, normalizedEmail);
    res.status(422).json({
      message: "Email atau password yang dimasukkan tidak sesuai.",
      errors: { email: ["Email atau password yang dimasukkan tidak sesuai."] },
    });
    return;
  }

  if (!user.isActive) {
    recordLoginFailure(clientIp, normalizedEmail);
    res.status(403).json({
      message: "Akun ini sedang dinonaktifkan oleh administrator.",
      errors: { email: ["Akun ini sedang dinonaktifkan oleh administrator."] },
    });
    return;
  }

  recordLoginSuccess(clientIp, normalizedEmail);

  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    kodeAkun: user.kodeAkun,
    storeId: user.storeId,
  };

  const token = signAuthToken({ ...payload, tokenVersion: user.tokenVersion }, remember);

  res.cookie("sate_auth_token", token, getAuthCookieOptions(remember));

  res.json({
    message: "Berhasil masuk.",
    user: payload,
  });
}));

// Public registration is permanently disabled for dedicated UMKM bundles
router.post("/register", (_req, res) => {
  res.status(403).json({
    message:
      "Registrasi publik dinonaktifkan. Akun staf hanya dapat dibuat oleh Administrator melalui menu Pengaturan.",
  });
});

router.post("/forgot-password", forgotPasswordLimiter, (_req, res) => {
  res.status(200).json({
    status:
      "Demi keamanan sistem internal, reset kata sandi kasir dilakukan oleh Administrator toko di menu Pengaturan. Untuk reset akun Administrator, hubungi Tim Maintenance.",
  });
});

router.post("/logout", asyncHandler(async (req, res) => {
  const token = extractRequestToken(req);
  if (token) {
    const decoded = verifyRawToken(token);
    if (decoded?.id) {
      await prisma.user
        .update({
          where: { id: decoded.id },
          data: { tokenVersion: { increment: 1 } },
        })
        .catch(() => {});
    }
  }
  res.clearCookie("sate_auth_token", { path: "/" });
  res.json({ message: "Berhasil keluar dari sesi." });
}));

router.get("/me", authMiddleware, asyncHandler(async (req, res) => {
  const items = await prisma.inventoryItem.findMany({
    where: { storeId: req.storeId },
    select: { stokTersedia: true, batasMinimum: true },
  });
  const lowStockBadgeCount = items.filter(
    (i) => Number(i.stokTersedia) <= Number(i.batasMinimum)
  ).length;

  res.json({
    user: req.user,
    lowStockBadgeCount,
    totalInventoryItems: items.length,
  });
}));

// Admin user management (for Settings page)
router.get(
  "/users",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const users = await prisma.user.findMany({
      where: { storeId: req.storeId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { id: "asc" },
    });
    res.json({ users });
  })
);

const createUserSchema = z.object({
  name: z.string().min(1, "Nama lengkap wajib diisi.").max(120),
  email: z.string().email("Format email tidak valid.").max(160),
  password: z.string().min(8, "Password minimal 8 karakter.").max(200),
  role: z.enum(["admin", "kasir"]).default("kasir"),
});

router.post(
  "/users",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Validasi data akun gagal.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const exists = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (exists) {
      res.status(422).json({
        message: "Email sudah digunakan akun lain.",
        errors: { email: ["Email sudah digunakan akun lain."] },
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(parsed.data.password, 12);
    const sameRoleCount = await prisma.user.count({
      where: { role: parsed.data.role },
    });
    const kodeAkun = formatAccountCode(parsed.data.role, sameRoleCount + 1);
    const created = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: parsed.data.role,
        kodeAkun,
        isActive: true,
        tokenVersion: 1,
        emailVerifiedAt: new Date(),
        storeId: req.storeId || "sate-mas-yudi",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        kodeAkun: true,
        isActive: true,
        createdAt: true,
      },
    });

    await writeAuditLog(req, {
      action: "USER_CREATE",
      entity: "user",
      entityId: created.id,
      summary: `Menambah akun baru ${created.name} (${created.email}) dengan role ${created.role}.`,
    });

    res.status(201).json({
      message: `Akun ${created.role} (${created.name}) berhasil dibuat.`,
      user: created,
    });
  })
);

const updateUserSchema = z.object({
  name: z.string().trim().min(1, "Nama lengkap wajib diisi.").max(120).optional(),
  email: z.string().trim().email("Format email tidak valid.").max(160).optional(),
  role: z.enum(["admin", "kasir"]).optional(),
  is_active: z.boolean().optional(),
  password: z.string().min(8, "Password baru minimal 8 karakter.").max(200).optional().or(z.literal("")),
});

router.patch(
  "/users/:id",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "ID akun tidak valid." });
      return;
    }

    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Validasi pembaruan akun gagal.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const target = await prisma.user.findFirst({
      where: { id, storeId: req.storeId },
    });
    if (!target) {
      res.status(404).json({ message: "Akun tidak ditemukan." });
      return;
    }

    const isSelf = req.user?.id === id;
    if (isSelf && parsed.data.role && parsed.data.role !== "admin") {
      res.status(422).json({
        message: "Tidak dapat menurunkan role akun Anda sendiri yang sedang digunakan.",
      });
      return;
    }
    if (isSelf && parsed.data.is_active === false) {
      res.status(422).json({
        message: "Tidak dapat menonaktifkan akun Anda sendiri yang sedang digunakan.",
      });
      return;
    }

    let nextEmail: string | undefined;
    if (parsed.data.email) {
      const normalized = parsed.data.email.toLowerCase();
      if (normalized !== target.email) {
        const duplicate = await prisma.user.findFirst({
          where: { email: normalized, NOT: { id } },
        });
        if (duplicate) {
          res.status(422).json({
            message: "Email sudah digunakan akun lain.",
            errors: { email: ["Email sudah digunakan akun lain."] },
          });
          return;
        }
        nextEmail = normalized;
      }
    }

    const hasNewPassword = Boolean(parsed.data.password && parsed.data.password.trim() !== "");
    const newPassword = hasNewPassword
      ? await bcrypt.hash(parsed.data.password!, 12)
      : undefined;

    const shouldRevokeSessions =
      hasNewPassword ||
      (parsed.data.role !== undefined && parsed.data.role !== target.role) ||
      parsed.data.is_active === false;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(nextEmail !== undefined ? { email: nextEmail } : {}),
        ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
        ...(parsed.data.is_active !== undefined ? { isActive: parsed.data.is_active } : {}),
        ...(newPassword !== undefined ? { password: newPassword } : {}),
        ...(shouldRevokeSessions ? { tokenVersion: { increment: 1 } } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        tokenVersion: true,
        createdAt: true,
      },
    });

    // If admin reset their own password, re-issue fresh session cookie
    if (isSelf && hasNewPassword) {
      const newToken = signAuthToken(
        {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          role: updated.role,
          storeId: req.storeId,
          tokenVersion: updated.tokenVersion,
        },
        false
      );
      res.cookie("sate_auth_token", newToken, getAuthCookieOptions(false));
    }

    const changeNotes: string[] = [];
    if (parsed.data.name !== undefined && parsed.data.name !== target.name) changeNotes.push(`nama -> ${updated.name}`);
    if (nextEmail !== undefined) changeNotes.push(`email -> ${updated.email}`);
    if (parsed.data.role !== undefined && parsed.data.role !== target.role) changeNotes.push(`role ${target.role} -> ${updated.role}`);
    if (parsed.data.is_active !== undefined && parsed.data.is_active !== target.isActive) changeNotes.push(updated.isActive ? "diaktifkan" : "dinonaktifkan");
    if (hasNewPassword) changeNotes.push("reset kata sandi");

    await writeAuditLog(req, {
      action: "USER_UPDATE",
      entity: "user",
      entityId: updated.id,
      summary: `Memperbarui akun ${updated.name} (${changeNotes.join(", ") || "tidak ada perubahan"}).`,
    });

    res.json({
      message: `Akun ${updated.name} berhasil diperbarui.`,
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        isActive: updated.isActive,
        createdAt: updated.createdAt,
      },
    });
  })
);

router.delete(
  "/users/:id",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (req.user?.id === id) {
      res.status(422).json({
        message: "Tidak dapat menghapus akun Anda sendiri yang sedang digunakan.",
      });
      return;
    }

    const target = await prisma.user.findFirst({
      where: { id, storeId: req.storeId },
      include: {
        _count: {
          select: { sales: true, expenses: true, stockLogs: true, shifts: true },
        },
      },
    });
    if (!target) {
      res.status(404).json({ message: "Akun tidak ditemukan." });
      return;
    }

    const totalRelations =
      target._count.sales +
      target._count.expenses +
      target._count.stockLogs +
      target._count.shifts;

    if (totalRelations > 0) {
      res.status(422).json({
        message:
          "Akun ini memiliki riwayat transaksi/aktivitas sehingga tidak dapat dihapus permanen. Gunakan tombol Nonaktifkan agar data audit tetap utuh.",
      });
      return;
    }

    await prisma.user.delete({ where: { id } });
    await writeAuditLog(req, {
      action: "USER_DELETE",
      entity: "user",
      entityId: target.id,
      summary: `Menghapus permanen akun ${target.name} (${target.email}, role ${target.role}).`,
    });
    res.json({ message: `Akun ${target.name} berhasil dihapus.` });
  })
);

export default router;
