"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { DEFAULT_CMS_DATA, buildWhatsAppUrl } from "@/lib/cmsDefaults";
import type { LandingCmsContent } from "@/types/tenant";

interface FloatingWhatsAppProps {
  content?: LandingCmsContent;
}

export default function FloatingWhatsApp({
  content = DEFAULT_CMS_DATA,
}: FloatingWhatsAppProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLElement | null>(null);
  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const mainWaUrl = buildWhatsAppUrl(
    content.whatsappNo,
    content.whatsappDefaultMessage
  );
  const locations =
    content.locationsSection?.locations ||
    DEFAULT_CMS_DATA.locationsSection.locations;

  const closePanel = useCallback(() => {
    setIsOpen(false);
    requestAnimationFrame(() => {
      toggleBtnRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const focusRaf = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePanel();
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        closePanel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    return () => {
      cancelAnimationFrame(focusRaf);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [isOpen, closePanel]);

  return (
    <aside
      ref={containerRef}
      aria-label="Aksi Cepat & Lokasi"
      className="fixed bottom-4 right-4 z-[70] flex flex-col items-end sm:bottom-6 sm:right-6"
    >
      {isOpen && (
        <div
          id="floating-wa-panel"
          role="dialog"
          aria-label={`Pemesanan & Lokasi ${content.storeName}`}
          className="animate-panel-enter relative mb-3 w-[calc(100vw-32px)] max-w-[388px] overflow-hidden rounded-[1.5rem] border border-[#D8BC95] bg-[#FFF9EE] shadow-2xl shadow-[#170B04]/30 sm:w-[388px]"
        >
          {/* Panel Header */}
          <div className="focus-ring-dark relative flex items-center justify-between gap-3 border-b border-[#D9A45B]/25 bg-[#170B04] p-4 text-[#FFF9F0]">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E8D2B0]/70 bg-[#FFF9EE] p-1.5">
                <Image
                  src={content.logoUrl || "/logo.png"}
                  alt={`Logo ${content.storeName}`}
                  width={40}
                  height={40}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <h3 className="truncate font-display text-sm font-bold leading-tight text-[#FFF9F0]">
                  {content.storeName}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#E6CFB0]">
                  Pemesanan &amp; info lokasi
                </p>
              </div>
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={closePanel}
              aria-label="Tutup Menu Cepat"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 text-[#FDEBD0] transition-colors hover:bg-white/10 hover:text-white"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
              </svg>
            </button>
          </div>

          <div className="relative max-h-[64svh] space-y-4 overflow-y-auto p-4 sm:max-h-[70vh]">
            {/* 1. CHAT WHATSAPP UTAMA */}
            <div className="rounded-xl border border-[#EAD3B4] bg-[#FFFCF7] p-4">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#EAD3B4] bg-[#FFF9EE] text-[#15803D]">
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h4 className="font-display text-sm font-bold text-[#1C0D05]">
                    Pesan Cepat via WhatsApp
                  </h4>
                  <p className="text-[11px] font-medium tabular-nums text-[#6B4A33]">
                    {content.whatsappDisplay}
                  </p>
                </div>
              </div>
              <a
                href={mainWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#1C0D05] px-4 text-xs font-bold text-[#FFF9F0] transition-colors hover:bg-[#8B3E13]"
              >
                Buka Chat WhatsApp
              </a>
            </div>

            {/* 2. TITIK LOKASI DINAMIS */}
            <div className="space-y-2.5 border-t border-[#E6D2B7] pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8B3E13]">
                  Titik Lokasi &amp; Rute
                </span>
                <span className="text-[11px] font-semibold tabular-nums text-[#6B4A33]">
                  {locations.length} Lokasi
                </span>
              </div>

              {locations.map((loc) => (
                <div
                  key={loc.id}
                  className="rounded-xl border border-[#EAD3B4] bg-[#FFFCF7] p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <h5 className="font-display text-xs font-bold text-[#1C0D05]">
                      {loc.title}
                    </h5>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                        loc.isPrimary
                          ? "bg-[#8B3E13] text-white"
                          : "border border-[#EAD3B4] bg-[#FFF9EE] text-[#8B3E13]"
                      }`}
                    >
                      {loc.time}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#5C4232]">
                    {loc.address}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <a
                      href={loc.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#1C0D05] px-2.5 text-[11px] font-bold text-[#FFF9F0] transition-colors hover:bg-[#8B3E13]"
                    >
                      Petunjuk Arah
                    </a>
                    <a
                      href={buildWhatsAppUrl(content.whatsappNo, loc.waText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#D8BC95] bg-[#FFF9EE] px-2.5 text-[11px] font-bold text-[#8B3E13] transition-colors hover:bg-white"
                    >
                      Chat WA
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        ref={toggleBtnRef}
        type="button"
        onClick={() => (isOpen ? closePanel() : setIsOpen(true))}
        aria-label={
          isOpen
            ? "Tutup menu cepat pemesanan dan lokasi"
            : "Buka menu cepat pemesanan dan lokasi Maps"
        }
        aria-expanded={isOpen}
        aria-controls="floating-wa-panel"
        aria-haspopup="dialog"
        className={`relative flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-xl transition-transform duration-200 hover:scale-105 active:scale-95 sm:h-14 sm:w-14 ${
          isOpen
            ? "border-[#E4C9A4] bg-[#1C0D05] text-[#FFF9F0]"
            : "border-[#FFF9EE] bg-[#15803D] text-white hover:bg-[#166534]"
        }`}
      >
        {isOpen ? (
          <svg className="h-5 w-5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
          </svg>
        ) : (
          <svg className="h-5 w-5 fill-current sm:h-6 sm:w-6" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
          </svg>
        )}

        {!isOpen && locations.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#FFF9EE] bg-[#F2C879] text-[10px] font-extrabold tabular-nums text-[#1C0D05] shadow">
            {locations.length}
          </span>
        )}
      </button>
    </aside>
  );
}
