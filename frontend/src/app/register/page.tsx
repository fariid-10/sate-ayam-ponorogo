"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import GuestAuthStage from "@/components/ui/GuestAuthStage";
import { apiFetch, ApiError } from "@/services/apiClient";
import type { AuthUser } from "@/types/tenant";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors([]);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          password,
          password_confirmation: passwordConfirmation,
        }),
      });
      if (typeof window !== "undefined") {
        window.localStorage.setItem("sate_auth_token", res.token);
      }
      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.allMessages());
      } else {
        setErrors(["Gagal mendaftarkan akun baru."]);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GuestAuthStage>
      <div className="mb-5 pb-4 border-b border-neutral-200">
        <h2 className="text-xl font-bold text-neutral-950 tracking-tight">
          Registrasi Akun Baru
        </h2>
        <p className="mt-1 text-xs text-neutral-500">
          Daftarkan akun operasional internal baru untuk Sate Ayam Ponorogo Mas Yudi.
        </p>
      </div>

      {errors.length > 0 && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 space-y-1">
          {errors.map((m, idx) => (
            <div key={idx}>{m}</div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-neutral-800 mb-1">
            Nama Lengkap
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="auth-input block w-full rounded-lg !px-3.5 !py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-neutral-800 mb-1">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-input block w-full rounded-lg !px-3.5 !py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-neutral-800 mb-1">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input block w-full rounded-lg !px-3.5 !py-2.5 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="password_confirmation"
            className="block text-sm font-medium text-neutral-800 mb-1"
          >
            Konfirmasi Password
          </label>
          <input
            id="password_confirmation"
            type="password"
            required
            minLength={8}
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            className="auth-input block w-full rounded-lg !px-3.5 !py-2.5 text-sm"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <Link href="/login" className="text-xs font-medium text-neutral-600 hover:text-neutral-950">
            Sudah punya akun?
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs sm:text-sm font-semibold"
          >
            {submitting ? "Mendaftar..." : "Daftar Akun"}
          </button>
        </div>
      </form>
    </GuestAuthStage>
  );
}
