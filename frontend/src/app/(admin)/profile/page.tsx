"use client";

import { useEffect, useState } from "react";
import { reportService } from "@/services/reportService";
import { ApiError } from "@/services/apiClient";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function AdminProfilePage() {
  const { refreshAuth, showError } = useAdminShell();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useAdminPageHeader(
    "Pengaturan Profil Admin",
    "Kelola informasi akun dan keamanan kata sandi administrator"
  );

  useEffect(() => {
    reportService
      .getProfile()
      .then(({ user: u }) => {
        setName(u.name);
        setEmail(u.email);
      })
      .catch(() => {});
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      await reportService.updateProfile({ name, email });
      await refreshAuth();
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal memperbarui profil.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordSaved(false);
    try {
      await reportService.updatePassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSaved(true);
      setTimeout(() => setPasswordSaved(false), 2500);
    } catch (err) {
      if (err instanceof ApiError) showError(err.message, err.allMessages());
      else showError("Gagal memperbarui kata sandi.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="p-6 bg-white border border-neutral-200 rounded-xl">
        <div className="max-w-xl">
          <section>
            <header>
              <h2 className="text-base font-semibold text-neutral-950">Informasi Profil</h2>
              <p className="mt-1 text-sm text-neutral-600">
                Perbarui nama tampilan dan alamat email akun administrator Anda.
              </p>
            </header>

            <form onSubmit={handleUpdateProfile} className="mt-6 space-y-5">
              <div>
                <label htmlFor="name" className="block font-medium text-sm text-neutral-800">
                  Nama
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  className="mt-1.5 block w-full border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900 rounded-lg text-sm"
                />
              </div>

              <div>
                <label htmlFor="email" className="block font-medium text-sm text-neutral-800">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  className="mt-1.5 block w-full border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900 rounded-lg text-sm"
                />
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center px-4 py-2 bg-neutral-900 border border-transparent rounded-lg font-medium text-xs text-white hover:bg-neutral-800 disabled:opacity-50 transition-colors"
                >
                  {savingProfile ? "Menyimpan..." : "Simpan"}
                </button>
                {profileSaved && <p className="text-sm text-emerald-700 font-medium">Tersimpan.</p>}
              </div>
            </form>
          </section>
        </div>
      </div>

      <div className="p-6 bg-white border border-neutral-200 rounded-xl">
        <div className="max-w-xl">
          <section>
            <header>
              <h2 className="text-base font-semibold text-neutral-950">Ubah Kata Sandi</h2>
              <p className="mt-1 text-sm text-neutral-600">
                Gunakan kata sandi yang panjang dan unik untuk menjaga keamanan akses panel admin.
              </p>
            </header>

            <form onSubmit={handleUpdatePassword} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="update_password_current_password"
                  className="block font-medium text-sm text-neutral-800"
                >
                  Kata Sandi Saat Ini
                </label>
                <input
                  id="update_password_current_password"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  className="mt-1.5 block w-full border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900 rounded-lg text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="update_password_password"
                  className="block font-medium text-sm text-neutral-800"
                >
                  Kata Sandi Baru
                </label>
                <input
                  id="update_password_password"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  className="mt-1.5 block w-full border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900 rounded-lg text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="update_password_password_confirmation"
                  className="block font-medium text-sm text-neutral-800"
                >
                  Konfirmasi Kata Sandi
                </label>
                <input
                  id="update_password_password_confirmation"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className="mt-1.5 block w-full border-neutral-300 focus:border-neutral-900 focus:ring-neutral-900 rounded-lg text-sm"
                />
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex items-center px-4 py-2 bg-neutral-900 border border-transparent rounded-lg font-medium text-xs text-white hover:bg-neutral-800 disabled:opacity-50 transition-colors"
                >
                  {savingPassword ? "Menyimpan..." : "Simpan"}
                </button>
                {passwordSaved && <p className="text-sm text-emerald-700 font-medium">Tersimpan.</p>}
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
