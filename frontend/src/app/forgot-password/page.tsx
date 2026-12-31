"use client";

import Link from "next/link";
import GuestAuthStage from "@/components/ui/GuestAuthStage";

export default function ForgotPasswordPage() {
  return (
    <GuestAuthStage>
      <div className="mb-5 pb-4 border-b border-neutral-200">
        <h2 className="text-xl font-bold text-neutral-950 tracking-tight">
          Lupa Kata Sandi?
        </h2>
        <p className="mt-1 text-xs text-neutral-500 leading-relaxed">
          Demi keamanan sistem operasional internal, pengaturan ulang kata sandi tidak dilakukan
          secara otomatis lewat tautan publik.
        </p>
      </div>

      <div className="space-y-4 text-sm text-neutral-700">
        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2">
          <div className="font-semibold text-neutral-950 text-xs uppercase tracking-wider">
            Untuk Akun Kasir / Staf
          </div>
          <p className="text-xs leading-relaxed text-neutral-600">
            Hubungi <strong className="text-neutral-900">Administrator Toko</strong> untuk mereset
            kata sandi akun Anda melalui menu{" "}
            <strong className="text-neutral-900">Pengaturan &rarr; Akun Admin &amp; Kasir</strong>.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2">
          <div className="font-semibold text-neutral-950 text-xs uppercase tracking-wider">
            Untuk Akun Administrator
          </div>
          <p className="text-xs leading-relaxed text-neutral-600">
            Hubungi <strong className="text-neutral-900">Tim Maintenance / Support Teknis</strong>{" "}
            untuk verifikasi pemilik dan pembaruan kata sandi secara aman dari server.
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/login"
            className="w-full inline-flex justify-center items-center px-4 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold transition-colors"
          >
            &larr; Kembali ke Halaman Login
          </Link>
        </div>
      </div>
    </GuestAuthStage>
  );
}
