"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { PromoBannerRecord } from "@/types/order";
import Modal from "@/components/ui/Modal";
import { TableWrapper, formatDateShort } from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

interface PromoFormState {
  badge: string;
  title: string;
  description: string;
  sort_order: string;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
}

const EMPTY_FORM: PromoFormState = {
  badge: "",
  title: "",
  description: "",
  sort_order: "0",
  starts_at: "",
  ends_at: "",
  is_active: true,
};

function getScheduleStatus(promo: PromoBannerRecord): {
  key: "live" | "scheduled" | "expired" | "inactive";
  label: string;
  cls: string;
} {
  if (!promo.is_active) {
    return {
      key: "inactive",
      label: "Nonaktif",
      cls: "bg-neutral-100 text-neutral-600 border-neutral-200",
    };
  }
  const now = new Date();
  if (promo.starts_at && new Date(promo.starts_at) > now) {
    return {
      key: "scheduled",
      label: "Terjadwal",
      cls: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  if (promo.ends_at && new Date(promo.ends_at) < now) {
    return {
      key: "expired",
      label: "Berakhir",
      cls: "bg-red-50 text-red-700 border-red-200",
    };
  }
  return {
    key: "live",
    label: "Tayang",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
}

export default function AdminPromosPage() {
  const { showSuccess, showError, requestDelete } = useAdminShell();

  const [promos, setPromos] = useState<PromoBannerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PromoBannerRecord | null>(null);
  const [form, setForm] = useState<PromoFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadPromos = useCallback(() => {
    reportService
      .getPromos()
      .then((res) => setPromos(res.promos || []))
      .catch((err) => {
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat daftar promo & banner.");
      })
      .finally(() => setLoading(false));
  }, [showError]);

  useEffect(() => {
    let active = true;
    reportService
      .getPromos()
      .then((res) => {
        if (active) setPromos(res.promos || []);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat daftar promo & banner.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showError]);

  const openCreateModal = useCallback(() => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      sort_order: String(promos.length + 1),
    });
    setModalOpen(true);
  }, [promos.length]);

  const openEditModal = (promo: PromoBannerRecord) => {
    setEditing(promo);
    setForm({
      badge: promo.badge,
      title: promo.title,
      description: promo.description,
      sort_order: String(promo.sort_order),
      starts_at: promo.starts_at ? promo.starts_at.slice(0, 10) : "",
      ends_at: promo.ends_at ? promo.ends_at.slice(0, 10) : "",
      is_active: promo.is_active,
    });
    setModalOpen(true);
  };

  const headerActions = useMemo(
    () => (
      <button
        type="button"
        onClick={openCreateModal}
        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
      >
        <span>+ Tambah Promo</span>
      </button>
    ),
    [openCreateModal]
  );

  useAdminPageHeader(
    "Promo & Banner Self-Order",
    "Kelola kartu promo yang tampil di halaman pemesanan mandiri pelanggan (/cart)",
    headerActions
  );

  const stats = useMemo(() => {
    let live = 0;
    let scheduledOrExpired = 0;
    let inactive = 0;
    for (const p of promos) {
      const s = getScheduleStatus(p).key;
      if (s === "live") live += 1;
      else if (s === "inactive") inactive += 1;
      else scheduledOrExpired += 1;
    }
    return { total: promos.length, live, scheduledOrExpired, inactive };
  }, [promos]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        badge: form.badge.trim(),
        title: form.title.trim(),
        description: form.description.trim(),
        sort_order: Number(form.sort_order || 0),
        starts_at: form.starts_at || null,
        ends_at: form.ends_at || null,
        is_active: form.is_active,
      };
      if (editing) {
        const res = await reportService.updatePromo(editing.id, payload);
        showSuccess(res.message);
      } else {
        const res = await reportService.createPromo(payload);
        showSuccess(res.message);
      }
      setModalOpen(false);
      loadPromos();
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal menyimpan promo banner.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (promo: PromoBannerRecord) => {
    try {
      const res = await reportService.updatePromo(promo.id, {
        is_active: !promo.is_active,
      });
      showSuccess(res.message);
      loadPromos();
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal mengubah status promo.");
    }
  };

  const handleDelete = (promo: PromoBannerRecord) => {
    requestDelete({
      message: `Hapus banner promo "${promo.title}" secara permanen dari halaman /cart?`,
      onConfirm: async () => {
        try {
          const res = await reportService.deletePromo(promo.id);
          showSuccess(res.message);
          loadPromos();
        } catch (err) {
          if (err instanceof ApiError) showError(err.message);
          else showError("Gagal menghapus promo banner.");
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Total Banner
          </div>
          <div className="mt-2 text-2xl font-semibold text-neutral-950 tabular-nums">
            {stats.total}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Sedang Tayang
          </div>
          <div className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">
            {stats.live}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Terjadwal / Berakhir
          </div>
          <div className="mt-2 text-2xl font-semibold text-amber-700 tabular-nums">
            {stats.scheduledOrExpired}
          </div>
        </div>
        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Nonaktif
          </div>
          <div className="mt-2 text-2xl font-semibold text-neutral-500 tabular-nums">
            {stats.inactive}
          </div>
        </div>
      </section>

      {/* Promos Table */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-2">
          <div>
            <h2 id="promos-table-heading" className="text-sm font-semibold text-neutral-950">
              Daftar Banner Promo
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Ditampilkan berurutan berdasarkan nomor urut terkecil di halaman Self-Order (/cart)
            </p>
          </div>
        </div>

        <TableWrapper labelledBy="promos-table-heading">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-center border-b border-neutral-200 w-20">
                  Urut
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Badge &amp; Judul
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Deskripsi
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Jadwal Tayang
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Status
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                    Memuat data promo banner...
                  </td>
                </tr>
              ) : promos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                    Belum ada promo banner. Klik <strong>+ Tambah Promo</strong> untuk menampilkan informasi promo di /cart.
                  </td>
                </tr>
              ) : (
                promos.map((promo) => {
                  const status = getScheduleStatus(promo);
                  const scheduleLabel =
                    promo.starts_at || promo.ends_at
                      ? `${promo.starts_at ? formatDateShort(promo.starts_at) : "Sekarang"} – ${
                          promo.ends_at ? formatDateShort(promo.ends_at) : "Seterusnya"
                        }`
                      : "Selalu Tayang";

                  return (
                    <tr key={promo.id} className="hover:bg-neutral-50/70">
                      <td data-label="Urut" className="px-5 py-3.5 text-center font-mono text-xs text-neutral-600">
                        {promo.sort_order}
                      </td>
                      <th scope="row" className="px-4 py-3.5">
                        <span className="inline-flex px-2 py-0.5 rounded bg-neutral-100 text-neutral-700 text-[10px] font-semibold uppercase tracking-wide">
                          {promo.badge}
                        </span>
                        <div className="font-semibold text-neutral-950 mt-1">
                          {promo.title}
                        </div>
                      </th>
                      <td data-label="Deskripsi" className="px-4 py-3.5 text-xs text-neutral-600 max-w-sm">
                        {promo.description}
                      </td>
                      <td data-label="Jadwal" className="px-4 py-3.5 text-xs text-neutral-600 whitespace-nowrap tabular-nums">
                        {scheduleLabel}
                      </td>
                      <td data-label="Status" className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(promo)}
                          title="Klik untuk aktif/nonaktifkan"
                          className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-semibold cursor-pointer ${status.cls}`}
                        >
                          {status.label}
                        </button>
                      </td>
                      <td data-label="Aksi" className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(promo)}
                          className="text-xs font-medium text-neutral-700 hover:text-neutral-950 underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(promo)}
                          className="text-xs font-medium text-red-600 hover:text-red-800 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </TableWrapper>
      </section>

      {/* Create / Edit Modal with Live Card Preview */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        labelledBy="promo-modal-title"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="border-b border-neutral-200 pb-3">
            <h2 id="promo-modal-title" className="text-sm font-semibold text-neutral-950">
              {editing ? "Edit Promo Banner" : "Tambah Promo Banner Baru"}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Kartu ini akan muncul otomatis di bagian atas halaman Self-Order (/cart).
            </p>
          </div>

          {/* Live Preview mirroring PromoSlider card */}
          <div className="rounded-2xl bg-gradient-to-r from-[#2A1508] to-[#1C0D05] text-amber-50 p-4 border border-amber-800/40">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-400/15 px-2.5 py-0.5 rounded-full">
              {form.badge || "Badge Promo"}
            </span>
            <div className="text-sm font-bold text-white mt-2">
              {form.title || "Judul promo Anda tampil di sini"}
            </div>
            <p className="text-xs text-amber-100/80 mt-1 leading-relaxed">
              {form.description || "Deskripsi singkat promo atau paket unggulan untuk pelanggan."}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="promo-badge" className="block text-xs font-medium text-neutral-700 mb-1">
                Label Badge *
              </label>
              <input
                id="promo-badge"
                type="text"
                required
                maxLength={50}
                value={form.badge}
                onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))}
                placeholder="Contoh: Promo Akhir Pekan"
                className="w-full rounded-lg border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="promo-order" className="block text-xs font-medium text-neutral-700 mb-1">
                Urutan Tampil
              </label>
              <input
                id="promo-order"
                type="number"
                min={0}
                max={999}
                value={form.sort_order}
                onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
                className="w-full rounded-lg border-neutral-300 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="promo-title" className="block text-xs font-medium text-neutral-700 mb-1">
              Judul Promo *
            </label>
            <input
              id="promo-title"
              type="text"
              required
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Contoh: Diskon Paket Besek Keluarga"
              className="w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>

          <div>
            <label htmlFor="promo-desc" className="block text-xs font-medium text-neutral-700 mb-1">
              Deskripsi Singkat *
            </label>
            <textarea
              id="promo-desc"
              rows={3}
              required
              maxLength={400}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Jelaskan syarat atau keunggulan promo secara singkat..."
              className="w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="promo-start" className="block text-xs font-medium text-neutral-700 mb-1">
                Mulai Tayang (Opsional)
              </label>
              <input
                id="promo-start"
                type="date"
                value={form.starts_at}
                onChange={(e) => setForm((f) => ({ ...f, starts_at: e.target.value }))}
                className="w-full rounded-lg border-neutral-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="promo-end" className="block text-xs font-medium text-neutral-700 mb-1">
                Berakhir (Opsional)
              </label>
              <input
                id="promo-end"
                type="date"
                value={form.ends_at}
                min={form.starts_at || undefined}
                onChange={(e) => setForm((f) => ({ ...f, ends_at: e.target.value }))}
                className="w-full rounded-lg border-neutral-300 text-sm tabular-nums"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="rounded border-neutral-300"
            />
            <span>Aktifkan dan tampilkan di halaman /cart sesuai jadwal</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-medium text-neutral-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-xs font-medium text-white cursor-pointer"
            >
              {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah Promo"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
