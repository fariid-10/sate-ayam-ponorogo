"use client";

import ParallaxLayer from "@/components/customer/ParallaxLayer";

interface EmberMarqueeProps {
  items: string[];
}

/**
 * High-contrast dual-track opposite-direction scroll-linked ribbon that glides
 * directly over the sticky Hero section. Moves strictly with scroll progress.
 */
export default function EmberMarquee({ items }: EmberMarqueeProps) {
  if (!items || items.length === 0) return null;

  const track =
    items.length < 5
      ? [...items, ...items, ...items, ...items]
      : [...items, ...items, ...items];
  const reversedTrack = [...track].reverse();

  return (
    <div
      aria-hidden="true"
      className="relative z-10 select-none overflow-hidden border-y border-[#D9A45B]/30 bg-[#170B04] pt-3.5 pb-9 sm:pt-4 sm:pb-12 text-[#FDEBD0] shadow-[0_-12px_36px_rgba(18,7,2,0.5)]"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#170B04] to-transparent sm:w-24" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#170B04] to-transparent sm:w-24" />

      <ParallaxLayer axis="x" speed={0.46} maxShift={300}>
        <div className="-ml-64 flex w-max items-center gap-6 whitespace-nowrap sm:gap-9">
          {track.map((text, idx) => (
            <div
              key={`top-${idx}`}
              className="flex items-center gap-6 text-[11px] font-semibold uppercase tracking-[0.2em] sm:gap-9 sm:text-xs"
            >
              <span>{text}</span>
              <span className="font-normal text-[#F2C879]">/</span>
            </div>
          ))}
        </div>
      </ParallaxLayer>

      <div className="mt-2.5 hidden min-[420px]:block sm:mt-3">
        <ParallaxLayer axis="x" speed={-0.38} maxShift={260}>
          <div className="-ml-64 flex w-max items-center gap-6 whitespace-nowrap sm:gap-9">
            {reversedTrack.map((text, idx) => (
              <div
                key={`bottom-${idx}`}
                className="flex items-center gap-6 font-display text-sm italic text-[#D8BC95] sm:gap-9 sm:text-base"
              >
                <span>{text}</span>
                <span className="h-px w-6 bg-[#D9A45B]/50" />
              </div>
            ))}
          </div>
        </ParallaxLayer>
      </div>
    </div>
  );
}
