"use client";

import { useState } from "react";
import {
  DEFAULT_CMS_DATA,
  buildGoogleMapsEmbedUrl,
  buildWhatsAppUrl,
} from "@/lib/cmsDefaults";
import ParallaxLayer from "@/components/customer/ParallaxLayer";
import SpotlightCard from "@/components/customer/SpotlightCard";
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

function isSafeHttpUrl(raw?: string): string {
  if (!raw) return "#";
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : "#";
  } catch {
    return "#";
  }
}

/**
 * Full-bleed responsive Google Maps embed with zoom controls and mobile scroll lock.
 * Bottom-left corner stays unobstructed so Google Maps' native Satellite thumbnail toggle works.
 */
function MapPanel({ loc, scale, onZoomIn, onZoomOut, onReset }: MapPanelProps) {
  const [touchUnlocked, setTouchUnlocked] = useState(false);

  return (
    <div className="relative h-[300px] w-full overflow-hidden bg-[#F7EBDA] sm:h-[360px] lg:h-full lg:min-h-[440px]">
      <iframe
        key={loc.id}
        title={`Google Maps ${loc.title}`}
        src={loc.mapsEmbedUrl || buildGoogleMapsEmbedUrl(loc.address)}
        width="100%"
        height="100%"
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          border: 0,
          ...(scale > 1
            ? {
                transform: `scale(${scale})`,
                transformOrigin: "center center",
              }
            : {}),
        }}
        className={`absolute inset-0 block h-full w-full border-0 transition-transform duration-300 ease-out motion-reduce:transition-none ${
          touchUnlocked
            ? "pointer-events-auto"
            : "pointer-events-none lg:pointer-events-auto"
        }`}
        loading="eager"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
      />

      {!touchUnlocked ? (
        <button
          type="button"
          onClick={() => setTouchUnlocked(true)}
          aria-label={`Aktifkan geser peta ${loc.title}`}
          className="absolute inset-0 z-10 flex items-end justify-end p-3 lg:hidden"
        >
          <span className="inline-flex min-h-[44px] items-center rounded-xl border border-[#E4C9A4] bg-[#FFF9EE] px-4 text-xs font-bold text-[#8B3E13] shadow-lg">
            Ketuk untuk geser peta
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setTouchUnlocked(false)}
          aria-label={`Kunci scroll halaman pada peta ${loc.title}`}
          className="absolute bottom-3 right-3 z-20 inline-flex min-h-[44px] items-center rounded-xl border border-[#E4C9A4] bg-[#1C0D05] px-4 text-xs font-bold text-[#FFF9F0] shadow-lg lg:hidden"
        >
          Kunci scroll
        </button>
      )}

      {/* Map Zoom Controls (all >= 44x44px hit targets per R-03) */}
      <div className="absolute right-2.5 top-2.5 z-20 flex items-center gap-1.5 sm:right-3 sm:top-3">
        <div className="flex items-center gap-1 rounded-xl border border-[#E4C9A4] bg-[#FFF9EE] p-1 shadow-lg">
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
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[#8B3E13] transition-colors hover:bg-[#8B3E13] hover:text-white disabled:text-stone-400 disabled:hover:bg-transparent"
          >
            <span className="text-base font-bold leading-none" aria-hidden="true">
              +
            </span>
          </button>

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
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[#8B3E13] transition-colors hover:bg-[#8B3E13] hover:text-white disabled:text-stone-400 disabled:hover:bg-transparent"
          >
            <span className="text-base font-bold leading-none" aria-hidden="true">
              &minus;
            </span>
          </button>

          {scale > 1 && (
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onReset();
              }}
              aria-label="Reset zoom peta"
              className="h-11 rounded-lg px-2.5 text-xs font-bold tabular-nums text-[#8B3E13] transition-colors hover:bg-[#8B3E13] hover:text-white"
            >
              {Math.round(scale * 100)}%
            </button>
          )}
        </div>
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
  const locations = section.locations || [];
  const defaultIdx = Math.max(
    0,
    locations.findIndex((loc) => loc.isPrimary)
  );
  const [selectedIndex, setSelectedIndex] = useState(defaultIdx);
  const [zoomScales, setZoomScales] = useState<Record<string, number>>({});
  const [shareState, setShareState] = useState<"idle" | "copied" | "error">("idle");

  const activeLoc = locations[selectedIndex] ?? locations[0];
  const primaryLoc = locations.find((loc) => loc.isPrimary) ?? locations[0];

  const handleShareLoc = async (loc: LocationItemContent) => {
    const safeUrl = isSafeHttpUrl(loc.mapsUrl);
    const link =
      safeUrl !== "#"
        ? safeUrl
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            loc.address
          )}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: loc.title,
          text: `${loc.title} - ${loc.address}`,
          url: link,
        });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setShareState("copied");
      window.setTimeout(() => setShareState("idle"), 2200);
    } catch {
      setShareState("error");
      window.setTimeout(() => setShareState("idle"), 2200);
    }
  };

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
    setZoomScales((prev) => ({ ...prev, [id]: 1 }));
  };

  return (
    <section
      id="lokasi"
      className="relative -mt-6 overflow-x-clip rounded-t-[1.75rem] border-t border-[#E6D2B7] bg-[#FFFBF5] pt-12 pb-16 shadow-[0_-8px_22px_rgba(23,11,4,0.1)] sm:-mt-10 sm:rounded-t-[2.75rem] sm:pt-18 sm:pb-24 lg:pt-24 lg:pb-28"
    >
      {/* Floating Parallax Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 top-8 select-none overflow-hidden"
      >
        <ParallaxLayer axis="x" speed={-0.25} maxShift={120}>
          <span className="block whitespace-nowrap font-display text-[19vw] font-bold leading-none tracking-tighter text-[#8B3E13]/[0.05]">
            LOKASI
          </span>
        </ParallaxLayer>
      </div>

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        {/* Clean Full-Width Heading (no cramped button beside it!) */}
        <ScrollReveal variant="mask">
          <SectionHeading
            align="left"
            index={sectionIndex}
            badge={section.badge}
            heading={section.heading}
            subheading={section.subheading}
          />
        </ScrollReveal>

        {/* FULL-WIDTH INTERACTIVE OUTLET SELECTOR CARDS (zero cut-off buttons at any width!) */}
        {locations.length > 1 && (
          <div
            role="tablist"
            aria-label="Pilih lokasi outlet"
            className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4"
          >
            {locations.map((loc, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={loc.id || idx}
                  type="button"
                  role="tab"
                  id={`loc-tab-${loc.id || idx}`}
                  aria-selected={isSelected}
                  aria-controls="active-location-panel"
                  onClick={() => setSelectedIndex(idx)}
                  className={`group relative flex min-h-[88px] min-w-0 flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-[transform,border-color,background-color,box-shadow] duration-250 sm:p-5 ${
                    isSelected
                      ? "border-[#1C0D05] bg-[#1C0D05] text-[#FFF9F0] shadow-lg shadow-[#1C0D05]/20"
                      : "border-[#DFC7A8] bg-[#FFFCF7] text-[#1C0D05] hover:-translate-y-0.5 hover:border-[#8B3E13]/60 hover:bg-[#FFF9EE]"
                  }`}
                >
                  <div className="flex w-full flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold tabular-nums ${
                          isSelected
                            ? "bg-[#F2C879] text-[#1C0D05]"
                            : "border border-[#EAD3B4] bg-[#FFF9EE] text-[#8B3E13]"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`text-[11px] font-bold uppercase tracking-[0.12em] ${
                          isSelected ? "text-[#F2C879]" : "text-[#8B3E13]"
                        }`}
                      >
                        {loc.badge}
                      </span>
                    </div>

                    <span
                      className={`text-xs font-bold tabular-nums ${
                        isSelected ? "text-[#FDEBD0]" : "text-[#5C4232]"
                      }`}
                    >
                      {loc.time}
                    </span>
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-3">
                    <span className="break-words font-display text-lg font-bold leading-snug sm:text-xl">
                      {loc.title}
                    </span>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
                        isSelected
                          ? "border border-[#F2C879]/40 bg-[#F2C879]/15 text-[#F2C879]"
                          : "border border-[#EAD3B4] bg-[#FFF9EE] text-[#6B4A33]"
                      }`}
                    >
                      {isSelected ? "Aktif" : "Pilih"}
                    </span>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left bg-gradient-to-r from-[#B84E10] to-[#F2C879] transition-transform duration-300 ${
                      isSelected ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Active Outlet Details + Full-Bleed Map Showcase */}
        {activeLoc ? (
          <div className="mt-5 sm:mt-6">
            <div
              id="active-location-panel"
              role="tabpanel"
              aria-labelledby={`loc-tab-${activeLoc.id || selectedIndex}`}
              className="overflow-hidden rounded-[1.75rem] border border-[#D8BC95] bg-[#FFFCF7] shadow-lg"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div
                  key={activeLoc.id}
                  className="animate-panel-enter flex min-w-0 flex-col justify-between p-5 sm:p-8 lg:col-span-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                          activeLoc.isPrimary
                            ? "border-[#8B3E13] bg-[#8B3E13] text-white"
                            : "border-[#D8BC95] bg-[#FFF9EE] text-[#8B3E13]"
                        }`}
                      >
                        {activeLoc.badge}
                      </span>
                      <span className="text-xs font-bold tabular-nums text-[#8B3E13]">
                        {activeLoc.time}
                      </span>
                    </div>

                    <h3 className="mt-4 break-words font-display text-2xl font-bold leading-snug text-[#1C0D05]">
                      {activeLoc.title}
                    </h3>
                    <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8B3E13]">
                      {activeLoc.subtitle}
                    </p>

                    <p className="mt-4 break-words text-sm leading-relaxed text-[#5C4232]">
                      {activeLoc.address}
                    </p>

                    {activeLoc.note && (
                      <div className="mt-4 rounded-xl border border-[#EAD3B4] bg-[#FFF9EE] p-3.5 text-xs leading-relaxed text-[#5C4232]">
                        <strong className="font-bold text-[#8B3E13]">
                          Catatan:
                        </strong>{" "}
                        {activeLoc.note}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <a
                      href={activeLoc.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#1C0D05] px-4 text-xs font-bold text-[#FFF9F0] transition-colors hover:bg-[#8B3E13]"
                    >
                      Petunjuk Arah
                    </a>

                    <a
                      href={buildWhatsAppUrl(whatsappNo, activeLoc.waText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl border border-[#D8BC95] bg-[#FFF9EE] px-4 text-xs font-bold text-[#8B3E13] transition-colors hover:bg-white"
                    >
                      Chat WhatsApp
                    </a>

                    <button
                      type="button"
                      onClick={() => handleShareLoc(activeLoc)}
                      aria-label={`Bagikan link lokasi ${activeLoc.title}`}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E6D2B7] bg-white px-4 text-xs font-bold text-[#5C4232] transition-colors hover:border-[#8B3E13] hover:text-[#8B3E13] sm:col-span-2"
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" />
                        <path d="M16 6l-4-4-4 4" />
                        <path d="M12 2v13" />
                      </svg>
                      <span>
                        {shareState === "copied"
                          ? "Link Shareloc Disalin"
                          : shareState === "error"
                            ? "Gagal Menyalin Link"
                            : "Salin / Bagikan Shareloc"}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="relative min-w-0 border-t border-[#E6D2B7] lg:col-span-7 lg:border-l lg:border-t-0">
                  <MapPanel
                    loc={activeLoc}
                    scale={getScale(activeLoc.id)}
                    onZoomIn={() => handleZoomIn(activeLoc.id)}
                    onZoomOut={() => handleZoomOut(activeLoc.id)}
                    onReset={() => handleResetZoom(activeLoc.id)}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-7 rounded-2xl border border-[#E6D2B7] bg-[#FFFCF7] p-8 text-center text-sm text-[#5C4232]">
            Informasi lokasi sedang diperbarui. Hubungi WhatsApp kami untuk petunjuk arah terbaru.
          </div>
        )}

        {/* RESERVATION CALLOUT with Interactive Pointer Sheen */}
        <ScrollReveal className="mt-8 sm:mt-10">
          <SpotlightCard className="focus-ring-dark rounded-[1.75rem] border border-[#D9A45B]/30 bg-[#1C0D05] text-[#FFF9F0] shadow-xl">
            <div className="p-5 sm:p-8 lg:p-10">
              <div className="grid items-center gap-5 lg:grid-cols-12 lg:gap-8">
                <div className="min-w-0 lg:col-span-7">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[#F2C879]">
                    {section.reservationBadge || "Reservasi & Rombongan"}
                  </span>
                  <h3 className="mt-2 break-words font-display text-2xl font-bold leading-snug text-[#FFF9F0] sm:text-3xl">
                    {section.reservationTitle}
                  </h3>
                  <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#E6CFB0] sm:text-sm">
                    {section.reservationDesc}
                  </p>
                  {primaryLoc && (
                    <p className="mt-3 text-xs font-medium text-[#FDEBD0]">
                      {primaryLoc.title} &middot; {primaryLoc.time}
                    </p>
                  )}
                </div>

                <div className="min-w-0 lg:col-span-5">
                  <div className="rounded-2xl border border-[#D9A45B]/25 bg-[#120702] p-4 sm:p-5">
                    <p className="text-xs font-semibold text-[#F2C879]">
                      Konfirmasi via WhatsApp
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#E6CFB0]">
                      Infokan perkiraan jumlah orang dan jam tiba agar sate disiapkan hangat.
                    </p>
                    <a
                      href={buildWhatsAppUrl(whatsappNo, reservationMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#FFF3DC] px-5 text-xs font-bold text-[#1C0D05] transition-colors hover:bg-white sm:text-sm"
                    >
                      {section.reservationCtaLabel}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </ScrollReveal>
      </div>
    </section>
  );
}
