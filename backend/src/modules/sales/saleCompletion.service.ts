import { Prisma, type PaymentMethod } from "@prisma/client";
import { prisma } from "../../config/database";
import { posRealtime } from "../../config/socket";
import { formattedStock } from "../../utils/currency";
import { formatYmd, generateInvoiceNumber } from "../../utils/invoiceGen";

export interface SaleItemInput {
  product_id: number;
  qty_terjual: number;
}

export interface CreateAtomicSaleParams {
  storeId: string;
  userId: number;
  tanggalTransaksi: string; // YYYY-MM-DD
  metodePembayaran: PaymentMethod;
  catatan?: string | null;
  items: SaleItemInput[];
}

export async function createAtomicSaleInTx(
  tx: Prisma.TransactionClient,
  params: CreateAtomicSaleParams
) {
  const groupedQuantities = new Map<number, number>();
  for (const row of params.items) {
    groupedQuantities.set(
      row.product_id,
      (groupedQuantities.get(row.product_id) ?? 0) + row.qty_terjual
    );
  }

  const productIds = Array.from(groupedQuantities.keys());
  const products = await tx.product.findMany({
    where: { id: { in: productIds }, storeId: params.storeId },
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
      requiredByInventory.set(
        comp.inventoryItemId,
        Math.round((prev + needed) * 10000) / 10000
      );
    }
  }

  const invIds = Array.from(requiredByInventory.keys()).sort((a, b) => a - b);

  // Row-level lock on inventory items to prevent race conditions on concurrent sales
  if (invIds.length > 0) {
    await tx.$queryRaw`
      SELECT id FROM inventory_items
      WHERE id IN (${Prisma.join(invIds)})
      FOR UPDATE
    `;
  }

  const invItems =
    invIds.length > 0
      ? await tx.inventoryItem.findMany({
          where: { id: { in: invIds } },
        })
      : [];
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
    throw new Error(
      `SHORTAGE:Transaksi dibatalkan karena stok bahan tidak mencukupi: ${shortages.join(" ")}`
    );
  }

  const datePart = formatYmd(params.tanggalTransaksi);
  const prefix = `INV-${datePart}-`;
  const lastSale = await tx.sale.findFirst({
    where: { nomorInvoice: { startsWith: prefix } },
    orderBy: { nomorInvoice: "desc" },
    select: { nomorInvoice: true },
  });

  const nomorInvoice = generateInvoiceNumber(
    params.tanggalTransaksi,
    lastSale?.nomorInvoice ?? null
  );

  const sale = await tx.sale.create({
    data: {
      storeId: params.storeId,
      userId: params.userId,
      nomorInvoice,
      tanggalTransaksi: new Date(`${params.tanggalTransaksi}T00:00:00.000Z`),
      totalPemasukan,
      metodePembayaran: params.metodePembayaran,
      catatan: params.catatan?.trim() || null,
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
        userId: params.userId,
        jenisMutasi: "keluar_penjualan",
        jumlah: needed,
        keterangan: `Potong otomatis penjualan ${sale.nomorInvoice}`,
      },
    });
  }

  return sale;
}

export async function finalizeCustomerOrderToSale(
  orderId: number,
  actorUserId?: number | null
): Promise<{ alreadyFinalized: boolean; saleId: number; nomorInvoice?: string }> {
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id FROM customer_orders
      WHERE id = ${orderId}
      FOR UPDATE
    `;

    const order = await tx.customerOrder.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new Error("NOT_FOUND:Pesanan tidak ditemukan.");
    }

    if (order.saleId !== null) {
      return { alreadyFinalized: true, saleId: order.saleId, storeId: order.storeId };
    }

    let resolvedUserId = actorUserId ?? null;
    if (!resolvedUserId) {
      const storeAdmin = await tx.user.findFirst({
        where: { storeId: order.storeId, role: "admin", isActive: true },
        orderBy: { id: "asc" },
        select: { id: true },
      });
      const fallbackUser =
        storeAdmin ??
        (await tx.user.findFirst({
          where: { storeId: order.storeId },
          orderBy: { id: "asc" },
          select: { id: true },
        }));
      if (!fallbackUser) {
        throw new Error("VALIDATION:Tidak ada akun operator aktif untuk mencatat transaksi.");
      }
      resolvedUserId = fallbackUser.id;
    }

    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const todayYmd = `${y}-${m}-${d}`;

    const sale = await createAtomicSaleInTx(tx, {
      storeId: order.storeId,
      userId: resolvedUserId,
      tanggalTransaksi: todayYmd,
      metodePembayaran: order.metodePembayaran,
      catatan: `Self-Order ${order.nomorAntrean} — ${order.namaPelanggan}`,
      items: order.items.map((it) => ({
        product_id: it.productId,
        qty_terjual: it.qty,
      })),
    });

    await tx.customerOrder.update({
      where: { id: order.id },
      data: { saleId: sale.id },
    });

    return {
      alreadyFinalized: false,
      saleId: sale.id,
      nomorInvoice: sale.nomorInvoice,
      totalPemasukan: sale.totalPemasukan,
      storeId: order.storeId,
    };
  });

  if (!result.alreadyFinalized) {
    posRealtime.broadcast({
      type: "SALE_CREATED",
      storeId: result.storeId,
      payload: {
        id: result.saleId,
        nomorInvoice: result.nomorInvoice,
        totalPemasukan: result.totalPemasukan,
      },
      timestamp: new Date().toISOString(),
    });
  }

  return {
    alreadyFinalized: result.alreadyFinalized,
    saleId: result.saleId,
    nomorInvoice: result.nomorInvoice,
  };
}
