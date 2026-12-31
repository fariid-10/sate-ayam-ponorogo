"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type {
  CateringOrder,
  CateringOrderStatus,
  CateringPaymentStatus,
  CateringSummary,
  CustomerDirectoryEntry,
} from "@/types/order";
import Modal from "@/components/ui/Modal";
import {
  TableWrapper,
  formatDateShort,
  formatDateTime,
  formatRupiahNumber,
  todayIsoDate,
} from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

type PageTab = "catering" | "directory";

const PAY_BADGE: Record<CateringPaymentStatus, { label: string; cls: string }> = {
  BELUM_DP: { label: "Belum DP", cls: "bg-red-50 text-red-700 border-red-200" },
  DP_LUNAS: { label: "DP Masuk", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  LUNAS: { label: "Lunas", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

const ORDER_BADGE: Record<CateringOrderStatus, { label: string; cls: string }> = {
  BARU: { label: "Baru", cls: "bg-neutral-100 text-neutral-700 border-neutral-200" },
  DIPERSIAPKAN: { label: "Dipersiapkan", cls: "bg-neutral-900 text-white border-neutral-900" },
  SELESAI: { label: "Selesai", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  DIBATALKAN: { label: "Dibatalkan", cls: "bg-red-50 text-red-700 border-red-200" },
};

function waUrl(raw: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits.startsWith("0") ? `62${digits.slice(1)}` : digits}`;
}

interface CateringFormState {
  nama_pemesan: string;
  no_whatsapp: string;
  nama_acara: string;
  tanggal_acara: string;
  waktu_acara: string;
  lokasi_pengiriman: string;
  rincian_paket: string;
  jumlah_porsi: string;
  total_harga: string;
  uang_muka_dp: string;
  status_pesanan: CateringOrderStatus;
  catatan: string;
}

const EMPTY_FORM: CateringFormState = {
  nama_pemesan: "",
  no_whatsapp: "",
  nama_acara: "",
  tanggal_acara: todayIsoDate(),
  waktu_acara: "",
  lokasi_pengiriman: "",
  rincian_paket: "",
  jumlah_porsi: "50",
  total_harga: "",
  uang_muka_dp: "0",
  status_pesanan: "BARU",
  catatan: "",
};

export default function CustomersAndCateringPage() {
  const { showSuccess, showError, requestDelete } = useAdminShell();
  const [activeTab, setActiveTab] = useState<PageTab>("catering");

  // Catering state
  const [orders, setOrders] = useState<CateringOrder[]>([]);
  const [summary, setSummary] = useState<CateringSummary>({
    upcomingCount: 0,
    totalOmzet: 0,
    totalDpMasuk: 0,
    totalSisaPiutang: 0,
  });
  const [catSearch, setCatSearch] = useState("");
  const [catStatus, setCatStatus] = useState("");
  const [catPayStatus, setCatPayStatus] = useState("");
  const [loadingCat, setLoadingCat] = useState(true);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<CateringOrder | null>(null);
  const [form, setForm] = useState<CateringFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Directory state
  const [customers, setCustomers] = useState<CustomerDirectoryEntry[]>([]);
  const [dirSearch, setDirSearch] = useState("");
  const [loadingDir, setLoadingDir] = useState(true);

  const openCreateModal = useCallback(() => {
    setEditingOrder(null);
    setForm({ ...EMPTY_FORM, tanggal_acara: todayIsoDate() });
    setModalOpen(true);
  }, []);

  const headerActions = useMemo(
    () => (
      <button
        type="button"
        onClick={openCreateModal}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs sm:text-sm font-medium transition-colors"
      >
        + Catat Pesanan Catering
      </button>
    ),
    [openCreateModal]
  );

  useAdminPageHeader(
    "Pelanggan & Pesanan Catering",
    "Kelola jadwal pesanan besar/acara (DP & pelunasan) serta direktori pelanggan repeat order",
    headerActions
  );

  const fetchCatering = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      if (catSearch.trim()) params.search = catSearch.trim();
      if (catStatus) params.status = catStatus;
      if (catPayStatus) params.status_bayar = catPayStatus;
      const res = await reportService.getCateringOrders(params);
      setOrders(res.orders);
      setSummary(res.summary);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal memuat daftar pesanan catering.");
    } finally {
      setLoadingCat(false);
    }
  }, [catSearch, catStatus, catPayStatus, showError]);

  const fetchDirectory = useCallback(async () => {
    try {
      const res = await reportService.getCustomerDirectory(dirSearch.trim() || undefined);
      setCustomers(res.customers);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal memuat direktori pelanggan.");
    } finally {
      setLoadingDir(false);
    }
  }, [dirSearch, showError]);

  useEffect(() => {
    let active = true;
    const params: Record<string, string> = {};
    if (catSearch.trim()) params.search = catSearch.trim();
    if (catStatus) params.status = catStatus;
    if (catPayStatus) params.status_bayar = catPayStatus;

    reportService
      .getCateringOrders(params)
      .then((res) => {
        if (!active) return;
        setOrders(res.orders);
        setSummary(res.summary);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat daftar pesanan catering.");
      })
      .finally(() => {
        if (active) setLoadingCat(false);
      });

    return () => {
      active = false;
    };
  }, [catSearch, catStatus, catPayStatus, showError]);

  useEffect(() => {
    if (activeTab !== "directory") return;
    let active = true;
    reportService
      .getCustomerDirectory(dirSearch.trim() || undefined)
      .then((res) => {
        if (active) setCustomers(res.customers);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) showError(err.message);
        else showError("Gagal memuat direktori pelanggan.");
      })
      .finally(() => {
        if (active) setLoadingDir(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, dirSearch, showError]);

  const openEditModal = (order: CateringOrder) => {
    setEditingOrder(order);
    setForm({
      nama_pemesan: order.namaPemesan,
      no_whatsapp: order.noWhatsapp || "",
      nama_acara: order.namaAcara,
      tanggal_acara: order.tanggalAcara,
      waktu_acara: order.waktuAcara || "",
      lokasi_pengiriman: order.lokasiPengiriman || "",
      rincian_paket: order.rincianPaket,
      jumlah_porsi: String(order.jumlahPorsi),
      total_harga: String(order.totalHarga),
      uang_muka_dp: String(order.uangMukaDp),
      status_pesanan: order.statusPesanan,
      catatan: order.catatan || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const payload = {
        nama_pemesan: form.nama_pemesan,
        no_whatsapp: form.no_whatsapp || null,
        nama_acara: form.nama_acara,
        tanggal_acara: form.tanggal_acara,
        waktu_acara: form.waktu_acara || null,
        lokasi_pengiriman: form.lokasi_pengiriman || null,
        rincian_paket: form.rincian_paket,
        jumlah_porsi: Number(form.jumlah_porsi) || 1,
        total_harga: Number(form.total_harga) || 0,
        uang_muka_dp: Number(form.uang_muka_dp) || 0,
        status_pesanan: form.status_pesanan,
        catatan: form.catatan || null,
      };
      const res = editingOrder
        ? await reportService.updateCateringOrder(editingOrder.id, payload)
        : await reportService.createCateringOrder(payload);

      showSuccess(res.message);
      setModalOpen(false);
      await fetchCatering();
      if (activeTab === "directory") await fetchDirectory();
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal menyimpan pesanan catering.");
    } finally {
      setSaving(false);
    }
  };

  const formSisaBayar = Math.max(
    0,
    (Number(form.total_harga) || 0) - (Number(form.uang_muka_dp) || 0)
  );

  return (
    <div className="space-y-6">
      {/* Segmented Tabs */}
      <div className="bg-white border border-neutral-200 rounded-xl p-1.5 inline-flex gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("catering")}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            activeTab === "catering"
              ? "bg-neutral-900 text-white"
              : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
          }`}
        >
          Catering &amp; Pre-Order ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("directory")}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            activeTab === "directory"
              ? "bg-neutral-900 text-white"
              : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
          }`}
        >
          Riwayat Pelanggan
        </button>
      </div>

      {activeTab === "catering" ? (
        <div className="space-y-6">
          {/* Summary KPI Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-neutral-200 rounded-xl p-4">
              <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Acara Mendatang
              </div>
              <div className="mt-2 text-2xl font-semibold text-neutral-950 tabular-nums">
                {summary.upcomingCount}{" "}
                <span className="text-sm font-normal text-neutral-500">jadwal</span>
              </div>
            </div>

            <div className="bg-white border border-neutral-200 rounded-xl p-4">
              <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Total Nilai Pesanan
              </div>
              <div className="mt-2 text-2xl font-semibold text-neutral-950 tabular-nums">
                Rp {formatRupiahNumber(summary.totalOmzet)}
              </div>
            </div>

            <div className="bg-white border border-neutral-200 rounded-xl p-4">
              <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                DP / Pembayaran Masuk
              </div>
              <div className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">
                Rp {formatRupiahNumber(summary.totalDpMasuk)}
              </div>
            </div>

            <div
              className={`bg-white border ${
                summary.totalSisaPiutang > 0 ? "border-amber-200" : "border-neutral-200"
              } rounded-xl p-4`}
            >
              <div className="text-xs font-medium uppercase tracking-wider text-neutral-500">
                Sisa Piutang
              </div>
              <div
                className={`mt-2 text-2xl font-semibold tabular-nums ${
                  summary.totalSisaPiutang > 0 ? "text-amber-700" : "text-neutral-950"
                }`}
              >
                Rp {formatRupiahNumber(summary.totalSisaPiutang)}
              </div>
            </div>
          </section>

          {/* Filters */}
          <section className="bg-white border border-neutral-200 rounded-xl p-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5">
                <label htmlFor="cat-search" className="block text-xs font-medium text-neutral-600 mb-1">
                  Cari Kode / Pemesan / Nama Acara
                </label>
                <input
                  id="cat-search"
                  type="text"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  placeholder="Contoh: CAT-2026 atau Resepsi..."
                  className="block w-full rounded-lg border-neutral-300 text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="cat-status" className="block text-xs font-medium text-neutral-600 mb-1">
                  Status Pesanan
                </label>
                <select
                  id="cat-status"
                  value={catStatus}
                  onChange={(e) => setCatStatus(e.target.value)}
                  className="block w-full rounded-lg border-neutral-300 text-sm"
                >
                  <option value="">Semua Status</option>
                  <option value="BARU">Baru</option>
                  <option value="DIPERSIAPKAN">Dipersiapkan</option>
                  <option value="SELESAI">Selesai</option>
                  <option value="DIBATALKAN">Dibatalkan</option>
                </select>
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="cat-pay" className="block text-xs font-medium text-neutral-600 mb-1">
                  Status Pembayaran
                </label>
                <select
                  id="cat-pay"
                  value={catPayStatus}
                  onChange={(e) => setCatPayStatus(e.target.value)}
                  className="block w-full rounded-lg border-neutral-300 text-sm"
                >
                  <option value="">Semua Status Bayar</option>
                  <option value="BELUM_DP">Belum DP</option>
                  <option value="DP_LUNAS">DP Masuk</option>
                  <option value="LUNAS">Lunas</option>
                </select>
              </div>
            </div>
          </section>

          {/* Catering Table */}
          <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 id="catering-table-heading" className="text-sm font-semibold text-neutral-950">
                Jadwal &amp; Daftar Pesanan Catering
              </h2>
              <span className="text-xs text-neutral-500">
                Catatan: penerimaan penjualan/struk final ditangani di Terminal Kasir
              </span>
            </div>

            <TableWrapper labelledBy="catering-table-heading">
              <table className="data-table responsive-stack text-sm">
                <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                      Kode &amp; Jadwal Acara
                    </th>
                    <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                      Pemesan
                    </th>
                    <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                      Acara &amp; Paket
                    </th>
                    <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                      Total / DP / Sisa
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
                  {loadingCat ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                        Memuat data pesanan catering...
                      </td>
                    </tr>
                  ) : orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-neutral-500">
                        <p className="font-medium text-neutral-900">
                          Belum ada pesanan catering tercatat
                        </p>
                        <p className="text-xs mt-1">
                          Catat pesanan Besek Bambu, Box Rapat, atau Live-Grill agar jadwal produksi &amp; DP rapi.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    orders.map((order) => {
                      const wa = waUrl(order.noWhatsapp);
                      const payB = PAY_BADGE[order.statusBayar];
                      const ordB = ORDER_BADGE[order.statusPesanan];
                      const canDelete =
                        order.statusPesanan === "BARU" || order.statusPesanan === "DIBATALKAN";
                      return (
                        <tr key={order.id} className="hover:bg-neutral-50/70 align-top">
                          <th scope="row" className="px-5 py-3.5 whitespace-nowrap">
                            <div className="font-mono text-xs font-semibold text-neutral-950">
                              {order.kodePesanan}
                            </div>
                            <div className="text-xs text-neutral-600 tabular-nums mt-0.5">
                              {formatDateShort(order.tanggalAcara)}
                              {order.waktuAcara ? ` · ${order.waktuAcara}` : ""}
                            </div>
                          </th>
                          <td data-label="Pemesan" className="px-4 py-3.5">
                            <div className="font-medium text-neutral-950">{order.namaPemesan}</div>
                            {wa && (
                              <a
                                href={wa}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] font-medium text-emerald-700 hover:underline"
                              >
                                Chat WA ({order.noWhatsapp})
                              </a>
                            )}
                          </td>
                          <td data-label="Acara & Paket" className="px-4 py-3.5 max-w-xs">
                            <div className="font-medium text-neutral-900">{order.namaAcara}</div>
                            <div className="text-xs text-neutral-600 mt-0.5">
                              {order.rincianPaket}
                            </div>
                            <div className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                              {formatRupiahNumber(order.jumlahPorsi)} porsi
                              {order.lokasiPengiriman ? ` · ${order.lokasiPengiriman}` : ""}
                            </div>
                          </td>
                          <td data-label="Total / DP / Sisa" className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">
                            <div className="font-semibold text-neutral-950">
                              Rp {formatRupiahNumber(order.totalHarga)}
                            </div>
                            <div className="text-[11px] text-emerald-700">
                              DP: Rp {formatRupiahNumber(order.uangMukaDp)}
                            </div>
                            {order.sisaBayar > 0 && (
                              <div className="text-[11px] text-amber-700 font-medium">
                                Sisa: Rp {formatRupiahNumber(order.sisaBayar)}
                              </div>
                            )}
                          </td>
                          <td data-label="Status" className="px-4 py-3.5 space-y-1">
                            <div>
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${ordB.cls}`}>
                                {ordB.label}
                              </span>
                            </div>
                            <div>
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${payB.cls}`}>
                                {payB.label}
                              </span>
                            </div>
                          </td>
                          <td data-label="Aksi" className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(order)}
                                className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-medium"
                              >
                                Edit / DP
                              </button>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    requestDelete({
                                      message: `Hapus pesanan catering ${order.kodePesanan} (${order.namaAcara})?`,
                                      onConfirm: async () => {
                                        try {
                                          const res = await reportService.deleteCateringOrder(order.id);
                                          showSuccess(res.message);
                                          await fetchCatering();
                                        } catch (err) {
                                          if (err instanceof ApiError) showError(err.message);
                                          else showError("Gagal menghapus pesanan catering.");
                                        }
                                      },
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-medium"
                                >
                                  Hapus
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </TableWrapper>
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          <section className="bg-white border border-neutral-200 rounded-xl p-4">
            <label htmlFor="dir-search" className="block text-xs font-medium text-neutral-600 mb-1">
              Cari Nama atau Nomor WhatsApp Pelanggan
            </label>
            <input
              id="dir-search"
              type="text"
              value={dirSearch}
              onChange={(e) => setDirSearch(e.target.value)}
              placeholder="Ketik nama atau 08..."
              className="block w-full max-w-md rounded-lg border-neutral-300 text-sm"
            />
          </section>

          <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 id="directory-table-heading" className="text-sm font-semibold text-neutral-950">
                Direktori Pelanggan Repeat Order
              </h2>
              <span className="text-xs text-neutral-500 tabular-nums">
                {customers.length} pelanggan
              </span>
            </div>

            <TableWrapper labelledBy="directory-table-heading">
              <table className="data-table responsive-stack text-sm">
                <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                      Nama Pelanggan
                    </th>
                    <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                      WhatsApp
                    </th>
                    <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                      Kanal
                    </th>
                    <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                      Total Order
                    </th>
                    <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                      Total Belanja
                    </th>
                    <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                      Terakhir Pesan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {loadingDir ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                        Memuat direktori pelanggan...
                      </td>
                    </tr>
                  ) : customers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-neutral-500">
                        Belum ada data pelanggan dari Self-Order maupun Catering.
                      </td>
                    </tr>
                  ) : (
                    customers.map((c) => {
                      const wa = waUrl(c.noWhatsapp);
                      return (
                        <tr key={c.key} className="hover:bg-neutral-50/70">
                          <th scope="row" className="px-5 py-3.5 font-medium text-neutral-950">
                            {c.nama}
                          </th>
                          <td data-label="WhatsApp" className="px-4 py-3.5">
                            {wa ? (
                              <a
                                href={wa}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-medium"
                              >
                                Chat WA · {c.noWhatsapp}
                              </a>
                            ) : (
                              <span className="text-xs text-neutral-400">-</span>
                            )}
                          </td>
                          <td data-label="Kanal" className="px-4 py-3.5">
                            <div className="flex flex-wrap gap-1">
                              {c.sources.map((src) => (
                                <span
                                  key={src}
                                  className="px-2 py-0.5 rounded-md bg-neutral-100 border border-neutral-200 text-[11px] font-medium text-neutral-700"
                                >
                                  {src}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td data-label="Total Order" className="px-4 py-3.5 text-right tabular-nums text-neutral-700">
                            {c.totalOrders}x
                            <div className="text-[11px] text-neutral-400">
                              {c.totalSelfOrders} web · {c.totalCateringOrders} cat
                            </div>
                          </td>
                          <td data-label="Total Belanja" className="px-4 py-3.5 text-right tabular-nums font-semibold text-neutral-950">
                            Rp {formatRupiahNumber(c.totalSpent)}
                          </td>
                          <td data-label="Terakhir Pesan" className="px-5 py-3.5 text-right text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                            {formatDateTime(c.lastOrderAt)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </TableWrapper>
          </section>
        </div>
      )}

      {/* Modal Create / Edit Catering */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        labelledBy="catering-modal-title"
        maxWidthClass="max-w-xl"
      >
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 id="catering-modal-title" className="text-base font-semibold text-neutral-950">
            {editingOrder
              ? `Edit Pesanan ${editingOrder.kodePesanan}`
              : "Catat Pesanan Catering / Pre-Order"}
          </h2>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Tutup dialog"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cf-pemesan" className="block text-xs font-medium text-neutral-700 mb-1">
                Nama Pemesan *
              </label>
              <input
                id="cf-pemesan"
                type="text"
                required
                value={form.nama_pemesan}
                onChange={(e) => setForm((f) => ({ ...f, nama_pemesan: e.target.value }))}
                className="block w-full rounded-lg border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="cf-wa" className="block text-xs font-medium text-neutral-700 mb-1">
                No. WhatsApp
              </label>
              <input
                id="cf-wa"
                type="text"
                value={form.no_whatsapp}
                onChange={(e) => setForm((f) => ({ ...f, no_whatsapp: e.target.value }))}
                placeholder="085..."
                className="block w-full rounded-lg border-neutral-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cf-acara" className="block text-xs font-medium text-neutral-700 mb-1">
              Nama / Jenis Acara *
            </label>
            <input
              id="cf-acara"
              type="text"
              required
              value={form.nama_acara}
              onChange={(e) => setForm((f) => ({ ...f, nama_acara: e.target.value }))}
              placeholder="Contoh: Box Rapat Kantor / Resepsi Live-Grill / Besek Oleh-Oleh"
              className="block w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="cf-tgl" className="block text-xs font-medium text-neutral-700 mb-1">
                Tanggal Acara *
              </label>
              <input
                id="cf-tgl"
                type="date"
                required
                value={form.tanggal_acara}
                onChange={(e) => setForm((f) => ({ ...f, tanggal_acara: e.target.value }))}
                className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="cf-waktu" className="block text-xs font-medium text-neutral-700 mb-1">
                Waktu (Opsional)
              </label>
              <input
                id="cf-waktu"
                type="text"
                value={form.waktu_acara}
                onChange={(e) => setForm((f) => ({ ...f, waktu_acara: e.target.value }))}
                placeholder="10:00 WIB"
                className="block w-full rounded-lg border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="cf-porsi" className="block text-xs font-medium text-neutral-700 mb-1">
                Jumlah Porsi *
              </label>
              <input
                id="cf-porsi"
                type="number"
                min="1"
                required
                value={form.jumlah_porsi}
                onChange={(e) => setForm((f) => ({ ...f, jumlah_porsi: e.target.value }))}
                className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cf-paket" className="block text-xs font-medium text-neutral-700 mb-1">
              Rincian Paket / Menu *
            </label>
            <textarea
              id="cf-paket"
              rows={2}
              required
              value={form.rincian_paket}
              onChange={(e) => setForm((f) => ({ ...f, rincian_paket: e.target.value }))}
              placeholder="Contoh: 50 Box Sate Daging + Lontong + Bumbu Kacang Ekstra"
              className="block w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>

          <div>
            <label htmlFor="cf-lokasi" className="block text-xs font-medium text-neutral-700 mb-1">
              Lokasi Pengiriman / Acara
            </label>
            <input
              id="cf-lokasi"
              type="text"
              value={form.lokasi_pengiriman}
              onChange={(e) => setForm((f) => ({ ...f, lokasi_pengiriman: e.target.value }))}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label htmlFor="cf-total" className="block text-xs font-medium text-neutral-700 mb-1">
                Total Harga (Rp) *
              </label>
              <input
                id="cf-total"
                type="number"
                min="0"
                required
                value={form.total_harga}
                onChange={(e) => setForm((f) => ({ ...f, total_harga: e.target.value }))}
                className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="cf-dp" className="block text-xs font-medium text-neutral-700 mb-1">
                DP / Sudah Dibayar (Rp)
              </label>
              <input
                id="cf-dp"
                type="number"
                min="0"
                value={form.uang_muka_dp}
                onChange={(e) => setForm((f) => ({ ...f, uang_muka_dp: e.target.value }))}
                className="block w-full rounded-lg border-neutral-300 text-sm tabular-nums"
              />
            </div>
            <div className="px-3 py-2 rounded-lg bg-neutral-50 border border-neutral-200 text-xs">
              <div className="text-neutral-500">Sisa Bayar</div>
              <div className="font-semibold text-neutral-950 tabular-nums">
                Rp {formatRupiahNumber(formSisaBayar)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cf-status" className="block text-xs font-medium text-neutral-700 mb-1">
                Status Pesanan
              </label>
              <select
                id="cf-status"
                value={form.status_pesanan}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status_pesanan: e.target.value as CateringOrderStatus,
                  }))
                }
                className="block w-full rounded-lg border-neutral-300 text-sm"
              >
                <option value="BARU">Baru</option>
                <option value="DIPERSIAPKAN">Dipersiapkan</option>
                <option value="SELESAI">Selesai</option>
                <option value="DIBATALKAN">Dibatalkan</option>
              </select>
            </div>
            <div>
              <label htmlFor="cf-catatan" className="block text-xs font-medium text-neutral-700 mb-1">
                Catatan Tambahan
              </label>
              <input
                id="cf-catatan"
                type="text"
                value={form.catatan}
                onChange={(e) => setForm((f) => ({ ...f, catatan: e.target.value }))}
                className="block w-full rounded-lg border-neutral-300 text-sm"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-sm font-medium"
            >
              {saving ? "Menyimpan..." : editingOrder ? "Simpan Perubahan" : "Catat Pesanan"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
