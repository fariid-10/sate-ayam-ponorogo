"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import type { AuthUser } from "@/types/tenant";
import { TableWrapper, formatDateShort } from "@/components/ui/Table";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function AdminSettingsPage() {
  const { user, showSuccess, showError, requestDelete } = useAdminShell();
  const [users, setUsers] = useState<Array<AuthUser & { createdAt: string }>>([]);
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"kasir" | "admin">("kasir");
  const [creating, setCreating] = useState(false);

  useAdminPageHeader(
    "Pengaturan Akun & Akses Sistem",
    "Kelola akun kasir dan administrator, akses terminal POS, serta kontrol website"
  );

  const fetchUsers = useCallback(async () => {
    try {
      const res = await reportService.getUsers();
      setUsers(res.users);
    } catch {
      showError("Gagal memuat daftar pengguna sistem.");
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    let active = true;
    reportService
      .getUsers()
      .then((res) => {
        if (active) setUsers(res.users);
      })
      .catch(() => {
        if (active) showError("Gagal memuat daftar pengguna sistem.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showError]);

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

  return (
    <div className="max-w-5xl space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/terminal"
          className="bg-white border border-neutral-200 hover:border-neutral-400 rounded-xl p-4 transition-colors"
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Kasir POS
          </div>
          <div className="mt-1 text-sm font-semibold text-neutral-950">Buka Terminal Kasir</div>
          <p className="mt-1 text-xs text-neutral-500">
            Layar input kasir, antrean self-order, dan rekap shift harian.
          </p>
        </Link>

        <Link
          href="/cms"
          className="bg-white border border-neutral-200 hover:border-neutral-400 rounded-xl p-4 transition-colors"
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Kontrol Website
          </div>
          <div className="mt-1 text-sm font-semibold text-neutral-950">
            Kelola Artikel, Lokasi &amp; WA
          </div>
          <p className="mt-1 text-xs text-neutral-500">
            Atur link tujuan WhatsApp, lokasi cabang, Google Maps, dan artikel.
          </p>
        </Link>

        <div className="bg-white border border-neutral-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Payment Gateway
          </div>
          <div className="mt-1 text-sm font-semibold text-neutral-950">QRIS Webhook Aktif</div>
          <p className="mt-1 text-xs text-neutral-500">
            Endpoint: <code className="font-mono text-[11px]">/api/v1/payments/webhook</code>
          </p>
        </div>
      </section>

      {/* Create User Form */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-200">
          <h2 className="text-sm font-semibold text-neutral-950">Tambah Akun Admin / Kasir</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Akun Kasir hanya diarahkan ke Terminal POS, sedangkan Admin memiliki akses penuh.
          </p>
        </div>
        <form
          onSubmit={handleCreateUser}
          className="p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-3">
            <label htmlFor="new_user_name" className="block text-xs font-medium text-neutral-700 mb-1">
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
            <label htmlFor="new_user_email" className="block text-xs font-medium text-neutral-700 mb-1">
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
            <label htmlFor="new_user_role" className="block text-xs font-medium text-neutral-700 mb-1">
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
              {creating ? "Menambah..." : "+ Tambah Akun"}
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
                <th scope="col" className="px-4 py-3 text-right border-b border-neutral-200">
                  Terdaftar
                </th>
                <th scope="col" className="px-5 py-3 text-right border-b border-neutral-200">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-neutral-500">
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
                      <td
                        data-label="Terdaftar"
                        className="px-4 py-3.5 text-right text-neutral-500 tabular-nums"
                      >
                        {formatDateShort(u.createdAt)}
                      </td>
                      <td data-label="Aksi" className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() =>
                            requestDelete({
                              message: `Hapus akun '${u.name}' (${u.email})? Akses login akun ini akan langsung dicabut.`,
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
  );
}
