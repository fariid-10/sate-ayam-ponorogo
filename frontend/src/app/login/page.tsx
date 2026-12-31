"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import GuestAuthStage from "@/components/ui/GuestAuthStage";
import { apiFetch, ApiError } from "@/services/apiClient";
import { broadcastAuthSessionChange } from "@/hooks/useAuth";
import type { AuthUser } from "@/types/tenant";

export default function LoginPage() {
  const router = useRouter();
  const [activeSessionUser, setActiveSessionUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    apiFetch<{ user: AuthUser }>("/auth/me")
      .then((res) => {
        setActiveSessionUser(res.user);
      })
      .catch(() => {
        setActiveSessionUser(null);
      })
      .finally(() => {
        setCheckingSession(false);
      });
  }, []);

  const handleLogoutActiveSession = async () => {
    setSubmitting(true);
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // ignore
    } finally {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("sate_auth_token");
      }
      broadcastAuthSessionChange("LOGOUT");
      setActiveSessionUser(null);
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});

    try {
      const res = await apiFetch<{ message: string; user: AuthUser }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password, remember }),
        }
      );

      if (typeof window !== "undefined") {
        // Clear any legacy token stored in localStorage (auth now uses httpOnly cookies only)
        window.localStorage.removeItem("sate_auth_token");
      }

      broadcastAuthSessionChange("LOGIN", res.user.id, res.user.role);
      router.replace(res.user.role === "kasir" ? "/terminal" : "/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setFieldErrors(err.errors || { email: [err.message] });
      } else {
        setFieldErrors({
          email: ["Gagal terhubung ke server API. Pastikan backend berjalan di port 4000."],
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GuestAuthStage>
      <div className="mb-6 pb-4 border-b border-neutral-200">
        <h2 className="text-xl font-bold text-neutral-950 tracking-tight">
          Masuk ke Sistem
        </h2>
        <p className="text-xs text-neutral-500 mt-1">
          Akses pengelolaan website, stok bahan baku, penjualan, dan kasir POS.
        </p>
      </div>

      {!checkingSession && activeSessionUser ? (
        <div className="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
          <div className="text-xs font-semibold text-amber-900">
            Sesi Aktif Terdeteksi di Browser Ini
          </div>
          <p className="text-xs text-amber-800 leading-relaxed">
            Saat ini Anda sedang masuk sebagai{" "}
            <strong>
              {activeSessionUser.kodeAkun ? `${activeSessionUser.kodeAkun} · ` : ""}
              {activeSessionUser.name}
            </strong>{" "}
            ({activeSessionUser.role === "admin" ? "Admin" : "Kasir"}). Satu browser hanya
            mendukung satu sesi aktif agar role tidak bertabrakan antar tab.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() =>
                router.replace(activeSessionUser.role === "kasir" ? "/terminal" : "/dashboard")
              }
              className="flex-1 py-2 px-3 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold cursor-pointer"
            >
              Lanjutkan ({activeSessionUser.role === "kasir" ? "POS" : "Admin"})
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleLogoutActiveSession}
              className="flex-1 py-2 px-3 rounded-lg border border-red-300 bg-white hover:bg-red-50 text-red-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Keluar &amp; Ganti Akun
            </button>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-neutral-800 mb-1.5">
            Email
          </label>
          <div className="relative">
            <span
              className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400"
              aria-hidden="true"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                />
              </svg>
            </span>
            <input
              id="email"
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="admin@satemasyudi.com"
              className="auth-input block w-full rounded-lg !pl-10 !pr-3.5 !py-2.5 text-sm"
            />
          </div>
          {fieldErrors.email?.map((msg, i) => (
            <p key={i} className="mt-1.5 text-red-700 font-medium text-xs">
              {msg}
            </p>
          ))}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-neutral-800 mb-1.5">
            Password
          </label>
          <div className="relative">
            <span
              className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400"
              aria-hidden="true"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                />
              </svg>
            </span>
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              name="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              enterKeyHint="done"
              placeholder="Masukkan password"
              className="auth-input block w-full rounded-lg !pl-10 !pr-11 !py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-neutral-500 hover:text-neutral-900 transition-colors rounded-r-lg"
            >
              {!showPassword ? (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              ) : (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                  />
                </svg>
              )}
            </button>
          </div>
          {fieldErrors.password?.map((msg, i) => (
            <p key={i} className="mt-1.5 text-red-700 font-medium text-xs">
              {msg}
            </p>
          ))}
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <label
            htmlFor="remember_me"
            className="inline-flex items-center gap-2 cursor-pointer select-none"
          >
            <input
              id="remember_me"
              type="checkbox"
              name="remember"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
            />
            <span className="text-sm text-neutral-700">Ingat saya</span>
          </label>

          <Link
            className="text-xs font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
            href="/forgot-password"
          >
            Lupa password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex justify-center items-center gap-2 px-4 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
        >
          <span>{submitting ? "Memproses..." : "Masuk ke Dashboard"}</span>
        </button>
      </form>
    </GuestAuthStage>
  );
}
