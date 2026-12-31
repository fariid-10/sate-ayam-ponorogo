"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import ProductCard from "@/components/customer/ProductCard";
import PromoSlider from "@/components/customer/PromoSlider";
import { orderService } from "@/services/orderService";
import { cmsService } from "@/services/cmsService";
import { buildWhatsAppUrl, DEFAULT_CMS_DATA } from "@/lib/cmsDefaults";
import { ApiError } from "@/services/apiClient";
import type { Product } from "@/types/product";
import type { PaymentMethod, StorePublicStatus } from "@/types/order";

const LAST_ORDER_STORAGE_KEY = "sate_last_order_code";

const PICKUP_TIME_OPTIONS = [
  "Secepatnya",
  "15 menit lagi",
  "30 menit lagi",
  "45 menit lagi",
  "1 jam lagi",
  "Jam khusus",
];

function CustomerCartContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialMode = searchParams.get("mode")?.toLowerCase() === "takeaway" ? "Takeaway" : "Dine-in";
  const initialMeja = searchParams.get("meja") || "";

  const [storeStatus, setStoreStatus] = useState<StorePublicStatus>({
    isStoreOpen: true,
    enableSelfOrder: true,
    paymentProvider: "manual_qris",
  });
  const [statusLoaded, setStatusLoaded] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [namaPelanggan, setNamaPelanggan] = useState("");
  const [noWhatsapp, setNoWhatsapp] = useState("");
  const [tipePesanan, setTipePesanan] = useState<"Dine-in" | "Takeaway">(initialMode);
  const [nomorMeja, setNomorMeja] = useState(initialMeja);
  const [pickupChoice, setPickupChoice] = useState("Secepatnya");
  const [customPickupTime, setCustomPickupTime] = useState("");
  const [metodePembayaran, setMetodePembayaran] = useState<PaymentMethod>("QRIS");
  const [catatan, setCatatan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [whatsappNo, setWhatsappNo] = useState(DEFAULT_CMS_DATA.whatsappNo);
  const [lastOrderCode, setLastOrderCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    orderService
      .getStoreStatus()
      .then((res) => {
        if (active) setStoreStatus(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setStatusLoaded(true);
      });

    orderService
      .getPublicProducts()
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    cmsService
      .getLandingContent()
      .then((res) => {
        if (active && res.content?.whatsappNo) setWhatsappNo(res.content.whatsappNo);
      })
      .catch(() => {});

    try {
      const saved = window.sessionStorage.getItem(LAST_ORDER_STORAGE_KEY);
      if (saved) {
        queueMicrotask(() => {
          if (active) setLastOrderCode(saved);
        });
      }
    } catch {
      // Ignore storage access errors
    }

    return () => {
      active = false;
    };
  }, []);

  const canOrder = storeStatus.isStoreOpen && storeStatus.enableSelfOrder;

  const handleAdd = (p: Product) => {
    if (p.is_available === false) return;
    setCart((prev) => {
      const current = prev[p.id] || 0;
      if (typeof p.max_qty === "number" && current >= p.max_qty) {
        return prev;
      }
      return { ...prev, [p.id]: current + 1 };
    });
  };

  const handleDecrement = (p: Product) => {
    setCart((prev) => {
      const next = { ...prev };
      const current = next[p.id] || 0;
      if (current <= 1) delete next[p.id];
      else next[p.id] = current - 1;
      return next;
    });
  };

  const cartItems = useMemo(() => {
    return products
      .filter((p) => (cart[p.id] || 0) > 0)
      .map((p) => ({
        product: p,
        qty: cart[p.id],
        subtotal: p.harga_jual * cart[p.id],
      }));
  }, [products, cart]);

  const grandTotal = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.subtotal, 0),
    [cartItems]
  );

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canOrder) {
      setErrorMsg("Pemesanan mandiri sedang tidak tersedia saat ini.");
      return;
    }
    if (cartItems.length === 0) {
      setErrorMsg("Pilih minimal 1 menu terlebih dahulu.");
      return;
    }
    if (tipePesanan === "Dine-in" && !nomorMeja.trim()) {
      setErrorMsg("Nomor meja wajib diisi untuk pesanan Dine-in.");
      return;
    }
    if (tipePesanan === "Takeaway" && !noWhatsapp.trim()) {
      setErrorMsg("Nomor WhatsApp wajib diisi untuk pesanan Takeaway / Bungkus.");
      return;
    }

    const waktuAmbil =
      tipePesanan === "Takeaway"
        ? pickupChoice === "Jam khusus" && customPickupTime.trim()
          ? `Pukul ${customPickupTime.trim()}`
          : pickupChoice
        : undefined;

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await orderService.checkoutCustomerOrder({
        nama_pelanggan: namaPelanggan.trim(),
        no_whatsapp: noWhatsapp.trim() || undefined,
        tipe_pesanan: tipePesanan,
        nomor_meja: tipePesanan === "Dine-in" ? nomorMeja.trim() : undefined,
        waktu_ambil: waktuAmbil,
        metode_pembayaran: metodePembayaran,
        catatan: catatan.trim() || undefined,
        items: cartItems.map((c) => ({ product_id: c.product.id, qty: c.qty })),
      });
      try {
        window.sessionStorage.setItem(LAST_ORDER_STORAGE_KEY, res.order.nomorAntrean);
      } catch {
        // Ignore storage errors
      }
      router.push(`/payment?order=${encodeURIComponent(res.order.nomorAntrean)}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.allMessages().join(" "));
      } else {
        setErrorMsg("Gagal mengirim pesanan. Pastikan server backend aktif.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-16 px-4 sm:px-6 max-w-6xl mx-auto w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="text-xs font-bold text-[#8B3E13] hover:underline inline-flex items-center gap-1"
          >
            &larr; Kembali ke Beranda
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C0D05] mt-1">
            Pesan Mandiri (Self-Order)
          </h1>
          <p className="text-sm text-[#6B462C]">
            Pesan dari meja (Dine-in) atau bungkus/pick-up langsung dari HP Anda.
          </p>
        </div>

        {lastOrderCode && (
          <Link
            href={`/payment?order=${encodeURIComponent(lastOrderCode)}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100 transition-colors shrink-0"
          >
            <span>Pantau Pesanan Aktif:</span>
            <span className="font-mono underline">{lastOrderCode}</span>
          </Link>
        )}
      </div>

      {/* Store Closed / Self-Order Disabled Gate Banner */}
      {statusLoaded && !canOrder && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center space-y-3">
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold uppercase tracking-wider">
            {!storeStatus.isStoreOpen ? "Toko Sedang Tutup" : "Self-Order Nonaktif Sementara"}
          </div>
          <h2 className="text-lg font-extrabold text-[#1C0D05]">
            {!storeStatus.isStoreOpen
              ? "Maaf, lapak sedang tutup sementara."
              : "Pemesanan mandiri via website sedang dinonaktifkan sementara."}
          </h2>
          <p className="text-xs text-[#6B462C] max-w-md mx-auto">
            Anda tetap dapat menanyakan jadwal buka atau memesan langsung melalui WhatsApp resmi Mas Yudi.
          </p>
          <a
            href={buildWhatsAppUrl(whatsappNo)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#8B3E13] hover:bg-[#6C3C1B] text-white text-xs font-bold transition-colors"
          >
            Hubungi via WhatsApp
          </a>
        </div>
      )}

      <PromoSlider />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Katalog Menu */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#1C0D05]">Daftar Menu Tersedia</h2>
            {!loading && (
              <span className="text-xs font-semibold text-[#6B462C] tabular-nums">
                {products.length} menu
              </span>
            )}
          </div>

          {loading ? (
            <div className="bg-white border border-[#EADBCC] rounded-2xl p-8 text-center text-sm text-[#6B462C]">
              Memuat daftar menu...
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white border border-[#EADBCC] rounded-2xl p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#1C0D05]">
                Katalog self-order sedang memuat koneksi server.
              </p>
              <p className="text-xs text-[#6B462C]">
                Anda tetap dapat memesan cepat melalui WhatsApp resmi Mas Yudi.
              </p>
              <a
                href={buildWhatsAppUrl(whatsappNo)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-[#8B3E13] text-white text-xs font-bold"
              >
                Pesan via WhatsApp
              </a>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  qtyInCart={cart[product.id] || 0}
                  onAdd={handleAdd}
                  onDecrement={handleDecrement}
                />
              ))}
            </div>
          )}
        </div>

        {/* Ringkasan Keranjang & Form Checkout */}
        <form
          onSubmit={handleCheckout}
          className="bg-white border border-[#EADBCC] rounded-3xl p-6 shadow-md space-y-4 lg:sticky lg:top-28"
        >
          <h2 className="text-base font-extrabold text-[#1C0D05] border-b border-[#F3E5D5] pb-3">
            Keranjang &amp; Detail Pesanan
          </h2>

          {/* Mode Toggle: Dine-In vs Takeaway */}
          <div
            role="group"
            aria-label="Pilih mode pesanan"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#FFF5EA] border border-[#F0D5B8]"
          >
            <button
              type="button"
              onClick={() => setTipePesanan("Dine-in")}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tipePesanan === "Dine-in"
                  ? "bg-[#8B3E13] text-white shadow-sm"
                  : "text-[#6B462C] hover:text-[#1C0D05]"
              }`}
            >
              Dine-In (Di Meja)
            </button>
            <button
              type="button"
              onClick={() => setTipePesanan("Takeaway")}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tipePesanan === "Takeaway"
                  ? "bg-[#8B3E13] text-white shadow-sm"
                  : "text-[#6B462C] hover:text-[#1C0D05]"
              }`}
            >
              Bungkus / Ambil
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {errorMsg}
            </div>
          )}

          {cartItems.length === 0 ? (
            <p className="text-xs text-[#6B462C] py-3 text-center">
              Belum ada menu yang dipilih.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
              {cartItems.map(({ product, qty, subtotal }) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between text-xs border-b border-[#F8EFE5] pb-2"
                >
                  <div>
                    <div className="font-bold text-[#1C0D05]">{product.nama_produk}</div>
                    <div className="text-[#6B462C]">
                      {qty} x Rp {product.harga_jual.toLocaleString("id-ID")}
                    </div>
                  </div>
                  <div className="font-bold text-[#8B3E13] tabular-nums">
                    Rp {subtotal.toLocaleString("id-ID")}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-bold text-[#3D210E] mb-1">
                Nama Pemesan *
              </label>
              <input
                type="text"
                required
                value={namaPelanggan}
                onChange={(e) => setNamaPelanggan(e.target.value)}
                placeholder="Contoh: Budi"
                className="w-full rounded-xl border border-[#DFC9B2] px-3.5 py-2 text-sm text-[#1C0D05] focus:outline-none focus:border-[#8B3E13]"
              />
            </div>

            {tipePesanan === "Dine-in" ? (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#3D210E] mb-1">
                    Nomor Meja *
                  </label>
                  <input
                    type="text"
                    required
                    value={nomorMeja}
                    onChange={(e) => setNomorMeja(e.target.value)}
                    placeholder="Contoh: 04"
                    className="w-full rounded-xl border border-[#DFC9B2] px-3 py-2 text-sm text-[#1C0D05] focus:outline-none focus:border-[#8B3E13]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3D210E] mb-1">
                    No. WA (Opsional)
                  </label>
                  <input
                    type="tel"
                    value={noWhatsapp}
                    onChange={(e) => setNoWhatsapp(e.target.value)}
                    placeholder="0858xxxx"
                    className="w-full rounded-xl border border-[#DFC9B2] px-3 py-2 text-sm text-[#1C0D05] focus:outline-none focus:border-[#8B3E13]"
                  />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#3D210E] mb-1">
                    No. WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={noWhatsapp}
                    onChange={(e) => setNoWhatsapp(e.target.value)}
                    placeholder="0858xxxx (untuk konfirmasi pengambilan)"
                    className="w-full rounded-xl border border-[#DFC9B2] px-3.5 py-2 text-sm text-[#1C0D05] focus:outline-none focus:border-[#8B3E13]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3D210E] mb-1">
                    Estimasi Waktu Ambil
                  </label>
                  <select
                    value={pickupChoice}
                    onChange={(e) => setPickupChoice(e.target.value)}
                    className="w-full rounded-xl border border-[#DFC9B2] px-3 py-2 text-xs font-semibold text-[#1C0D05] bg-white"
                  >
                    {PICKUP_TIME_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {pickupChoice === "Jam khusus" && (
                    <input
                      type="time"
                      value={customPickupTime}
                      onChange={(e) => setCustomPickupTime(e.target.value)}
                      className="mt-2 w-full rounded-xl border border-[#DFC9B2] px-3 py-2 text-xs text-[#1C0D05] focus:outline-none focus:border-[#8B3E13]"
                    />
                  )}
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-[#3D210E] mb-1">
                Metode Pembayaran
              </label>
              <select
                value={metodePembayaran}
                onChange={(e) => setMetodePembayaran(e.target.value as PaymentMethod)}
                className="w-full rounded-xl border border-[#DFC9B2] px-3 py-2 text-xs font-semibold text-[#1C0D05] bg-white"
              >
                <option value="QRIS">QRIS (Konfirmasi Kasir)</option>
                <option value="Tunai">Bayar Tunai di Kasir</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3D210E] mb-1">
                Catatan Bumbu / Bakar
              </label>
              <textarea
                rows={2}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Bumbu pisah, pedas sedang..."
                className="w-full rounded-xl border border-[#DFC9B2] px-3.5 py-2 text-xs text-[#1C0D05] focus:outline-none focus:border-[#8B3E13]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#F3E5D5] flex items-center justify-between">
            <span className="text-xs font-bold text-[#6B462C]">Total Pembayaran</span>
            <span className="text-xl font-extrabold text-[#8B3E13] tabular-nums">
              Rp {grandTotal.toLocaleString("id-ID")}
            </span>
          </div>

          <button
            type="submit"
            disabled={!canOrder || submitting || cartItems.length === 0}
            className="w-full py-3 px-4 rounded-xl bg-[#8B3E13] hover:bg-[#6C3C1B] disabled:opacity-50 text-white text-sm font-bold transition-colors shadow-sm cursor-pointer disabled:cursor-not-allowed"
          >
            {submitting
              ? "Memproses Pesanan..."
              : !canOrder
                ? "Pemesanan Sedang Tutup"
                : "Kirim Pesanan & Lihat Status"}
          </button>

          <a
            href={buildWhatsAppUrl(whatsappNo)}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center py-2.5 px-4 rounded-xl border border-[#DFC9B2] text-[#6B462C] hover:bg-[#FFF5EA] text-xs font-bold transition-colors"
          >
            Alternatif: Pesan via WhatsApp
          </a>
        </form>
      </div>
    </div>
  );
}

export default function CustomerCartPage() {
  return (
    <Suspense
      fallback={
        <div className="pt-28 pb-16 px-4 text-center text-sm text-[#6B462C]">
          Memuat halaman pemesanan...
        </div>
      }
    >
      <CustomerCartContent />
    </Suspense>
  );
}
