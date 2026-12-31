"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_CMS_DATA } from "@/lib/cmsDefaults";
import { registerSectionProgress } from "@/lib/scrollEngine";
import ParallaxLayer from "@/components/customer/ParallaxLayer";
import ScrollReveal from "@/components/customer/ScrollReveal";
import SectionHeading from "@/components/customer/SectionHeading";
import type { WhyUsSectionContent } from "@/types/tenant";

const FEATURE_ICONS = [
  <svg
    key="0"
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.85"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 20l5.5-5.5" />
    <path d="M9.5 14.5l8.8-8.8c1-.9 2.3-.5 2.1.9-.3 2.4-2.1 5.6-5.2 8.7l-2.9 2.9-2.8-3.7z" />
  </svg>,
  <svg
    key="1"
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.85"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
    <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
  </svg>,
  <svg
    key="2"
    className="h-5 w-5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.85"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 11h16c0 4.4-3.6 8-8 8s-8-3.6-8-8z" />
    <path d="M14.5 11l3.5-5.5" />
    <path d="M8 21h8" />
  </svg>,
];

export default function WhyUs({
  section = DEFAULT_CMS_DATA.whyUsSection,
  ctaLabel = DEFAULT_CMS_DATA.heroSecondaryCtaLabel,
}: {
  section?: WhyUsSectionContent;
  ctaLabel?: string;
}) {
  const features = section.features || [];
  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const railFillRef = useRef<HTMLDivElement | null>(null);
  const mobileBarRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Array<HTMLElement | null>>([]);
  const deckRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(0);

  const safeActive = Math.max(0, Math.min(activeIndex, Math.max(0, features.length - 1)));

  // Real-time vertical brass scroll-progress rail (zero layout reads during scroll!)
  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl || features.length === 0) return;

    return registerSectionProgress(sectionEl, (progress) => {
      if (railFillRef.current) {
        railFillRef.current.style.transform = `scaleY(${Math.max(0.06, progress).toFixed(4)})`;
      }
      if (mobileBarRef.current) {
        mobileBarRef.current.style.transform = `scaleX(${Math.max(0.08, progress).toFixed(4)})`;
      }
    });
  }, [features.length]);

  // Passive IntersectionObserver updates active row on desktop without getBoundingClientRect loops
  useEffect(() => {
    if (
      features.length === 0 ||
      typeof IntersectionObserver === "undefined" ||
      typeof window === "undefined"
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.innerWidth < 1024) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.whyRowIndex);
            if (!Number.isNaN(idx) && idx !== activeRef.current) {
              activeRef.current = idx;
              setActiveIndex(idx);
            }
          }
        }
      },
      {
        rootMargin: "-38% 0px -42% 0px",
        threshold: 0,
      }
    );

    rowRefs.current.forEach((row) => {
      if (row) observer.observe(row);
    });

    return () => observer.disconnect();
  }, [features.length]);

  const syncDeckIndex = useCallback(() => {
    const el = deckRef.current;
    if (!el || features.length === 0) return;
    const firstCard = el.querySelector<HTMLElement>("[data-why-card]");
    const stepWidth = firstCard ? firstCard.offsetWidth + 14 : 300;
    const nextIdx = Math.max(
      0,
      Math.min(features.length - 1, Math.round(el.scrollLeft / stepWidth))
    );
    activeRef.current = nextIdx;
    setActiveIndex(nextIdx);
  }, [features.length]);

  useEffect(() => {
    const el = deckRef.current;
    if (!el) return;
    let rafId = 0;
    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        syncDeckIndex();
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      el.removeEventListener("scroll", onScroll);
    };
  }, [syncDeckIndex]);

  const jumpToMobileCard = (idx: number) => {
    activeRef.current = idx;
    setActiveIndex(idx);
    const el = deckRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>("[data-why-card]");
    const target = cards[idx];
    if (target) {
      el.scrollTo({
        left: target.offsetLeft - el.offsetLeft,
        behavior: "smooth",
      });
    }
  };

  const scrollToDesktopRow = (idx: number) => {
    activeRef.current = idx;
    setActiveIndex(idx);
    const row = rowRefs.current[idx];
    if (row) {
      row.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="keunggulan"
      className="relative -mt-6 overflow-x-clip rounded-t-[1.75rem] bg-[#FFFBF5] pt-10 pb-14 shadow-[0_-8px_22px_rgba(23,11,4,0.16)] sm:-mt-10 sm:rounded-t-[2.75rem] sm:pt-16 sm:pb-22 lg:pt-24 lg:pb-28"
    >
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Sticky Left Editorial Rail with Live Scroll-Progress Indicator */}
          <div className="min-w-0 lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <ScrollReveal variant="mask">
                <SectionHeading
                  align="left"
                  index="01"
                  badge={section.badge}
                  heading={section.heading}
                  subheading={section.subheading}
                />
              </ScrollReveal>

              {/* Desktop Live Scroll Progress Indicator + Clickable Milestones */}
              {features.length > 0 && (
                <div className="mt-8 hidden border-t border-[#E6D2B7] pt-6 lg:block">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-display text-3xl font-bold tabular-nums text-[#8B3E13]">
                      {String(safeActive + 1).padStart(2, "0")}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-[#6B4A33]">
                      / {String(features.length).padStart(2, "0")} poin keunggulan
                    </span>
                  </div>

                  <div className="relative mt-5 pl-6">
                    {/* Vertical Track */}
                    <div
                      aria-hidden="true"
                      className="absolute bottom-2 left-1.5 top-2 w-[3px] overflow-hidden rounded-full bg-[#EFE0C9]"
                    >
                      <div
                        ref={railFillRef}
                        style={{ transform: "scaleY(0.15)" }}
                        className="h-full w-full origin-top rounded-full bg-gradient-to-b from-[#B84E10] to-[#8B3E13] will-change-transform"
                      />
                    </div>

                    <ul className="space-y-2.5" aria-label="Indikator progres keunggulan">
                      {features.map((item, idx) => {
                        const isActive = idx === safeActive;
                        return (
                          <li key={item.id || idx}>
                            <button
                              type="button"
                              onClick={() => scrollToDesktopRow(idx)}
                              className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left transition-colors ${
                                isActive
                                  ? "bg-[#FFF9EE] text-[#8B3E13]"
                                  : "text-[#5C4232] hover:bg-[#FFF9EE]/60 hover:text-[#1C0D05]"
                              }`}
                            >
                              <span
                                className={`font-display text-xs font-bold tabular-nums ${
                                  isActive ? "text-[#8B3E13]" : "text-[#6B4A33]"
                                }`}
                              >
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <span
                                className={`truncate text-xs ${
                                  isActive ? "font-bold" : "font-medium"
                                }`}
                              >
                                {item.title}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}

              <ScrollReveal delayMs={100} className="mt-7 hidden lg:block">
                <a
                  href="#menu"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#D8BC95] bg-[#FFF9EE] px-5 py-2.5 text-xs font-bold text-[#8B3E13] transition-colors hover:border-[#8B3E13] hover:bg-white"
                >
                  {ctaLabel}
                </a>
              </ScrollReveal>

              <ScrollReveal delayMs={160} className="mt-6 hidden lg:block">
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#C89A63]" aria-hidden="true" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6B4A33]">
                    {section.sideNote || "Resep keluarga, dijaga setiap hari"}
                  </p>
                </div>
              </ScrollReveal>
            </div>
          </div>

          {/* Mobile & Tablet: Synced Pillar Tabs + Horizontal Progress Bar + Scroll-Snap Deck */}
          <div className="min-w-0 lg:hidden">
            {features.length > 1 && (
              <>
                <div
                  role="tablist"
                  aria-label="Pilih poin keunggulan"
                  className="mb-2.5 flex items-center gap-2 overflow-x-auto snap-scroll-hide"
                >
                  {features.map((item, idx) => {
                    const isActive = idx === safeActive;
                    return (
                      <button
                        key={item.id || idx}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => jumpToMobileCard(idx)}
                        className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                          isActive
                            ? "border-[#1C0D05] bg-[#1C0D05] text-[#FFF9F0]"
                            : "border-[#DFC7A8] bg-[#FFF9EE] text-[#5C4232] hover:bg-white"
                        }`}
                      >
                        <span
                          className={`font-display tabular-nums ${
                            isActive ? "text-[#F2C879]" : "text-[#8B3E13]"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="max-w-[140px] truncate">{item.badge}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Live Mobile Progress Rail */}
                <div
                  aria-hidden="true"
                  className="mb-3 h-[3px] w-full overflow-hidden rounded-full bg-[#EFE0C9]"
                >
                  <div
                    ref={mobileBarRef}
                    style={{
                      transform: `scaleX(${((safeActive + 1) / Math.max(1, features.length)).toFixed(4)})`,
                    }}
                    className="h-full w-full origin-left rounded-full bg-[#8B3E13] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                  />
                </div>
              </>
            )}

            <div
              ref={deckRef}
              className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 snap-scroll-hide"
            >
              {features.map((item, idx) => {
                const isActive = idx === safeActive;
                return (
                  <article
                    key={item.id || idx}
                    data-why-card
                    className={`flex w-[84vw] max-w-[340px] shrink-0 snap-center flex-col justify-between rounded-2xl border p-5 transition-[transform,border-color,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      isActive
                        ? "scale-100 border-[#8B3E13]/60 bg-[#FFFCF7] shadow-md"
                        : "scale-[0.97] border-[#E6D2B7] bg-[#FFF9EE]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                            isActive
                              ? "border-[#8B3E13] bg-[#8B3E13] text-white"
                              : "border-[#EAD3B4] bg-white text-[#8B3E13]"
                          }`}
                        >
                          {FEATURE_ICONS[idx % FEATURE_ICONS.length]}
                        </span>
                        <span className="font-display text-2xl font-bold tabular-nums text-[#8B3E13]/40">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <p className="mt-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8B3E13]">
                        {item.benefit}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold leading-snug text-[#1C0D05]">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#5C4232]">
                        {item.description}
                      </p>
                    </div>
                    <div className="mt-4 border-t border-[#F0DFC8] pt-3 text-[11px] font-semibold text-[#6B4A33]">
                      {item.badge}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Desktop Scroll-Synced Feature Cards with Parallax Background Numerals */}
          <div className="hidden min-w-0 lg:col-span-8 lg:block">
            <div className="space-y-6">
              {features.map((item, idx) => {
                const isActive = idx === safeActive;
                return (
                  <article
                    key={item.id || idx}
                    data-why-row-index={idx}
                    ref={(el) => {
                      rowRefs.current[idx] = el;
                    }}
                    onMouseEnter={() => {
                      activeRef.current = idx;
                      setActiveIndex(idx);
                    }}
                    className={`group relative overflow-hidden rounded-[1.75rem] border p-9 transition-[transform,border-color,background-color,box-shadow,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      isActive
                        ? "scale-100 border-[#8B3E13]/60 bg-[#FFF9EE] opacity-100 shadow-lg shadow-[#1C0D05]/[0.06]"
                        : "scale-[0.985] border-[#E6D2B7] bg-[#FFFCF7] opacity-80 hover:opacity-100"
                    }`}
                  >
                    {/* Strong Parallax Floating Index Numeral */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 select-none"
                    >
                      <ParallaxLayer speed={-0.22} maxShift={44}>
                        <span
                          className={`block font-display text-[6.5rem] font-bold leading-none tracking-tighter transition-colors duration-300 ${
                            isActive ? "text-[#8B3E13]/20" : "text-[#8B3E13]/[0.07]"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                      </ParallaxLayer>
                    </div>

                    <div className="relative grid grid-cols-[auto_1fr] gap-7 pr-20">
                      <span
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition-colors duration-200 ${
                          isActive
                            ? "border-[#8B3E13] bg-[#8B3E13] text-white"
                            : "border-[#EAD3B4] bg-white text-[#8B3E13]"
                        }`}
                      >
                        {FEATURE_ICONS[idx % FEATURE_ICONS.length]}
                      </span>

                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="rounded-md border border-[#EAD3B4] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#8B3E13]">
                            {item.badge}
                          </span>
                          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B3E13]">
                            {item.benefit}
                          </span>
                        </div>

                        <h3
                          className={`mt-3 font-display text-[1.7rem] font-bold leading-snug transition-colors ${
                            isActive ? "text-[#8B3E13]" : "text-[#1C0D05]"
                          }`}
                        >
                          {item.title}
                        </h3>
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5C4232]">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Expanding bottom accent hairline */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left bg-gradient-to-r from-[#B84E10] to-[#F2C879] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        isActive ? "scale-x-100" : "scale-x-0"
                      }`}
                    />
                  </article>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center gap-2 text-xs font-semibold text-[#1E5631]">
          <svg
            className="h-4 w-4 shrink-0 fill-current"
            viewBox="0 0 16 16"
            aria-hidden="true"
          >
            <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
          </svg>
          <span>{section.footerLabel}</span>
        </div>
      </div>
    </section>
  );
}
