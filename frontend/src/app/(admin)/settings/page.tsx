"use client";

import { useCallback, useEffect, useState } from "react";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type {
  AuthUser,
  PaymentEnvironmentType,
  PaymentProviderType,
  PaymentTestResult,
  StoreSettingsData,
} from "@/types/tenant";
import Modal from "@/components/ui/Modal";
import { TableWrapper, formatDateShort } from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

type SettingsTab = "payment" | "users";

type AdminUserRow = AuthUser & { createdAt: string; isActive: boolean };

export default function AdminSettingsPage() {
  const { user, showSuccess, showError, requestDelete } = useAdminShell();
  const [activeTab, setActiveTab] = useState<SettingsTab>("payment");

  // Store & Payment Gateway State
  const [settings, setSettings] = useState<StoreSettingsData | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingPayment, setTestingPayment] = useState(false);
  const [testResult, setTestResult] = useState<PaymentTestResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [paymentProvider, setPaymentProvider] = useState<PaymentProviderType>("manual_qris");
  const [paymentEnv, setPaymentEnv] = useState<PaymentEnvironmentType>("sandbox");
  const [isStoreOpen, setIsStoreOpen] = useState(true);
  const [enableSelfOrder, setEnableSelfOrder] = useState(true);

  const [midtransMerchantId, setMidtransMerchantId] = useState("");
  const [midtransClientKey, setMidtransClientKey] = useState("");
  const [midtransServerKey, setMidtransServerKey] = useState("");

  const [xenditPublicKey, setXenditPublicKey] = useState("");
  const [xenditSecretKey, setXenditSecretKey] = useState("");
  const [xenditCallbackToken, setXenditCallbackToken] = useState("");

  // Users State
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"kasir" | "admin">("kasir");
  const [creating, setCreating] = useState(false);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState<"kasir" | "admin">("kasir");
  const [editPassword, setEditPassword] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useAdminPageHeader(
    "Pengaturan Toko, Pembayaran & Akun",
    "Konfigurasi Midtrans / Xendit per-tenant, status buka toko, serta manajemen akun staf"
  );

  const hydrateSettings = useCallback((s: StoreSettingsData) => {
    setSettings(s);
    setPaymentProvider(s.paymentProvider);
    setPaymentEnv(s.paymentEnvironment);
    setIsStoreOpen(s.isStoreOpen);
    setEnableSelfOrder(s.enableSelfOrder);
    setMidtransMerchantId(s.midtransMerchantId);
    setMidtransClientKey(s.midtransClientKey);
    setMidtransServerKey("");
    setXenditPublicKey(s.xenditPublicKey);
    setXenditSecretKey("");
    setXenditCallbackToken("");
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await reportService.getUsers();
      setUsers(res.users);
    } catch {
      showError("Gagal memuat daftar pengguna sistem.");
    } finally {
      setLoadingUsers(false);
    }
  }, [showError]);

  useEffect(() => {
    let active = true;
    reportService
      .getStoreSettings()
      .then((res) => {
        if (active) hydrateSettings(res.settings);
      })
      .catch(() => {
        if (active) showError("Gagal memuat konfigurasi toko & payment gateway.");
      })
      .finally(() => {
        if (active) setLoadingSettings(false);
      });

    reportService
      .getUsers()
      .then((res) => {
        if (active) setUsers(res.users);
      })
      .catch(() => {
        if (active) showError("Gagal memuat daftar pengguna sistem.");
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });

    return () => {
      active = false;
    };
  }, [hydrateSettings, showError]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setTestResult(null);
    try {
      const res = await reportService.updateStoreSettings({
        payment_provider: paymentProvider,
        payment_environment: paymentEnv,
        is_store_open: isStoreOpen,
        enable_self_order: enableSelfOrder,
        midtrans_merchant_id: midtransMerchantId,
        midtrans_client_key: midtransClientKey,
        midtrans_server_key: midtransServerKey || undefined,
        xendit_public_key: xenditPublicKey,
        xendit_secret_key: xenditSecretKey || undefined,
        xendit_callback_token: xenditCallbackToken || undefined,
      });
      hydrateSettings(res.settings);
      showSuccess(res.message);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal menyimpan pengaturan toko.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestPayment = async () => {
    setTestingPayment(true);
    try {
      const res = await reportService.testPaymentSettings();
      setTestResult(res);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal menguji konfigurasi pembayaran.");
    } finally {
      setTestingPayment(false);
    }
  };

  const handleCopyWebhook = async (key: string, path: string) => {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      showError("Gagal menyalin URL ke clipboard.");
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      const res = await reportService.createUser({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
      });
      showSuccess(res.message);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("kasir");
      await fetchUsers();
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal menambahkan akun baru.");
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (u: AdminUserRow) => {
    setEditingUser(u);
    setEditName(u.name);
    setEditEmail(u.email);
    setEditRole(u.role);
    setEditPassword("");
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || savingEdit) return;
    setSavingEdit(true);
    try {
      const res = await reportService.updateUser(editingUser.id, {
        name: editName,
        email: editEmail,
        role: editRole,
        password: editPassword || undefined,
      });
      showSuccess(res.message);
      setEditingUser(null);
      await fetchUsers();
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal memperbarui akun pengguna.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleUserActive = async (u: AdminUserRow) => {
    try {
      const res = await reportService.updateUser(u.id, { is_active: !u.isActive });
      showSuccess(
        `Akun ${u.name} berhasil ${!u.isActive ? "diaktifkan kembali" : "dinonaktifkan"}.`
      );
      if (res.user) await fetchUsers();
    } catch (err) {
      if (err instanceof ApiError) showError(err.message);
      else showError("Gagal mengubah status aktif akun.");
    }
  };

  const gatewayBadge =
    settings?.gatewayStatus === "configured"
      ? { label: "Terkonfigurasi", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" }
      : settings?.gatewayStatus === "incomplete"
      ? { label: "Belum Lengkap", cls: "bg-amber-50 text-amber-800 border-amber-200" }
      : { label: "Mode Manual / Demo", cls: "bg-neutral-100 text-neutral-700 border-neutral-200" };

  return (
    <div className="max-w-5xl space-y-6">
      {/* Segmented Tabs */}
      <div className="bg-white border border-neutral-200 rounded-xl p-1.5 inline-flex gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("payment")}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            activeTab === "payment"
              ? "bg-neutral-900 text-white"
              : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
          }`}
        >
          Pembayaran &amp; Operasional
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            activeTab === "users"
              ? "bg-neutral-900 text-white"
              : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
          }`}
        >
          Akun Admin &amp; Kasir ({users.length})
        </button>
      </div>

      {activeTab === "payment" ? (
        loadingSettings ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center text-sm text-neutral-500">
            Memuat konfigurasi payment gateway...
          </div>
        ) : (
          <form onSubmit={handleSaveSettings} className="space-y-6">
            {/* Tenant & Operational Toggles */}
            <section className="bg-white border border-neutral-200 rounded-xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-950">
                    Status Operasional Toko (Multi-Tenant)
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Kontrol penerimaan pesanan pelanggan online. Stok &amp; kas berjalan terpusat.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-neutral-100 border border-neutral-200 font-mono text-[11px] font-semibold text-neutral-700">
                  Tenant: {settings?.storeId}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-neutral-200 bg-neutral-50/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isStoreOpen}
                    onChange={(e) => setIsStoreOpen(e.target.checked)}
                    className="mt-0.5 rounded border-neutral-300"
                  />
                  <span className="text-xs leading-relaxed text-neutral-600">
                    <strong className="block text-sm font-medium text-neutral-950">
                      Toko Buka (Terima Pesanan)
                    </strong>
                    Jika dimatikan, checkout pelanggan di halaman Self-Order otomatis ditutup sementara.
                  </span>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-neutral-200 bg-neutral-50/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableSelfOrder}
                    onChange={(e) => setEnableSelfOrder(e.target.checked)}
                    className="mt-0.5 rounded border-neutral-300"
                  />
                  <span className="text-xs leading-relaxed text-neutral-600">
                    <strong className="block text-sm font-medium text-neutral-950">
                      Aktifkan Pemesanan Online (Self-Order)
                    </strong>
                    Matikan bila Anda hanya ingin menerima transaksi lewat kasir POS &amp; WhatsApp.
                  </span>
                </label>
              </div>
            </section>

            {/* Payment Gateway Configuration */}
            <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-950">
                    Konfigurasi Payment Gateway (QRIS Dinamis)
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Pilih Midtrans atau Xendit untuk verifikasi pembayaran otomatis per tenant.
                  </p>
                </div>
                <span
                  className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${gatewayBadge.cls}`}
                >
                  {gatewayBadge.label}
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="payment_provider"
                      className="block text-xs font-medium text-neutral-700 mb-1.5"
                    >
                      Provider Pembayaran
                    </label>
                    <select
                      id="payment_provider"
                      value={paymentProvider}
                      onChange={(e) => setPaymentProvider(e.target.value as PaymentProviderType)}
                      className="block w-full rounded-lg border-neutral-300 text-sm"
                    >
                      <option value="midtrans">Midtrans (Snap / QRIS Core API)</option>
                      <option value="xendit">Xendit (QRIS / Invoice API)</option>
                      <option value="manual_qris">Mode Manual / Konfirmasi Kasir</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="payment_environment"
                      className="block text-xs font-medium text-neutral-700 mb-1.5"
                    >
                      Environment
                    </label>
                    <select
                      id="payment_environment"
                      value={paymentEnv}
                      onChange={(e) => setPaymentEnv(e.target.value as PaymentEnvironmentType)}
                      className="block w-full rounded-lg border-neutral-300 text-sm"
                    >
                      <option value="sandbox">Sandbox (Uji Coba)</option>
                      <option value="production">Production (Live / Transaksi Asli)</option>
                    </select>
                  </div>
                </div>

                {paymentProvider === "midtrans" && (
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                      Kredensial Midtrans ({paymentEnv})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="midtrans_merchant_id"
                          className="block text-xs font-medium text-neutral-700 mb-1"
                        >
                          Merchant ID (Opsional)
                        </label>
                        <input
                          id="midtrans_merchant_id"
                          type="text"
                          value={midtransMerchantId}
                          onChange={(e) => setMidtransMerchantId(e.target.value)}
                          placeholder="Contoh: G123456789"
                          className="block w-full rounded-lg border-neutral-300 text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="midtrans_client_key"
                          className="block text-xs font-medium text-neutral-700 mb-1"
                        >
                          Client Key
                        </label>
                        <input
                          id="midtrans_client_key"
                          type="text"
                          value={midtransClientKey}
                          onChange={(e) => setMidtransClientKey(e.target.value)}
                          placeholder={
                            paymentEnv === "sandbox" ? "SB-Mid-client-..." : "Mid-client-..."
                          }
                          className="block w-full rounded-lg border-neutral-300 text-sm font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="midtrans_server_key"
                          className="block text-xs font-medium text-neutral-700"
                        >
                          Server Key
                        </label>
                        {settings?.hasMidtransServerKey && (
                          <span className="text-[11px] font-mono text-emerald-700">
                            Tersimpan: {settings.midtransServerKeyMasked}
                          </span>
                        )}
                      </div>
                      <input
                        id="midtrans_server_key"
                        type="password"
                        value={midtransServerKey}
                        onChange={(e) => setMidtransServerKey(e.target.value)}
                        placeholder={
                          settings?.hasMidtransServerKey
                            ? "Kosongkan jika tidak ingin mengganti Server Key"
                            : paymentEnv === "sandbox"
                            ? "SB-Mid-server-..."
                            : "Mid-server-..."
                        }
                        autoComplete="off"
                        className="block w-full rounded-lg border-neutral-300 text-sm font-mono"
                      />
                    </div>

                    <div className="pt-2 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="text-neutral-600">
                        <span className="font-medium text-neutral-800">Notification URL:</span>{" "}
                        <code className="font-mono bg-white border border-neutral-200 px-1.5 py-0.5 rounded">
                          {settings?.webhookUrls.midtrans || "/api/v1/payments/webhook"}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyWebhook(
                            "midtrans",
                            settings?.webhookUrls.midtrans || "/api/v1/payments/webhook"
                          )
                        }
                        className="px-2.5 py-1 rounded-md border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 font-medium"
                      >
                        {copiedKey === "midtrans" ? "Tersalin!" : "Salin URL"}
                      </button>
                    </div>
                  </div>
                )}

                {paymentProvider === "xendit" && (
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                      Kredensial Xendit ({paymentEnv})
                    </div>
                    <div>
                      <label
                        htmlFor="xendit_public_key"
                        className="block text-xs font-medium text-neutral-700 mb-1"
                      >
                        Public Key (Opsional)
                      </label>
                      <input
                        id="xendit_public_key"
                        type="text"
                        value={xenditPublicKey}
                        onChange={(e) => setXenditPublicKey(e.target.value)}
                        placeholder={
                          paymentEnv === "sandbox"
                            ? "xnd_public_development_..."
                            : "xnd_public_production_..."
                        }
                        className="block w-full rounded-lg border-neutral-300 text-sm font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label
                            htmlFor="xendit_secret_key"
                            className="block text-xs font-medium text-neutral-700"
                          >
                            Secret API Key
                          </label>
                          {settings?.hasXenditSecretKey && (
                            <span className="text-[11px] font-mono text-emerald-700">
                              {settings.xenditSecretKeyMasked}
                            </span>
                          )}
                        </div>
                        <input
                          id="xendit_secret_key"
                          type="password"
                          value={xenditSecretKey}
                          onChange={(e) => setXenditSecretKey(e.target.value)}
                          placeholder={
                            settings?.hasXenditSecretKey
                              ? "Kosongkan jika tidak ingin mengganti"
                              : paymentEnv === "sandbox"
                              ? "xnd_development_..."
                              : "xnd_production_..."
                          }
                          autoComplete="off"
                          className="block w-full rounded-lg border-neutral-300 text-sm font-mono"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label
                            htmlFor="xendit_callback_token"
                            className="block text-xs font-medium text-neutral-700"
                          >
                            Callback Verification Token
                          </label>
                          {settings?.hasXenditCallbackToken && (
                            <span className="text-[11px] font-mono text-emerald-700">
                              {settings.xenditCallbackTokenMasked}
                            </span>
                          )}
                        </div>
                        <input
                          id="xendit_callback_token"
                          type="password"
                          value={xenditCallbackToken}
                          onChange={(e) => setXenditCallbackToken(e.target.value)}
                          placeholder={
                            settings?.hasXenditCallbackToken
                              ? "Kosongkan jika tidak ingin mengganti"
                              : "Token dari Settings > Webhooks Xendit"
                          }
                          autoComplete="off"
                          className="block w-full rounded-lg border-neutral-300 text-sm font-mono"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="text-neutral-600">
                        <span className="font-medium text-neutral-800">Callback URL:</span>{" "}
                        <code className="font-mono bg-white border border-neutral-200 px-1.5 py-0.5 rounded">
                          {settings?.webhookUrls.xendit || "/api/v1/payments/webhook/xendit"}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyWebhook(
                            "xendit",
                            settings?.webhookUrls.xendit || "/api/v1/payments/webhook/xendit"
                          )
                        }
                        className="px-2.5 py-1 rounded-md border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 font-medium"
                      >
                        {copiedKey === "xendit" ? "Tersalin!" : "Salin URL"}
                      </button>
                    </div>
                  </div>
                )}

                {paymentProvider === "manual_qris" && (
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 text-xs text-neutral-600 leading-relaxed">
                    Dalam mode manual, pelanggan tetap dapat membuat pesanan Self-Order dan pembayaran
                    dikonfirmasi manual oleh Admin/Kasir dari menu{" "}
                    <strong className="text-neutral-900">Pesanan Online</strong> atau{" "}
                    <strong className="text-neutral-900">Terminal POS</strong>. Saat sudah memiliki akun
                    Midtrans atau Xendit, cukup ganti provider di atas.
                  </div>
                )}

                {testResult && (
                  <div
                    className={`rounded-xl border p-4 space-y-2 text-xs ${
                      testResult.status === "ready"
                        ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                        : testResult.status === "warning"
                        ? "bg-amber-50 border-amber-200 text-amber-900"
                        : "bg-red-50 border-red-200 text-red-900"
                    }`}
                  >
                    <div className="font-semibold">
                      Hasil Pemeriksaan Kesiapan Gateway:{" "}
                      {testResult.status === "ready"
                        ? "Siap Digunakan"
                        : testResult.status === "warning"
                        ? "Perlu Perhatian"
                        : "Belum Lengkap"}
                    </div>
                    <ul className="space-y-1">
                      {testResult.checks.map((chk, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-bold">{chk.ok ? "✓" : "✕"}</span>
                          <span>
                            <strong>{chk.label}:</strong> {chk.detail}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5 border-t border-neutral-100">
                  <button
                    type="button"
                    disabled={testingPayment}
                    onClick={handleTestPayment}
                    className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 disabled:opacity-50 text-neutral-800 text-sm font-medium transition-colors"
                  >
                    {testingPayment ? "Memeriksa..." : "Uji Konfigurasi"}
                  </button>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-sm font-medium transition-colors"
                  >
                    {savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}
                  </button>
                </div>
              </div>
            </section>
          </form>
        )
      ) : (
        <div className="space-y-6">
          {/* Create User Form */}
          <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-200">
              <h2 className="text-sm font-semibold text-neutral-950">Tambah Akun Admin / Kasir</h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Akun Kasir diarahkan ke Terminal POS, sedangkan Admin memiliki akses penuh.
              </p>
            </div>
            <form
              onSubmit={handleCreateUser}
              className="p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-3">
                <label
                  htmlFor="new_user_name"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Nama Lengkap
                </label>
                <input
                  id="new_user_name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Budi Kasir"
                  className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="new_user_email"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Email Login
                </label>
                <input
                  id="new_user_email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="kasir2@satemasyudi.com"
                  className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="new_user_password"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Kata Sandi (Min. 8 karakter)
                </label>
                <input
                  id="new_user_password"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
                />
              </div>
              <div className="sm:col-span-1">
                <label
                  htmlFor="new_user_role"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Role
                </label>
                <select
                  id="new_user_role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as "kasir" | "admin")}
                  className="block w-full rounded-lg border-neutral-300 text-sm focus:border-neutral-900 focus:ring-neutral-900"
                >
                  <option value="kasir">Kasir</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={creating}
                  className="w-full px-3 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-sm font-medium transition-colors"
                >
                  {creating ? "Menambah..." : "+ Tambah"}
                </button>
              </div>
            </form>
          </section>

          {/* Users Table */}
          <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 id="users-table-heading" className="text-sm font-semibold text-neutral-950">
                Daftar Akun Admin &amp; Kasir Terdaftar
              </h2>
              <span className="text-xs text-neutral-500 tabular-nums">{users.length} akun</span>
            </div>

            <TableWrapper labelledBy="users-table-heading">
              <table className="data-table responsive-stack text-sm">
                <thead className="bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th scope="col" className="px-5 py-3 text-left border-b border-neutral-200">
                      Nama
                    </th>
                    <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                      Email
                    </th>
                    <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                      Role
                    </th>
                    <th scope="col" className="px-4 py-3 text-left border-b border-neutral-200">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                      Terdaftar
                    </th>
                    <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {loadingUsers ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-neutral-500">
                        Memuat akun...
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const isSelf = user?.id === u.id;
                      return (
                        <tr key={u.id} className="hover:bg-neutral-50/70">
                          <th scope="row" className="px-5 py-3.5 font-medium text-neutral-950">
                            {u.name}
                            {isSelf && (
                              <span className="ml-2 text-[11px] font-normal text-neutral-500">
                                (Akun Anda)
                              </span>
                            )}
                          </th>
                          <td data-label="Email" className="px-4 py-3.5 text-neutral-600">
                            {u.email}
                          </td>
                          <td data-label="Role" className="px-4 py-3.5">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                                u.role === "admin"
                                  ? "bg-neutral-900 text-white"
                                  : "bg-neutral-100 text-neutral-700 border border-neutral-200"
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td data-label="Status" className="px-4 py-3.5">
                            {u.isActive ? (
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Aktif
                              </span>
                            ) : (
                              <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-neutral-100 text-neutral-500 border border-neutral-200">
                                Nonaktif
                              </span>
                            )}
                          </td>
                          <td
                            data-label="Terdaftar"
                            className="px-4 py-3.5 text-right text-neutral-500 tabular-nums"
                          >
                            {formatDateShort(u.createdAt)}
                          </td>
                          <td data-label="Aksi" className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-medium transition-colors"
                              >
                                Edit / Reset Sandi
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserActive(u)}
                                  className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-xs font-medium transition-colors"
                                >
                                  {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() =>
                                  requestDelete({
                                    message: `Hapus akun '${u.name}' (${u.email})? Jika akun sudah memiliki riwayat transaksi, gunakan tombol Nonaktifkan agar audit tetap utuh.`,
                                    onConfirm: async () => {
                                      try {
                                        const res = await reportService.deleteUser(u.id);
                                        showSuccess(res.message);
                                        await fetchUsers();
                                      } catch (err) {
                                        if (err instanceof ApiError) showError(err.message);
                                        else showError("Gagal menghapus akun pengguna.");
                                      }
                                    },
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                              >
                                Hapus
                              </button>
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
      )}

      {/* Edit User / Reset Password Modal */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => !savingEdit && setEditingUser(null)}
        labelledBy="edit-user-title"
        maxWidthClass="max-w-md"
      >
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <div>
            <h2 id="edit-user-title" className="text-base font-semibold text-neutral-950">
              Edit Akun &amp; Reset Kata Sandi
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">{editingUser?.email}</p>
          </div>
          <button
            type="button"
            onClick={() => setEditingUser(null)}
            aria-label="Tutup dialog"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSaveEditUser} className="p-6 space-y-4">
          <div>
            <label htmlFor="edit_name" className="block text-xs font-medium text-neutral-700 mb-1">
              Nama Lengkap
            </label>
            <input
              id="edit_name"
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label htmlFor="edit_email" className="block text-xs font-medium text-neutral-700 mb-1">
              Email Login
            </label>
            <input
              id="edit_email"
              type="email"
              required
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              className="block w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label htmlFor="edit_role" className="block text-xs font-medium text-neutral-700 mb-1">
              Role
            </label>
            <select
              id="edit_role"
              value={editRole}
              disabled={editingUser?.id === user?.id}
              onChange={(e) => setEditRole(e.target.value as "kasir" | "admin")}
              className="block w-full rounded-lg border-neutral-300 text-sm disabled:opacity-60"
            >
              <option value="kasir">Kasir</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label htmlFor="edit_password" className="block text-xs font-medium text-neutral-700 mb-1">
              Kata Sandi Baru (Opsional)
            </label>
            <input
              id="edit_password"
              type="password"
              minLength={8}
              value={editPassword}
              onChange={(e) => setEditPassword(e.target.value)}
              placeholder="Kosongkan jika tidak ingin reset password"
              className="block w-full rounded-lg border-neutral-300 text-sm"
            />
          </div>
          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-sm font-medium"
            >
              {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
