import Link from "next/link";

export default function MarketingSaasPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center px-6 py-20">
      <div className="max-w-3xl text-center space-y-6">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
          UMKM POS Ecosystem · Multi-Tenant Ready
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
          Sistem Kasir, Self-Order QRIS, & Manajemen Resep Bahan Baku Terpadu
        </h1>
        <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
          Dirancang khusus untuk kolaborasi tim pengembang modern (Customer Self-Order, Kasir POS Real-time, dan Analitik Operasional Admin) dalam satu ekosistem TypeScript.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
          >
            Lihat Landing Page UMKM
          </Link>
          <Link
            href="/login"
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold border border-slate-700 transition-colors"
          >
            Masuk Dashboard / POS
          </Link>
        </div>
      </div>
    </div>
  );
}
