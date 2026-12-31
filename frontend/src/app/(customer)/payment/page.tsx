"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import QrisDisplay from "@/components/customer/QrisDisplay";
import { usePaymentPoll } from "@/hooks/usePaymentPoll";
import type { OrderStatus } from "@/types/order";

const STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: "MENUNGGU_BAYAR", label: "Menunggu Bayar" },
  { key: "DIPROSES", label: "Sedang Dibakar" },
  { key: "SIAP_DIAMBIL", label: "Siap Diambil" },
  { key: "SELESAI", label: "Selesai" },
];

function getStepIndex(status: OrderStatus): number {
  return STEPS.findIndex((s) => s.key === status);
}

function PaymentContent() {
  const searchParams = useSearchParams();
  const orderCode = searchParams.get("order");
  const { payment, loading, isPaid } = usePaymentPoll(orderCode);

  if (!orderCode) {
    return (
      <div className="bg-white border border-[#EADBCC] rounded-3xl p-8 text-center max-w-md mx-auto space-y-4">
        <h1 className="text-xl font-bold text-[#1C0D05]">Nomor Pesanan Tidak Ditemukan</h1>
        <p className="text-xs text-[#6B462C]">
          Silakan pilih menu terlebih dahulu melalui halaman pemesanan mandiri.
        </p>
        <Link
          href="/cart"
          className="inline-block px-5 py-2.5 rounded-xl bg-[#8B3E13] text-white text-xs font-bold"
        >
          Ke Halaman Keranjang
        </Link>
      </div>
    );
  }

  if (loading && !payment) {
    return (
      <div className="bg-white border border-[#EADBCC] rounded-3xl p-8 text-center max-w-md mx-auto text-sm text-[#6B462C]">
        Memeriksa status pembayaran pesanan <strong>{orderCode}</strong>...
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="bg-white border border-[#EADBCC] rounded-3xl p-8 text-center max-w-md mx-auto space-y-3">
        <h1 className="text-lg font-bold text-[#1C0D05]">Pesanan {orderCode} Tidak Ditemukan</h1>
        <Link
          href="/cart"
          className="inline-block px-5 py-2.5 rounded-xl bg-[#8B3E13] text-white text-xs font-bold"
        >
          Buat Pesanan Baru
        </Link>
      </div>
    );
  }

  const isCancelled = payment.statusPesanan === "DIBATALKAN";
  const currentStepIdx = getStepIndex(payment.statusPesanan);

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      <div className="flex items-center justify-between">
        <Link
          href="/cart"
          className="text-xs font-bold text-[#8B3E13] hover:underline"
        >
          &larr; Pesan Menu Lain
        </Link>
        <span
          className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
            isPaid
              ? "bg-emerald-100 text-emerald-800"
              : isCancelled
                ? "bg-rose-100 text-rose-800"
                : "bg-amber-100 text-amber-900"
          }`}
        >
          {isCancelled ? "Dibatalkan" : isPaid ? "Lunas" : "Belum Bayar"}
        </span>
      </div>

      {/* Live Order Stepper */}
      <div className="bg-white border border-[#EADBCC] rounded-2xl p-5 shadow-sm">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#6B462C] mb-4">
          Status Pesanan Live
        </h2>
        {isCancelled ? (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-center text-xs font-semibold text-rose-800">
            Pesanan ini telah dibatalkan. Silakan buat pesanan baru jika masih membutuhkan.
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {STEPS.map((step, idx) => {
              const done = currentStepIdx >= idx;
              const isCurrent = currentStepIdx === idx;
              return (
                <div key={step.key} className="text-center">
                  <div
                    className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                      done
                        ? "bg-[#8B3E13] border-[#8B3E13] text-white"
                        : "bg-white border-[#EADBCC] text-[#A68B73]"
                    } ${isCurrent ? "ring-4 ring-amber-100" : ""}`}
                  >
                    {idx + 1}
                  </div>
                  <div
                    className={`mt-2 text-[11px] leading-tight font-semibold ${
                      done ? "text-[#1C0D05]" : "text-[#A68B73]"
                    }`}
                  >
                    {step.label}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Payment Instruction Card */}
      {payment.metodePembayaran === "QRIS" ? (
        <QrisDisplay
          nomorAntrean={payment.nomorAntrean}
          totalBayar={payment.totalBayar}
          qrisReference={payment.qrisReference}
          paymentProvider={payment.paymentProvider}
          isPaid={isPaid}
        />
      ) : (
        <div className="bg-white border border-[#EADBCC] rounded-3xl p-8 text-center max-w-md mx-auto space-y-3 shadow-lg">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#8B3E13] bg-[#FFF5EA] px-3 py-1 rounded-full border border-[#F0D5B8]">
            Nomor Antrean: {payment.nomorAntrean}
          </span>
          <h2 className="text-xl font-extrabold text-[#1C0D05]">
            {isPaid ? "Pembayaran Tunai Diterima" : "Bayar Tunai di Kasir"}
          </h2>
          <div className="text-3xl font-extrabold text-[#8B3E13] tabular-nums">
            Rp {payment.totalBayar.toLocaleString("id-ID")}
          </div>
          <p className="text-xs text-[#6B462C]">
            {isPaid
              ? "Terima kasih! Pesanan Anda sedang disiapkan oleh tim dapur Mas Yudi."
              : "Tunjukkan nomor antrean di atas kepada petugas kasir Mas Yudi untuk melakukan pembayaran sebelum pesanan diproses."}
          </p>
        </div>
      )}

      {/* Order Summary Card */}
      <div className="bg-white border border-[#EADBCC] rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#F3E5D5]">
          <div className="font-bold text-[#1C0D05]">
            {payment.namaPelanggan || "Pelanggan"}
          </div>
          <div className="text-[#6B462C] font-semibold">
            {payment.tipePesanan === "Takeaway"
              ? `Takeaway${payment.waktuAmbil ? ` · Ambil ${payment.waktuAmbil}` : ""}`
              : `Dine-In${payment.nomorMeja ? ` · Meja #${payment.nomorMeja}` : ""}`}
          </div>
        </div>

        {payment.items && payment.items.length > 0 && (
          <div className="space-y-1.5">
            {payment.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-[#3D210E]">
                <span>
                  <strong>{item.qty}x</strong> {item.product?.namaProduk || "Menu"}
                </span>
                <span className="tabular-nums font-semibold">
                  Rp {item.subtotal.toLocaleString("id-ID")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CustomerPaymentPage() {
  return (
    <div className="pt-28 pb-16 px-4 sm:px-6 max-w-4xl mx-auto w-full">
      <Suspense
        fallback={
          <div className="text-center py-12 text-sm text-[#6B462C]">
            Memuat halaman pembayaran...
          </div>
        }
      >
        <PaymentContent />
      </Suspense>
    </div>
  );
}
