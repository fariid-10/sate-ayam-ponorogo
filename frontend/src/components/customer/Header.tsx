"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { DEFAULT_CMS_DATA, buildWhatsAppUrl } from "@/lib/cmsDefaults";
import type { LandingCmsContent } from "@/types/tenant";

interface HeaderProps {
  content?: LandingCmsContent;
  hasArticles?: boolean;
}

export default function Header({
  content = DEFAULT_CMS_DATA,
  hasArticles = false,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const waUrl = buildWhatsAppUrl(
    content.whatsappNo,
    content.whatsappDefaultMessage
  );

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY < 32) {
        setIsScrolled(false);
        return;
      }

      const heroElement = document.getElementById("hero");
      if (heroElement) {
        const rect = heroElement.getBoundingClientRect();
        setIsScrolled(rect.bottom <= 140 || window.scrollY > 140);
      } else {
        setIsScrolled(window.scrollY > 120);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { label: "Beranda", href: "/#hero" },
    { label: "Tentang Kami", href: "/#about" },
    { label: "Menu", href: "/#menu" },
    ...(hasArticles ? [{ label: "Artikel", href: "/#artikel" }] : []),
    { label: "Lokasi", href: "/#lokasi" },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isScrolled
          ? "pt-3 sm:pt-4 px-3 sm:px-6"
          : "bg-gradient-to-b from-[#1C0D05]/85 via-[#1C0D05]/40 to-transparent py-4 sm:py-5 px-4 sm:px-6 md:px-10"
      }`}
    >
      <div
        className={`mx-auto flex items-center justify-between gap-4 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled
            ? "max-w-5xl rounded-full bg-[#1C0D05]/92 backdrop-blur-xl border border-amber-300/20 shadow-[0_14px_40px_-10px_rgba(28,13,5,0.65)] px-4 sm:px-7 py-2.5"
            : "max-w-6xl"
        }`}
      >
        {/* LOGO */}
        <Link
          href="/"
          className="flex items-center group transition-transform duration-200 hover:scale-[1.03] shrink-0"
        >
          <Image
            src={content.logoUrl || "/logo.png"}
            alt={content.storeName}
            width={160}
            height={50}
            className={`object-contain w-auto drop-shadow-md transition-all duration-300 ${
              isScrolled ? "h-8 sm:h-9" : "h-10 sm:h-12"
            }`}
            priority
          />
        </Link>

        {/* NAVIGASI UTAMA DESKTOP */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-6 lg:gap-8 text-[13px] lg:text-[14px] font-medium tracking-wide text-amber-50/90"
        >
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="relative py-1 transition-colors hover:text-amber-300 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 after:bg-amber-400 after:rounded-full after:transition-all after:duration-300 hover:after:w-full"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* TOMBOL PESAN SEKARANG DESKTOP */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 rounded-full bg-[#FFF8E7] hover:bg-white text-[#3D1E0B] font-bold shadow-md shadow-black/20 border border-amber-200/70 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
              isScrolled ? "px-4 py-2 text-xs" : "px-5 py-2.5 text-xs lg:text-sm"
            }`}
          >
            <span>Pesan Sekarang</span>
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 16 16">
              <path
                fillRule="evenodd"
                d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"
              />
            </svg>
          </a>
        </div>

        {/* HAMBURGER MOBILE */}
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          type="button"
          aria-label="Toggle Menu"
          aria-expanded={isMenuOpen}
          className="inline-flex items-center justify-center p-2 rounded-full bg-white/10 border border-white/15 text-amber-100 hover:bg-white/20 focus:outline-none md:hidden transition-colors"
        >
          {isMenuOpen ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          )}
        </button>
      </div>

      {/* DROPDOWN MOBILE */}
      {isMenuOpen && (
        <div
          className={`md:hidden mx-auto bg-[#1C0D05]/96 backdrop-blur-xl border border-amber-500/20 px-5 pt-4 pb-5 shadow-2xl transition-all ${
            isScrolled ? "max-w-5xl mt-2.5 rounded-2xl" : "mt-3 rounded-2xl"
          }`}
        >
          <ul className="flex flex-col gap-1.5 font-medium text-amber-50 text-sm">
            {navLinks.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className="block py-2.5 px-3.5 rounded-xl hover:bg-white/10 transition-colors"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="pt-2">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsMenuOpen(false)}
                className="block text-center rounded-full bg-[#FFF8E7] py-3 text-sm font-bold text-[#3D1E0B] shadow-md hover:bg-[#F5E6C8]"
              >
                Pesan Sekarang via WhatsApp
              </a>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
