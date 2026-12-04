import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { formattedStock } from "../../utils/currency";

const router = Router();

router.use(authMiddleware, roleMiddleware(["admin"]));

function serializeInventoryItem(item: {
  id: number;
  kodeItem: string;
  namaItem: string;
  kategori: string;
  satuan: string;
  stokTersedia: unknown;
  batasMinimum: unknown;
  hargaModalPerSatuan: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  const stok = Number(item.stokTersedia);
  const min = Number(item.batasMinimum);
  return {
    id: item.id,
    kode_item: item.kodeItem,
    nama_item: item.namaItem,
    kategori: item.kategori,
    satuan: item.satuan,
    stok_tersedia: stok,
    batas_minimum: min,
    harga_modal_per_satuan: item.hargaModalPerSatuan,
    is_low_stock: stok <= min,
    formatted_stok: formattedStock(stok, item.satuan),
    formatted_minimum: formattedStock(min, item.satuan),
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  };
}

// GET /api/v1/inventory/all — unpaginated list for dropdowns (BOM & Stock Logs)
router.get("/all", async (req, res) => {
  const items = await prisma.inventoryItem.findMany({
    where: { storeId: req.storeId },
    orderBy: [{ kategori: "asc" }, { namaItem: "asc" }],
  });
  res.json({ items: items.map(serializeInventoryItem) });
});

// GET /api/v1/inventory/logs — Stock mutation audit logs (read-only)
router.get("/logs", async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
  const perPage = 20;

  const invId = req.query.inventory_item_id ? Number(req.query.inventory_item_id) : undefined;
  const jenisMutasi = typeof req.query.jenis_mutasi === "string" && req.query.jenis_mutasi !== ""
    ? (req.query.jenis_mutasi as "masuk" | "keluar_penjualan" | "produksi_dapur" | "rusak_basi")
    : undefined;
  const dari = typeof req.query.dari === "string" && req.query.dari !== "" ? req.query.dari : undefined;
  const sampai = typeof req.query.sampai === "string" && req.query.sampai !== "" ? req.query.sampai : undefined;

  const where = {
    inventoryItem: { storeId: req.storeId },
    ...(invId ? { inventoryItemId: invId } : {}),
    ...(jenisMutasi ? { jenisMutasi } : {}),
    ...(dari || sampai
      ? {
          createdAt: {
            ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
            ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
          },
        }
      : {}),
  };

  const [total, rawLogs, inventoryItems] = await Promise.all([
    prisma.stockLog.count({ where }),
    prisma.stockLog.findMany({
      where,
      include: {
        inventoryItem: true,
        user: { select: { id: true, name: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.inventoryItem.findMany({
      where: { storeId: req.storeId },
      orderBy: { namaItem: "asc" },
    }),
  ]);

  const logs = rawLogs.map((l) => ({
    id: l.id,
    inventory_item_id: l.inventoryItemId,
    jenis_mutasi: l.jenisMutasi,
    jumlah: Number(l.jumlah),
    formatted_jumlah: l.inventoryItem
      ? formattedStock(Number(l.jumlah), l.inventoryItem.satuan)
      : Number(l.jumlah).toLocaleString("id-ID", { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
    keterangan: l.keterangan,
    created_at: l.createdAt,
    inventory_item: l.inventoryItem ? serializeInventoryItem(l.inventoryItem) : null,
    user: l.user ? { id: l.user.id, name: l.user.name } : null,
  }));

  res.json({
    logs: {
      data: logs,
      total,
      current_page: page,
      last_page: Math.max(1, Math.ceil(total / perPage)),
      per_page: perPage,
    },
    inventoryItems: inventoryItems.map(serializeInventoryItem),
  });
});

// GET /api/v1/inventory
router.get("/", async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
  const perPage = 15;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const kategori = typeof req.query.kategori === "string" ? req.query.kategori : "";
  const status = typeof req.query.status === "string" ? req.query.status : "";

  const allStoreItems = await prisma.inventoryItem.findMany({
    where: { storeId: req.storeId },
  });

  const summary = {
    total_items: allStoreItems.length,
    low_stock_count: allStoreItems.filter((i) => Number(i.stokTersedia) <= Number(i.batasMinimum)).length,
    total_tusukan: allStoreItems
      .filter((i) => i.satuan === "tusuk")
      .reduce((acc, i) => acc + Number(i.stokTersedia), 0),
    estimasi_nilai: Math.round(
      allStoreItems.reduce((acc, i) => acc + Number(i.stokTersedia) * i.hargaModalPerSatuan, 0)
    ),
  };

  let filtered = allStoreItems.filter((item) => {
    if (search) {
      const q = search.toLowerCase();
      if (!item.kodeItem.toLowerCase().includes(q) && !item.namaItem.toLowerCase().includes(q)) {
        return false;
      }
    }
    if (kategori && item.kategori !== kategori) {
      return false;
    }
    if (status === "low" && !(Number(item.stokTersedia) <= Number(item.batasMinimum))) {
      return false;
    }
    return true;
  });

  // Sort: low stock first, then kategori, then namaItem (matching InventoryItemController.php)
  filtered = filtered.sort((a, b) => {
    const aLow = Number(a.stokTersedia) <= Number(a.batasMinimum) ? 0 : 1;
    const bLow = Number(b.stokTersedia) <= Number(b.batasMinimum) ? 0 : 1;
    if (aLow !== bLow) return aLow - bLow;
    if (a.kategori !== b.kategori) return a.kategori.localeCompare(b.kategori);
    return a.namaItem.localeCompare(b.namaItem);
  });

  const total = filtered.length;
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  res.json({
    items: {
      data: paginated.map(serializeInventoryItem),
      total,
      current_page: page,
      last_page: Math.max(1, Math.ceil(total / perPage)),
      per_page: perPage,
    },
    summary,
  });
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const item = await prisma.inventoryItem.findFirst({
    where: { id, storeId: req.storeId },
  });
  if (!item) {
    res.status(404).json({ message: "Item stok tidak ditemukan." });
    return;
  }
  res.json({ item: serializeInventoryItem(item) });
});

const itemSchema = z.object({
  kode_item: z.string().min(1, "Kode item wajib diisi.").max(32),
  nama_item: z.string().min(1, "Nama item wajib diisi.").max(120),
  kategori: z.enum(["tusukan", "bumbu", "kemasan"]),
  satuan: z.enum(["tusuk", "kg", "pcs"]),
  stok_tersedia: z.coerce.number().min(0, "Stok tidak boleh negatif."),
  batas_minimum: z.coerce.number().min(0, "Batas minimum tidak boleh negatif."),
  harga_modal_per_satuan: z.coerce.number().int().min(0, "Harga modal tidak boleh negatif."),
});

router.post("/", async (req, res) => {
  const parsed = itemSchema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "kode_item");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors });
    return;
  }

  const kodeItem = parsed.data.kode_item.trim().toUpperCase();
  const existing = await prisma.inventoryItem.findUnique({ where: { kodeItem } });
  if (existing) {
    res.status(422).json({
      message: "Kode item sudah digunakan.",
      errors: { kode_item: ["Kode item sudah terdaftar di inventori."] },
    });
    return;
  }

  const created = await prisma.$transaction(async (tx) => {
    const item = await tx.inventoryItem.create({
      data: {
        storeId: req.storeId,
        kodeItem,
        namaItem: parsed.data.nama_item.trim(),
        kategori: parsed.data.kategori,
        satuan: parsed.data.satuan,
        stokTersedia: parsed.data.stok_tersedia,
        batasMinimum: parsed.data.batas_minimum,
        hargaModalPerSatuan: parsed.data.harga_modal_per_satuan,
      },
    });

    if (parsed.data.stok_tersedia > 0) {
      await tx.stockLog.create({
        data: {
          inventoryItemId: item.id,
          userId: req.user!.id,
          jenisMutasi: item.kategori === "tusukan" ? "produksi_dapur" : "masuk",
          jumlah: parsed.data.stok_tersedia,
          keterangan: "Input stok awal item baru",
        },
      });
    }

    return item;
  });

  res.status(201).json({
    message: `Item stok ${created.namaItem} berhasil ditambahkan.`,
    item: serializeInventoryItem(created),
  });
});

router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = itemSchema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "kode_item");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors });
    return;
  }

  const kodeItem = parsed.data.kode_item.trim().toUpperCase();
  const duplicate = await prisma.inventoryItem.findFirst({
    where: { kodeItem, NOT: { id } },
  });
  if (duplicate) {
    res.status(422).json({
      message: "Kode item sudah digunakan.",
      errors: { kode_item: ["Kode item sudah digunakan item lain."] },
    });
    return;
  }

  const target = await prisma.inventoryItem.findFirst({ where: { id, storeId: req.storeId } });
  if (!target) {
    res.status(404).json({ message: "Item stok tidak ditemukan." });
    return;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const oldStock = Number(target.stokTersedia);
    const newStock = parsed.data.stok_tersedia;
    const diff = Math.round((newStock - oldStock) * 1000) / 1000;

    const item = await tx.inventoryItem.update({
      where: { id },
      data: {
        kodeItem,
        namaItem: parsed.data.nama_item.trim(),
        kategori: parsed.data.kategori,
        satuan: parsed.data.satuan,
        stokTersedia: newStock,
        batasMinimum: parsed.data.batas_minimum,
        hargaModalPerSatuan: parsed.data.harga_modal_per_satuan,
      },
    });

    if (Math.abs(diff) >= 0.001) {
      await tx.stockLog.create({
        data: {
          inventoryItemId: item.id,
          userId: req.user!.id,
          jenisMutasi: diff > 0 ? "masuk" : "rusak_basi",
          jumlah: Math.abs(diff),
          keterangan: "Penyesuaian manual stok melalui halaman edit item",
        },
      });
    }

    return item;
  });

  res.json({
    message: `Data item ${updated.namaItem} berhasil diperbarui.`,
    item: serializeInventoryItem(updated),
  });
});

router.post("/:id/adjust-stock", async (req, res) => {
  const id = Number(req.params.id);
  const schema = z.object({
    jenis_mutasi: z.enum(["masuk", "produksi_dapur", "rusak_basi"]),
    jumlah: z.coerce.number().gt(0, "Jumlah mutasi harus lebih dari 0."),
    keterangan: z.string().max(255).nullable().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "jumlah");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors });
    return;
  }

  const target = await prisma.inventoryItem.findFirst({ where: { id, storeId: req.storeId } });
  if (!target) {
    res.status(404).json({ message: "Item stok tidak ditemukan." });
    return;
  }

  const qty = Math.round(parsed.data.jumlah * 1000) / 1000;
  const current = Number(target.stokTersedia);

  if (parsed.data.jenis_mutasi === "rusak_basi" && current < qty) {
    const msg = `Stok ${target.namaItem} saat ini (${formattedStock(current, target.satuan)} ${target.satuan}) tidak mencukupi untuk dikurangi sebesar ${qty} ${target.satuan}.`;
    res.status(422).json({
      message: msg,
      errors: { jumlah: [msg] },
    });
    return;
  }

  const newStock =
    parsed.data.jenis_mutasi === "rusak_basi"
      ? Math.round((current - qty) * 1000) / 1000
      : Math.round((current + qty) * 1000) / 1000;

  const defaultNote =
    parsed.data.jenis_mutasi === "produksi_dapur"
      ? "Input hasil produksi dapur"
      : parsed.data.jenis_mutasi === "masuk"
      ? "Restock / pembelian bahan masuk"
      : "Pencatatan stok rusak / basi";

  await prisma.$transaction([
    prisma.inventoryItem.update({
      where: { id },
      data: { stokTersedia: newStock },
    }),
    prisma.stockLog.create({
      data: {
        inventoryItemId: id,
        userId: req.user!.id,
        jenisMutasi: parsed.data.jenis_mutasi,
        jumlah: qty,
        keterangan: parsed.data.keterangan?.trim() || defaultNote,
      },
    }),
  ]);

  const label =
    parsed.data.jenis_mutasi === "produksi_dapur"
      ? "Produksi dapur"
      : parsed.data.jenis_mutasi === "masuk"
      ? "Stok masuk"
      : "Pengurangan rusak/basi";

  res.json({
    message: `${label} untuk ${target.namaItem} berhasil dicatat dan kartu stok diperbarui.`,
  });
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const target = await prisma.inventoryItem.findFirst({
    where: { id, storeId: req.storeId },
    include: { _count: { select: { compositions: true } } },
  });

  if (!target) {
    res.status(404).json({ message: "Item stok tidak ditemukan." });
    return;
  }

  if (target._count.compositions > 0) {
    res.status(400).json({
      message: `Item ${target.namaItem} masih digunakan dalam resep produk. Hapus dari komposisi produk terlebih dahulu.`,
    });
    return;
  }

  await prisma.inventoryItem.delete({ where: { id } });
  res.json({ message: `Item stok ${target.namaItem} berhasil dihapus.` });
});

export default router;
