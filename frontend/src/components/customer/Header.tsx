"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { DEFAULT_CMS_DATA, buildWhatsAppUrl } from "@/lib/cmsDefaults";
import type { LandingCmsContent } from "@/types/tenant";

interface HeaderProps {
  content?: LandingCmsContent;
  hasArticles?: boolean;
}

type SectionKey = "hero" | "about" | "menu" | "artikel" | "lokasi";

export default function Header({
  content = DEFAULT_CMS_DATA,
  hasArticles = false,
}: HeaderProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const [isScrolled, setIsScrolled] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionKey>("hero");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const mobileProgressBarRef = useRef<HTMLDivElement | null>(null);
  const scrolledRef = useRef(false);
  const showProgressRef = useRef(false);
  const showBackToTopRef = useRef(false);

  const waUrl = buildWhatsAppUrl(
    content.whatsappNo,
    content.whatsappDefaultMessage
  );
  const locations = content.locationsSection?.locations || [];
  const mobileHoursText =
    locations.length > 0
      ? locations.map((loc) => loc.time).filter(Boolean).join(" / ")
      : `${content.footerHoursMorningTime} / ${content.footerHoursEveningTime}`;

  useEffect(() => {
    document.documentElement.classList.add("customer-no-scrollbar");
    return () => {
      document.documentElement.classList.remove("customer-no-scrollbar");
    };
  }, []);

  // Single rAF-throttled scroll + resize listener (zero layout thrashing, GPU-driven bar)
  useEffect(() => {
    let rafId = 0;

    const updateScrollMetrics = () => {
      rafId = 0;
      const y = window.scrollY;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }
      if (mobileProgressBarRef.current) {
        mobileProgressBarRef.current.style.transform = `scaleX(${progress})`;
      }

      const nextScrolled = y > 96;
      if (nextScrolled !== scrolledRef.current) {
        scrolledRef.current = nextScrolled;
        setIsScrolled(nextScrolled);
      }

      const nextShowProgress = y > 24;
      if (nextShowProgress !== showProgressRef.current) {
        showProgressRef.current = nextShowProgress;
        setShowProgress(nextShowProgress);
      }

      const nextShowBackToTop = y > 360;
      if (nextShowBackToTop !== showBackToTopRef.current) {
        showBackToTopRef.current = nextShowBackToTop;
        setShowBackToTop(nextShowBackToTop);
      }

      if (!nextScrolled && pathname === "/") {
        setActiveSection("hero");
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(updateScrollMetrics);
    };

    rafId = requestAnimationFrame(updateScrollMetrics);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [pathname]);

  const scrollToTop = () => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  // IntersectionObserver scroll-spy (zero offsetTop / getBoundingClientRect calls on scroll)
  useEffect(() => {
    if (pathname !== "/" || typeof IntersectionObserver === "undefined") return;

    const sectionOrder: SectionKey[] = hasArticles
      ? ["hero", "about", "menu", "artikel", "lokasi"]
      : ["hero", "about", "menu", "lokasi"];

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY <= 96) {
          setActiveSection("hero");
          return;
        }
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id as SectionKey;
            if (sectionOrder.includes(id)) {
              setActiveSection(id);
            }
          }
        }
      },
      {
        rootMargin: "-22% 0px -60% 0px",
        threshold: 0,
      }
    );

    for (const id of sectionOrder) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [hasArticles, pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [isMenuOpen]);

  const useCapsule = isScrolled || !isHome;
  const effectiveActive: SectionKey | "" =
    pathname.startsWith("/artikel") && hasArticles
      ? "artikel"
      : isHome
        ? activeSection
        : "";

  const navLinks: Array<{ key: SectionKey; label: string; href: string }> = [
    { key: "hero", label: "Beranda", href: "/#hero" },
    { key: "about", label: "Tentang Kami", href: "/#about" },
    { key: "menu", label: "Menu", href: "/#menu" },
    ...(hasArticles
      ? [{ key: "artikel" as const, label: "Artikel", href: "/#artikel" }]
      : []),
    { key: "lokasi", label: "Lokasi", href: "/#lokasi" },
  ];

  return (
    <>
      {isMenuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsMenuOpen(false)}
          className="fixed inset-0 z-40 bg-[#120702]/65 md:hidden"
        />
      )}

      <header
        ref={headerRef}
        className={`fixed top-0 left-0 right-0 z-50 transition-[padding,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          useCapsule
            ? "pt-3 sm:pt-4 px-3 sm:px-6"
            : "bg-gradient-to-b from-[#170B04]/90 via-[#170B04]/45 to-transparent py-4 sm:py-5 px-4 sm:px-6 md:px-10"
        }`}
      >
      <div
        className={`relative mx-auto flex items-center justify-between gap-4 overflow-hidden transition-[max-width,padding,border-radius,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          useCapsule
            ? "max-w-5xl rounded-full bg-[#1C0D05]/96 border border-amber-300/20 shadow-[0_14px_40px_-10px_rgba(23,11,4,0.65)] px-4 sm:px-7 py-2.5"
            : "max-w-7xl"
        }`}
      >
        {/* LOGO */}
        <Link
          href="/"
          onClick={() => setIsMenuOpen(false)}
          className="flex items-center group transition-transform duration-200 hover:scale-[1.03] shrink-0"
        >
          <Image
            src={content.logoUrl || "/logo.png"}
            alt={content.storeName}
            width={160}
            height={50}
            className={`object-contain w-auto drop-shadow-md transition-[height] duration-300 ${
              useCapsule ? "h-8 sm:h-9" : "h-10 sm:h-12"
            }`}
            priority
          />
        </Link>

        {/* NAVIGASI UTAMA DESKTOP */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-4 lg:gap-8 text-[13px] lg:text-[14px] font-medium tracking-wide text-amber-50/90"
        >
          {navLinks.map((item) => {
            const isActive = effectiveActive === item.key;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`relative whitespace-nowrap py-2 lg:py-1 transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:bg-[#F2C879] after:rounded-full after:transition-[width] after:duration-300 ${
                  isActive
                    ? "text-[#F2C879] font-semibold after:w-full"
                    : "hover:text-amber-300 after:w-0 hover:after:w-full"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* TOMBOL PESAN SEKARANG DESKTOP */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex whitespace-nowrap items-center gap-2 rounded-full bg-[#FFF8E7] hover:bg-white text-[#2A1508] font-bold shadow-md shadow-black/20 border border-[#E8D2B0] transition-[transform,background-color,padding] duration-200 hover:-translate-y-0.5 active:scale-95 ${
              useCapsule ? "px-4 py-2 text-xs" : "px-5 py-2.5 text-xs lg:text-sm"
            }`}
          >
            <svg className="w-3.5 h-3.5 fill-emerald-600 shrink-0" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
            </svg>
            <span>Pesan Sekarang</span>
          </a>
        </div>

        {/* HAMBURGER MOBILE */}
        <button
          onClick={() => setIsMenuOpen((prev) => !prev)}
          type="button"
          aria-label={isMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 border border-amber-300/20 text-amber-100 hover:bg-white/20 focus:outline-none md:hidden transition-colors cursor-pointer"
        >
          {isMenuOpen ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          )}
        </button>
        {/* MOBILE/TABLET INTEGRATED CAPSULE PROGRESS INDICATOR */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-5 bottom-0 h-[2px] overflow-hidden rounded-full bg-[#D9A45B]/15 transition-opacity duration-300 lg:hidden ${
            showProgress && !isMenuOpen ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            ref={mobileProgressBarRef}
            style={{ transform: "scaleX(0)" }}
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#A8451A] via-[#D9A45B] to-[#FFF1C7] will-change-transform"
          />
        </div>
      </div>

      {/* DESKTOP ULTRA-THIN SCROLL PROGRESS INDICATOR DIRECTLY BELOW NAVBAR */}
      <div
        aria-hidden="true"
        className={`pointer-events-none mx-auto mt-1.5 hidden w-full transition-opacity duration-300 lg:block ${
          useCapsule ? "max-w-5xl px-8 sm:px-11" : "max-w-7xl px-1"
        } ${showProgress ? "opacity-100" : "opacity-0"}`}
      >
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#D9A45B]/15">
          <div
            ref={progressBarRef}
            style={{ transform: "scaleX(0)" }}
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#A8451A] via-[#D9A45B] to-[#FFF1C7] shadow-[0_0_8px_rgba(242,200,121,0.45)] will-change-transform"
          />
        </div>
      </div>

      {/* DROPDOWN MOBILE */}
      {isMenuOpen && (
        <div
          id="mobile-navigation"
          className={`md:hidden mx-auto max-h-[calc(100svh-5.5rem)] overflow-y-auto bg-[#1C0D05]/98 border border-amber-300/20 px-5 pt-4 pb-5 shadow-2xl ${
            useCapsule ? "max-w-5xl mt-2.5 rounded-[1.5rem]" : "mt-3 rounded-[1.5rem]"
          }`}
        >
          <ul className="flex flex-col gap-1 font-medium text-amber-50 text-sm">
            {navLinks.map((item) => {
              const isActive = effectiveActive === item.key;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setIsMenuOpen(false)}
                    className={`flex items-center justify-between py-2.5 px-3.5 rounded-xl transition-colors ${
                      isActive
                        ? "bg-amber-400/15 text-[#F2C879] font-semibold"
                        : "hover:bg-white/10 text-amber-50/90"
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F2C879]" aria-hidden="true" />
                    )}
                  </Link>
                </li>
              );
            })}
            <li className="pt-2.5">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsMenuOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#FFF8E7] py-3 text-sm font-bold text-[#2A1508] shadow-md hover:bg-white transition-colors"
              >
                <svg className="w-4 h-4 fill-emerald-600 shrink-0" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                </svg>
                <span>Pesan Sekarang via WhatsApp</span>
              </a>
            </li>
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-amber-400/15 pt-3 text-[11px] text-amber-200/70">
            <span className="tabular-nums font-medium">{content.whatsappDisplay}</span>
            <span className="tabular-nums">{mobileHoursText}</span>
          </div>
        </div>
      )}
      </header>

      {/* INSTANT BACK-TO-TOP BUTTON ALIGNED ABOVE FLOATING WHATSAPP */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Kembali ke atas"
        title="Kembali ke atas"
        tabIndex={showBackToTop ? 0 : -1}
        className={`group fixed bottom-[76px] right-5 sm:bottom-[92px] sm:right-[30px] z-40 flex h-10 w-10 sm:h-11 sm:w-11 cursor-pointer items-center justify-center rounded-full border border-[#D9A45B]/35 bg-[#1C0D05]/95 text-[#F2C879] shadow-xl shadow-black/35 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F2C879]/60 hover:bg-[#8B3E13] hover:text-white active:scale-95 ${
          showBackToTop
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <svg
          className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 19V5" />
          <path d="m5 12 7-7 7 7" />
        </svg>
      </button>
    </>
  );
}
