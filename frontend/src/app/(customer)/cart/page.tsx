"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProductCard from "@/components/customer/ProductCard";
import PromoSlider from "@/components/customer/PromoSlider";
import { orderService } from "@/services/orderService";
import { cmsService } from "@/services/cmsService";
import { buildWhatsAppUrl, DEFAULT_CMS_DATA } from "@/lib/cmsDefaults";
import { ApiError } from "@/services/apiClient";
import type { Product } from "@/types/product";
import type { PaymentMethod } from "@/types/order";

export default function CustomerCartPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [namaPelanggan, setNamaPelanggan] = useState("");
  const [noWhatsapp, setNoWhatsapp] = useState("");
  const [tipePesanan, setTipePesanan] = useState<"Dine-in" | "Takeaway">("Dine-in");
  const [metodePembayaran, setMetodePembayaran] = useState<PaymentMethod>("QRIS");
  const [catatan, setCatatan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [whatsappNo, setWhatsappNo] = useState(DEFAULT_CMS_DATA.whatsappNo);

  useEffect(() => {
    orderService
      .getPublicProducts()
      .then((res) => setProducts(res.products))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));

    cmsService
      .getLandingContent()
      .then((res) => {
        if (res.content?.whatsappNo) setWhatsappNo(res.content.whatsappNo);
      })
      .catch(() => {});
  }, []);

  const handleAdd = (p: Product) => {
    setCart((prev) => ({ ...prev, [p.id]: (prev[p.id] || 0) + 1 }));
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
    if (cartItems.length === 0) {
      setErrorMsg("Pilih minimal 1 menu terlebih dahulu.");
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await orderService.checkoutCustomerOrder({
        nama_pelanggan: namaPelanggan,
        no_whatsapp: noWhatsapp || undefined,
        tipe_pesanan: tipePesanan,
        metode_pembayaran: metodePembayaran,
        catatan: catatan || undefined,
        items: cartItems.map((c) => ({ product_id: c.product.id, qty: c.qty })),
      });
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
    <div className="pt-28 pb-16 px-4 sm:px-6 max-w-6xl mx-auto w-full space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-xs font-bold text-[#8B3E13] hover:underline inline-flex items-center gap-1"
            >
              ← Kembali ke Beranda
            </Link>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C0D05] mt-1">
              Pesan Mandiri (Self-Order)
            </h1>
            <p className="text-sm text-[#6B462C]">
              Pilih menu Sate Ayam Ponorogo Mas Yudi langsung dari HP Anda.
            </p>
          </div>
        </div>

        <PromoSlider />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Katalog Menu */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-bold text-[#1C0D05]">Daftar Menu Tersedia</h2>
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
              Keranjang & Catatan Pesanan
            </h2>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {errorMsg}
              </div>
            )}

            {cartItems.length === 0 ? (
              <p className="text-xs text-[#6B462C] py-4 text-center">
                Belum ada menu yang dipilih.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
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

            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-[#3D210E] mb-1">
                  Nama Pemesan *
                </label>
                <input
                  type="text"
                  required
                  value={namaPelanggan}
                  onChange={(e) => setNamaPelanggan(e.target.value)}
                  placeholder="Contoh: Budi (Meja 3)"
                  className="w-full rounded-xl border border-[#DFC9B2] px-3.5 py-2 text-sm text-[#1C0D05] focus:outline-none focus:border-[#8B3E13]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D210E] mb-1">
                  No. WhatsApp (Opsional)
                </label>
                <input
                  type="tel"
                  value={noWhatsapp}
                  onChange={(e) => setNoWhatsapp(e.target.value)}
                  placeholder="0858xxxx"
                  className="w-full rounded-xl border border-[#DFC9B2] px-3.5 py-2 text-sm text-[#1C0D05] focus:outline-none focus:border-[#8B3E13]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[#3D210E] mb-1">
                    Tipe Pesanan
                  </label>
                  <select
                    value={tipePesanan}
                    onChange={(e) => setTipePesanan(e.target.value as "Dine-in" | "Takeaway")}
                    className="w-full rounded-xl border border-[#DFC9B2] px-3 py-2 text-xs font-semibold text-[#1C0D05] bg-white"
                  >
                    <option value="Dine-in">Dine-in</option>
                    <option value="Takeaway">Bungkus</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3D210E] mb-1">
                    Pembayaran
                  </label>
                  <select
                    value={metodePembayaran}
                    onChange={(e) => setMetodePembayaran(e.target.value as PaymentMethod)}
                    className="w-full rounded-xl border border-[#DFC9B2] px-3 py-2 text-xs font-semibold text-[#1C0D05] bg-white"
                  >
                    <option value="QRIS">QRIS Otomatis</option>
                    <option value="Tunai">Bayar di Kasir</option>
                  </select>
                </div>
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
              disabled={submitting || cartItems.length === 0}
              className="w-full py-3 px-4 rounded-xl bg-[#8B3E13] hover:bg-[#6C3C1B] disabled:opacity-50 text-white text-sm font-bold transition-colors shadow-sm"
            >
              {submitting ? "Memproses Pesanan..." : "Lanjut ke Pembayaran"}
            </button>
          </form>
        </div>
    </div>
  );
}
