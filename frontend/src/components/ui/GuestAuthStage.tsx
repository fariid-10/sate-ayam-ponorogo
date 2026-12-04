"use client";

import type { ReactNode } from "react";
import Link from "next/link";

export default function GuestAuthStage({ children }: { children: ReactNode }) {
  return (
    <div className="auth-stage admin-form-scope flex flex-col justify-center items-center px-4 py-12 text-neutral-900 antialiased">
      <main className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-neutral-200 text-neutral-600 text-xs font-medium shadow-2xs">
            <span>Panel Operasional Internal</span>
          </div>

          <div className="flex flex-col items-center gap-2 pt-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.png"
              alt="Logo Sate Ayam Ponorogo Mas Yudi"
              className="h-14 w-auto object-contain select-none"
            />
            <p className="text-xs sm:text-sm font-medium text-neutral-500">
              Sate Ayam Ponorogo Mas Yudi &middot; Manajemen Stok &amp; Website
            </p>
          </div>
        </div>

        {/* Clean Monochrome Card */}
        <div className="auth-card p-6 sm:p-8">{children}</div>

        <div className="flex items-center justify-between text-xs text-neutral-500 px-1">
          <span>&copy; {new Date().getFullYear()} Mas Yudi Ops</span>
          <Link
            href="/"
            className="font-medium text-neutral-700 hover:text-neutral-950 underline-offset-4 hover:underline"
          >
            &larr; Kembali ke Website
          </Link>
        </div>
      </main>
    </div>
  );
}
