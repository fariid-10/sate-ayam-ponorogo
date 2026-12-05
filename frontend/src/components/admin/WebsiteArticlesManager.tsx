"use client";

import { useState } from "react";
import Link from "next/link";
import { cmsService, type ArticlePayload } from "@/services/cmsService";
import { ApiError } from "@/services/apiClient";
import type { WebsiteArticle } from "@/types/tenant";
import { formatDateShort, TableWrapper } from "@/components/ui/Table";
import { useAdminShell } from "@/components/admin/AdminShellContext";
import ImageUploadField from "@/components/admin/ImageUploadField";

interface WebsiteArticlesManagerProps {
  articles: WebsiteArticle[];
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: ArticlePayload = {
  judul: "",
  slug: "",
  kategori: "Cerita & Berita",
  ringkasan: "",
  konten: "",
  gambarUrl: "",
  isPublished: true,
};

export default function WebsiteArticlesManager({
  articles,
  onRefresh,
}: WebsiteArticlesManagerProps) {
  const { showSuccess, showError, requestDelete } = useAdminShell();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ArticlePayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const publishedCount = articles.filter((a) => a.isPublished).length;

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (article: WebsiteArticle) => {
    setEditingId(article.id);
    setForm({
      judul: article.judul,
      slug: article.slug,
      kategori: article.kategori,
      ringkasan: article.ringkasan,
      konten: article.konten,
      gambarUrl: article.gambarUrl || "",
      isPublished: article.isPublished,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const payload: ArticlePayload = {
        ...form,
        gambarUrl: form.gambarUrl?.trim() ? form.gambarUrl.trim() : null,
      };
      const res = editingId
        ? await cmsService.updateArticle(editingId, payload)
        : await cmsService.createArticle(payload);
      showSuccess(res.message);
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await onRefresh();
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal menyimpan artikel.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (article: WebsiteArticle) => {
    try {
      const res = await cmsService.updateArticle(article.id, {
        judul: article.judul,
        slug: article.slug,
        kategori: article.kategori,
        ringkasan: article.ringkasan,
        konten: article.konten,
        gambarUrl: article.gambarUrl,
        isPublished: !article.isPublished,
      });
      showSuccess(res.message);
      await onRefresh();
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal mengubah status terbit artikel.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-neutral-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-neutral-950">
            Artikel &amp; Berita Website
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Tulis berita promo, cerita dapur, atau panduan kuliner agar tampil di halaman depan website.
          </p>
        </div>
        <button
          type="button"
          onClick={showForm ? () => setShowForm(false) : openCreate}
          className="px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium transition-colors"
        >
          {showForm ? "Tutup Form" : "+ Tulis Artikel Baru"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-neutral-200 rounded-xl overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-neutral-950">
                {editingId ? "Edit Artikel / Berita" : "Tulis Artikel / Berita Baru"}
              </h4>
              <p className="text-xs text-neutral-500 mt-0.5">
                Lengkapi judul, upload foto langsung dari HP/komputer, lalu tulis isi berita.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-neutral-500 hover:text-neutral-900"
            >
              Batal
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8">
                <label className="block text-sm font-medium text-neutral-800 mb-1">
                  Judul Artikel / Berita
                </label>
                <input
                  type="text"
                  required
                  value={form.judul}
                  onChange={(e) => setForm({ ...form, judul: e.target.value })}
                  placeholder="Contoh: Promo Paket Besek Lebaran & Libur Panjang"
                  className="block w-full rounded-lg border-neutral-300 text-sm"
                />
                <p className="text-[11px] text-neutral-500 mt-1">
                  Tampil sebagai judul utama pada kartu artikel di beranda dan halaman baca.
                </p>
              </div>

              <div className="sm:col-span-4">
                <label className="block text-sm font-medium text-neutral-800 mb-1">
                  Kategori
                </label>
                <input
                  type="text"
                  required
                  value={form.kategori}
                  onChange={(e) => setForm({ ...form, kategori: e.target.value })}
                  placeholder="Cerita & Berita / Promo"
                  className="block w-full rounded-lg border-neutral-300 text-sm"
                />
                <p className="text-[11px] text-neutral-500 mt-1">
                  Label kategori kecil di atas judul berita.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-7">
                <ImageUploadField
                  label="Foto Sampul Berita (Komputer / HP)"
                  helperText="Foto sampul berita otomatis dipotong (16:9) agar pas di kartu artikel website dan halaman baca berita."
                  value={form.gambarUrl || ""}
                  aspectRatio={16 / 9}
                  aspectLabel="16:9 • 1200×675"
                  targetWidth={1200}
                  targetHeight={675}
                  mimeType="image/jpeg"
                  clearLabel="Hapus Foto Sampul"
                  onChange={(url) => setForm({ ...form, gambarUrl: url })}
                  onError={(msg) => showError(msg)}
                />
              </div>

              <div className="lg:col-span-5 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 flex flex-col justify-between space-y-3">
                <div>
                  <label className="block text-xs sm:text-sm font-medium text-neutral-900 mb-2">
                    Alamat URL Artikel / Slug (Opsional)
                  </label>
                  <input
                    type="text"
                    value={form.slug || ""}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="otomatis-dibuat-dari-judul"
                    className="block w-full rounded-lg border-neutral-300 bg-white text-sm font-mono"
                  />
                </div>
                <p className="text-[11px] text-neutral-500 leading-relaxed">
                  Biarkan kosong agar alamat URL artikel (`/artikel/judul-berita`) dibuat otomatis dari judul. Jika Anda baru mengunggah gambar, Anda dapat mengklik tombol Crop / Sesuaikan kapan saja.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1">
                Ringkasan Singkat
              </label>
              <textarea
                rows={2}
                required
                value={form.ringkasan}
                onChange={(e) => setForm({ ...form, ringkasan: e.target.value })}
                placeholder="Ringkasan 1-2 kalimat yang menarik pembaca untuk mengklik berita..."
                className="block w-full rounded-lg border-neutral-300 text-sm"
              />
              <p className="text-[11px] text-neutral-500 mt-1">
                Paragraf pendek pembuka yang tampil di daftar kartu artikel halaman utama.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-800 mb-1">
                Isi Artikel Lengkap (Pisahkan paragraf dengan Enter)
              </label>
              <textarea
                rows={6}
                required
                value={form.konten}
                onChange={(e) => setForm({ ...form, konten: e.target.value })}
                placeholder="Tulis isi artikel atau berita selengkapnya di sini..."
                className="block w-full rounded-lg border-neutral-300 text-sm"
              />
              <p className="text-[11px] text-neutral-500 mt-1">
                Teks lengkap yang dibaca pengunjung setelah membuka halaman artikel.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                id="article-published"
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="rounded border-neutral-300"
              />
              <label htmlFor="article-published" className="text-sm text-neutral-700">
                Terbitkan langsung ke halaman utama website
              </label>
            </div>

            <div className="pt-3 border-t border-neutral-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-sm font-medium"
              >
                {saving
                  ? "Menyimpan..."
                  : editingId
                    ? "Simpan Perubahan Artikel"
                    : "Terbitkan Artikel"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Articles Table */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h4 className="text-sm font-semibold text-neutral-950">Daftar Artikel</h4>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                publishedCount > 0
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-neutral-100 text-neutral-600 border-neutral-200"
              }`}
            >
              {publishedCount > 0
                ? "Beranda aktif: 04 Artikel, 05 Lokasi"
                : "Beranda: Section & navbar Artikel disembunyikan (04 Lokasi)"}
            </span>
          </div>
          <span className="text-xs text-neutral-500 tabular-nums">{articles.length} artikel</span>
        </div>

        <TableWrapper ariaLabel="Daftar artikel website">
          <table className="data-table responsive-stack text-sm">
            <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                  Judul Artikel
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Kategori
                </th>
                <th scope="col" className="px-4 py-3 text-center border-b border-neutral-200">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                  Tanggal
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {articles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-neutral-500">
                    <div>
                      Belum ada artikel. Bagian artikel di website utama otomatis disembunyikan sampai ada artikel terbit.
                    </div>
                    <button
                      type="button"
                      onClick={openCreate}
                      className="mt-3 px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium"
                    >
                      + Tulis Artikel Pertama
                    </button>
                  </td>
                </tr>
              ) : (
                articles.map((article) => (
                  <tr key={article.id} className="hover:bg-neutral-50/70">
                    <th scope="row" className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {article.gambarUrl && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={article.gambarUrl}
                            alt={article.judul}
                            className="w-11 h-11 rounded-md object-cover border border-neutral-200 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="font-medium text-neutral-950">{article.judul}</div>
                          <div className="text-xs text-neutral-400 font-mono truncate max-w-md">
                            /artikel/{article.slug}
                          </div>
                        </div>
                      </div>
                    </th>
                    <td data-label="Kategori" className="px-4 py-3.5">
                      <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-neutral-100 text-neutral-700 border border-neutral-200">
                        {article.kategori}
                      </span>
                    </td>
                    <td data-label="Status" className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(article)}
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors ${
                          article.isPublished
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                            : "bg-neutral-100 text-neutral-600 border-neutral-200 hover:bg-neutral-200"
                        }`}
                      >
                        {article.isPublished ? "Terbit" : "Draft"}
                      </button>
                    </td>
                    <td
                      data-label="Tanggal"
                      className="px-4 py-3.5 text-xs text-neutral-500 tabular-nums whitespace-nowrap"
                    >
                      {formatDateShort(article.publishedAt || article.createdAt)}
                    </td>
                    <td data-label="Aksi" className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {article.isPublished && (
                          <Link
                            href={`/artikel/${article.slug}`}
                            target="_blank"
                            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-700 text-xs font-medium"
                          >
                            Buka
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(article)}
                          className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-medium"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestDelete({
                              message: `Hapus artikel "${article.judul}" secara permanen?`,
                              onConfirm: async () => {
                                try {
                                  const res = await cmsService.deleteArticle(article.id);
                                  showSuccess(res.message);
                                  await onRefresh();
                                } catch (err) {
                                  if (err instanceof ApiError) showError(err.message);
                                  else showError("Gagal menghapus artikel.");
                                }
                              },
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-medium"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableWrapper>
      </div>
    </div>
  );
}
