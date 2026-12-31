"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { orderService } from "@/services/orderService";
import { ApiError } from "@/services/apiClient";
import { useAuth } from "@/hooks/useAuth";
import type { Product } from "@/types/product";
import type { CashierShift, CateringQueueItem, PaymentMethod } from "@/types/order";
import Numpad from "@/components/pos/Numpad";
import ReceiptThermal, { type ThermalReceiptData } from "@/components/pos/ReceiptThermal";
import Modal from "@/components/ui/Modal";
import { formatDateShort, formatRupiahNumber, todayIsoDate } from "@/components/ui/Table";

export default function PosTerminalPage() {
  const { user } = useAuth(false);
  const [mode, setMode] = useState<"pos" | "catering">("pos");

  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [tipePesanan, setTipePesanan] = useState<"Dine-in" | "Takeaway">("Dine-in");
  const [namaPelanggan, setNamaPelanggan] = useState("");
  const [metode, setMetode] = useState<PaymentMethod>("Tunai");
  const [cashGiven, setCashGiven] = useState("");
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [catatan, setCatatan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ThermalReceiptData | null>(null);

  const [activeShift, setActiveShift] = useState<CashierShift | null | undefined>(undefined);
  const [cateringQueue, setCateringQueue] = useState<CateringQueueItem[]>([]);
  const [cateringTarget, setCateringTarget] = useState<CateringQueueItem | null>(null);
  const [cateringMetode, setCateringMetode] = useState<PaymentMethod>("Transfer");
  const [cateringNote, setCateringNote] = useState("");
  const [settlingCatering, setSettlingCatering] = useState(false);

  const loadProducts = useCallback(() => {
    orderService
      .getActiveProducts()
      .then((res) => setProducts(res.products))
      .catch(() => setErrorMsg("Gagal memuat daftar menu kasir."));
  }, []);

  const loadCateringQueue = useCallback(() => {
    orderService
      .getCateringQueue()
      .then((res) => setCateringQueue(res.orders || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;

    orderService
      .getActiveProducts()
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .catch(() => {
        if (active) setErrorMsg("Gagal memuat daftar menu kasir.");
      });

    orderService
      .getCurrentShift()
      .then((res) => {
        if (active) setActiveShift(res.activeShift ?? null);
      })
      .catch(() => {
        if (active) setActiveShift(null);
      });

    orderService
      .getCateringQueue()
      .then((res) => {
        if (active) setCateringQueue(res.orders || []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = selectedCategory === "Semua" || p.kategori === selectedCategory;
      const matchSearch =
        !q ||
        p.nama_produk.toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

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
  const cashNumeric = Number(cashGiven || 0);
  const cashShortage = metode === "Tunai" && grandTotal > 0 && cashNumeric < grandTotal;
  const changeAmount = cashNumeric > grandTotal ? cashNumeric - grandTotal : 0;
  const canSubmit =
    cartLines.length > 0 &&
    !submitting &&
    (metode === "Tunai" ? cashNumeric >= grandTotal && grandTotal > 0 : paymentVerified);

  const addItem = (p: Product) => {
    if (p.is_available === false) return;
    setCart((prev) => {
      const current = prev[p.id] || 0;
      if (typeof p.max_qty === "number" && current >= p.max_qty) {
        return prev;
      }
      return { ...prev, [p.id]: current + 1 };
    });
  };

  const decItem = (id: number) =>
    setCart((prev) => {
      const next = { ...prev };
      if ((next[id] || 0) <= 1) delete next[id];
      else next[id] -= 1;
      return next;
    });

  const handleProcessSale = async () => {
    if (!canSubmit) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const noteParts = [
        tipePesanan === "Takeaway" ? "Takeaway" : "Dine-in",
        namaPelanggan.trim() ? `Pemesan/Meja: ${namaPelanggan.trim()}` : "",
        catatan.trim(),
      ].filter(Boolean);

      const res = await orderService.createSale({
        tanggal_transaksi: todayIsoDate(),
        metode_pembayaran: metode,
        catatan: noteParts.join(" | ") || undefined,
        items: cartLines.map((l) => ({
          product_id: l.product.id,
          qty_terjual: l.qty,
        })),
      });

      setReceipt({
        judulStruk: "STRUK PENJUALAN",
        nomorInvoice: res.sale.nomor_invoice,
        tanggal: new Date().toISOString(),
        kasir: user?.name || "Kasir",
        metode,
        pelanggan: namaPelanggan.trim() || undefined,
        infoLokasi: tipePesanan === "Takeaway" ? "Bungkus (Takeaway)" : "Makan di Tempat (Dine-in)",
        tipePesanan,
        namaPelanggan: namaPelanggan.trim() || null,
        catatan: catatan.trim() || undefined,
        items: cartLines.map((l) => ({
          nama: l.product.nama_produk,
          qty: l.qty,
          harga: l.product.harga_jual,
          subtotal: l.subtotal,
        })),
        total: grandTotal,
        dibayar: metode === "Tunai" ? cashNumeric : undefined,
      });

      setCart({});
      setCashGiven("");
      setNamaPelanggan("");
      setCatatan("");
      setPaymentVerified(false);
      loadProducts();
    } catch (err) {
      if (err instanceof ApiError) setErrorMsg(err.allMessages().join(" "));
      else setErrorMsg("Gagal memproses transaksi kasir.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmSettleCatering = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cateringTarget || settlingCatering) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSettlingCatering(true);
    try {
      const res = await orderService.settleCateringOrder(cateringTarget.id, {
        metode_pembayaran: cateringMetode,
        catatan: cateringNote.trim() || undefined,
        mark_completed: true,
      });
      setCateringTarget(null);
      setCateringNote("");
      setSuccessMsg(res.message);
      setReceipt(res.receipt);
      loadCateringQueue();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Gagal memproses pelunasan pesanan catering."
      );
    } finally {
      setSettlingCatering(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Mode Bar + Shift Warning */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-neutral-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setMode("pos")}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === "pos"
                ? "bg-neutral-900 text-white"
                : "text-neutral-600 hover:text-neutral-950"
            }`}
          >
            Terminal Walk-In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("catering");
              loadCateringQueue();
            }}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              mode === "catering"
                ? "bg-neutral-900 text-white"
                : "text-neutral-600 hover:text-neutral-950"
            }`}
          >
            <span>Tagihan Catering</span>
            {cateringQueue.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                  mode === "catering" ? "bg-white text-neutral-900" : "bg-amber-100 text-amber-900"
                }`}
              >
                {cateringQueue.length}
              </span>
            )}
          </button>
        </div>

        {activeShift === null && (
          <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-medium">
            <span>Shift kasir belum dibuka — transaksi tunai perlu shift aktif agar masuk rekap kas.</span>
            <Link
              href="/shift"
              className="px-2.5 py-1 rounded-lg bg-amber-900 text-white font-bold whitespace-nowrap hover:bg-amber-800"
            >
              Buka Shift
            </Link>
          </div>
        )}
      </div>

      {successMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center justify-between gap-2">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg(null)} className="font-bold cursor-pointer">
            &times;
          </button>
        </div>
      )}

      {errorMsg && mode === "catering" && (
        <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {mode === "catering" ? (
        <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-neutral-950">
                Daftar Tagihan Pesanan Catering (Siap Dilunasi / Dicatat ke Penjualan)
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Pelunasan catering mencatat pemasukan resmi ke Penjualan &amp; mencetak kwitansi{" "}
                <strong>tanpa memotong stok bahan harian</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={loadCateringQueue}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-700 cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>

          {cateringQueue.length === 0 ? (
            <div className="py-12 text-center text-xs text-neutral-500">
              Tidak ada tagihan catering yang menunggu pencatatan penjualan.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {cateringQueue.map((item) => (
                <div
                  key={item.id}
                  className="border border-neutral-200 rounded-xl p-4 space-y-3 bg-neutral-50/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-[11px] font-bold text-neutral-600">
                        {item.kodePesanan}
                      </div>
                      <div className="font-bold text-sm text-neutral-950">{item.namaAcara}</div>
                      <div className="text-xs text-neutral-600">
                        {item.namaPemesan} &middot; {formatDateShort(item.tanggalAcara)}
                        {item.waktuAcara ? ` (${item.waktuAcara})` : ""}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        item.statusBayar === "LUNAS"
                          ? "bg-emerald-100 text-emerald-800"
                          : item.statusBayar === "DP_LUNAS"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-neutral-200 text-neutral-700"
                      }`}
                    >
                      {item.statusBayar.replace("_", " ")}
                    </span>
                  </div>

                  <div className="text-xs text-neutral-700 bg-white border border-neutral-200 rounded-lg p-2.5">
                    <div className="font-medium">{item.rincianPaket}</div>
                    <div className="text-[11px] text-neutral-500 mt-0.5">
                      {item.jumlahPorsi} porsi
                    </div>
                  </div>

                  <div className="space-y-1 text-xs border-t border-neutral-200 pt-2 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Total Nilai:</span>
                      <span className="font-bold text-neutral-950">
                        Rp {formatRupiahNumber(item.totalHarga)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">DP Masuk:</span>
                      <span className="font-semibold text-emerald-700">
                        Rp {formatRupiahNumber(item.uangMukaDp)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Sisa Pelunasan:</span>
                      <span className="font-bold text-amber-800">
                        Rp {formatRupiahNumber(item.sisaBayar)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCateringTarget(item);
                      setCateringMetode("Transfer");
                      setCateringNote("");
                    }}
                    className="w-full py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Proses Pelunasan &amp; Cetak Kwitansi
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Product Grid */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {["Semua", "Paket Sate", "Satuan", "Pelengkap"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-neutral-900 text-white"
                        : "bg-white text-neutral-700 border border-neutral-200 hover:bg-neutral-50"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari menu sate / pelengkap..."
                  className="w-full rounded-xl border border-neutral-200 bg-white pl-9 pr-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900"
                />
                <svg
                  className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredProducts.map((p) => {
                const qty = cart[p.id] || 0;
                const isAvailable = p.is_available !== false;
                const hasCap = typeof p.max_qty === "number" && Number.isFinite(p.max_qty);
                const isLow = isAvailable && hasCap && (p.max_qty as number) <= 5;
                const reachedMax = hasCap && qty >= (p.max_qty as number);

                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!isAvailable || reachedMax}
                    onClick={() => addItem(p)}
                    className={`text-left p-4 rounded-2xl border transition-all ${
                      !isAvailable
                        ? "border-neutral-200 bg-neutral-100/80 opacity-60 cursor-not-allowed"
                        : qty > 0
                          ? "border-neutral-900 bg-white ring-2 ring-neutral-900/15 cursor-pointer"
                          : "border-neutral-200 bg-white hover:border-neutral-400 cursor-pointer"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-neutral-100 text-neutral-600">
                        {p.kategori}
                      </span>
                      <div className="flex items-center gap-1">
                        {!isAvailable ? (
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                            Habis
                          </span>
                        ) : isLow ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold tabular-nums">
                            Sisa {p.max_qty}
                          </span>
                        ) : null}
                        {qty > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-neutral-900 text-white text-xs font-bold tabular-nums">
                            {qty}x
                          </span>
                        )}
                      </div>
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
                  className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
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
                {cartLines.map(({ product, qty, subtotal }) => {
                  const maxReached =
                    typeof product.max_qty === "number" && qty >= product.max_qty;
                  return (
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
                          className="w-7 h-7 rounded-lg bg-neutral-100 hover:bg-neutral-200 font-bold cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-6 text-center font-bold tabular-nums">{qty}</span>
                        <button
                          type="button"
                          disabled={maxReached}
                          onClick={() => addItem(product)}
                          className="w-7 h-7 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-40 text-white font-bold cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setTipePesanan("Dine-in")}
                  className={`py-2 px-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    tipePesanan === "Dine-in"
                      ? "bg-neutral-900 border-neutral-900 text-white"
                      : "bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50"
                  }`}
                >
                  Makan di Tempat
                </button>
                <button
                  type="button"
                  onClick={() => setTipePesanan("Takeaway")}
                  className={`py-2 px-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    tipePesanan === "Takeaway"
                      ? "bg-neutral-900 border-neutral-900 text-white"
                      : "bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50"
                  }`}
                >
                  Bungkus (Takeaway)
                </button>
              </div>
              <input
                type="text"
                value={namaPelanggan}
                onChange={(e) => setNamaPelanggan(e.target.value)}
                placeholder={
                  tipePesanan === "Dine-in"
                    ? "Nomor Meja / Nama Pelanggan (opsional)"
                    : "Nama Pemesan Takeaway (opsional)"
                }
                className="block w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-900 focus:ring-neutral-900"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {(["Tunai", "QRIS", "Transfer"] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMetode(m);
                    setPaymentVerified(false);
                    setErrorMsg(null);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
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
              placeholder="Catatan dapur (misal: sambal dipisah, tidak pedas)"
              className="block w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs focus:border-neutral-900 focus:ring-neutral-900"
            />

            {metode === "Tunai" && grandTotal > 0 && (
              <div className="space-y-2.5 pt-1 border-t border-neutral-100">
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCashGiven(String(grandTotal))}
                    className="py-1.5 rounded-lg border border-neutral-300 bg-neutral-50 hover:bg-neutral-100 text-[11px] font-bold text-neutral-800 cursor-pointer"
                  >
                    Uang Pas
                  </button>
                  {[20000, 50000, 100000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCashGiven(String(preset))}
                      className="py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-[11px] font-semibold text-neutral-700 tabular-nums cursor-pointer"
                    >
                      {preset / 1000}rb
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-500">Uang Diterima:</span>
                  <span className="font-bold tabular-nums text-neutral-950">
                    Rp {formatRupiahNumber(cashNumeric)}
                  </span>
                </div>
                <div
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs ${
                    cashShortage
                      ? "bg-red-50 border-red-200"
                      : "bg-emerald-50 border-emerald-200"
                  }`}
                >
                  <span
                    className={`font-semibold ${
                      cashShortage ? "text-red-800" : "text-emerald-800"
                    }`}
                  >
                    {cashShortage ? "Uang Kurang:" : "Kembalian:"}
                  </span>
                  <span
                    className={`text-base font-extrabold tabular-nums ${
                      cashShortage ? "text-red-700" : "text-emerald-700"
                    }`}
                  >
                    Rp{" "}
                    {formatRupiahNumber(
                      cashShortage ? grandTotal - cashNumeric : changeAmount
                    )}
                  </span>
                </div>
                <Numpad value={cashGiven} onChange={setCashGiven} totalAmount={grandTotal} />
              </div>
            )}

            {metode !== "Tunai" && grandTotal > 0 && (
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-neutral-50 border border-neutral-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={paymentVerified}
                  onChange={(e) => setPaymentVerified(e.target.checked)}
                  className="mt-0.5 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
                />
                <span className="text-xs text-neutral-700 leading-relaxed">
                  Saya sudah memastikan dana <strong>{metode}</strong> sebesar{" "}
                  <strong className="tabular-nums">Rp {formatRupiahNumber(grandTotal)}</strong>{" "}
                  telah masuk sebelum mencetak struk.
                </span>
              </label>
            )}

            <div className="pt-3 border-t border-neutral-200 flex items-baseline justify-between">
              <span className="text-xs font-semibold text-neutral-500">Grand Total</span>
              <span className="text-2xl font-extrabold text-emerald-700 tabular-nums">
                Rp {formatRupiahNumber(grandTotal)}
              </span>
            </div>

            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleProcessSale}
              className="w-full py-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-300 disabled:cursor-not-allowed text-white text-sm font-bold transition-colors cursor-pointer"
            >
              {submitting ? "Memproses & Memotong Stok..." : "Bayar & Cetak Struk"}
            </button>
          </div>
        </div>
      )}

      {/* Catering Settlement Modal */}
      <Modal
        open={Boolean(cateringTarget)}
        onClose={() => setCateringTarget(null)}
        maxWidthClass="max-w-md"
      >
        {cateringTarget && (
          <form onSubmit={handleConfirmSettleCatering} className="p-6 space-y-4">
            <div className="border-b border-neutral-200 pb-3">
              <h3 className="text-sm font-bold text-neutral-950">
                Konfirmasi Pelunasan Catering
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                {cateringTarget.kodePesanan} &mdash; {cateringTarget.namaAcara}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs space-y-1 tabular-nums">
              <div className="flex justify-between">
                <span className="text-neutral-500">Pemesan:</span>
                <span className="font-semibold text-neutral-900">{cateringTarget.namaPemesan}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Total Nilai Invoice:</span>
                <span className="font-bold text-neutral-950">
                  Rp {formatRupiahNumber(cateringTarget.totalHarga)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Sisa Pelunasan Saat Ini:</span>
                <span className="font-bold text-emerald-700">
                  Rp {formatRupiahNumber(cateringTarget.sisaBayar)}
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
              Pencatatan ini membuat invoice <strong>Penjualan resmi</strong> dan menandai catering{" "}
              <strong>LUNAS &amp; SELESAI</strong> tanpa memotong stok bahan harian.
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Metode Pembayaran Pelunasan
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["Tunai", "QRIS", "Transfer"] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCateringMetode(m)}
                    className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                      cateringMetode === m
                        ? "bg-neutral-900 border-neutral-900 text-white"
                        : "bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Catatan Tambahan (Opsional)
              </label>
              <input
                type="text"
                value={cateringNote}
                onChange={(e) => setCateringNote(e.target.value)}
                placeholder="Contoh: Transfer BCA a.n. Budi"
                className="w-full rounded-lg border-neutral-300 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCateringTarget(null)}
                className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={settlingCatering}
                className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
              >
                {settlingCatering ? "Menyimpan..." : "Catat Lunas & Cetak Kwitansi"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(receipt)}
        onClose={() => setReceipt(null)}
        maxWidthClass="max-w-sm"
      >
        {receipt && (
          <ReceiptThermal
            receipt={receipt}
            onClose={() => setReceipt(null)}
            primaryActionLabel={mode === "catering" ? "Selesai" : "Transaksi Baru"}
          />
        )}
      </Modal>
    </div>
  );
}
