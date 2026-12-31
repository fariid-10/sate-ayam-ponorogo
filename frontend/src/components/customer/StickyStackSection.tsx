"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface StickyStackSectionProps {
  children: ReactNode;
  zIndexClass: string;
  className?: string;
}

/**
 * Pins each landing page section cleanly once its bottom edge reaches the bottom
 * of the viewport, so the next higher-z sheet slides directly over it without
 * ever clipping tall content on desktop or mobile.
 * Uses ResizeObserver only (ZERO scroll listeners, ZERO transforms).
 */
export default function StickyStackSection({
  children,
  zIndexClass,
  className = "",
}: StickyStackSectionProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    const updateTop = () => {
      const vh = window.innerHeight || 800;
      const h = el.offsetHeight;
      const stickyTop = Math.min(0, vh - h);
      el.style.top = `${Math.round(stickyTop)}px`;
    };

    updateTop();
    window.addEventListener("resize", updateTop, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateTop);
      ro.observe(el);
    }

    return () => {
      window.removeEventListener("resize", updateTop);
      ro?.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      data-sticky-stack="true"
      style={{ top: 0 }}
      className={`sticky ${zIndexClass} ${className}`}
    >
      {children}
    </div>
  );
}
