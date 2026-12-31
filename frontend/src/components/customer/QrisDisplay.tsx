"use client";

interface QrisDisplayProps {
  nomorAntrean: string;
  totalBayar: number;
  qrisReference: string | null;
  isPaid: boolean;
  paymentProvider?: string | null;
}

export default function QrisDisplay({
  nomorAntrean,
  totalBayar,
  qrisReference,
  isPaid,
}: QrisDisplayProps) {
  return (
    <div className="bg-white border border-[#EADBCC] rounded-3xl p-6 sm:p-8 text-center shadow-lg max-w-md mx-auto">
      <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#8B3E13] bg-[#FFF5EA] px-3 py-1 rounded-full border border-[#F0D5B8]">
        Nomor Antrean: {nomorAntrean}
      </span>

      <div className="mt-4 text-3xl font-extrabold text-[#1C0D05] tabular-nums">
        Rp {totalBayar.toLocaleString("id-ID")}
      </div>

      {isPaid ? (
        <div className="my-6 p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
          <div className="text-base font-bold text-emerald-700">Pembayaran Berhasil Diterima!</div>
          <p className="text-xs text-emerald-800">
            Pesanan Anda sedang diproses di panggangan dapur Mas Yudi.
          </p>
        </div>
      ) : (
        <div className="my-6 p-5 rounded-2xl border border-amber-200 bg-[#FFFBF5] space-y-3">
          <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
            Menunggu Pembayaran QRIS
          </div>
          <p className="text-xs text-[#6B462C] leading-relaxed">
            Silakan lakukan pembayaran QRIS di meja kasir dengan menunjukkan nomor antrean{" "}
            <strong className="text-[#1C0D05] font-mono">{nomorAntrean}</strong>. Status pesanan
            akan diperbarui otomatis setelah kasir mengonfirmasi pembayaran.
          </p>
          {qrisReference && (
            <div className="pt-2 border-t border-amber-200/70 text-[11px] font-mono text-[#8B3E13]">
              Ref: {qrisReference}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
