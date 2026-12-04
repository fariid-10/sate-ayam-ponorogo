import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/database";
import { posRealtime } from "../../config/socket";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { formattedStock } from "../../utils/currency";
import { formatYmd, generateInvoiceNumber } from "../../utils/invoiceGen";

const router = Router();

router.use(authMiddleware);

router.get("/", async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
  const perPage = 15;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const metode =
    typeof req.query.metode_pembayaran === "string" && req.query.metode_pembayaran !== ""
      ? (req.query.metode_pembayaran as "Tunai" | "QRIS" | "Transfer")
      : undefined;
  const dari = typeof req.query.dari === "string" && req.query.dari !== "" ? req.query.dari : undefined;
  const sampai = typeof req.query.sampai === "string" && req.query.sampai !== "" ? req.query.sampai : undefined;

  const where = {
    storeId: req.storeId,
    ...(search
      ? {
          OR: [
            { nomorInvoice: { contains: search, mode: "insensitive" as const } },
            { catatan: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(metode ? { metodePembayaran: metode } : {}),
    ...(dari || sampai
      ? {
          tanggalTransaksi: {
            ...(dari ? { gte: new Date(`${dari}T00:00:00.000Z`) } : {}),
            ...(sampai ? { lte: new Date(`${sampai}T23:59:59.999Z`) } : {}),
          },
        }
      : {}),
  };

  const [agg, rawSales] = await Promise.all([
    prisma.sale.aggregate({
      where,
      _sum: { totalPemasukan: true },
      _count: { _all: true },
    }),
    prisma.sale.findMany({
      where,
      include: {
        user: { select: { id: true, name: true } },
        items: { include: { product: { select: { id: true, namaProduk: true } } } },
      },
      orderBy: [{ tanggalTransaksi: "desc" }, { id: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
  ]);

  const totalFilteredCount = agg._count._all;
  const totalFilteredRevenue = agg._sum.totalPemasukan ?? 0;

  const data = rawSales.map((s) => ({
    id: s.id,
    nomor_invoice: s.nomorInvoice,
    tanggal_transaksi: s.tanggalTransaksi.toISOString().slice(0, 10),
    total_pemasukan: s.totalPemasukan,
    metode_pembayaran: s.metodePembayaran,
    catatan: s.catatan,
    created_at: s.createdAt,
    user: s.user,
    items: s.items.map((it) => ({
      id: it.id,
      product_id: it.productId,
      qty_terjual: it.qtyTerjual,
      harga_satuan: it.hargaSatuan,
      subtotal: it.subtotal,
      product: it.product ? { id: it.product.id, nama_produk: it.product.namaProduk } : null,
    })),
  }));

  res.json({
    sales: {
      data,
      total: totalFilteredCount,
      current_page: page,
      last_page: Math.max(1, Math.ceil(totalFilteredCount / perPage)),
      per_page: perPage,
    },
    totalFilteredRevenue,
    totalFilteredCount,
  });
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const sale = await prisma.sale.findFirst({
    where: { id, storeId: req.storeId },
    include: {
      user: { select: { id: true, name: true } },
      items: {
        include: {
          product: {
            include: { compositions: { include: { inventoryItem: true } } },
          },
        },
      },
    },
  });

  if (!sale) {
    res.status(404).json({ message: "Transaksi penjualan tidak ditemukan." });
    return;
  }

  res.json({
    sale: {
      id: sale.id,
      nomor_invoice: sale.nomorInvoice,
      tanggal_transaksi: sale.tanggalTransaksi.toISOString().slice(0, 10),
      total_pemasukan: sale.totalPemasukan,
      metode_pembayaran: sale.metodePembayaran,
      catatan: sale.catatan,
      created_at: sale.createdAt,
      user: sale.user,
      items: sale.items.map((it) => ({
        id: it.id,
        product_id: it.productId,
        qty_terjual: it.qtyTerjual,
        harga_satuan: it.hargaSatuan,
        subtotal: it.subtotal,
        product: it.product
          ? {
              id: it.product.id,
              nama_produk: it.product.namaProduk,
            }
          : null,
      })),
    },
  });
});

const saleSchema = z.object({
  tanggal_transaksi: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal transaksi tidak valid."),
  metode_pembayaran: z.enum(["Tunai", "QRIS", "Transfer"]),
  catatan: z.string().max(255).nullable().optional(),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive("Pilih produk."),
        qty_terjual: z.coerce.number().int().min(1, "Minimal qty 1."),
      })
    )
    .min(1, "Tambahkan minimal 1 item produk terjual."),
});

router.post("/", async (req, res) => {
  const parsed = saleSchema.safeParse(req.body);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0] || "items");
      errors[k] = [...(errors[k] || []), issue.message];
    }
    res.status(422).json({ message: "Terdapat kesalahan pada input.", errors });
    return;
  }

  const groupedQuantities = new Map<number, number>();
  for (const row of parsed.data.items) {
    groupedQuantities.set(row.product_id, (groupedQuantities.get(row.product_id) ?? 0) + row.qty_terjual);
  }

  try {
    const createdSale = await prisma.$transaction(async (tx) => {
      const productIds = Array.from(groupedQuantities.keys());
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, storeId: req.storeId },
        include: { compositions: true },
      });

      if (products.length !== productIds.length) {
        throw new Error("VALIDATION:Salah satu produk tidak ditemukan.");
      }

      const productMap = new Map(products.map((p) => [p.id, p]));
      const requiredByInventory = new Map<number, number>();
      const lineItemsData: Array<{
        productId: number;
        qtyTerjual: number;
        hargaSatuan: number;
        subtotal: number;
      }> = [];
      let totalPemasukan = 0;

      for (const [productId, qty] of groupedQuantities.entries()) {
        const product = productMap.get(productId)!;
        const subtotal = product.hargaJual * qty;
        totalPemasukan += subtotal;

        lineItemsData.push({
          productId: product.id,
          qtyTerjual: qty,
          hargaSatuan: product.hargaJual,
          subtotal,
        });

        for (const comp of product.compositions) {
          const needed = Math.round(Number(comp.jumlahPakai) * qty * 10000) / 10000;
          const prev = requiredByInventory.get(comp.inventoryItemId) ?? 0;
          requiredByInventory.set(comp.inventoryItemId, Math.round((prev + needed) * 10000) / 10000);
        }
      }

      const invIds = Array.from(requiredByInventory.keys());
      const invItems = await tx.inventoryItem.findMany({
        where: { id: { in: invIds } },
      });
      const invMap = new Map(invItems.map((i) => [i.id, i]));

      const shortages: string[] = [];
      for (const [invId, needed] of requiredByInventory.entries()) {
        const invItem = invMap.get(invId);
        if (!invItem) {
          shortages.push(`Komponen stok ID #${invId} tidak ditemukan.`);
          continue;
        }
        const available = Number(invItem.stokTersedia);
        if (available < needed) {
          shortages.push(
            `${invItem.namaItem} membutuhkan ${formattedStock(needed, invItem.satuan)} ${invItem.satuan}, namun stok tersedia hanya ${formattedStock(available, invItem.satuan)} ${invItem.satuan}.`
          );
        }
      }

      if (shortages.length > 0) {
        throw new Error(`SHORTAGE:Transaksi dibatalkan karena stok bahan tidak mencukupi: ${shortages.join(" ")}`);
      }

      const datePart = formatYmd(parsed.data.tanggal_transaksi);
      const prefix = `INV-${datePart}-`;
      const lastSale = await tx.sale.findFirst({
        where: { nomorInvoice: { startsWith: prefix } },
        orderBy: { nomorInvoice: "desc" },
        select: { nomorInvoice: true },
      });

      const nomorInvoice = generateInvoiceNumber(
        parsed.data.tanggal_transaksi,
        lastSale?.nomorInvoice ?? null
      );

      const sale = await tx.sale.create({
        data: {
          storeId: req.storeId,
          userId: req.user!.id,
          nomorInvoice,
          tanggalTransaksi: new Date(`${parsed.data.tanggal_transaksi}T00:00:00.000Z`),
          totalPemasukan,
          metodePembayaran: parsed.data.metode_pembayaran,
          catatan: parsed.data.catatan?.trim() || null,
          items: {
            create: lineItemsData,
          },
        },
      });

      for (const [invId, needed] of requiredByInventory.entries()) {
        const invItem = invMap.get(invId)!;
        const nextStock = Math.round((Number(invItem.stokTersedia) - needed) * 1000) / 1000;

        await tx.inventoryItem.update({
          where: { id: invId },
          data: { stokTersedia: nextStock },
        });

        await tx.stockLog.create({
          data: {
            inventoryItemId: invId,
            userId: req.user!.id,
            jenisMutasi: "keluar_penjualan",
            jumlah: needed,
            keterangan: `Potong otomatis penjualan ${sale.nomorInvoice}`,
          },
        });
      }

      return sale;
    });

    posRealtime.broadcast({
      type: "SALE_CREATED",
      storeId: req.storeId,
      payload: { id: createdSale.id, nomorInvoice: createdSale.nomorInvoice, totalPemasukan: createdSale.totalPemasukan },
      timestamp: new Date().toISOString(),
    });

    res.status(201).json({
      message: `Transaksi ${createdSale.nomorInvoice} berhasil disimpan dan stok bahan otomatis terpotong.`,
      sale: {
        id: createdSale.id,
        nomor_invoice: createdSale.nomorInvoice,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan transaksi.";
    if (msg.startsWith("SHORTAGE:") || msg.startsWith("VALIDATION:")) {
      const clean = msg.replace(/^(SHORTAGE:|VALIDATION:)/, "");
      res.status(422).json({
        message: clean,
        errors: { items: [clean] },
      });
      return;
    }
    res.status(500).json({ message: msg });
  }
});

export default router;
