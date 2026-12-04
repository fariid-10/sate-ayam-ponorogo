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
  return (
    <div className="bg-white border border-[#EADBCC] rounded-2xl p-5 shadow-sm hover:border-[#8B3E13] transition-all flex flex-col justify-between">
      <div>
        <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#8B3E13] bg-[#FFF5EA] px-2.5 py-0.5 rounded-full border border-[#F0D5B8] mb-2">
          {product.kategori}
        </span>
        <h3 className="text-base font-bold text-[#1C0D05]">{product.nama_produk}</h3>
        <div className="text-lg font-extrabold text-[#8B3E13] mt-1 tabular-nums">
          Rp {product.harga_jual.toLocaleString("id-ID")}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#F8EFE5] flex items-center justify-between">
        {qtyInCart > 0 ? (
          <div className="flex items-center gap-3 w-full justify-between">
            <button
              type="button"
              onClick={() => onDecrement(product)}
              className="w-9 h-9 rounded-xl border border-[#E6C8A2] text-[#8B3E13] font-bold hover:bg-[#FFF5EA]"
            >
              -
            </button>
            <span className="font-bold text-sm tabular-nums text-[#1C0D05]">{qtyInCart}</span>
            <button
              type="button"
              onClick={() => onAdd(product)}
              className="w-9 h-9 rounded-xl bg-[#8B3E13] text-white font-bold hover:bg-[#6C3C1B]"
            >
              +
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onAdd(product)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#8B3E13] hover:bg-[#6C3C1B] text-white text-xs font-bold transition-colors"
          >
            + Tambah ke Keranjang
          </button>
        )}
      </div>
    </div>
  );
}
