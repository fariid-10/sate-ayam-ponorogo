"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { registerParallaxTarget } from "@/lib/scrollEngine";

interface ParallaxLayerProps {
  children: ReactNode;
  speed?: number;
  axis?: "y" | "x";
  maxShift?: number;
  scaleFrom?: number;
  scaleTo?: number;
  rotateFrom?: number;
  rotateTo?: number;
  opacityFrom?: number;
  opacityTo?: number;
  useScrollY?: boolean;
  className?: string;
}

/**
 * GPU-only parallax wrapper backed by the shared singleton scrollEngine.
 * Uses zero per-component scroll listeners, visible depth on both desktop
 * and mobile, and disables transforms under prefers-reduced-motion: reduce.
 */
export default function ParallaxLayer({
  children,
  speed = 0.28,
  axis = "y",
  maxShift = 110,
  scaleFrom,
  scaleTo,
  rotateFrom,
  rotateTo,
  opacityFrom,
  opacityTo,
  useScrollY,
  className = "",
}: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return registerParallaxTarget(el, {
      speed,
      axis,
      maxShift,
      scaleFrom,
      scaleTo,
      rotateFrom,
      rotateTo,
      opacityFrom,
      opacityTo,
      useScrollY,
    });
  }, [
    speed,
    axis,
    maxShift,
    scaleFrom,
    scaleTo,
    rotateFrom,
    rotateTo,
    opacityFrom,
    opacityTo,
    useScrollY,
  ]);

  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}
