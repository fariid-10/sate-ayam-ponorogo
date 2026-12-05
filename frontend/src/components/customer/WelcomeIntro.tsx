"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_CMS_DATA } from "@/lib/cmsDefaults";
import type { IntroSectionContent } from "@/types/tenant";

interface WelcomeIntroProps {
  logoUrl?: string;
  storeName: string;
  heroTagline: string;
  heroTitle?: string;
  heroTitleHighlight: string;
  intro?: IntroSectionContent;
}

type IntroPhase = "hidden" | "text" | "logo" | "pullup" | "curtain";

const INTRO_SESSION_KEY = "sate_intro_seen_v2";

export default function WelcomeIntro({
  logoUrl = "/logo.png",
  storeName,
  heroTagline,
  heroTitle,
  heroTitleHighlight,
  intro,
}: WelcomeIntroProps) {
  const cfg: IntroSectionContent = useMemo(
    () => ({
      ...DEFAULT_CMS_DATA.introSection,
      ...(intro ?? {}),
    }),
    [intro],
  );

  const [phase, setPhase] = useState<IntroPhase>(() =>
    cfg.enabled ? "text" : "hidden"
  );
  const [exitingText, setExitingText] = useState(false);
  const [showReplay, setShowReplay] = useState(false);

  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const pushTimer = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const scheduleBeats = useCallback(() => {
    clearTimers();

    // 4-Beat Silent 60fps Kinetic Sequence:
    // 0ms    : SSR renders Beat 1 immediately on Frame 0 (giant silhouette + headline whip in)
    // 1120ms : Foreground typography whips out upward
    // 1360ms : Sate Logo plaque whips upward into crisp focus
    // 2420ms : Logo fades & pulls rapidly upward with compositor motion smear
    // 2840ms : Curtain pulls upward cleanly as Landing Page rises from bottom to top
    // 3620ms : Sequence completes
    pushTimer(() => setExitingText(true), 1120);
    pushTimer(() => setPhase("logo"), 1360);
    pushTimer(() => setPhase("pullup"), 2420);
    pushTimer(() => {
      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
        } catch {
          // Ignore storage error
        }
      }
      setPhase("curtain");
    }, 2840);
    pushTimer(() => {
      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
        } catch {
          // Ignore storage error
        }
      }
      document.documentElement.dataset.introSkip = "1";
      delete document.documentElement.dataset.introStage;
      setPhase("hidden");
      setShowReplay(true);
    }, 3620);
  }, [clearTimers, pushTimer]);

  const startIntro = useCallback(() => {
    if (!cfg.enabled) {
      setPhase("hidden");
      setShowReplay(false);
      return;
    }

    delete document.documentElement.dataset.introSkip;
    setExitingText(false);
    setPhase("text");
    setShowReplay(false);
    delete document.documentElement.dataset.introSkip;
    document.documentElement.dataset.introStage = "playing";
    scheduleBeats();
    return () => clearTimers();
  }, [cfg.enabled, clearTimers, scheduleBeats]);

  const skipIntro = useCallback(() => {
    clearTimers();
    setPhase("curtain");
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Ignore storage error
    }
    pushTimer(() => {
      document.documentElement.dataset.introSkip = "1";
      delete document.documentElement.dataset.introStage;
      setPhase("hidden");
      setShowReplay(true);
    }, 760);
  }, [clearTimers, pushTimer]);

  // Sync HTML attribute for coordinated bottom-to-top landing reveal + scroll lock
  useEffect(() => {
    const root = document.documentElement;
    if (!cfg.enabled || phase === "hidden" || root.dataset.introSkip === "1") {
      delete root.dataset.introStage;
      return;
    }

    root.dataset.introStage = phase === "curtain" ? "revealing" : "playing";

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [cfg.enabled, phase]);

  // Cleanup attributes and timers on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      delete document.documentElement.dataset.introStage;
    };
  }, [clearTimers]);

  // Keyboard Escape handler
  useEffect(() => {
    if (phase === "hidden" || phase === "curtain") return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        skipIntro();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, skipIntro]);

  // Initial mount check: keep Frame-0 SSR animation seamless on first visit, hide instantly if already seen
  useEffect(() => {
    (window as Window & { __sateIntroHydrated?: boolean }).__sateIntroHydrated =
      true;

    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    if (!cfg.enabled || alreadySeen || prefersReduced) {
      document.documentElement.dataset.introSkip = "1";
      delete document.documentElement.dataset.introStage;
      const rafId = requestAnimationFrame(() => {
        setPhase("hidden");
        setShowReplay(cfg.enabled);
      });
      return () => cancelAnimationFrame(rafId);
    }

    delete document.documentElement.dataset.introSkip;
    document.documentElement.dataset.introStage = "playing";
    scheduleBeats();
    return () => clearTimers();
  }, [cfg.enabled, clearTimers, scheduleBeats]);

  if (!cfg.enabled) {
    return null;
  }

  const silhouettePhrase =
    cfg.silhouetteText.trim() ||
    `${storeName} \u2022 PONOROGO \u2022 BUMBU KACANG SANGRAI`;
  const silhouetteTrack = `${silhouettePhrase} \u2022 ${silhouettePhrase}`;

  const displayHeadline = cfg.headline.trim() || heroTitle?.trim() || storeName;
  const displaySubheadline =
    cfg.subheadline.trim() ||
    heroTitleHighlight.trim() ||
    "Enak, Empuk & Mengenyangkan";
  const displayCaption =
    cfg.logoCaption.trim() || "Cita Rasa Warisan Asli Ponorogo";

  return (
    <>
      {phase !== "hidden" && (
        <div
          data-welcome-intro-overlay=""
          role="dialog"
          aria-modal="true"
          aria-label={`Pembukaan ${storeName}`}
          className={`fixed inset-0 z-[100] flex h-dvh w-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#170B04] via-[#211007] to-[#120702] px-5 py-8 text-amber-50 ${
            phase === "curtain"
              ? "animate-curtain-pull-up pointer-events-none"
              : ""
          }`}
        >
          {/* Lightweight CSS Paper Grain & Warm Radial Glows (Zero Gaussian Filter Cost) */}
          <div
            aria-hidden="true"
            className="paper-grain pointer-events-none absolute inset-0 opacity-[0.18]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_24%_28%,rgba(184,91,20,0.22),transparent_48%),radial-gradient(circle_at_78%_76%,rgba(245,158,11,0.12),transparent_46%)]"
          />

          {/* Giant Moving Silhouette Typography Layers (Bounded Texture Width for 60fps Desktop) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex select-none flex-col justify-between overflow-hidden py-6 sm:py-8"
          >
            <div className="relative w-max whitespace-nowrap animate-silhouette-glide-left">
              {cfg.motionBlurEnabled && (
                <span className="pointer-events-none absolute left-3 top-0 font-display text-[clamp(3.2rem,8vw,6.2rem)] font-bold uppercase leading-none tracking-tighter text-[#A8451A]/[0.04]">
                  {silhouetteTrack}
                </span>
              )}
              <span className="relative font-display text-[clamp(3.2rem,8vw,6.2rem)] font-bold uppercase leading-none tracking-tighter text-[#A8451A]/[0.085]">
                {silhouetteTrack}
              </span>
            </div>

            <div className="relative w-max whitespace-nowrap animate-silhouette-glide-right">
              {cfg.motionBlurEnabled && (
                <span className="pointer-events-none absolute -left-3 top-0 font-display text-[clamp(3.6rem,9vw,7rem)] font-bold italic uppercase leading-none tracking-tighter text-amber-200/[0.025]">
                  {silhouetteTrack}
                </span>
              )}
              <span className="relative font-display text-[clamp(3.6rem,9vw,7rem)] font-bold italic uppercase leading-none tracking-tighter text-amber-200/[0.05]">
                {silhouetteTrack}
              </span>
            </div>

            <div className="relative w-max whitespace-nowrap animate-silhouette-glide-left">
              {cfg.motionBlurEnabled && (
                <span className="pointer-events-none absolute left-3 top-0 font-display text-[clamp(3.2rem,8vw,6.2rem)] font-bold uppercase leading-none tracking-tighter text-[#A8451A]/[0.035]">
                  {silhouetteTrack}
                </span>
              )}
              <span className="relative font-display text-[clamp(3.2rem,8vw,6.2rem)] font-bold uppercase leading-none tracking-tighter text-[#A8451A]/[0.075]">
                {silhouetteTrack}
              </span>
            </div>
          </div>

          {/* Skip Button */}
          {phase !== "curtain" && (
            <button
              type="button"
              onClick={skipIntro}
              aria-label="Lewati intro"
              title="Lewati intro"
              className="absolute right-4 top-4 z-30 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-amber-200/25 bg-[#140903]/85 text-amber-100/90 shadow-lg transition-all hover:scale-105 hover:border-amber-200/45 hover:bg-[#2A1508] hover:text-white active:scale-95 sm:right-6 sm:top-6"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polygon points="5 4 15 12 5 20 5 4" fill="currentColor" />
                <line x1="19" y1="5" x2="19" y2="19" />
              </svg>
            </button>
          )}

          {/* Center Kinetic Stage */}
          <div className="relative z-10 flex w-full max-w-3xl flex-col items-center text-center">
            {/* BEAT 1: Kinetic Foreground Typography + Compositor Echo Trails */}
            {phase === "text" && (
              <div
                className={`flex flex-col items-center space-y-5 ${
                  exitingText ? "animate-kinetic-whip-out" : ""
                }`}
              >
                <div className="animate-kinetic-whip-in-right inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-amber-300/90 sm:text-xs">
                  <span className="h-px w-8 bg-amber-400/60" />
                  <span>{heroTagline}</span>
                  <span className="h-px w-8 bg-amber-400/60" />
                </div>

                <div className="relative">
                  {cfg.motionBlurEnabled && (
                    <span
                      aria-hidden="true"
                      className="animate-kinetic-echo-left pointer-events-none absolute inset-0 select-none font-display text-[clamp(2.4rem,7vw,4.5rem)] font-bold leading-[1.03] tracking-[-0.03em] text-amber-300/35"
                    >
                      {displayHeadline}
                    </span>
                  )}
                  <h2 className="animate-kinetic-whip-in-left relative font-display text-[clamp(2.4rem,7vw,4.5rem)] font-bold leading-[1.03] tracking-[-0.03em] text-[#FFF9F0] drop-shadow-xl">
                    {displayHeadline}
                  </h2>
                </div>

                <div className="relative">
                  {cfg.motionBlurEnabled && (
                    <span
                      aria-hidden="true"
                      className="animate-kinetic-echo-right pointer-events-none absolute inset-0 select-none font-display text-[clamp(1.35rem,3.6vw,2.15rem)] font-medium italic leading-snug text-[#F2C879]/40"
                    >
                      {displaySubheadline}
                    </span>
                  )}
                  <div className="animate-kinetic-whip-in-right relative">
                    <span className="relative inline-block font-display text-[clamp(1.35rem,3.6vw,2.15rem)] font-medium italic leading-snug text-[#F2C879]">
                      {displaySubheadline}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 180 10"
                        preserveAspectRatio="none"
                        className="absolute -bottom-2 left-0 h-2 w-full text-[#D9A45B]/75"
                      >
                        <path
                          d="M2 7c38-5 82-6 176-2"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* BEAT 2 & 3: Sate Logo Plaque -> Pull Up & Fade */}
            {(phase === "logo" ||
              phase === "pullup" ||
              phase === "curtain") && (
              <div className="relative flex flex-col items-center">
                {cfg.motionBlurEnabled && phase !== "logo" && (
                  <div
                    aria-hidden="true"
                    className="animate-logo-echo-up pointer-events-none absolute inset-0 rounded-[1.55rem] border border-[#F2C879]/35 bg-[#FFF9EE]/20"
                  />
                )}
                <div
                  className={
                    phase === "logo"
                      ? "animate-logo-motion-in"
                      : "animate-logo-pull-up"
                  }
                >
                  <div className="relative">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-2.5 rounded-[1.85rem] border border-amber-300/25"
                    />
                    <div className="relative flex flex-col items-center rounded-[1.55rem] border border-[#E8D2B0] bg-[#FFF9EE] px-6 py-5 sm:px-9 sm:py-6 shadow-2xl shadow-black/55">
                      <div
                        aria-hidden="true"
                        className="paper-grain pointer-events-none absolute inset-0 rounded-[1.55rem] opacity-30"
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={logoUrl || "/logo.png"}
                        alt={storeName}
                        className="relative h-16 w-auto object-contain sm:h-20"
                      />
                      <div className="relative mt-3 flex items-center gap-2.5 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-[#8B3E13]">
                        <span
                          aria-hidden="true"
                          className="h-px w-4 bg-[#D9A45B]/70"
                        />
                        <span>{displayCaption}</span>
                        <span
                          aria-hidden="true"
                          className="h-px w-4 bg-[#D9A45B]/70"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Subtle Bottom Gold Edge Hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#D9A45B]/75 to-transparent"
          />
        </div>
      )}

      {/* Bottom-Right Replay Button cleanly aligned beside FloatingWhatsApp on all screens */}
      {showReplay && phase === "hidden" && (
        <button
          type="button"
          onClick={startIntro}
          aria-label="Putar ulang intro"
          title="Putar ulang intro"
          className="group fixed bottom-5 right-[4.75rem] sm:bottom-7 sm:right-24 z-40 flex h-10 w-10 sm:h-11 sm:w-11 cursor-pointer items-center justify-center rounded-full border border-amber-300/25 bg-[#1C0D05]/95 text-amber-100 shadow-lg transition-all hover:scale-105 hover:bg-[#8B3E13] hover:text-white active:scale-95"
        >
          <svg
            className="h-4.5 w-4.5 transition-transform duration-300 group-hover:-rotate-45"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
      )}
    </>
  );
}
