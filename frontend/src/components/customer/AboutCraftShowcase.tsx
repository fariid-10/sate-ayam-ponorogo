"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { registerSectionProgress } from "@/lib/scrollEngine";
import ParallaxLayer from "@/components/customer/ParallaxLayer";
import type { AboutStoryStepItem } from "@/types/tenant";

interface AboutCraftShowcaseProps {
  steps: AboutStoryStepItem[];
}

const CRAFT_ICONS = [
  // Fresh poultry cut check (R-04 domain relevant)
  <svg key="0" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
    <path d="M9 12l2 2 4-4" />
  </svg>,
  // Fillet slicing knife (Ponorogo flat-slice technique)
  <svg key="1" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 19l5.5-5.5" />
    <path d="M9.5 13.5l8.8-8.8c1-.9 2.3-.5 2.1.9-.3 2.4-2.1 5.6-5.2 8.7l-2.9 2.9-2.8-3.7z" />
  </svg>,
  // Charcoal flame marinade
  <svg key="2" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3c.5 3 4 5.2 4 9.5a4 4 0 0 1-8 0c0-1.9.9-3.6 2-5 .3 1.4 1.1 2.2 2 2.5C11.4 7.7 11.4 5.2 12 3z" />
    <path d="M5 19h14" />
  </svg>,
  // Stone mortar / peanut sauce bowl
  <svg key="3" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 11h16c0 4.4-3.6 8-8 8s-8-3.6-8-8z" />
    <path d="M14.5 11l3.5-5.5" />
    <path d="M8 21h8" />
  </svg>,
];

/**
 * Desktop: full-width scroll-synced vertical parallax step stack matching
 * Section 01 (WhyUs) without a sidebar.
 * Mobile/Tablet: compact tabbed step explorer to keep scroll height concise.
 */
export default function AboutCraftShowcase({ steps }: AboutCraftShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const desktopStackRef = useRef<HTMLDivElement | null>(null);
  const desktopRailRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Array<HTMLElement | null>>([]);
  const activeRef = useRef(0);

  const safeIndex = Math.max(0, Math.min(activeIndex, Math.max(0, steps.length - 1)));

  // Desktop live progress rail AND 1:1 synced active step (ensures final step activates cleanly inside sticky stack)
  useEffect(() => {
    const stackEl = desktopStackRef.current;
    if (!stackEl || !steps || steps.length === 0) return;

    rowRefs.current.length = steps.length;

    return registerSectionProgress(stackEl, (progress) => {
      if (desktopRailRef.current) {
        desktopRailRef.current.style.transform = `scaleX(${Math.max(0.08, progress).toFixed(4)})`;
      }
      if (typeof window !== "undefined" && window.innerWidth >= 1024) {
        const nextIdx = Math.min(
          steps.length - 1,
          Math.max(0, Math.floor(progress * steps.length))
        );
        if (nextIdx !== activeRef.current) {
          activeRef.current = nextIdx;
          setActiveIndex(nextIdx);
        }
      }
    });
  }, [steps]);

  if (!steps || steps.length === 0) return null;

  const current = steps[safeIndex];
  const progressRatio = (safeIndex + 1) / steps.length;

  const selectStep = (nextIdx: number) => {
    activeRef.current = nextIdx;
    setActiveIndex(nextIdx);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectStep((idx + 1) % steps.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectStep((idx - 1 + steps.length) % steps.length);
    }
  };

  return (
    <>
      {/* Desktop: Flush Hairline-Separated Modern Editorial Parallax List */}
      <div
        ref={desktopStackRef}
        data-craft-desktop-stack=""
        className="hidden lg:block"
      >
        <div className="flex items-end justify-between gap-4 pb-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8B3E13]">
            Alur Pengolahan ({steps.length} Tahap)
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-semibold text-[#5C4232]">Tahap</span>
            <span className="font-display text-2xl font-bold tabular-nums text-[#8B3E13]">
              {String(safeIndex + 1).padStart(2, "0")}
            </span>
            <span className="text-xs font-semibold tabular-nums text-[#5C4232]">
              / {String(steps.length).padStart(2, "0")}
            </span>
          </div>
        </div>

        {/* Integrated Top Hairline Progress Rail */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full overflow-hidden bg-[#DFC7A8]"
        >
          <div
            ref={desktopRailRef}
            style={{ transform: "scaleX(0.08)" }}
            className="h-full w-full origin-left bg-gradient-to-r from-[#B84E10] via-[#D97724] to-[#F2C879] will-change-transform"
          />
        </div>

        <div className="divide-y divide-[#DFC7A8] border-b border-[#D8BC95]">
          {steps.map((item, idx) => {
            const isActive = idx === safeIndex;
            const stepLabel = item.step || String(idx + 1).padStart(2, "0");

            return (
              <article
                key={item.step || idx}
                data-craft-row-index={idx}
                ref={(el) => {
                  rowRefs.current[idx] = el;
                }}
                onMouseEnter={() => selectStep(idx)}
                className={`group relative overflow-hidden px-6 py-7 transition-[background-color,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isActive
                    ? "bg-[#FFFBF5]/90 opacity-100"
                    : "bg-transparent opacity-75 hover:bg-[#FFFBF5]/45 hover:opacity-100"
                }`}
              >
                {/* Active Left State Rail */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-top bg-gradient-to-b from-[#B84E10] to-[#F2C879] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    isActive ? "scale-y-100" : "scale-y-0"
                  }`}
                />

                {/* Parallax Floating Serif Index Watermark */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 select-none"
                >
                  <ParallaxLayer speed={-0.22} maxShift={44}>
                    <span
                      className={`block font-display text-[6.75rem] font-bold leading-none tracking-tighter transition-colors duration-300 ${
                        isActive ? "text-[#8B3E13]/[0.15]" : "text-[#8B3E13]/[0.05]"
                      }`}
                    >
                      {stepLabel}
                    </span>
                  </ParallaxLayer>
                </div>

                {/* Asymmetric Editorial Row */}
                <div
                  className={`relative grid grid-cols-[84px_auto_1fr] items-center gap-6 pr-28 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    isActive ? "translate-x-1.5" : "translate-x-0"
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8B3E13]/80">
                      Langkah
                    </span>
                    <span
                      className={`mt-0.5 font-display text-[2rem] font-bold leading-none tabular-nums transition-colors duration-300 ${
                        isActive ? "text-[#8B3E13]" : "text-[#B99168]"
                      }`}
                    >
                      {stepLabel}
                    </span>
                  </div>

                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors duration-250 ${
                      isActive
                        ? "border-[#1C0D05] bg-[#1C0D05] text-[#F2C879]"
                        : "border-[#D8BC95] bg-[#FFFBF5]/80 text-[#8B3E13]"
                    }`}
                  >
                    {CRAFT_ICONS[idx % CRAFT_ICONS.length]}
                  </span>

                  <div className="min-w-0">
                    <h4
                      className={`font-display text-[1.6rem] font-bold leading-snug tracking-[-0.015em] transition-colors duration-250 ${
                        isActive ? "text-[#8B3E13]" : "text-[#1C0D05]"
                      }`}
                    >
                      {item.title}
                    </h4>
                    <p className="mt-1.5 max-w-2xl text-[14.5px] leading-relaxed text-[#5C4232]">
                      {item.desc}
                    </p>
                  </div>
                </div>

                {/* Subtle Active Bottom Hairline Accent */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-gradient-to-r from-[#B84E10]/80 via-[#F2C879]/60 to-transparent transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    isActive ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </article>
            );
          })}
        </div>
      </div>

      {/* Mobile & Tablet: Compact Tabbed Step Explorer */}
      <div className="min-w-0 rounded-[1.75rem] border border-[#E2C8A8] bg-[#FFFBF5] p-4 shadow-sm sm:p-6 lg:hidden">
        {/* Header row with stage progress */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8B3E13]">
            Alur Pengolahan ({steps.length} Tahap)
          </p>
          <span className="text-xs font-bold tabular-nums text-[#5C4232]">
            Tahap {String(safeIndex + 1).padStart(2, "0")} /{" "}
            {String(steps.length).padStart(2, "0")}
          </span>
        </div>

        {/* Animated terracotta progress rail */}
        <div
          aria-hidden="true"
          className="mt-3 h-[3px] w-full overflow-hidden rounded-full bg-[#EFE0C9]"
        >
          <div
            style={{ transform: `scaleX(${progressRatio.toFixed(4)})` }}
            className="h-full w-full origin-left rounded-full bg-[#8B3E13] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          />
        </div>

        {/* Interactive Stage Selector Bar */}
        <div
          role="tablist"
          aria-label="Tahapan proses pembuatan sate"
          className="mt-4 flex gap-2 overflow-x-auto pb-1 snap-scroll-hide sm:grid sm:gap-2.5"
          style={{
            gridTemplateColumns:
              steps.length <= 4 ? `repeat(${steps.length}, minmax(0, 1fr))` : undefined,
          }}
        >
          {steps.map((item, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={item.step || idx}
                type="button"
                role="tab"
                id={`craft-tab-${idx}`}
                aria-selected={isSelected}
                aria-controls="craft-stage-panel"
                onClick={() => selectStep(idx)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`flex min-h-[48px] min-w-[142px] shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors sm:min-w-0 ${
                  isSelected
                    ? "border-[#8B3E13] bg-[#1C0D05] text-[#FFF9F0]"
                    : "border-[#E2C8A8] bg-[#FFF9EE] text-[#5C4232] hover:border-[#8B3E13]/60 hover:bg-white hover:text-[#1C0D05]"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold tabular-nums ${
                    isSelected
                      ? "bg-[#F2C879] text-[#1C0D05]"
                      : "border border-[#D8BC95] bg-white text-[#8B3E13]"
                  }`}
                >
                  {item.step || String(idx + 1).padStart(2, "0")}
                </span>
                <span className="truncate text-xs font-bold">{item.title}</span>
              </button>
            );
          })}
        </div>

        {/* Active Stage Detail Card */}
        <div
          id="craft-stage-panel"
          role="tabpanel"
          aria-labelledby={`craft-tab-${safeIndex}`}
          key={current.step || safeIndex}
          className="animate-panel-enter relative mt-5 overflow-hidden rounded-2xl border border-[#EAD3B4] bg-[#FFF9EE] p-5 sm:p-7"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-5 right-4 select-none font-display text-[6.5rem] font-bold leading-none tracking-tighter text-[#8B3E13]/[0.08] sm:text-[8.5rem]"
          >
            {current.step || String(safeIndex + 1).padStart(2, "0")}
          </span>

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D8BC95] bg-white text-[#8B3E13]">
                  {CRAFT_ICONS[safeIndex % CRAFT_ICONS.length]}
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8B3E13]">
                    Langkah {current.step || String(safeIndex + 1).padStart(2, "0")}
                  </p>
                  <h4 className="font-display text-xl font-bold leading-snug text-[#1C0D05] sm:text-2xl">
                    {current.title}
                  </h4>
                </div>
              </div>

              <p className="mt-3.5 text-sm leading-relaxed text-[#5C4232] sm:text-[15px]">
                {current.desc}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => selectStep(Math.max(0, safeIndex - 1))}
                disabled={safeIndex === 0}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#D8BC95] bg-white px-4 text-xs font-bold text-[#1C0D05] transition-colors hover:border-[#8B3E13] hover:bg-[#FFFBF5] disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={() => selectStep(Math.min(steps.length - 1, safeIndex + 1))}
                disabled={safeIndex === steps.length - 1}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#1C0D05] px-4 text-xs font-bold text-[#FFF9F0] transition-colors hover:bg-[#8B3E13] disabled:opacity-40"
              >
                Tahap Berikutnya
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
