import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { formattedStock } from "../../utils/currency";
import { writeAuditLog } from "../../utils/auditLogger";

const router = Router();

function computeBomAvailability(
  compositions: Array<{
    jumlahPakai: unknown;
    inventoryItem?: { stokTersedia: unknown } | null;
  }>
): { is_available: boolean; max_qty: number | null } {
  if (!compositions || compositions.length === 0) {
    return { is_available: true, max_qty: null };
  }
  let minQty = Infinity;
  for (const comp of compositions) {
    const needed = Number(comp.jumlahPakai);
    if (!Number.isFinite(needed) || needed <= 0) continue;
    const available = Number(comp.inventoryItem?.stokTersedia ?? 0);
    const possible = Math.floor(Math.max(0, available) / needed);
    if (possible < minQty) minQty = possible;
  }
  if (!Number.isFinite(minQty)) {
    return { is_available: true, max_qty: null };
  }
  const maxQty = Math.max(0, minQty);
  return { is_available: maxQty > 0, max_qty: maxQty };
}

function serializeProduct(
  product: {
    id: number;
    namaProduk: string;
    kategori: string;
    hargaJual: number;
    isActive: boolean;
    deskripsi: string | null;
    createdAt: Date;
    updatedAt: Date;
    compositions: Array<{
      id: number;
      productId: number;
      inventoryItemId: number;
      jumlahPakai: unknown;
      inventoryItem?: {
        id: number;
        kodeItem: string;
        namaItem: string;
        kategori: string;
        satuan: string;
        stokTersedia: unknown;
        batasMinimum: unknown;
        hargaModalPerSatuan: number;
      } | null;
    }>;
  },
  options: { hideCost?: boolean } = {}
) {
  const { is_available, max_qty } = computeBomAvailability(product.compositions);
  return {
    id: product.id,
    nama_produk: product.namaProduk,
    kategori: product.kategori,
    harga_jual: product.hargaJual,
    is_active: product.isActive,
    is_available,
    max_qty,
    deskripsi: product.deskripsi,
    created_at: product.createdAt,
    updated_at: product.updatedAt,
    compositions: product.compositions.map((c) => ({
      id: c.id,
      product_id: c.productId,
      inventory_item_id: c.inventoryItemId,
      jumlah_pakai: Number(c.jumlahPakai),
      formatted_jumlah_pakai: c.inventoryItem
        ? formattedStock(Number(c.jumlahPakai), c.inventoryItem.satuan)
        : String(Number(c.jumlahPakai)),
      inventory_item: c.inventoryItem
        ? {
            id: c.inventoryItem.id,
            kode_item: c.inventoryItem.kodeItem,
            nama_item: c.inventoryItem.namaItem,
            kategori: c.inventoryItem.kategori,
            satuan: c.inventoryItem.satuan,
            stok_tersedia: Number(c.inventoryItem.stokTersedia),
            batas_minimum: Number(c.inventoryItem.batasMinimum),
            ...(options.hideCost ? {} : { harga_modal_per_satuan: c.inventoryItem.hargaModalPerSatuan }),
          }
        : null,
    })),
  };
}

// Public catalog endpoint for Customer Self-Order & Landing Page (hides HPP cost)
router.get("/public", async (req, res) => {
  const products = await prisma.product.findMany({
    where: { storeId: req.storeId, isActive: true },
    include: { compositions: { include: { inventoryItem: true } } },
    orderBy: [{ kategori: "asc" }, { namaProduk: "asc" }],
  });
  res.json({ products: products.map((p) => serializeProduct(p, { hideCost: true })) });
});

router.use(authMiddleware);

router.get("/active", async (req, res) => {
  const products = await prisma.product.findMany({
    where: { storeId: req.storeId, isActive: true },
    include: { compositions: { include: { inventoryItem: true } } },
    orderBy: [{ kategori: "asc" }, { namaProduk: "asc" }],
  });
  res.json({ products: products.map((p) => serializeProduct(p)) });
});

router.get("/", async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
  const perPage = 15;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const kategori = typeof req.query.kategori === "string" ? req.query.kategori : "";

  const where = {
    storeId: req.storeId,
    ...(search ? { namaProduk: { contains: search, mode: "insensitive" as const } } : {}),
    ...(kategori ? { kategori } : {}),
  };

  const [total, rawProducts] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { compositions: { include: { inventoryItem: true } } },
      orderBy: [{ isActive: "desc" }, { kategori: "asc" }, { namaProduk: "asc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);

  res.json({
    products: {
      data: rawProducts.map((p) => serializeProduct(p)),
      total,
      current_page: page,
      last_page: Math.max(1, Math.ceil(total / perPage)),
      per_page: perPage,
    },
  });
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const product = await prisma.product.findFirst({
    where: { id, storeId: req.storeId },
    include: { compositions: { include: { inventoryItem: true } } },
  });
  if (!product) {
    res.status(404).json({ message: "Produk tidak ditemukan." });
    return;
  }
  res.json({ product: serializeProduct(product) });
});

const productSchema = z.object({
  nama_produk: z.string().min(1, "Nama produk wajib diisi.").max(140),
  kategori: z.enum(["Paket Sate", "Satuan", "Pelengkap"]),
  harga_jual: z.coerce.number().int().min(0, "Harga jual tidak boleh negatif."),
  is_active: z.boolean().optional().default(true),
  compositions: z
    .array(
      z.object({
        inventory_item_id: z.coerce.number().int().positive("Pilih item bahan inventori."),
        jumlah_pakai: z.coerce.number().gt(0, "Jumlah pakai harus lebih dari 0."),
      })
    )
    .min(1, "Minimal harus terdapat 1 komponen bahan pemotong stok."),
});

router.post("/", roleMiddleware(["admin"]), async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "compositions");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors });
    return;
  }

  const ids = parsed.data.compositions.map((c) => c.inventory_item_id);
  if (new Set(ids).size !== ids.length) {
    res.status(422).json({
      message: "Komponen bahan tidak boleh duplikat dalam satu resep produk.",
      errors: { compositions: ["Komponen bahan tidak boleh duplikat dalam satu resep produk."] },
    });
    return;
  }

  const created = await prisma.$transaction(async (tx) => {
    return tx.product.create({
      data: {
        storeId: req.storeId,
        namaProduk: parsed.data.nama_produk.trim(),
        kategori: parsed.data.kategori,
        hargaJual: parsed.data.harga_jual,
        isActive: parsed.data.is_active,
        compositions: {
          create: parsed.data.compositions.map((c) => ({
            inventoryItemId: c.inventory_item_id,
            jumlahPakai: c.jumlah_pakai,
          })),
        },
      },
      include: { compositions: { include: { inventoryItem: true } } },
    });
  });

  res.status(201).json({
    message: `Produk ${created.namaProduk} beserta resep komposisinya berhasil disimpan.`,
    product: serializeProduct(created),
  });
});

router.patch("/:id/toggle-active", roleMiddleware(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const target = await prisma.product.findFirst({
    where: { id, storeId: req.storeId },
  });
  if (!target) {
    res.status(404).json({ message: "Produk tidak ditemukan." });
    return;
  }

  const nextActive =
    typeof req.body?.is_active === "boolean" ? req.body.is_active : !target.isActive;

  const updated = await prisma.product.update({
    where: { id },
    data: { isActive: nextActive },
    include: { compositions: { include: { inventoryItem: true } } },
  });

  await writeAuditLog(req, {
    action: "PRODUCT_TOGGLE",
    entity: "product",
    entityId: updated.id,
    summary: `Mengubah status produk "${updated.namaProduk}" menjadi ${updated.isActive ? "Aktif" : "Nonaktif"}.`,
  });

  res.json({
    message: `Produk ${updated.namaProduk} ${updated.isActive ? "diaktifkan" : "dinonaktifkan"}.`,
    product: serializeProduct(updated),
  });
});

router.put("/:id", roleMiddleware(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "compositions");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors });
    return;
  }

  const ids = parsed.data.compositions.map((c) => c.inventory_item_id);
  if (new Set(ids).size !== ids.length) {
    res.status(422).json({
      message: "Komponen bahan tidak boleh duplikat dalam satu resep produk.",
      errors: { compositions: ["Komponen bahan tidak boleh duplikat dalam satu resep produk."] },
    });
    return;
  }

  const target = await prisma.product.findFirst({ where: { id, storeId: req.storeId } });
  if (!target) {
    res.status(404).json({ message: "Produk tidak ditemukan." });
    return;
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.productComposition.deleteMany({ where: { productId: id } });
    return tx.product.update({
      where: { id },
      data: {
        namaProduk: parsed.data.nama_produk.trim(),
        kategori: parsed.data.kategori,
        hargaJual: parsed.data.harga_jual,
        isActive: Boolean(req.body.is_active),
        compositions: {
          create: parsed.data.compositions.map((c) => ({
            inventoryItemId: c.inventory_item_id,
            jumlahPakai: c.jumlah_pakai,
          })),
        },
      },
      include: { compositions: { include: { inventoryItem: true } } },
    });
  });

  await writeAuditLog(req, {
    action: "PRODUCT_UPDATE",
    entity: "product",
    entityId: updated.id,
    summary: `Memperbarui produk "${updated.namaProduk}" (harga Rp ${updated.hargaJual.toLocaleString("id-ID")}, ${updated.compositions.length} komponen BOM, status=${updated.isActive ? "Aktif" : "Nonaktif"}).`,
  });

  res.json({
    message: `Produk ${updated.namaProduk} berhasil diperbarui.`,
    product: serializeProduct(updated),
  });
});

router.delete("/:id", roleMiddleware(["admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const target = await prisma.product.findFirst({
    where: { id, storeId: req.storeId },
    include: { _count: { select: { saleItems: true } } },
  });

  if (!target) {
    res.status(404).json({ message: "Produk tidak ditemukan." });
    return;
  }

  if (target._count.saleItems > 0) {
    res.status(400).json({
      message: `Produk ${target.namaProduk} memiliki riwayat transaksi penjualan. Nonaktifkan produk ini daripada menghapusnya.`,
    });
    return;
  }

  await prisma.product.delete({ where: { id } });
  await writeAuditLog(req, {
    action: "PRODUCT_DELETE",
    entity: "product",
    entityId: target.id,
    summary: `Menghapus produk "${target.namaProduk}".`,
  });
  res.json({ message: `Produk ${target.namaProduk} berhasil dihapus.` });
});

export default router;
