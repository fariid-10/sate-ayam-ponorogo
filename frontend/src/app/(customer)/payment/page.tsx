"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import QrisDisplay from "@/components/customer/QrisDisplay";
import { usePaymentPoll } from "@/hooks/usePaymentPoll";
import { orderService } from "@/services/orderService";

function PaymentContent() {
  const searchParams = useSearchParams();
  const orderCode = searchParams.get("order");
  const { payment, loading, isPaid } = usePaymentPoll(orderCode);
  const [confirming, setConfirming] = useState(false);

  const handleSimulatePay = async () => {
    if (!orderCode || confirming) return;
    setConfirming(true);
    try {
      await orderService.confirmQrisPayment(orderCode);
    } finally {
      setConfirming(false);
    }
  };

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

  return (
    <div className="space-y-6">
      {payment.metodePembayaran === "QRIS" ? (
        <QrisDisplay
          nomorAntrean={payment.nomorAntrean}
          totalBayar={payment.totalBayar}
          qrisReference={payment.qrisReference}
          isPaid={isPaid}
          onSimulatePay={handleSimulatePay}
        />
      ) : (
        <div className="bg-white border border-[#EADBCC] rounded-3xl p-8 text-center max-w-md mx-auto space-y-3 shadow-lg">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#8B3E13] bg-[#FFF5EA] px-3 py-1 rounded-full border border-[#F0D5B8]">
            Nomor Antrean: {payment.nomorAntrean}
          </span>
          <h2 className="text-xl font-extrabold text-[#1C0D05]">Bayar Tunai di Kasir</h2>
          <div className="text-2xl font-extrabold text-[#8B3E13] tabular-nums">
            Rp {payment.totalBayar.toLocaleString("id-ID")}
          </div>
          <p className="text-xs text-[#6B462C]">
            Tunjukkan nomor antrean di atas kepada petugas kasir Mas Yudi untuk memproses pesanan Anda.
          </p>
        </div>
      )}

      <div className="max-w-md mx-auto bg-white border border-[#EADBCC] rounded-2xl p-4 flex items-center justify-between text-xs">
        <span className="text-[#6B462C] font-medium">Status Dapur Saat Ini:</span>
        <span className="font-extrabold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
          {payment.statusPesanan.replace("_", " ")}
        </span>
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
