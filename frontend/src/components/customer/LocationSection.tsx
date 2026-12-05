"use client";

import { useState } from "react";
import {
  DEFAULT_CMS_DATA,
  buildGoogleMapsEmbedUrl,
  buildWhatsAppUrl,
} from "@/lib/cmsDefaults";
import ScrollReveal from "@/components/customer/ScrollReveal";
import SectionHeading from "@/components/customer/SectionHeading";
import type {
  LocationItemContent,
  LocationsSectionContent,
} from "@/types/tenant";

interface LocationSectionProps {
  section?: LocationsSectionContent;
  whatsappNo?: string;
  reservationMessage?: string;
  sectionIndex?: string;
}

interface MapPanelProps {
  loc: LocationItemContent;
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

function MapPanel({ loc, scale, onZoomIn, onZoomOut, onReset }: MapPanelProps) {
  const [touchUnlocked, setTouchUnlocked] = useState(false);

  return (
    <div className="group/map relative h-full min-h-[340px] w-full overflow-hidden bg-[#2A1508] [contain:layout_paint_style] sm:min-h-[360px] lg:min-h-[450px]">
      {/* Top-only negative offset crops Google Maps' top-left place info card while keeping bottom-left layer switcher intact */}
      <div className="absolute inset-x-0 -top-[164px] bottom-0 lg:-top-[184px] lg:bottom-0">
        <iframe
          title={`Google Maps ${loc.title}`}
          src={loc.mapsEmbedUrl || buildGoogleMapsEmbedUrl(loc.address)}
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "center calc(50% + 92px)",
          }}
          className={`h-full w-full border-0 transition-transform duration-300 ease-out ${
            touchUnlocked ? "pointer-events-auto" : "pointer-events-none lg:pointer-events-auto"
          }`}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      {/* Prevent Google Maps iframe from trapping vertical thumb scrolling on mobile & tablet */}
      {!touchUnlocked ? (
        <button
          type="button"
          onClick={() => setTouchUnlocked(true)}
          aria-label={`Aktifkan geser peta ${loc.title}`}
          className="absolute inset-0 z-10 flex cursor-pointer items-end justify-end p-3 pb-7 lg:hidden"
        >
          <span className="rounded-full border border-[#E4C9A4] bg-[#FFF9EE]/95 px-3 py-1.5 text-[10px] font-bold text-[#8B3E13] shadow-lg">
            Ketuk untuk geser peta
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setTouchUnlocked(false)}
          aria-label={`Kunci scroll halaman pada peta ${loc.title}`}
          className="absolute bottom-7 right-3 z-20 cursor-pointer rounded-full border border-[#E4C9A4] bg-[#1C0D05]/92 px-3 py-1.5 text-[10px] font-bold text-[#FFF3DC] shadow-lg lg:hidden"
        >
          Kunci scroll
        </button>
      )}

      {/* Top-Right Controls Toolbar */}
      <div className="absolute right-2.5 top-2.5 z-20 flex flex-wrap items-center justify-end gap-1.5 sm:right-3 sm:top-3 sm:gap-2">
        <div className="flex items-center gap-1 rounded-xl border border-[#E4C9A4] bg-[#FFF9EE]/96 p-1 shadow-lg">
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onZoomIn();
            }}
            disabled={scale >= 2.25}
            title="Perbesar peta"
            aria-label="Perbesar peta"
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors touch-manipulation sm:h-8 sm:w-8 ${
              scale >= 2.25
                ? "cursor-not-allowed text-stone-300"
                : "text-[#8B3E13] hover:bg-[#8B3E13] hover:text-white active:scale-90"
            }`}
          >
            <svg
              className="h-4 w-4 fill-current"
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M6.5 12a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11M13 6.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0"
              />
              <path d="M10.344 11.742q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM6.5 4a.5.5 0 0 1 .5.5v1.5H8.5a.5.5 0 0 1 0 1H7v1.5a.5.5 0 0 1-1 0V7H4.5a.5.5 0 0 1 0-1H6V4.5A.5.5 0 0 1 6.5 4" />
            </svg>
          </button>

          <span className="h-4 w-px bg-[#EAD3B4]" />

          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onZoomOut();
            }}
            disabled={scale <= 1}
            title="Perkecil peta"
            aria-label="Perkecil peta"
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors touch-manipulation sm:h-8 sm:w-8 ${
              scale <= 1
                ? "cursor-not-allowed text-stone-300"
                : "text-[#8B3E13] hover:bg-[#8B3E13] hover:text-white active:scale-90"
            }`}
          >
            <svg
              className="h-4 w-4 fill-current"
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M6.5 12a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11M13 6.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0"
              />
              <path d="M10.344 11.742q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM4.5 6.5A.5.5 0 0 1 5 6h3a.5.5 0 0 1 0 1H5a.5.5 0 0 1-.5-.5" />
            </svg>
          </button>

          {scale > 1 && (
            <>
              <span className="h-4 w-px bg-[#EAD3B4]" />
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onReset();
                }}
                title="Klik untuk reset zoom"
                aria-label="Reset zoom peta"
                className="h-7 cursor-pointer rounded-lg px-1.5 text-[10px] font-bold text-[#8B3E13] transition-colors hover:bg-[#8B3E13] hover:text-white touch-manipulation sm:h-8"
              >
                {Math.round(scale * 100)}%
              </button>
            </>
          )}
        </div>

        <a
          href={loc.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#E4C9A4] bg-[#FFF9EE]/96 px-2.5 py-1.5 text-[10px] font-bold text-[#8B3E13] shadow-lg transition-[transform,background-color,color] duration-200 hover:scale-105 hover:bg-[#8B3E13] hover:text-white active:scale-95 sm:px-3 sm:py-2 sm:text-[11px]"
        >
          <svg
            className="h-3 w-3 fill-current"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M8.636 3.5a.5.5 0 0 0-.5-.5H1.5A1.5 1.5 0 0 0 0 4.5v10A1.5 1.5 0 0 0 1.5 16h10a1.5 1.5 0 0 0 1.5-1.5V7.864a.5.5 0 0 0-1 0V14.5a.5.5 0 0 1-.5.5h-10a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h6.636a.5.5 0 0 0 .5-.5"
            />
            <path
              fillRule="evenodd"
              d="M16 .5a.5.5 0 0 0-.5-.5h-5a.5.5 0 0 0 0 1h3.793L6.146 9.146a.5.5 0 1 0 .708.708L15 1.707V5.5a.5.5 0 0 0 1 0z"
            />
          </svg>
          <span>Buka Google Maps</span>
        </a>
      </div>
    </div>
  );
}

export default function LocationSection({
  section = DEFAULT_CMS_DATA.locationsSection,
  whatsappNo = DEFAULT_CMS_DATA.whatsappNo,
  reservationMessage = DEFAULT_CMS_DATA.whatsappReservationMessage,
  sectionIndex = "05",
}: LocationSectionProps) {
  const [zoomScales, setZoomScales] = useState<Record<string, number>>({});
  const primaryLoc =
    section.locations.find((loc) => loc.isPrimary) ?? section.locations[0];

  const getScale = (id: string) => zoomScales[id] ?? 1;

  const handleZoomIn = (id: string) => {
    setZoomScales((prev) => ({
      ...prev,
      [id]: Math.min(Number(((prev[id] ?? 1) + 0.25).toFixed(2)), 2.25),
    }));
  };

  const handleZoomOut = (id: string) => {
    setZoomScales((prev) => ({
      ...prev,
      [id]: Math.max(Number(((prev[id] ?? 1) - 0.25).toFixed(2)), 1),
    }));
  };

  const handleResetZoom = (id: string) => {
    setZoomScales((prev) => ({
      ...prev,
      [id]: 1,
    }));
  };

  return (
    <section
      id="lokasi"
      className="relative overflow-hidden border-t border-[#F0DFC8] bg-[#FFFBF5] py-14 sm:py-20 lg:py-24"
    >
      <div
        aria-hidden="true"
        className="paper-grain pointer-events-none absolute inset-0 opacity-[0.25]"
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <ScrollReveal>
            <SectionHeading
              align="left"
              index={sectionIndex}
              badge={section.badge}
              heading={section.heading}
              subheading={section.subheading}
            />
          </ScrollReveal>

          <ScrollReveal delayMs={100} className="shrink-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E3C9A6] bg-[#FFF9EE] px-4 py-2 text-[11px] font-bold text-[#8B3E13]">
              <svg
                className="h-3.5 w-3.5 fill-current"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
              </svg>
              <span>{section.locations.length} Titik Operasional</span>
            </span>
          </ScrollReveal>
        </div>

        {/* LOCATION CARDS */}
        <div className="mt-12 space-y-7">
          {section.locations.map((loc, idx) => {
            const currentScale = getScale(loc.id);
            const isReversed = idx % 2 === 1;

            return (
              <ScrollReveal key={loc.id} delayMs={idx * 90}>
                <div
                  className={`overflow-hidden rounded-[2rem] border bg-[#FFFCF7] shadow-lg transition-shadow duration-300 hover:shadow-xl ${
                    loc.isPrimary ? "border-[#D9A45B]/50" : "border-[#E8D3B6]"
                  }`}
                >
                  <div className="grid lg:grid-cols-12">
                    <div
                      className={`flex flex-col justify-between p-5 sm:p-9 lg:col-span-5 ${
                        isReversed ? "lg:order-2" : ""
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <span
                            className={`rounded-full border px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] ${
                              loc.isPrimary
                                ? "border-[#8B3E13] bg-[#8B3E13] text-white"
                                : "border-[#E3C9A6] bg-[#FFF9EE] text-[#8B3E13]"
                            }`}
                          >
                            {loc.badge}
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD3B4] bg-white px-3 py-1 text-[10px] font-bold tabular-nums text-[#8B3E13]">
                            <svg
                              className="h-3 w-3 fill-current"
                              viewBox="0 0 16 16"
                              aria-hidden="true"
                            >
                              <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71z" />
                            </svg>
                            {loc.time}
                          </span>
                        </div>

                        <h3 className="mt-5 font-display text-2xl font-bold leading-snug text-[#1C0D05] text-balance sm:text-[1.65rem]">
                          {loc.title}
                        </h3>
                        <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#B85B14]">
                          {loc.subtitle}
                        </p>

                        <div className="mt-5 flex items-start gap-2.5 text-sm leading-relaxed text-[#5C4232]">
                          <svg
                            className="mt-0.5 h-4 w-4 shrink-0 fill-[#A8451A]"
                            viewBox="0 0 16 16"
                            aria-hidden="true"
                          >
                            <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
                          </svg>
                          <span>{loc.address}</span>
                        </div>

                        {loc.note && (
                          <div className="mt-4 rounded-2xl border border-[#EAD3B4] bg-[#FFF9EE] p-3.5 text-xs leading-relaxed text-[#5C4232]">
                            <strong className="font-bold text-[#8B3E13]">
                              Catatan:
                            </strong>{" "}
                            {loc.note}
                          </div>
                        )}
                      </div>

                      <div className="mt-5 sm:mt-7 grid gap-2.5 sm:grid-cols-2">
                        <a
                          href={loc.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1C0D05] px-4 py-3 text-xs font-bold text-[#FFF3DC] shadow-md transition-colors hover:bg-[#A8451A] active:scale-95"
                        >
                          <svg
                            className="h-4 w-4 shrink-0 fill-current"
                            viewBox="0 0 16 16"
                            aria-hidden="true"
                          >
                            <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
                          </svg>
                          <span>Petunjuk Arah</span>
                        </a>

                        <a
                          href={buildWhatsAppUrl(whatsappNo, loc.waText)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E3C9A6] bg-[#FFF9EE] px-4 py-3 text-xs font-bold text-[#8B3E13] transition-colors hover:bg-white active:scale-95"
                        >
                          <svg
                            className="h-4 w-4 shrink-0 fill-emerald-600"
                            viewBox="0 0 16 16"
                            aria-hidden="true"
                          >
                            <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                          </svg>
                          <span>Chat WhatsApp</span>
                        </a>
                      </div>
                    </div>

                    <div
                      className={`relative border-t border-[#F0DFC8] lg:col-span-7 lg:border-t-0 ${
                        isReversed ? "lg:order-1 lg:border-r" : "lg:border-l"
                      }`}
                    >
                      <MapPanel
                        loc={loc}
                        scale={currentScale}
                        onZoomIn={() => handleZoomIn(loc.id)}
                        onZoomOut={() => handleZoomOut(loc.id)}
                        onReset={() => handleResetZoom(loc.id)}
                      />
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* RESERVATION CALLOUT */}
        <ScrollReveal className="mt-10">
          <div className="relative overflow-hidden rounded-[2rem] border border-[#D9A45B]/25 bg-gradient-to-br from-[#281307] via-[#1B0C04] to-[#120702] text-amber-50 shadow-2xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#D9A45B]/60 to-transparent"
            />
            <div
              aria-hidden="true"
              className="paper-grain pointer-events-none absolute inset-0 opacity-15"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_18%,rgba(217,164,91,0.16),transparent_50%),radial-gradient(circle_at_10%_100%,rgba(168,69,26,0.20),transparent_48%)]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-6 right-8 hidden select-none font-display text-[6.5rem] font-bold uppercase leading-none tracking-tighter text-[#D9A45B]/[0.045] lg:block"
            >
              RESERVASI
            </span>

            <div className="relative grid items-center gap-5 p-5 sm:gap-7 sm:p-9 lg:grid-cols-12 lg:gap-10 lg:p-11">
              {/* Left Editorial Copy */}
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-px w-8 bg-[#D9A45B]/75"
                  />
                  <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#F2C879]">
                    {section.reservationBadge || "Reservasi & Rombongan"}
                  </span>
                </div>

                <h4 className="mt-4 font-display text-2xl font-bold leading-[1.18] tracking-[-0.02em] text-[#FFF9F0] text-balance sm:text-[1.95rem]">
                  {section.reservationTitle}
                </h4>

                <p className="mt-3 max-w-xl text-xs leading-relaxed text-amber-100/72 sm:text-sm">
                  {section.reservationDesc}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-amber-300/12 pt-5 text-[11px] font-medium text-amber-100/80">
                  {primaryLoc?.time && (
                    <span className="inline-flex items-center gap-2">
                      <svg
                        className="h-3.5 w-3.5 shrink-0 fill-current text-[#D9A45B]"
                        viewBox="0 0 16 16"
                        aria-hidden="true"
                      >
                        <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71z" />
                      </svg>
                      <span>{primaryLoc.time}</span>
                    </span>
                  )}
                  {primaryLoc?.title && (
                    <span className="inline-flex items-center gap-2">
                      <svg
                        className="h-3.5 w-3.5 shrink-0 fill-current text-[#D9A45B]"
                        viewBox="0 0 16 16"
                        aria-hidden="true"
                      >
                        <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
                      </svg>
                      <span>{primaryLoc.title}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-amber-200/70">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#D9A45B]"
                    />
                    Meja &amp; Porsi Disiapkan Awal
                  </span>
                </div>
              </div>

              {/* Right Dedicated Action Panel */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-[#D9A45B]/20 bg-[#120702]/65 p-4 sm:p-6">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200/80">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-emerald-400"
                    />
                    <span>Konfirmasi Cepat via WhatsApp</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-amber-100/65">
                    Infokan perkiraan jumlah orang &amp; jam tiba agar sate
                    dibakar hangat tepat waktu.
                  </p>
                  <a
                    href={buildWhatsAppUrl(whatsappNo, reservationMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group mt-4 inline-flex w-full items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-[#FFF7E8] to-[#F6E1BC] px-5 py-3.5 text-xs font-bold text-[#1C0D05] shadow-lg shadow-black/30 transition-[transform,filter] duration-200 hover:-translate-y-0.5 hover:brightness-105 active:scale-[0.98] sm:text-sm"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <svg
                        className="h-4 w-4 shrink-0 fill-emerald-700"
                        viewBox="0 0 16 16"
                        aria-hidden="true"
                      >
                        <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                      </svg>
                      <span>{section.reservationCtaLabel}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1C0D05] text-[#FFF3DC] transition-transform duration-200 group-hover:translate-x-0.5"
                    >
                      &rarr;
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
