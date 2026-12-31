"use client";

import type { Product } from "@/types/product";

interface ProductCardProps {
  product: Product;
  qtyInCart: number;
  onAdd: (product: Product) => void;
  onDecrement: (product: Product) => void;
}

export default function ProductCard({
  product,
  qtyInCart,
  onAdd,
  onDecrement,
}: ProductCardProps) {
  const isAvailable = product.is_available !== false;
  const hasStockCap = typeof product.max_qty === "number" && Number.isFinite(product.max_qty);
  const maxQty = hasStockCap ? (product.max_qty as number) : null;
  const reachedMax = maxQty !== null && qtyInCart >= maxQty;
  const isLowStock = isAvailable && maxQty !== null && maxQty <= 5;

  return (
    <div
      className={`bg-white border rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between ${
        isAvailable
          ? "border-[#EADBCC] hover:border-[#8B3E13]"
          : "border-stone-200 bg-stone-50/70 opacity-75"
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#8B3E13] bg-[#FFF5EA] px-2.5 py-0.5 rounded-full border border-[#F0D5B8]">
            {product.kategori}
          </span>
          {!isAvailable ? (
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
              Habis
            </span>
          ) : isLowStock ? (
            <span className="inline-block text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 tabular-nums">
              Sisa {maxQty}
            </span>
          ) : null}
        </div>
        <h3 className="text-base font-bold text-[#1C0D05]">{product.nama_produk}</h3>
        {product.deskripsi && (
          <p className="text-xs text-[#6B462C] mt-1 line-clamp-2">{product.deskripsi}</p>
        )}
        <div className="text-lg font-extrabold text-[#8B3E13] mt-1.5 tabular-nums">
          Rp {product.harga_jual.toLocaleString("id-ID")}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#F8EFE5] flex items-center justify-between">
        {!isAvailable ? (
          <button
            type="button"
            disabled
            className="w-full py-2.5 px-4 rounded-xl bg-stone-200 text-stone-500 text-xs font-bold cursor-not-allowed"
          >
            Stok Bahan Habis
          </button>
        ) : qtyInCart > 0 ? (
          <div className="flex items-center gap-3 w-full justify-between">
            <button
              type="button"
              onClick={() => onDecrement(product)}
              aria-label={`Kurangi ${product.nama_produk}`}
              className="w-9 h-9 rounded-xl border border-[#E6C8A2] text-[#8B3E13] font-bold hover:bg-[#FFF5EA] cursor-pointer"
            >
              -
            </button>
            <div className="text-center">
              <span className="font-bold text-sm tabular-nums text-[#1C0D05]">{qtyInCart}</span>
              {reachedMax && (
                <div className="text-[10px] font-semibold text-amber-700 leading-none mt-0.5">
                  Maks. stok
                </div>
              )}
            </div>
            <button
              type="button"
              disabled={reachedMax}
              onClick={() => onAdd(product)}
              aria-label={`Tambah ${product.nama_produk}`}
              className="w-9 h-9 rounded-xl bg-[#8B3E13] text-white font-bold hover:bg-[#6C3C1B] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              +
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onAdd(product)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#8B3E13] hover:bg-[#6C3C1B] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            + Tambah ke Keranjang
          </button>
        )}
      </div>
    </div>
  );
}
