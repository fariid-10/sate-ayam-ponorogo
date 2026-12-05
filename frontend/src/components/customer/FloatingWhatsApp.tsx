"use client";

import { useEffect, useRef, useState } from "react";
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

  const mainWaUrl = buildWhatsAppUrl(
    content.whatsappNo,
    content.whatsappDefaultMessage
  );
  const locations =
    content.locationsSection?.locations ||
    DEFAULT_CMS_DATA.locationsSection.locations;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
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
  }, [isOpen]);

  return (
    <aside
      ref={containerRef}
      aria-label="Aksi Cepat & Lokasi"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end"
    >
      {isOpen && (
        <div
          id="floating-wa-panel"
          role="dialog"
          aria-label={`Pemesanan & Lokasi ${content.storeName}`}
          className="relative mb-3 w-[calc(100vw-32px)] sm:w-[390px] max-w-[390px] overflow-hidden rounded-[1.75rem] border border-[#E4CAA7] bg-[#FFF9EE] shadow-2xl shadow-[#170B04]/30"
        >
          <div
            aria-hidden="true"
            className="paper-grain pointer-events-none absolute inset-0 opacity-25"
          />

          {/* Panel Header */}
          <div className="relative flex items-center justify-between gap-3 border-b border-amber-400/20 bg-gradient-to-br from-[#170B04] via-[#1C0D05] to-[#261308] p-4 sm:p-5 text-amber-50">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-11 w-11 shrink-0 rounded-2xl border border-[#E8D2B0]/70 bg-[#FFF9EE] p-1.5 flex items-center justify-center shadow-md">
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
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-amber-200/80">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span>Aktif melayani pesanan</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Tutup Menu Cepat"
              className="shrink-0 rounded-xl border border-white/10 p-1.5 text-amber-200/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
              </svg>
            </button>
          </div>

          <div className="relative max-h-[65svh] sm:max-h-[72vh] space-y-4 overflow-y-auto p-4 sm:p-5">
            {/* 1. CHAT WHATSAPP UTAMA */}
            <div className="rounded-2xl border border-[#EAD3B4] bg-[#FFFCF7] p-4 shadow-xs transition-colors hover:border-[#A8451A]/50">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EAD3B4] bg-[#FFF9EE] text-emerald-700">
                    <svg className="h-4 w-4 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-display text-sm font-bold text-[#1C0D05]">
                      Pesan Cepat via WhatsApp
                    </h4>
                    <p className="text-[11px] font-medium tabular-nums text-[#7A5133]">
                      {content.whatsappDisplay}
                    </p>
                  </div>
                </div>
              </div>
              <a
                href={mainWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1C0D05] px-3.5 py-2.5 text-xs font-bold text-[#FFF3DC] shadow-sm transition-colors hover:bg-[#8B3E13] active:scale-[0.99]"
              >
                <svg className="h-3.5 w-3.5 fill-emerald-400 shrink-0" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                </svg>
                <span>Buka Chat WhatsApp</span>
                <span aria-hidden="true">&rarr;</span>
              </a>
            </div>

            {/* 2. TITIK LOKASI DINAMIS */}
            <div className="space-y-3 border-t border-[#E6D2B7] pt-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8B3E13]">
                  Titik Lokasi &amp; Rute
                </span>
                <span className="text-[10px] font-semibold tabular-nums text-[#8A6A50]">
                  {locations.length} Lokasi
                </span>
              </div>

              {locations.map((loc) => (
                <div
                  key={loc.id}
                  className="rounded-2xl border border-[#EAD3B4] bg-[#FFFCF7] p-3.5 shadow-xs transition-colors hover:border-[#A8451A]/45"
                >
                  <div className="mb-2.5 flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#EAD3B4] bg-[#FFF9EE] text-[#A8451A]">
                      <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <h5 className="font-display text-xs font-bold text-[#1C0D05]">
                          {loc.title}
                        </h5>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[9px] font-bold tabular-nums ${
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
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={loc.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1C0D05] px-2.5 py-2 text-[11px] font-bold text-[#FFF3DC] transition-colors hover:bg-[#A8451A]"
                    >
                      <svg className="h-3 w-3 fill-current shrink-0" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
                      </svg>
                      <span>Petunjuk Arah</span>
                    </a>
                    <a
                      href={buildWhatsAppUrl(content.whatsappNo, loc.waText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E3C9A6] bg-[#FFF9EE] px-2.5 py-2 text-[11px] font-bold text-[#8B3E13] transition-colors hover:bg-white"
                    >
                      <svg className="h-3 w-3 fill-emerald-600 shrink-0" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                      </svg>
                      <span>Chat WA</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={
          isOpen
            ? "Tutup menu cepat pemesanan dan lokasi"
            : "Buka menu cepat pemesanan dan lokasi Maps"
        }
        aria-expanded={isOpen}
        aria-controls="floating-wa-panel"
        aria-haspopup="dialog"
        className={`relative group flex h-12 w-12 sm:h-14 sm:w-14 cursor-pointer items-center justify-center rounded-full border-2 shadow-xl transition-transform duration-200 hover:scale-105 active:scale-95 ${
          isOpen
            ? "border-[#E4C9A4] bg-[#1C0D05] text-[#FFF3DC] shadow-[#170B04]/40"
            : "border-[#E4C9A4]/90 bg-gradient-to-tr from-[#15803D] to-[#22C55E] text-white shadow-[#170B04]/35 ring-4 ring-emerald-500/20"
        }`}
      >
        {isOpen ? (
          <svg className="h-4.5 w-4.5 sm:h-5 sm:w-5 fill-current transition-transform duration-200" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2.146 2.854a.5.5 0 1 1 .708-.708L8 7.293l5.146-5.147a.5.5 0 0 1 .708.708L8.707 8l5.147 5.146a.5.5 0 0 1-.708.708L8 8.707l-5.146 5.147a.5.5 0 0 1-.708-.708L7.293 8z" />
          </svg>
        ) : (
          <svg className="h-5 w-5 sm:h-6 sm:w-6 fill-current drop-shadow-sm transition-transform duration-300 group-hover:scale-110" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
          </svg>
        )}

        {!isOpen && (
          <span className="absolute -right-1 -top-1 flex h-4.5 w-4.5 sm:h-5 sm:w-5 items-center justify-center rounded-full border-2 border-[#FFF9EE] bg-[#F2C879] text-[10px] font-extrabold text-[#1C0D05] shadow tabular-nums">
            {locations.length}
          </span>
        )}
      </button>
    </aside>
  );
}
