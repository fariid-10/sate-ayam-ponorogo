"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { buildWhatsAppUrl } from "@/lib/cmsDefaults";
import ParallaxLayer from "@/components/customer/ParallaxLayer";
import SpotlightCard from "@/components/customer/SpotlightCard";
import type { LocationItemContent } from "@/types/tenant";

interface HeroAlmanacCardProps {
  logoUrl: string;
  storeName: string;
  locations: LocationItemContent[];
  whatsappNo: string;
  whatsappDisplay: string;
  whatsappDefaultMessage: string;
}

/**
 * Interactive desktop Hero Almanac card with strong reverse parallax,
 * subtle 3D pointer tilt/sheen, and live Pacet/Mojosari outlet switching.
 */
export default function HeroAlmanacCard({
  logoUrl,
  storeName,
  locations,
  whatsappNo,
  whatsappDisplay,
  whatsappDefaultMessage,
}: HeroAlmanacCardProps) {
  const defaultIdx = Math.max(
    0,
    locations.findIndex((loc) => loc.isPrimary)
  );
  const [activeIndex, setActiveIndex] = useState(defaultIdx);

  const activeLoc = locations[activeIndex] ?? locations[0];
  const fallbackWaUrl = buildWhatsAppUrl(whatsappNo, whatsappDefaultMessage);

  return (
    <ParallaxLayer speed={-0.14} maxShift={72} useScrollY>
      <div className="relative ml-auto max-w-[356px]">
        <div
          aria-hidden="true"
          className="absolute -inset-2.5 rounded-[1.8rem] border border-[#F2C879]/25"
        />
        <SpotlightCard
          tilt
          maxTilt={2.5}
          glowColor="rgba(184, 78, 16, 0.12)"
          className="rounded-[1.5rem] border border-[#E8D2B0] bg-[#FFF9EE] text-[#1C0D05] shadow-2xl shadow-black/45"
        >
          <div className="p-6">
            <div className="flex items-center justify-between gap-3">
              <Image
                src={logoUrl || "/logo.png"}
                alt={storeName}
                width={120}
                height={48}
                className="h-9 w-auto object-contain"
              />
              {locations.length > 0 && (
                <span className="rounded-md border border-[#E4C9A4] bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] tabular-nums text-[#8B3E13]">
                  {locations.length} Lokasi
                </span>
              )}
            </div>

            {locations.length > 1 && (
              <div
                role="tablist"
                aria-label="Pilih titik outlet"
                className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#E8D2B0] bg-[#F7EBDA] p-1"
              >
                {locations.slice(0, 2).map((loc, idx) => {
                  const isSelected = idx === activeIndex;
                  const shortLabel = loc.isPrimary ? "Pacet" : "Mojosari";
                  return (
                    <button
                      key={loc.id || idx}
                      type="button"
                      role="tab"
                      id={`hero-loc-tab-${loc.id || idx}`}
                      aria-selected={isSelected}
                      aria-controls="hero-loc-panel"
                      onClick={() => setActiveIndex(idx)}
                      className={`min-h-[38px] rounded-lg px-2 text-xs font-bold transition-colors ${
                        isSelected
                          ? "bg-[#1C0D05] text-[#FFF9F0]"
                          : "text-[#5C4232] hover:bg-white/70 hover:text-[#1C0D05]"
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>
            )}

            {activeLoc ? (
              <div
                id="hero-loc-panel"
                role="tabpanel"
                aria-labelledby={`hero-loc-tab-${activeLoc.id || activeIndex}`}
                key={activeLoc.id}
                className="animate-panel-enter mt-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B3E13]">
                    {activeLoc.badge}
                  </span>
                  <span className="text-[11px] font-bold tabular-nums text-[#1C0D05]">
                    {activeLoc.time}
                  </span>
                </div>

                <p className="mt-2 font-display text-lg font-bold leading-snug text-[#1C0D05]">
                  {activeLoc.title}
                </p>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5C4232]">
                  {activeLoc.address}
                </p>

                <div className="mt-4 flex items-center gap-2">
                  <Link
                    href="/#lokasi"
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-lg border border-[#D8BC95] bg-white px-3 text-[11px] font-bold text-[#8B3E13] transition-colors hover:border-[#8B3E13] hover:bg-[#FFFBF5]"
                  >
                    Lihat Peta
                  </Link>
                  <a
                    href={buildWhatsAppUrl(whatsappNo, activeLoc.waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-lg bg-[#1C0D05] px-3 text-[11px] font-bold text-[#FFF3DC] transition-colors hover:bg-[#8B3E13]"
                  >
                    Tanya Outlet
                  </a>
                </div>
              </div>
            ) : (
              <div className="mt-4 text-xs text-[#5C4232]">
                Hubungi WhatsApp kami untuk jadwal operasional terbaru.
              </div>
            )}

            <a
              href={fallbackWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex items-center justify-between gap-3 border-t border-[#EAD3B4] pt-4 text-[#1C0D05] transition-colors hover:text-[#8B3E13]"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#6B4A33]">
                  Pemesanan Cepat
                </p>
                <p className="mt-0.5 text-xs font-bold tabular-nums">
                  {whatsappDisplay}
                </p>
              </div>
              <span className="rounded-lg bg-[#B84E10] px-3 py-1.5 text-[11px] font-bold text-white">
                Chat WA
              </span>
            </a>
          </div>
        </SpotlightCard>
      </div>
    </ParallaxLayer>
  );
}
