import "dotenv/config";
import fs from "fs";
import path from "path";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { tenantResolver } from "./middlewares/tenantResolver";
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

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / Next.js proxy requests and configured origins
      callback(null, origin || true);
    },
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "12mb" }));
app.use(tenantResolver);

const uploadsDir = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir, { maxAge: "7d" }));

app.get("/api/v1/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "sate-ayam-ponorogo-backend",
    timestamp: new Date().toISOString(),
  });
});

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

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[Backend Error]", err);

  const errObj = err as { name?: string; code?: string; message?: string };
  if (
    errObj?.name === "PrismaClientInitializationError" ||
    errObj?.code === "P1001"
  ) {
    res.status(503).json({
      message:
        "Koneksi ke database PostgreSQL gagal. Pastikan container PostgreSQL aktif di port 5433 dan migrasi sudah dijalankan.",
    });
    return;
  }

  res.status(500).json({
    message: err instanceof Error ? err.message : "Terjadi kesalahan internal pada server.",
  });
});

app.listen(PORT, () => {
  console.log(`[Backend] API Sate Ayam Ponorogo Mas Yudi berjalan di http://localhost:${PORT}`);
});

export default app;
