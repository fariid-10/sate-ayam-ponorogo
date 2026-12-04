import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authMiddleware, signAuthToken } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid."),
  password: z.string().min(1, "Password wajib diisi."),
  remember: z.boolean().optional().default(false),
});

const registerSchema = z.object({
  name: z.string().min(1, "Nama lengkap wajib diisi.").max(255),
  email: z.string().email("Format email tidak valid.").max(255),
  password: z.string().min(8, "Password minimal 8 karakter."),
  password_confirmation: z.string(),
  role: z.enum(["admin", "kasir"]).optional().default("admin"),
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
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });

  if (!user || !(await bcrypt.compare(password, user.password))) {
    res.status(422).json({
      message: "Email atau password yang dimasukkan tidak sesuai.",
      errors: { email: ["Email atau password yang dimasukkan tidak sesuai."] },
    });
    return;
  }

  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    storeId: user.storeId,
  };

  const token = signAuthToken(payload, remember);

  res.cookie("sate_auth_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: remember ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000,
    path: "/",
  });

  res.json({
    message: "Berhasil masuk.",
    token,
    user: payload,
  });
}));

router.post("/register", asyncHandler(async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "name");
      fieldErrors[key] = [...(fieldErrors[key] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors: fieldErrors });
    return;
  }

  const { name, email, password, password_confirmation, role } = parsed.data;
  if (password !== password_confirmation) {
    res.status(422).json({
      message: "Konfirmasi password tidak cocok.",
      errors: { password: ["Konfirmasi password tidak cocok."] },
    });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const exists = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (exists) {
    res.status(422).json({
      message: "Email sudah terdaftar.",
      errors: { email: ["Email sudah terdaftar."] },
    });
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      emailVerifiedAt: new Date(),
      storeId: req.storeId || "sate-mas-yudi",
    },
  });

  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    storeId: user.storeId,
  };

  const token = signAuthToken(payload, false);
  res.cookie("sate_auth_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 24 * 60 * 60 * 1000,
    path: "/",
  });

  res.status(201).json({
    message: "Akun berhasil didaftarkan.",
    token,
    user: payload,
  });
}));

router.post("/forgot-password", async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  if (!email) {
    res.status(422).json({
      message: "Email wajib diisi.",
      errors: { email: ["Email wajib diisi."] },
    });
    return;
  }
  res.json({
    status: "Jika email terdaftar di sistem, tautan instruksi reset password telah dicatat ke sistem.",
  });
});

router.post("/logout", (_req, res) => {
  res.clearCookie("sate_auth_token", { path: "/" });
  res.json({ message: "Berhasil keluar dari sesi." });
});

router.get("/me", authMiddleware, asyncHandler(async (req, res) => {
  const lowStockCount = await prisma.inventoryItem.count({
    where: {
      storeId: req.storeId,
    },
  });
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
    totalInventoryItems: lowStockCount,
  });
}));

// Admin cashier user management (for Settings page)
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
  password: z.string().min(8, "Password minimal 8 karakter."),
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
    const created = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: parsed.data.role,
        emailVerifiedAt: new Date(),
        storeId: req.storeId || "sate-mas-yudi",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    res.status(201).json({
      message: `Akun ${created.role} (${created.name}) berhasil dibuat.`,
      user: created,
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
    });
    if (!target) {
      res.status(404).json({ message: "Akun tidak ditemukan." });
      return;
    }

    await prisma.user.delete({ where: { id } });
    res.json({ message: `Akun ${target.name} berhasil dihapus.` });
  })
);

export default router;
