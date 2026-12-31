"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import Modal from "@/components/ui/Modal";
import {
  AdminShellContext,
  useFlashState,
  type ConfirmDeleteConfig,
  type PageMetaConfig,
} from "@/components/admin/AdminShellContext";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, lowStockBadgeCount, loading, refreshAuth, logout } = useAuth(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pageMeta, setPageMetaState] = useState<PageMetaConfig>({ title: "Dashboard" });
  const [deleteDialog, setDeleteDialog] = useState<ConfirmDeleteConfig | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!loading && user && user.role !== "admin") {
      router.replace("/terminal");
    }
  }, [loading, user, router]);

  const {
    flashSuccess,
    flashError,
    flashValidationErrors,
    showSuccess,
    showError,
    clearFlash,
  } = useFlashState(pathname);

  const setPageMeta = useCallback((meta: PageMetaConfig) => {
    setPageMetaState(meta);
  }, []);

  const requestDelete = useCallback((cfg: ConfirmDeleteConfig) => {
    setDeleteDialog(cfg);
  }, []);

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteDialog || deleting) return;
    setDeleting(true);
    try {
      await deleteDialog.onConfirm();
      setDeleteDialog(null);
      await refreshAuth();
    } finally {
      setDeleting(false);
    }
  };

  const navGroups = [
    {
      groupLabel: "Ringkasan",
      links: [
        {
          label: "Dashboard",
          href: "/dashboard",
          active: pathname === "/dashboard",
          badge: null as number | null,
          icon: "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z",
        },
        {
          label: "Laporan & Export",
          href: "/reports",
          active: pathname === "/reports" || pathname.startsWith("/reports/"),
          badge: null,
          icon: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z",
        },
      ],
    },
    {
      groupLabel: "Operasional",
      links: [
        {
          label: "Pesanan Online",
          href: "/online-orders",
          active: pathname === "/online-orders" || pathname.startsWith("/online-orders/"),
          badge: null,
          icon: "M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z",
        },
        {
          label: "Pelanggan & Catering",
          href: "/customers",
          active: pathname === "/customers" || pathname.startsWith("/customers/"),
          badge: null,
          icon: "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z",
        },
        {
          label: "Rekap Shift Kasir",
          href: "/shifts",
          active: pathname === "/shifts" || pathname.startsWith("/shifts/"),
          badge: null,
          icon: "M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z",
        },
      ],
    },
    {
      groupLabel: "Inventori & Menu",
      links: [
        {
          label: "Stok Bahan & Tusukan",
          href: "/inventory",
          active: pathname === "/inventory" || pathname.startsWith("/inventory/"),
          badge: lowStockBadgeCount > 0 ? lowStockBadgeCount : null,
          icon: "M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z",
        },
        {
          label: "Stock Opname",
          href: "/opname",
          active: pathname === "/opname" || pathname.startsWith("/opname/"),
          badge: null,
          icon: "M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
        },
        {
          label: "Riwayat Stok",
          href: "/stock-logs",
          active: pathname === "/stock-logs" || pathname.startsWith("/stock-logs/"),
          badge: null,
          icon: "M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z",
        },
        {
          label: "Menu & Resep",
          href: "/products",
          active: pathname === "/products" || pathname.startsWith("/products/"),
          badge: null,
          icon: "M6.429 9.75L2.25 12l4.179 2.25m0-4.5l5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0l4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0l-5.571 3-5.571-3",
        },
      ],
    },
    {
      groupLabel: "Keuangan",
      links: [
        {
          label: "Penjualan",
          href: "/sales",
          active: pathname === "/sales" || pathname.startsWith("/sales/"),
          badge: null,
          icon: "M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z",
        },
        {
          label: "Pengeluaran",
          href: "/expenses",
          active: pathname === "/expenses" || pathname.startsWith("/expenses/"),
          badge: null,
          icon: "M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z",
        },
      ],
    },
    {
      groupLabel: "Website & Pengaturan",
      links: [
        {
          label: "Konten, Lokasi & Artikel",
          href: "/cms",
          active: pathname === "/cms" || pathname.startsWith("/cms/"),
          badge: null,
          icon: "M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418",
        },
        {
          label: "Promo & Banner",
          href: "/promos",
          active: pathname === "/promos" || pathname.startsWith("/promos/"),
          badge: null,
          icon: "M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z M6 6h.008v.008H6V6z",
        },
        {
          label: "Pengaturan & Pembayaran",
          href: "/settings",
          active: pathname === "/settings" || pathname.startsWith("/settings/"),
          badge: null,
          icon: "M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z M15 12a3 3 0 11-6 0 3 3 0 016 0z",
        },
        {
          label: "Log Aktivitas",
          href: "/audit-logs",
          active: pathname === "/audit-logs" || pathname.startsWith("/audit-logs/"),
          badge: null,
          icon: "M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z",
        },
      ],
    },
  ];

  const initials = (user?.name || "AD").slice(0, 2).toUpperCase();

  return (
    <AdminShellContext.Provider
      value={{
        user,
        lowStockBadgeCount,
        refreshAuth,
        setPageMeta,
        flashSuccess,
        flashError,
        flashValidationErrors,
        showSuccess,
        showError,
        clearFlash,
        requestDelete,
      }}
    >
      {/* Clean Light Professional Shell */}
      <div className="admin-form-scope min-h-screen font-sans antialiased text-neutral-900 bg-[#F8FAFC] flex">
        {/* Mobile sidebar backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-neutral-950/35 backdrop-blur-xs lg:hidden"
          />
        )}

        {/* Clean White Sidebar */}
        <aside
          className={`${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } fixed inset-y-0 left-0 z-50 w-64 bg-white text-neutral-700 flex flex-col border-r border-neutral-200 transition-transform duration-200 ease-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0`}
        >
          {/* Brand Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-neutral-200 shrink-0">
            <Link
              href="/dashboard"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-2.5 min-w-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo.png"
                alt="Logo Sate Ayam Ponorogo Mas Yudi"
                className="h-8 w-auto max-w-[40px] object-contain shrink-0 rounded-md border border-neutral-200 bg-neutral-50 p-0.5"
              />
              <div className="leading-tight truncate">
                <div className="text-sm font-semibold text-neutral-950 tracking-tight truncate">
                  Mas Yudi Ops
                </div>
                <div className="text-[11px] text-neutral-500 truncate">
                  Admin &amp; Operasional
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-md text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100"
              aria-label="Tutup menu navigasi"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto" aria-label="Navigasi utama">
            {navGroups.map((group) => (
              <div key={group.groupLabel}>
                <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  {group.groupLabel}
                </div>
                <ul className="space-y-0.5">
                  {group.links.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        aria-current={item.active ? "page" : undefined}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                          item.active
                            ? "bg-neutral-900 text-white shadow-2xs"
                            : "text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <svg
                            className={`w-4 h-4 shrink-0 ${
                              item.active ? "text-white" : "text-neutral-400"
                            }`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.75}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                          </svg>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== null && (
                          <span
                            className={`ml-2 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-semibold rounded-full tabular-nums ${
                              item.active
                                ? "bg-red-500 text-white"
                                : "bg-red-50 text-red-700 border border-red-200"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          {/* Footer Quick Links + User Profile */}
          <div className="p-3 border-t border-neutral-200 space-y-2.5 shrink-0 bg-neutral-50/70">
            <div className="grid grid-cols-1 gap-1.5">
              <Link
                href="/"
                target="_blank"
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-400 hover:text-neutral-950 text-xs font-medium transition-colors"
              >
                Lihat Website Publik
                <svg className="w-3.5 h-3.5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </Link>
              <Link
                href="/terminal"
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-medium transition-colors"
              >
                Buka Terminal POS
                <svg className="w-3.5 h-3.5 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </Link>
            </div>

            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white border border-neutral-200">
              <Link
                href="/profile"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2.5 min-w-0 hover:opacity-80"
              >
                <span className="w-8 h-8 rounded-full bg-neutral-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {initials}
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="text-xs font-semibold text-neutral-950 truncate">
                    {loading ? "Memuat..." : user?.name || "Admin Mas Yudi"}
                  </div>
                  <div className="text-[11px] text-neutral-500 truncate">
                    {user?.email || "admin@satemasyudi.com"}
                  </div>
                </div>
              </Link>
              <button
                type="button"
                onClick={logout}
                title="Keluar"
                aria-label="Keluar dari akun"
                className="p-1.5 rounded-md text-neutral-400 hover:text-red-700 hover:bg-red-50 transition-colors"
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
                    d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9"
                  />
                </svg>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Shell */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Clean Topbar */}
          <header className="h-16 bg-white/95 backdrop-blur-xs border-b border-neutral-200 sticky top-0 z-30 shrink-0">
            <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="lg:hidden p-2 -ml-2 rounded-lg text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100"
                  aria-label="Buka menu navigasi"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.75}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                    />
                  </svg>
                </button>
                <div className="min-w-0">
                  <h1 className="text-base sm:text-lg font-semibold text-neutral-950 tracking-tight truncate">
                    {pageMeta.title}
                  </h1>
                  {pageMeta.subtitle && (
                    <p className="text-xs text-neutral-500 truncate hidden sm:block">
                      {pageMeta.subtitle}
                    </p>
                  )}
                </div>
              </div>

              {pageMeta.actions && (
                <div className="flex items-center gap-2 shrink-0">{pageMeta.actions}</div>
              )}
            </div>
          </header>

          {/* Page Body */}
          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6">
            {/* Flash Notifications */}
            {flashSuccess && (
              <div
                role="status"
                className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm"
              >
                <svg
                  className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>{flashSuccess}</span>
              </div>
            )}

            {flashError && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
              >
                <svg
                  className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                  />
                </svg>
                <span>{flashError}</span>
              </div>
            )}

            {flashValidationErrors.length > 0 && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
              >
                <div className="font-semibold mb-1">Terdapat kesalahan pada input:</div>
                <ul className="list-disc list-inside space-y-0.5 text-red-700">
                  {flashValidationErrors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {children}
          </main>
        </div>

        {/* Reusable Native Confirmation Modal Dialog */}
        <Modal
          open={Boolean(deleteDialog)}
          onClose={() => !deleting && setDeleteDialog(null)}
          labelledBy="confirm-delete-title"
          maxWidthClass="max-w-md"
        >
          <div className="p-6">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-full bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.75}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                  />
                </svg>
              </div>
              <div className="space-y-1">
                <h2 id="confirm-delete-title" className="text-base font-semibold text-neutral-950">
                  Konfirmasi Penghapusan
                </h2>
                <p className="text-sm text-neutral-600">
                  {deleteDialog?.message || "Tindakan ini akan menghapus data secara permanen."}
                </p>
              </div>
            </div>
          </div>
          <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 flex items-center justify-end gap-2.5 rounded-b-xl">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteDialog(null)}
              className="px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 text-sm font-medium transition-colors"
            >
              Batal
            </button>
            <form onSubmit={handleConfirmDelete}>
              <button
                type="submit"
                disabled={deleting}
                className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
              >
                {deleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </form>
          </div>
        </Modal>
      </div>
    </AdminShellContext.Provider>
  );
}
