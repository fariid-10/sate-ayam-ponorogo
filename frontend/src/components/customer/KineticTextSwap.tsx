"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface KineticTextSwapProps {
  children: ReactNode;
  className?: string;
}

/**
 * Vertical slot-swap hover label adapted from 21st.dev Elevate Navbar (#26786).
 * Triggered when parent has Tailwind `.group` class. Stops cleanly under reduced motion.
 */
export function KineticTextSwap({
  children,
  className = "",
}: KineticTextSwapProps) {
  return (
    <span className={`slot-swap-root ${className}`}>
      <span className="slot-swap-primary">{children}</span>
      <span aria-hidden="true" className="slot-swap-clone">
        {children}
      </span>
    </span>
  );
}

interface MagneticWrapProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Gentle pointer-attraction wrapper active only on fine-pointer hover devices
 * (desktop mouse/trackpad). Attaches zero event listeners on touch mobile.
 */
export function MagneticWrap({
  children,
  className = "",
  strength = 5,
}: MagneticWrapProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    const canHover = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!canHover || reduced) return;

    const handleMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      const tx = Math.max(-1, Math.min(1, relX)) * strength;
      const ty = Math.max(-1, Math.min(1, relY)) * strength;
      el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
    };

    const handleLeave = () => {
      el.style.transform = "translate3d(0, 0, 0)";
    };

    el.addEventListener("pointermove", handleMove, { passive: true });
    el.addEventListener("pointerleave", handleLeave, { passive: true });

    return () => {
      el.removeEventListener("pointermove", handleMove);
      el.removeEventListener("pointerleave", handleLeave);
      el.style.transform = "";
    };
  }, [strength]);

  return (
    <div
      ref={ref}
      className={`inline-flex transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${className}`}
    >
      {children}
    </div>
  );
}
