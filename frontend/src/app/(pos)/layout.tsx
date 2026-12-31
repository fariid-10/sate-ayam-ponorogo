"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import IncomingOrderAlert from "@/components/pos/IncomingOrderAlert";

export default function PosLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, isAdmin, loading, logout } = useAuth(true);

  const tabs = [
    { label: "Terminal Kasir", href: "/terminal" },
    { label: "Antrean Pesanan", href: "/orders" },
    { label: "Riwayat Struk", href: "/history" },
    { label: isAdmin ? "Shift & Kas" : "Shift Saya", href: "/shift" },
  ];

  return (
    <div className="admin-form-scope min-h-screen flex flex-col bg-[#F7F7F8] text-neutral-950">
      <header className="h-14 bg-neutral-950 text-white px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 border-b border-neutral-800 print:hidden">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.png" alt="Logo" className="h-7 w-auto object-contain" />
            <span className="font-bold text-sm tracking-tight hidden sm:inline">
              Mas Yudi POS
            </span>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-white text-neutral-950"
                      : "text-neutral-300 hover:text-white hover:bg-neutral-800"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <IncomingOrderAlert />
          {!loading && isAdmin ? (
            <Link
              href="/dashboard"
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium border border-neutral-700 whitespace-nowrap"
            >
              Panel Admin
            </Link>
          ) : null}
          <span className="text-xs text-neutral-400 hidden md:inline">
            {user?.kodeAkun ? `${user.kodeAkun} · ` : ""}
            {user?.name}
            {user?.role ? ` (${user.role === "admin" ? "Admin" : "Kasir"})` : ""}
          </span>
          <button
            type="button"
            onClick={logout}
            className="px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-semibold transition-colors"
          >
            Keluar
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
    </div>
  );
}
