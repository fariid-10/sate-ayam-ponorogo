"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_CMS_DATA } from "@/lib/cmsDefaults";
import type { IntroSectionContent } from "@/types/tenant";

interface WelcomeIntroProps {
  logoUrl?: string;
  heroImageUrl?: string;
  storeName: string;
  heroTagline: string;
  heroTitle?: string;
  heroTitleHighlight: string;
  intro?: IntroSectionContent;
}

type LoaderPhase = "loading" | "curtain" | "hidden";

interface ResourceMilestones {
  fonts: boolean;
  heroImage: boolean;
  documentReady: boolean;
}

const INTRO_SESSION_KEY = "sate_intro_seen_v2";
const MIN_DURATION_MS = 650;
const SAFETY_CAP_MS = 1350;
const CURTAIN_EXIT_MS = 680;

/**
 * Resource-loading preloader curtain inspired by 21st.dev Swiss Poster Counter Preloader (#35248)
 * and Preloader (#13967). Tracks real browser font, hero image, and document readiness before
 * revealing the page with a single upward architectural curtain wipe.
 */
export default function WelcomeIntro({
  logoUrl = "/logo.png",
  heroImageUrl = "/main-bg.jpg",
  storeName,
  heroTagline,
  intro,
}: WelcomeIntroProps) {
  const cfg: IntroSectionContent = useMemo(
    () => ({
      ...DEFAULT_CMS_DATA.introSection,
      ...(intro ?? {}),
    }),
    [intro]
  );

  const [phase, setPhase] = useState<LoaderPhase>(() =>
    cfg.enabled ? "loading" : "hidden"
  );
  const [displayPercent, setDisplayPercent] = useState(0);
  const [milestones, setMilestones] = useState<ResourceMilestones>({
    fonts: false,
    heroImage: false,
    documentReady: false,
  });

  const barRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const previousOverflowRef = useRef<string | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressRef = useRef({ current: 0, target: 12 });
  const milestoneRef = useRef<ResourceMilestones>({
    fonts: false,
    heroImage: false,
    documentReady: false,
  });

  const releaseBodyScrollLock = useCallback(() => {
    if (previousOverflowRef.current === null) return;
    document.body.style.overflow = previousOverflowRef.current;
    previousOverflowRef.current = null;
  }, []);

  const finishPreloader = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;

    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Ignore storage access errors
    }

    releaseBodyScrollLock();
    document.documentElement.dataset.introStage = "revealing";
    setDisplayPercent(100);
    if (barRef.current) {
      barRef.current.style.transform = "scaleX(1)";
    }
    setPhase("curtain");

    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
    }
    exitTimerRef.current = setTimeout(() => {
      document.documentElement.dataset.introSkip = "1";
      delete document.documentElement.dataset.introStage;
      releaseBodyScrollLock();
      setPhase("hidden");
    }, CURTAIN_EXIT_MS);
  }, [releaseBodyScrollLock]);

  // Keyboard Escape skip
  useEffect(() => {
    if (phase !== "loading") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        finishPreloader();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, finishPreloader]);

  // Real resource tracking + smooth rAF progress interpolation
  useEffect(() => {
    (window as Window & { __sateIntroHydrated?: boolean }).__sateIntroHydrated =
      true;

    if (typeof window === "undefined") return;

    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    if (!cfg.enabled || alreadySeen || prefersReduced) {
      releaseBodyScrollLock();
      document.documentElement.dataset.introSkip = "1";
      delete document.documentElement.dataset.introStage;
      const raf = requestAnimationFrame(() => setPhase("hidden"));
      return () => cancelAnimationFrame(raf);
    }

    delete document.documentElement.dataset.introSkip;
    document.documentElement.dataset.introStage = "playing";
    if (previousOverflowRef.current === null) {
      previousOverflowRef.current = document.body.style.overflow;
    }
    document.body.style.overflow = "hidden";

    const startTime = performance.now();
    let disposed = false;
    let rafId = 0;

    const recalcTarget = () => {
      const m = milestoneRef.current;
      let score = 0;
      if (m.fonts) score += 35;
      if (m.heroImage) score += 45;
      if (m.documentReady) score += 20;
      progressRef.current.target = Math.max(progressRef.current.target, score);
    };

    const markMilestone = (key: keyof ResourceMilestones) => {
      if (disposed || milestoneRef.current[key]) return;
      milestoneRef.current = { ...milestoneRef.current, [key]: true };
      setMilestones(milestoneRef.current);
      recalcTarget();
    };

    // 1. Typography milestone (+35%)
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => markMilestone("fonts")).catch(() => markMilestone("fonts"));
    } else {
      markMilestone("fonts");
    }

    // 2. Hero image preload milestone (+45%)
    const preloadSrc = heroImageUrl || "/main-bg.jpg";
    const img = new window.Image();
    img.src = preloadSrc;
    const resolveHero = () => markMilestone("heroImage");
    if (img.complete) {
      resolveHero();
    } else {
      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(resolveHero).catch(resolveHero);
        } else {
          resolveHero();
        }
      };
      img.onerror = resolveHero;
    }

    // 3. Document ready milestone (+20%)
    const onLoad = () => markMilestone("documentReady");
    if (document.readyState === "complete") {
      markMilestone("documentReady");
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }

    // Safety cap ensures slow external resources never block the page
    const safetyTimer = window.setTimeout(() => {
      if (disposed) return;
      milestoneRef.current = {
        fonts: true,
        heroImage: true,
        documentReady: true,
      };
      setMilestones(milestoneRef.current);
      progressRef.current.target = 100;
    }, SAFETY_CAP_MS);

    let lastShown = -1;
    const tick = (now: number) => {
      if (disposed || completedRef.current) return;
      const elapsed = now - startTime;
      const target = progressRef.current.target;
      const timeCeiling = Math.min(100, (elapsed / MIN_DURATION_MS) * 100);
      const effectiveTarget = Math.min(target, timeCeiling);

      const diff = effectiveTarget - progressRef.current.current;
      if (Math.abs(diff) < 0.4) {
        progressRef.current.current = effectiveTarget;
      } else {
        progressRef.current.current += diff * 0.22;
      }

      const clamped = Math.min(100, Math.max(0, progressRef.current.current));
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${(clamped / 100).toFixed(4)})`;
      }

      const rounded = Math.round(clamped);
      if (rounded !== lastShown) {
        lastShown = rounded;
        setDisplayPercent(rounded);
      }

      if (rounded >= 100 && target >= 100 && elapsed >= MIN_DURATION_MS) {
        finishPreloader();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(safetyTimer);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      window.removeEventListener("load", onLoad);
      releaseBodyScrollLock();
    };
  }, [cfg.enabled, heroImageUrl, finishPreloader, releaseBodyScrollLock]);

  if (!cfg.enabled || phase === "hidden") {
    return null;
  }

  let statusLabel = "Menyiapkan halaman";
  if (!milestones.fonts) {
    statusLabel = "Menyiapkan tipografi";
  } else if (!milestones.heroImage) {
    statusLabel = "Memuat foto utama";
  } else if (!milestones.documentReady) {
    statusLabel = "Menyiapkan tampilan";
  } else {
    statusLabel = "Selesai dimuat";
  }

  const formattedPct = String(displayPercent).padStart(2, "0");

  return (
    <div
      data-welcome-intro-overlay=""
      role="status"
      aria-live="polite"
      aria-label={`Memuat ${storeName}`}
      className={`focus-ring-dark fixed inset-0 z-[100] flex h-dvh w-screen flex-col justify-between overflow-hidden bg-[#170B04] px-5 py-6 text-[#FFF9F0] sm:px-10 sm:py-8 ${
        phase === "curtain" ? "preloader-curtain-exit pointer-events-none" : ""
      }`}
    >
      <div
        aria-hidden="true"
        className="paper-grain pointer-events-none absolute inset-0 opacity-[0.14]"
      />

      {/* Top edge: store identity & accessible skip button */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold uppercase tracking-[0.16em] text-[#E6CFB0]">
            {storeName}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#D8BC95]">
            {heroTagline}
          </p>
        </div>

        {phase === "loading" && (
          <button
            type="button"
            onClick={finishPreloader}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-[#D9A45B]/35 bg-[#1C0D05] px-4 text-xs font-bold text-[#FFF9F0] transition-colors hover:border-[#F2C879] hover:bg-[#2A1508]"
          >
            Lewati
          </button>
        )}
      </div>

      {/* Centerpiece: clean logo mark + tabular percentage counter */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E8D2B0]/70 bg-[#FFF9EE] p-2 shadow-xl sm:h-20 sm:w-20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl || "/logo.png"}
            alt={storeName}
            width={64}
            height={64}
            className="h-full w-full object-contain"
          />
        </div>

        <div className="mt-6 flex items-baseline justify-center gap-1.5">
          <span className="font-display text-[clamp(4.25rem,18vw,8.5rem)] font-bold leading-none tracking-[-0.04em] tabular-nums text-[#FFF9F0]">
            {formattedPct}
          </span>
          <span className="font-display text-2xl font-medium italic text-[#F2C879] sm:text-4xl">
            %
          </span>
        </div>

        <p className="mt-3 text-xs font-medium tracking-wide text-[#E6CFB0] sm:text-sm">
          {statusLabel}
        </p>

        {/* Hairline GPU Progress Track */}
        <div
          role="progressbar"
          aria-label="Progres pemuatan halaman"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={displayPercent}
          className="mt-5 h-[2px] w-full max-w-md overflow-hidden rounded-full bg-white/15"
        >
          <div
            ref={barRef}
            style={{ transform: "scaleX(0)" }}
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#B84E10] to-[#F2C879] will-change-transform"
          />
        </div>

        {/* Real resource milestones */}
        <ul
          aria-label="Tahap pemuatan sumber daya"
          className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-medium"
        >
          {[
            { key: "fonts" as const, label: "Tipografi" },
            { key: "heroImage" as const, label: "Foto Utama" },
            { key: "documentReady" as const, label: "Tampilan" },
          ].map((item) => {
            const done = milestones[item.key];
            return (
              <li
                key={item.key}
                className={`flex items-center gap-1.5 transition-colors duration-200 ${
                  done ? "text-[#F2C879]" : "text-[#D8BC95]"
                }`}
              >
                <svg
                  className="h-3.5 w-3.5 shrink-0"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  {done ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 8.5l3 3 7-7"
                    />
                  ) : (
                    <circle cx="8" cy="8" r="4.5" strokeOpacity="0.65" />
                  )}
                </svg>
                <span>{item.label}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Bottom edge caption */}
      <div className="relative z-10 flex items-center justify-center border-t border-[#D9A45B]/20 pt-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#D8BC95]">
          {cfg.logoCaption?.trim() || "Cita Rasa Warisan Asli Ponorogo"}
        </p>
      </div>
    </div>
  );
}
