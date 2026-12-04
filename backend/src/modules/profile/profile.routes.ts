import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";

const router = Router();

router.use(authMiddleware);

router.get("/", async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, name: true, email: true, role: true, emailVerifiedAt: true },
  });
  res.json({ user });
});

router.patch("/", async (req, res) => {
  const schema = z.object({
    name: z.string().min(1, "Name wajib diisi.").max(255),
    email: z.string().email("Format email tidak valid.").max(255),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "name");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Validasi gagal.", errors });
    return;
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const duplicate = await prisma.user.findFirst({
    where: { email: normalizedEmail, NOT: { id: req.user!.id } },
  });

  if (duplicate) {
    res.status(422).json({
      message: "Email sudah digunakan akun lain.",
      errors: { email: ["Email sudah digunakan akun lain."] },
    });
    return;
  }

  const currentUser = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  const emailChanged = currentUser.email !== normalizedEmail;

  const updated = await prisma.user.update({
    where: { id: req.user!.id },
    data: {
      name: parsed.data.name.trim(),
      email: normalizedEmail,
      emailVerifiedAt: emailChanged ? null : currentUser.emailVerifiedAt,
    },
    select: { id: true, name: true, email: true, role: true, storeId: true },
  });

  res.json({ status: "profile-updated", user: updated });
});

router.put("/password", async (req, res) => {
  const schema = z.object({
    current_password: z.string().min(1, "Current password wajib diisi."),
    password: z.string().min(8, "Password baru minimal 8 karakter."),
    password_confirmation: z.string(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "password");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Validasi password gagal.", errors });
    return;
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
  const validCurrent = await bcrypt.compare(parsed.data.current_password, user.password);
  if (!validCurrent) {
    res.status(422).json({
      message: "Current password tidak sesuai.",
      errors: { current_password: ["Password saat ini tidak sesuai."] },
    });
    return;
  }

  if (parsed.data.password !== parsed.data.password_confirmation) {
    res.status(422).json({
      message: "Konfirmasi password tidak cocok.",
      errors: { password_confirmation: ["Konfirmasi password tidak cocok."] },
    });
    return;
  }

  const hashedPassword = await bcrypt.hash(parsed.data.password, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { password: hashedPassword },
  });

  res.json({ status: "password-updated" });
});

router.delete("/", async (req, res) => {
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });

  if (!password || !(await bcrypt.compare(password, user.password))) {
    res.status(422).json({
      message: "Password konfirmasi salah.",
      errors: { password: ["Password yang dimasukkan tidak sesuai."] },
    });
    return;
  }

  await prisma.user.delete({ where: { id: user.id } });
  res.clearCookie("sate_auth_token", { path: "/" });
  res.json({ message: "Akun berhasil dihapus." });
});

export default router;
