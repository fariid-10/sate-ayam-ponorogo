"use client";

interface QrisDisplayProps {
  nomorAntrean: string;
  totalBayar: number;
  qrisReference: string | null;
  isPaid: boolean;
  onSimulatePay?: () => void;
}

export default function QrisDisplay({
  nomorAntrean,
  totalBayar,
  qrisReference,
  isPaid,
  onSimulatePay,
}: QrisDisplayProps) {
  return (
    <div className="bg-white border border-[#EADBCC] rounded-3xl p-6 sm:p-8 text-center shadow-lg max-w-md mx-auto">
      <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#8B3E13] bg-[#FFF5EA] px-3 py-1 rounded-full border border-[#F0D5B8]">
        Nomor Antrean: {nomorAntrean}
      </span>

      <div className="mt-4 text-2xl font-extrabold text-[#1C0D05] tabular-nums">
        Rp {totalBayar.toLocaleString("id-ID")}
      </div>

      {isPaid ? (
        <div className="my-6 p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
          <div className="text-base font-bold text-emerald-700">Pembayaran Berhasil Diterima!</div>
          <p className="text-xs text-emerald-800">
            Pesanan Anda sedang disiapkan di panggangan dapur Mas Yudi.
          </p>
        </div>
      ) : (
        <>
          <div className="my-6 mx-auto w-52 h-52 rounded-2xl border-2 border-dashed border-[#8B3E13]/40 bg-[#FFFBF5] flex flex-col items-center justify-center p-4">
            <div className="grid grid-cols-5 gap-1.5 w-32 h-32 p-2 bg-white border border-stone-200 rounded-xl">
              {Array.from({ length: 25 }).map((_, i) => (
                <div
                  key={i}
                  className={`rounded-xs ${
                    [0, 1, 3, 4, 5, 9, 12, 15, 19, 20, 21, 23, 24].includes(i)
                      ? "bg-[#1C0D05]"
                      : "bg-amber-200/40"
                  }`}
                />
              ))}
            </div>
            <span className="mt-2 text-[10px] font-mono text-[#6B462C]">
              {qrisReference || `QRIS-${nomorAntrean}`}
            </span>
          </div>

          <p className="text-xs text-[#6B462C] mb-4">
            Scan kode QRIS di atas melalui m-Banking / e-Wallet Anda. Status akan terupdate otomatis.
          </p>

          {onSimulatePay && (
            <button
              type="button"
              onClick={onSimulatePay}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
            >
              Simulasikan Pembayaran Lunas (Mode Demo)
            </button>
          )}
        </>
      )}
    </div>
  );
}
