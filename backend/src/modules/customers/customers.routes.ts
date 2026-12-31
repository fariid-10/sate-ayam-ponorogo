import { Router } from "express";
import { z } from "zod";
import type { CateringOrderStatus, CateringPaymentStatus } from "@prisma/client";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { writeAuditLog } from "../../utils/auditLogger";
import { formatYmd } from "../../utils/invoiceGen";

const router = Router();

router.use(authMiddleware, roleMiddleware(["admin"]));

function normalizeWa(raw: string | null | undefined): string {
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

function derivePaymentStatus(totalHarga: number, uangMukaDp: number): CateringPaymentStatus {
  if (totalHarga > 0 && uangMukaDp >= totalHarga) return "LUNAS";
  if (uangMukaDp > 0) return "DP_LUNAS";
  return "BELUM_DP";
}

function serializeCateringOrder(row: {
  id: number;
  kodePesanan: string;
  namaPemesan: string;
  noWhatsapp: string | null;
  namaAcara: string;
  tanggalAcara: Date;
  waktuAcara: string | null;
  lokasiPengiriman: string | null;
  rincianPaket: string;
  jumlahPorsi: number;
  totalHarga: number;
  uangMukaDp: number;
  statusBayar: CateringPaymentStatus;
  statusPesanan: CateringOrderStatus;
  catatan: string | null;
  createdAt: Date;
  updatedAt: Date;
  user?: { id: number; name: string } | null;
}) {
  return {
    id: row.id,
    kodePesanan: row.kodePesanan,
    namaPemesan: row.namaPemesan,
    noWhatsapp: row.noWhatsapp,
    namaAcara: row.namaAcara,
    tanggalAcara: row.tanggalAcara.toISOString().slice(0, 10),
    waktuAcara: row.waktuAcara,
    lokasiPengiriman: row.lokasiPengiriman,
    rincianPaket: row.rincianPaket,
    jumlahPorsi: row.jumlahPorsi,
    totalHarga: row.totalHarga,
    uangMukaDp: row.uangMukaDp,
    sisaBayar: Math.max(0, row.totalHarga - row.uangMukaDp),
    statusBayar: row.statusBayar,
    statusPesanan: row.statusPesanan,
    catatan: row.catatan,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    user: row.user ?? null,
  };
}

// GET /api/v1/customers/directory — Repeat Order Customer Directory
router.get(
  "/directory",
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";

    const [selfOrders, cateringOrders] = await Promise.all([
      prisma.customerOrder.findMany({
        where: {
          storeId: req.storeId,
          statusPesanan: { not: "DIBATALKAN" },
        },
        select: {
          namaPelanggan: true,
          noWhatsapp: true,
          totalBayar: true,
          createdAt: true,
        },
      }),
      prisma.cateringOrder.findMany({
        where: {
          storeId: req.storeId,
          statusPesanan: { not: "DIBATALKAN" },
        },
        select: {
          namaPemesan: true,
          noWhatsapp: true,
          totalHarga: true,
          createdAt: true,
        },
      }),
    ]);

    const map = new Map<
      string,
      {
        key: string;
        nama: string;
        noWhatsapp: string | null;
        totalSelfOrders: number;
        totalCateringOrders: number;
        totalOrders: number;
        totalSpent: number;
        lastOrderAt: string;
        sources: Set<string>;
      }
    >();

    const upsert = (
      rawName: string,
      rawWa: string | null,
      amount: number,
      date: Date,
      source: "Self-Order" | "Catering"
    ) => {
      const waNorm = normalizeWa(rawWa);
      const nameClean = rawName.trim() || "Pelanggan";
      const key = waNorm ? `wa:${waNorm}` : `name:${nameClean.toLowerCase()}`;
      const iso = date.toISOString();

      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          key,
          nama: nameClean,
          noWhatsapp: waNorm || null,
          totalSelfOrders: source === "Self-Order" ? 1 : 0,
          totalCateringOrders: source === "Catering" ? 1 : 0,
          totalOrders: 1,
          totalSpent: amount,
          lastOrderAt: iso,
          sources: new Set([source]),
        });
        return;
      }

      if (source === "Self-Order") existing.totalSelfOrders += 1;
      else existing.totalCateringOrders += 1;
      existing.totalOrders += 1;
      existing.totalSpent += amount;
      if (iso > existing.lastOrderAt) {
        existing.lastOrderAt = iso;
        existing.nama = nameClean;
      }
      if (!existing.noWhatsapp && waNorm) existing.noWhatsapp = waNorm;
      existing.sources.add(source);
    };

    for (const o of selfOrders) {
      upsert(o.namaPelanggan, o.noWhatsapp, o.totalBayar, o.createdAt, "Self-Order");
    }
    for (const c of cateringOrders) {
      upsert(c.namaPemesan, c.noWhatsapp, c.totalHarga, c.createdAt, "Catering");
    }

    let customers = Array.from(map.values()).map((c) => ({
      ...c,
      sources: Array.from(c.sources),
    }));

    if (search) {
      customers = customers.filter(
        (c) =>
          c.nama.toLowerCase().includes(search) ||
          (c.noWhatsapp && c.noWhatsapp.toLowerCase().includes(search))
      );
    }

    customers.sort((a, b) => {
      if (b.totalSpent !== a.totalSpent) return b.totalSpent - a.totalSpent;
      return b.lastOrderAt.localeCompare(a.lastOrderAt);
    });

    res.json({ customers });
  })
);

// GET /api/v1/customers/catering — List & KPI Summary
router.get(
  "/catering",
  asyncHandler(async (req, res) => {
    const status =
      typeof req.query.status === "string" && req.query.status !== ""
        ? (req.query.status as CateringOrderStatus)
        : undefined;
    const statusBayar =
      typeof req.query.status_bayar === "string" && req.query.status_bayar !== ""
        ? (req.query.status_bayar as CateringPaymentStatus)
        : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const upcoming = req.query.upcoming === "true";

    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const [filteredRows, allActiveRows] = await Promise.all([
      prisma.cateringOrder.findMany({
        where: {
          storeId: req.storeId,
          ...(status ? { statusPesanan: status } : {}),
          ...(statusBayar ? { statusBayar } : {}),
          ...(upcoming ? { tanggalAcara: { gte: todayStart } } : {}),
          ...(search
            ? {
                OR: [
                  { kodePesanan: { contains: search, mode: "insensitive" } },
                  { namaPemesan: { contains: search, mode: "insensitive" } },
                  { namaAcara: { contains: search, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: { user: { select: { id: true, name: true } } },
        orderBy: [{ tanggalAcara: "asc" }, { id: "desc" }],
      }),
      prisma.cateringOrder.findMany({
        where: {
          storeId: req.storeId,
          statusPesanan: { not: "DIBATALKAN" },
        },
        select: {
          tanggalAcara: true,
          statusPesanan: true,
          totalHarga: true,
          uangMukaDp: true,
        },
      }),
    ]);

    let upcomingCount = 0;
    let totalOmzet = 0;
    let totalDpMasuk = 0;
    let totalSisaPiutang = 0;

    for (const r of allActiveRows) {
      totalOmzet += r.totalHarga;
      totalDpMasuk += r.uangMukaDp;
      totalSisaPiutang += Math.max(0, r.totalHarga - r.uangMukaDp);
      if (r.tanggalAcara >= todayStart && r.statusPesanan !== "SELESAI") {
        upcomingCount += 1;
      }
    }

    res.json({
      orders: filteredRows.map(serializeCateringOrder),
      summary: {
        upcomingCount,
        totalOmzet,
        totalDpMasuk,
        totalSisaPiutang,
      },
    });
  })
);

const createCateringSchema = z.object({
  nama_pemesan: z.string().trim().min(1, "Nama pemesan wajib diisi.").max(120),
  no_whatsapp: z.string().trim().max(30).optional().nullable(),
  nama_acara: z.string().trim().min(1, "Nama / jenis acara wajib diisi.").max(160),
  tanggal_acara: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal acara tidak valid (YYYY-MM-DD)."),
  waktu_acara: z.string().trim().max(40).optional().nullable(),
  lokasi_pengiriman: z.string().trim().max(500).optional().nullable(),
  rincian_paket: z.string().trim().min(1, "Rincian paket / menu wajib diisi.").max(1000),
  jumlah_porsi: z.coerce.number().int().min(1, "Minimal 1 porsi.").max(100000),
  total_harga: z.coerce.number().int().min(0, "Total harga tidak boleh negatif."),
  uang_muka_dp: z.coerce.number().int().min(0, "DP tidak boleh negatif.").default(0),
  status_bayar: z.enum(["BELUM_DP", "DP_LUNAS", "LUNAS"]).optional(),
  status_pesanan: z.enum(["BARU", "DIPERSIAPKAN", "SELESAI", "DIBATALKAN"]).optional().default("BARU"),
  catatan: z.string().trim().max(1000).optional().nullable(),
});

router.post(
  "/catering",
  asyncHandler(async (req, res) => {
    const parsed = createCateringSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Validasi pesanan catering gagal.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const d = parsed.data;
    if (d.uang_muka_dp > d.total_harga) {
      res.status(422).json({
        message: "Nominal DP / pembayaran tidak boleh melebihi total harga pesanan.",
        errors: { uang_muka_dp: ["Nominal DP tidak boleh melebihi total harga."] },
      });
      return;
    }

    const datePart = formatYmd(d.tanggal_acara);
    const prefix = `CAT-${datePart}-`;
    const last = await prisma.cateringOrder.findFirst({
      where: { kodePesanan: { startsWith: prefix } },
      orderBy: { kodePesanan: "desc" },
      select: { kodePesanan: true },
    });
    const lastSeq = last ? parseInt(last.kodePesanan.slice(-3), 10) || 0 : 0;
    const kodePesanan = `${prefix}${String(lastSeq + 1).padStart(3, "0")}`;

    const statusBayar = d.status_bayar ?? derivePaymentStatus(d.total_harga, d.uang_muka_dp);

    const created = await prisma.cateringOrder.create({
      data: {
        storeId: req.storeId,
        userId: req.user!.id,
        kodePesanan,
        namaPemesan: d.nama_pemesan,
        noWhatsapp: normalizeWa(d.no_whatsapp) || null,
        namaAcara: d.nama_acara,
        tanggalAcara: new Date(`${d.tanggal_acara}T00:00:00.000Z`),
        waktuAcara: d.waktu_acara || null,
        lokasiPengiriman: d.lokasi_pengiriman || null,
        rincianPaket: d.rincian_paket,
        jumlahPorsi: d.jumlah_porsi,
        totalHarga: d.total_harga,
        uangMukaDp: statusBayar === "LUNAS" && d.uang_muka_dp === 0 ? d.total_harga : d.uang_muka_dp,
        statusBayar,
        statusPesanan: d.status_pesanan,
        catatan: d.catatan || null,
      },
      include: { user: { select: { id: true, name: true } } },
    });

    await writeAuditLog(req, {
      action: "CATERING_CREATE",
      entity: "catering",
      entityId: created.id,
      summary: `Mencatat pesanan catering ${created.kodePesanan} (${created.namaAcara} - ${created.namaPemesan}, ${created.jumlahPorsi} porsi, Rp ${created.totalHarga.toLocaleString("id-ID")}).`,
    });

    res.status(201).json({
      message: `Pesanan catering ${created.kodePesanan} berhasil dicatat.`,
      order: serializeCateringOrder(created),
    });
  })
);

const updateCateringSchema = createCateringSchema.partial();

router.patch(
  "/catering/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: "ID pesanan catering tidak valid." });
      return;
    }

    const parsed = updateCateringSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Validasi pembaruan pesanan catering gagal.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const existing = await prisma.cateringOrder.findFirst({
      where: { id, storeId: req.storeId },
    });
    if (!existing) {
      res.status(404).json({ message: "Pesanan catering tidak ditemukan." });
      return;
    }

    const d = parsed.data;
    const nextTotal = d.total_harga ?? existing.totalHarga;
    const nextDp = d.uang_muka_dp ?? existing.uangMukaDp;

    if (nextDp > nextTotal) {
      res.status(422).json({
        message: "Nominal DP / pembayaran tidak boleh melebihi total harga pesanan.",
        errors: { uang_muka_dp: ["Nominal DP tidak boleh melebihi total harga."] },
      });
      return;
    }

    const nextStatusBayar =
      d.status_bayar ??
      (d.uang_muka_dp !== undefined || d.total_harga !== undefined
        ? derivePaymentStatus(nextTotal, nextDp)
        : existing.statusBayar);

    const updated = await prisma.cateringOrder.update({
      where: { id },
      data: {
        ...(d.nama_pemesan !== undefined ? { namaPemesan: d.nama_pemesan } : {}),
        ...(d.no_whatsapp !== undefined ? { noWhatsapp: normalizeWa(d.no_whatsapp) || null } : {}),
        ...(d.nama_acara !== undefined ? { namaAcara: d.nama_acara } : {}),
        ...(d.tanggal_acara !== undefined
          ? { tanggalAcara: new Date(`${d.tanggal_acara}T00:00:00.000Z`) }
          : {}),
        ...(d.waktu_acara !== undefined ? { waktuAcara: d.waktu_acara || null } : {}),
        ...(d.lokasi_pengiriman !== undefined ? { lokasiPengiriman: d.lokasi_pengiriman || null } : {}),
        ...(d.rincian_paket !== undefined ? { rincianPaket: d.rincian_paket } : {}),
        ...(d.jumlah_porsi !== undefined ? { jumlahPorsi: d.jumlah_porsi } : {}),
        totalHarga: nextTotal,
        uangMukaDp: nextStatusBayar === "LUNAS" && nextDp === 0 ? nextTotal : nextDp,
        statusBayar: nextStatusBayar,
        ...(d.status_pesanan !== undefined ? { statusPesanan: d.status_pesanan } : {}),
        ...(d.catatan !== undefined ? { catatan: d.catatan || null } : {}),
      },
      include: { user: { select: { id: true, name: true } } },
    });

    await writeAuditLog(req, {
      action: "CATERING_UPDATE",
      entity: "catering",
      entityId: updated.id,
      summary: `Memperbarui pesanan catering ${updated.kodePesanan} (${updated.namaAcara}): status=${updated.statusPesanan}, bayar=${updated.statusBayar}, DP Rp ${updated.uangMukaDp.toLocaleString("id-ID")} / Rp ${updated.totalHarga.toLocaleString("id-ID")}.`,
    });

    res.json({
      message: `Pesanan catering ${updated.kodePesanan} berhasil diperbarui.`,
      order: serializeCateringOrder(updated),
    });
  })
);

router.delete(
  "/catering/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const target = await prisma.cateringOrder.findFirst({
      where: { id, storeId: req.storeId },
    });
    if (!target) {
      res.status(404).json({ message: "Pesanan catering tidak ditemukan." });
      return;
    }

    if (target.statusPesanan !== "BARU" && target.statusPesanan !== "DIBATALKAN") {
      res.status(422).json({
        message:
          "Pesanan catering yang sudah dipersiapkan atau selesai tidak dapat dihapus demi integritas arsip.",
      });
      return;
    }

    await prisma.cateringOrder.delete({ where: { id } });

    await writeAuditLog(req, {
      action: "CATERING_DELETE",
      entity: "catering",
      entityId: target.id,
      summary: `Menghapus pesanan catering ${target.kodePesanan} (${target.namaAcara} - ${target.namaPemesan}).`,
    });

    res.json({ message: `Pesanan catering ${target.kodePesanan} berhasil dihapus.` });
  })
);

export default router;
