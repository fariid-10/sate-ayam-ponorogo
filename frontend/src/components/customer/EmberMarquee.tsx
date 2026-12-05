"use client";

import { useEffect, useRef, useState } from "react";

interface EmberMarqueeProps {
  items: string[];
}

export default function EmberMarquee({ items }: EmberMarqueeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!items || items.length === 0) return null;

  const singleTrack = items.length < 5 ? [...items, ...items] : items;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="relative select-none overflow-hidden border-y border-amber-400/15 bg-[#1B0D05] py-3 sm:py-4 text-[#F7E7CE]"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#1B0D05] to-transparent sm:w-28" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#1B0D05] to-transparent sm:w-28" />
      <div
        style={{ animationPlayState: inView ? "running" : "paused" }}
        className="animate-marquee-scroll flex w-max items-center gap-6 sm:gap-9 whitespace-nowrap"
      >
        {[...singleTrack, ...singleTrack].map((text, idx) => (
          <div
            key={idx}
            className="flex items-center gap-6 sm:gap-9 text-[11px] font-semibold uppercase tracking-[0.22em] sm:text-xs"
          >
            <span>{text}</span>
            <span className="h-1 w-1 rounded-full bg-amber-400/50" />
          </div>
        ))}
      </div>
    </div>
  );
}
