"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  tilt?: boolean;
  maxTilt?: number;
  glowColor?: string;
}

/**
 * Interactive pointer spotlight & gentle 3D tilt wrapper for fine-pointer desktop devices.
 * Attaches zero event listeners on touch mobile or when prefers-reduced-motion is active.
 */
export default function SpotlightCard({
  children,
  className = "",
  tilt = false,
  maxTilt = 2.5,
  glowColor = "rgba(242, 200, 121, 0.14)",
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    const canHover = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!canHover || reduced) return;

    const handleMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      if (sheenRef.current) {
        sheenRef.current.style.opacity = "1";
        sheenRef.current.style.background = `radial-gradient(360px circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, ${glowColor}, transparent 68%)`;
      }

      if (tilt) {
        const px = (x / rect.width - 0.5) * 2;
        const py = (y / rect.height - 0.5) * 2;
        const rotY = (px * maxTilt).toFixed(2);
        const rotX = (-py * maxTilt).toFixed(2);
        el.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
      }
    };

    const handleLeave = () => {
      if (sheenRef.current) {
        sheenRef.current.style.opacity = "0";
      }
      if (tilt) {
        el.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
      }
    };

    el.addEventListener("pointermove", handleMove, { passive: true });
    el.addEventListener("pointerleave", handleLeave, { passive: true });
    return () => {
      el.removeEventListener("pointermove", handleMove);
      el.removeEventListener("pointerleave", handleLeave);
      if (tilt) el.style.transform = "";
    };
  }, [glowColor, maxTilt, tilt]);

  return (
    <div
      ref={ref}
      className={`relative overflow-hidden transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${className}`}
    >
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300"
      />
      <div className="relative z-20 h-full">{children}</div>
    </div>
  );
}
