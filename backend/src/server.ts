import "dotenv/config";
import fs from "fs";
import path from "path";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { prisma } from "./config/database";
import { tenantResolver } from "./middlewares/tenantResolver";
import { createRateLimiter } from "./middlewares/rateLimiter";
import authRoutes from "./modules/auth/auth.routes";
import profileRoutes from "./modules/profile/profile.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";
import inventoryRoutes from "./modules/inventory/inventory.routes";
import productsRoutes from "./modules/products/products.routes";
import salesRoutes from "./modules/sales/sales.routes";
import expensesRoutes from "./modules/expenses/expenses.routes";
import cmsRoutes from "./modules/landing-cms/cms.routes";
import ordersRoutes from "./modules/orders/orders.routes";
import paymentsRoutes from "./modules/payments/payments.routes";
import reportsRoutes from "./modules/reports/reports.routes";
import settingsRoutes from "./modules/settings/settings.routes";
import customersRoutes from "./modules/customers/customers.routes";
import auditLogsRoutes from "./modules/audit-logs/auditLogs.routes";
import promosRoutes from "./modules/promos/promos.routes";

const app = express();
const PORT = Number(process.env.PORT || 4000);

// Production secret sanity warnings
if (process.env.NODE_ENV === "production") {
  const jwtSecret = process.env.JWT_SECRET || "";
  if (jwtSecret.length < 32 || /change-me|local/i.test(jwtSecret)) {
    console.warn(
      "[Security Warning] JWT_SECRET terlalu lemah atau masih default! Segera ganti dengan random 32+ karakter (openssl rand -hex 32)."
    );
  }
  if (!process.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY.length < 32) {
    console.warn(
      "[Security Warning] ENCRYPTION_KEY belum diatur atau < 32 karakter! Segera isi dengan random hex 32 byte."
    );
  }
}

app.disable("x-powered-by");
app.set("trust proxy", 1);

// Security HTTP headers
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  if (process.env.COOKIE_SECURE === "true") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server / Next.js rewrite proxy / webhooks (no Origin header)
      if (!origin) {
        callback(null, true);
        return;
      }
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} tidak diizinkan oleh kebijakan CORS.`));
    },
    credentials: true,
  })
);

app.use(cookieParser());

// Higher JSON body limit strictly scoped to admin image upload endpoint
app.use("/api/v1/landing-cms/upload-image", express.json({ limit: "10mb" }));
// Tight default JSON body limit for all other endpoints
app.use(express.json({ limit: "1mb" }));

app.use(tenantResolver);

const uploadsDir = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir, { maxAge: "7d" }));

// General API rate limit (300 req / minute / IP)
const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 300,
  keyPrefix: "api",
  message: "Terlalu banyak permintaan API. Silakan tunggu sebentar.",
});

// Real healthcheck verifying PostgreSQL connectivity
app.get("/api/v1/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: "ok",
      database: "connected",
      service: "sate-ayam-ponorogo-backend",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: "degraded",
      database: "disconnected",
      service: "sate-ayam-ponorogo-backend",
      timestamp: new Date().toISOString(),
    });
  }
});

app.use("/api/v1", apiLimiter);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/profile", profileRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/inventory", inventoryRoutes);
app.use("/api/v1/products", productsRoutes);
app.use("/api/v1/sales", salesRoutes);
app.use("/api/v1/expenses", expensesRoutes);
app.use("/api/v1/landing-cms", cmsRoutes);
app.use("/api/v1/orders", ordersRoutes);
app.use("/api/v1/payments", paymentsRoutes);
app.use("/api/v1/reports", reportsRoutes);
app.use("/api/v1/settings", settingsRoutes);
app.use("/api/v1/customers", customersRoutes);
app.use("/api/v1/audit-logs", auditLogsRoutes);
app.use("/api/v1/promos", promosRoutes);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[Backend Error]", err);

  const errObj = err as { name?: string; code?: string; type?: string; message?: string };
  if (errObj?.type === "entity.too.large") {
    res.status(413).json({
      message: "Ukuran data permintaan melebihi batas maksimum server.",
    });
    return;
  }
  if (errObj?.message?.includes("kebijakan CORS")) {
    res.status(403).json({ message: errObj.message });
    return;
  }
  if (
    errObj?.name === "PrismaClientInitializationError" ||
    errObj?.code === "P1001"
  ) {
    res.status(503).json({
      message:
        "Koneksi ke database PostgreSQL gagal. Pastikan container PostgreSQL aktif dan migrasi sudah dijalankan.",
    });
    return;
  }

  res.status(500).json({
    message:
      process.env.NODE_ENV === "production"
        ? "Terjadi kesalahan internal pada server."
        : err instanceof Error
        ? err.message
        : "Terjadi kesalahan internal pada server.",
  });
});

app.listen(PORT, () => {
  console.log(`[Backend] API Sate Ayam Ponorogo Mas Yudi berjalan di http://localhost:${PORT}`);
});

export default app;
