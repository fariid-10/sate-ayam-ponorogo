"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type ScrollRevealVariant = "up" | "scale" | "left" | "mask" | "line";

interface ScrollRevealProps {
  children?: ReactNode;
  className?: string;
  delayMs?: number;
  variant?: ScrollRevealVariant;
}

const HIDDEN_CLASSES: Record<ScrollRevealVariant, string> = {
  up: "opacity-0 translate-y-[18px]",
  scale: "opacity-0 scale-[0.97] translate-y-2",
  left: "opacity-0 -translate-x-4",
  mask: "opacity-0 translate-y-3",
  line: "opacity-40 scale-x-0 origin-left",
};

const VISIBLE_CLASSES: Record<ScrollRevealVariant, string> = {
  up: "opacity-100 translate-y-0",
  scale: "opacity-100 scale-100 translate-y-0",
  left: "opacity-100 translate-x-0",
  mask: "opacity-100 translate-y-0",
  line: "opacity-100 scale-x-100 origin-left",
};

const TRANSITION_CLASSES: Record<ScrollRevealVariant, string> = {
  up: "transition-[opacity,transform] duration-[560ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
  scale: "transition-[opacity,transform] duration-[580ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
  left: "transition-[opacity,transform] duration-[540ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
  mask: "transition-[opacity,transform] duration-[620ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
  line: "transition-[opacity,transform] duration-[720ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
};

export default function ScrollReveal({
  children,
  className = "",
  delayMs = 0,
  variant = "up",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.98) {
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.01,
        rootMargin: "0px 0px -8px 0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`${TRANSITION_CLASSES[variant]} motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 motion-reduce:translate-x-0 motion-reduce:scale-100 motion-reduce:[clip-path:none] ${
        visible ? VISIBLE_CLASSES[variant] : HIDDEN_CLASSES[variant]
      } ${className}`}
    >
      {children}
    </div>
  );
}
