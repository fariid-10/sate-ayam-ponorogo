"use client";

import { useState } from "react";
import Link from "next/link";
import GuestAuthStage from "@/components/ui/GuestAuthStage";
import { apiFetch, ApiError } from "@/services/apiClient";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setStatus(null);
    try {
      const res = await apiFetch<{ status: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setStatus(res.status);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.allMessages().join(" "));
      } else {
        setErrorMsg("Gagal mengirim permintaan reset password.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GuestAuthStage>
      <div className="mb-5 pb-4 border-b border-neutral-200">
        <h2 className="text-xl font-bold text-neutral-950 tracking-tight">
          Reset Password
        </h2>
        <p className="mt-1 text-xs text-neutral-500 leading-relaxed">
          Masukkan email terdaftar untuk mencatat permintaan pengaturan ulang kata sandi.
        </p>
      </div>

      {status && (
        <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
          {status}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-neutral-800 mb-1.5">
            Email Admin / Kasir
          </label>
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
            enterKeyHint="done"
            placeholder="admin@satemasyudi.com"
            className="auth-input block w-full rounded-lg !px-3.5 !py-2.5 text-sm"
          />
          {errorMsg && <p className="mt-1.5 text-red-700 font-medium text-xs">{errorMsg}</p>}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <Link
            href="/login"
            className="text-xs font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
          >
            &larr; Kembali ke Login
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex justify-center items-center px-4 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors"
          >
            {submitting ? "Mengirim..." : "Kirim Instruksi"}
          </button>
        </div>
      </form>
    </GuestAuthStage>
  );
}
