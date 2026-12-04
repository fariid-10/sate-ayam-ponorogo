"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function ExpenseEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { showSuccess, showError } = useAdminShell();

  const [loading, setLoading] = useState(true);
  const [namaPengeluaran, setNamaPengeluaran] = useState("");
  const [kategori, setKategori] = useState("Bahan Baku");
  const [nominal, setNominal] = useState("");
  const [tanggalPengeluaran, setTanggalPengeluaran] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useAdminPageHeader(
    "Edit Catatan Pengeluaran",
    "Perbarui nominal, kategori, atau tanggal pengeluaran operasional"
  );

  useEffect(() => {
    reportService
      .getExpense(params.id)
      .then(({ expense }) => {
        setNamaPengeluaran(expense.nama_pengeluaran);
        setKategori(expense.kategori);
        setNominal(String(expense.nominal));
        setTanggalPengeluaran(expense.tanggal_pengeluaran);
        setKeterangan(expense.keterangan || "");
      })
      .catch(() => showError("Catatan pengeluaran tidak ditemukan."))
      .finally(() => setLoading(false));
  }, [params.id, showError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await reportService.updateExpense(params.id, {
        nama_pengeluaran: namaPengeluaran,
        kategori,
        nominal: Number(nominal),
        tanggal_pengeluaran: tanggalPengeluaran,
        keterangan: keterangan || undefined,
      });
      showSuccess(res.message, true);
      router.push("/expenses");
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal memperbarui pengeluaran.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl bg-white border border-neutral-200 rounded-xl p-8 text-center text-sm text-neutral-500">
        Memuat detail pengeluaran...
      </div>
    );
  }

  return (
    <div className="max-w-2xl bg-white border border-neutral-200 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-neutral-200">
        <h2 className="text-sm font-semibold text-neutral-950">Perbarui Pengeluaran</h2>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div>
          <label
            htmlFor="nama_pengeluaran"
            className="block text-sm font-medium text-neutral-800 mb-1.5"
          >
            Nama Pengeluaran
          </label>
          <input
            id="nama_pengeluaran"
            type="text"
            required
            value={namaPengeluaran}
            onChange={(e) => setNamaPengeluaran(e.target.value)}
            className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="kategori" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Kategori
            </label>
            <select
              id="kategori"
              required
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
            >
              <option value="Bahan Baku">Bahan Baku</option>
              <option value="Operasional">Operasional</option>
              <option value="Perlengkapan">Perlengkapan</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>

          <div>
            <label htmlFor="nominal" className="block text-sm font-medium text-neutral-800 mb-1.5">
              Nominal (Rp)
            </label>
            <input
              id="nominal"
              type="number"
              min="1"
              required
              value={nominal}
              onChange={(e) => setNominal(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums focus:border-neutral-900 focus:ring-neutral-900"
            />
          </div>

          <div>
            <label
              htmlFor="tanggal_pengeluaran"
              className="block text-sm font-medium text-neutral-800 mb-1.5"
            >
              Tanggal
            </label>
            <input
              id="tanggal_pengeluaran"
              type="date"
              required
              value={tanggalPengeluaran}
              onChange={(e) => setTanggalPengeluaran(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums focus:border-neutral-900 focus:ring-neutral-900"
            />
          </div>
        </div>

        <div>
          <label htmlFor="keterangan" className="block text-sm font-medium text-neutral-800 mb-1.5">
            Keterangan (Opsional)
          </label>
          <textarea
            id="keterangan"
            rows={3}
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
          />
        </div>

        <div className="pt-3 border-t border-neutral-200 flex items-center justify-end gap-2.5">
          <Link
            href="/expenses"
            className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium transition-colors"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
          >
            {submitting ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      </form>
    </div>
  );
}
