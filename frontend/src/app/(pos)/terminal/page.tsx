"use client";

import { useEffect, useMemo, useState } from "react";
import { orderService } from "@/services/orderService";
import { ApiError } from "@/services/apiClient";
import { useAuth } from "@/hooks/useAuth";
import type { Product } from "@/types/product";
import type { PaymentMethod } from "@/types/order";
import Numpad from "@/components/pos/Numpad";
import ReceiptThermal, { type ThermalReceiptData } from "@/components/pos/ReceiptThermal";
import Modal from "@/components/ui/Modal";
import { formatRupiahNumber, todayIsoDate } from "@/components/ui/Table";

export default function PosTerminalPage() {
  const { user } = useAuth(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [metode, setMetode] = useState<PaymentMethod>("Tunai");
  const [cashGiven, setCashGiven] = useState("");
  const [catatan, setCatatan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ThermalReceiptData | null>(null);

  const loadProducts = () => {
    orderService
      .getActiveProducts()
      .then((res) => setProducts(res.products))
      .catch(() => setErrorMsg("Gagal memuat daftar menu kasir."));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "Semua") return products;
    return products.filter((p) => p.kategori === selectedCategory);
  }, [products, selectedCategory]);

  const cartLines = useMemo(() => {
    return products
      .filter((p) => (cart[p.id] || 0) > 0)
      .map((p) => ({
        product: p,
        qty: cart[p.id],
        subtotal: p.harga_jual * cart[p.id],
      }));
  }, [products, cart]);

  const grandTotal = cartLines.reduce((acc, l) => acc + l.subtotal, 0);

  const addItem = (id: number) =>
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));

  const decItem = (id: number) =>
    setCart((prev) => {
      const next = { ...prev };
      if ((next[id] || 0) <= 1) delete next[id];
      else next[id] -= 1;
      return next;
    });

  const handleProcessSale = async () => {
    if (cartLines.length === 0 || submitting) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await orderService.createSale({
        tanggal_transaksi: todayIsoDate(),
        metode_pembayaran: metode,
        catatan: catatan || undefined,
        items: cartLines.map((l) => ({
          product_id: l.product.id,
          qty_terjual: l.qty,
        })),
      });

      setReceipt({
        nomorInvoice: res.sale.nomor_invoice,
        tanggal: new Date().toISOString(),
        kasir: user?.name || "Kasir",
        metode,
        items: cartLines.map((l) => ({
          nama: l.product.nama_produk,
          qty: l.qty,
          harga: l.product.harga_jual,
          subtotal: l.subtotal,
        })),
        total: grandTotal,
        dibayar: metode === "Tunai" ? Number(cashGiven || grandTotal) : undefined,
      });

      setCart({});
      setCashGiven("");
      setCatatan("");
      loadProducts();
    } catch (err) {
      if (err instanceof ApiError) setErrorMsg(err.allMessages().join(" "));
      else setErrorMsg("Gagal memproses transaksi kasir.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Product Grid */}
      <div className="lg:col-span-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {["Semua", "Paket Sate", "Satuan", "Pelengkap"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                selectedCategory === cat
                  ? "bg-neutral-900 text-white"
                  : "bg-white text-neutral-700 border border-neutral-200 hover:bg-neutral-50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredProducts.map((p) => {
            const qty = cart[p.id] || 0;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => addItem(p.id)}
                className={`text-left p-4 rounded-2xl border bg-white transition-all ${
                  qty > 0
                    ? "border-neutral-900 ring-2 ring-neutral-900/15"
                    : "border-neutral-200 hover:border-neutral-400"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-neutral-100 text-neutral-600">
                    {p.kategori}
                  </span>
                  {qty > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-neutral-900 text-white text-xs font-bold tabular-nums">
                      {qty}x
                    </span>
                  )}
                </div>
                <div className="mt-2 font-bold text-sm text-neutral-950">{p.nama_produk}</div>
                <div className="mt-1 text-base font-extrabold text-neutral-950 tabular-nums">
                  Rp {formatRupiahNumber(p.harga_jual)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right POS Checkout Panel */}
      <div className="lg:col-span-4 bg-white border border-neutral-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
          <h2 className="text-sm font-bold text-neutral-950">Struk Kasir Aktif</h2>
          {cartLines.length > 0 && (
            <button
              type="button"
              onClick={() => setCart({})}
              className="text-xs font-semibold text-red-700 hover:underline"
            >
              Kosongkan
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {errorMsg}
          </div>
        )}

        {cartLines.length === 0 ? (
          <div className="py-8 text-center text-xs text-neutral-400">
            Ketuk kartu produk di sebelah kiri untuk menambahkan pesanan.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {cartLines.map(({ product, qty, subtotal }) => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-2 text-xs border-b border-neutral-100 pb-2"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-neutral-950 truncate">
                    {product.nama_produk}
                  </div>
                  <div className="text-neutral-500 tabular-nums">
                    Rp {formatRupiahNumber(subtotal)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => decItem(product.id)}
                    className="w-7 h-7 rounded-lg bg-neutral-100 hover:bg-neutral-200 font-bold"
                  >
                    -
                  </button>
                  <span className="w-6 text-center font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => addItem(product.id)}
                    className="w-7 h-7 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {(["Tunai", "QRIS", "Transfer"] as PaymentMethod[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetode(m)}
              className={`py-2 rounded-lg text-xs font-bold border transition-colors ${
                metode === m
                  ? "bg-neutral-900 border-neutral-900 text-white"
                  : "bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Catatan meja / bungkus (opsional)"
          className="block w-full rounded-lg border-neutral-300 text-xs focus:border-neutral-900 focus:ring-neutral-900"
        />

        {metode === "Tunai" && grandTotal > 0 && (
          <div className="space-y-2 pt-1 border-t border-neutral-100">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-500">Uang Diterima:</span>
              <span className="font-bold tabular-nums text-neutral-950">
                Rp {formatRupiahNumber(Number(cashGiven || 0))}
              </span>
            </div>
            <Numpad value={cashGiven} onChange={setCashGiven} totalAmount={grandTotal} />
          </div>
        )}

        <div className="pt-3 border-t border-neutral-200 flex items-baseline justify-between">
          <span className="text-xs font-semibold text-neutral-500">Grand Total</span>
          <span className="text-2xl font-extrabold text-emerald-700 tabular-nums">
            Rp {formatRupiahNumber(grandTotal)}
          </span>
        </div>

        <button
          type="button"
          disabled={cartLines.length === 0 || submitting}
          onClick={handleProcessSale}
          className="w-full py-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-300 text-white text-sm font-bold transition-colors"
        >
          {submitting ? "Memproses & Memotong Stok..." : "Bayar & Cetak Struk"}
        </button>
      </div>

      <Modal
        open={Boolean(receipt)}
        onClose={() => setReceipt(null)}
        maxWidthClass="max-w-sm"
      >
        {receipt && <ReceiptThermal receipt={receipt} onClose={() => setReceipt(null)} />}
      </Modal>
    </div>
  );
}
