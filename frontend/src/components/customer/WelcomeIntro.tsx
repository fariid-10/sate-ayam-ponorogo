"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { playSateIntroAudio } from "@/lib/sateSoundEngine";

interface WelcomeIntroProps {
  logoUrl?: string;
  storeName: string;
  heroTagline: string;
  heroTitleHighlight: string;
}

const INTRO_SESSION_KEY = "sate_intro_seen_v1";

export default function WelcomeIntro({
  logoUrl = "/logo.png",
  storeName,
  heroTagline,
  heroTitleHighlight,
}: WelcomeIntroProps) {
  const [stage, setStage] = useState<"hidden" | "showing" | "exiting">("hidden");
  const [audioState, setAudioState] = useState<"idle" | "playing" | "blocked">("idle");
  const [ignited, setIgnited] = useState(false);
  const [showReplay, setShowReplay] = useState(false);

  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleAutoExit = useCallback(
    (delayMs: number) => {
      clearTimers();
      exitTimerRef.current = setTimeout(() => {
        setStage("exiting");
        hideTimerRef.current = setTimeout(() => {
          setStage("hidden");
          setShowReplay(true);
        }, 820);
      }, delayMs);
    },
    [clearTimers]
  );

  const startIntro = useCallback(
    (manualTrigger: boolean) => {
      clearTimers();
      setStage("showing");
      setIgnited(manualTrigger);
      setShowReplay(false);

      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
        } catch {
          // ignore
        }
      }

      playSateIntroAudio(storeName).then((status) => {
        setAudioState(status);
        if (manualTrigger || status === "playing") {
          setIgnited(true);
          scheduleAutoExit(3200);
        } else {
          scheduleAutoExit(3800);
        }
      });
    },
    [clearTimers, scheduleAutoExit, storeName]
  );

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      let alreadySeen = false;
      try {
        alreadySeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
      } catch {
        alreadySeen = false;
      }

      if (alreadySeen) {
        setShowReplay(true);
        return;
      }

      startIntro(false);
    });

    return () => {
      cancelAnimationFrame(rafId);
      clearTimers();
    };
  }, [clearTimers, startIntro]);

  const handleIgniteAndEnter = async () => {
    setIgnited(true);
    const status = await playSateIntroAudio(storeName);
    setAudioState(status);
    scheduleAutoExit(2400);
  };

  return (
    <>
      {stage !== "hidden" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pembukaan Sate Ayam Ponorogo Mas Yudi"
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-5 py-8 bg-gradient-to-b from-[#1C0D05] via-[#241107] to-[#120702] text-amber-50 overflow-hidden ${
            stage === "exiting" ? "animate-intro-dissolve pointer-events-none" : ""
          }`}
        >
          {/* Ambient Warm Charcoal Glows */}
          <div
            className={`pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[360px] rounded-full blur-3xl transition-opacity duration-500 ${
              ignited ? "bg-amber-400/20 opacity-100" : "bg-amber-500/12 opacity-80"
            }`}
          />
          <div
            className={`pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 w-[480px] h-[250px] rounded-full blur-3xl transition-all duration-500 ${
              ignited ? "bg-[#EA580C]/35 scale-110" : "bg-[#B85B14]/20 scale-100"
            }`}
          />

          <div className="relative z-10 max-w-xl w-full flex flex-col items-center text-center space-y-6">
            {/* Store Logo without harsh bordered card clutter */}
            <div className="animate-intro-logo-in relative">
              <div className="absolute -inset-6 rounded-full bg-amber-400/10 blur-2xl pointer-events-none" />
              <div className="relative bg-[#FFFBF5]/95 px-7 py-3.5 rounded-2xl shadow-2xl shadow-black/50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl || "/logo.png"}
                  alt={storeName}
                  className="h-14 sm:h-16 w-auto object-contain mx-auto"
                />
              </div>
            </div>

            {/* Interactive Sate Grill Illustration */}
            <div
              onClick={audioState === "blocked" ? handleIgniteAndEnter : undefined}
              className={`relative w-full max-w-[360px] py-1 ${
                audioState === "blocked" ? "cursor-pointer" : ""
              } ${ignited ? "animate-grill-ignite" : ""}`}
            >
              <svg
                viewBox="0 0 360 175"
                className="w-full h-auto overflow-visible"
                aria-hidden="true"
              >
                {/* Rising Smoke Wisps */}
                <g
                  fill="none"
                  stroke={ignited ? "rgba(255, 243, 228, 0.48)" : "rgba(255, 243, 228, 0.32)"}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                >
                  <path d="M110 56 C104 42, 118 32, 112 16" className="animate-smoke-rise" />
                  <path
                    d="M180 50 C174 36, 188 26, 182 10"
                    className="animate-smoke-rise"
                    style={{ animationDelay: "0.7s" }}
                  />
                  <path
                    d="M250 56 C244 42, 258 32, 252 16"
                    className="animate-smoke-rise"
                    style={{ animationDelay: "1.35s" }}
                  />
                </g>

                {/* Floating Ember Sparks */}
                <g fill="#FBBF24">
                  <circle cx="132" cy="108" r={ignited ? "2.8" : "2.1"} className="animate-ember-float" />
                  <circle
                    cx="192"
                    cy="112"
                    r={ignited ? "3.2" : "2.5"}
                    className="animate-ember-float"
                    style={{ animationDelay: "0.55s" }}
                  />
                  <circle
                    cx="236"
                    cy="106"
                    r={ignited ? "2.6" : "2"}
                    className="animate-ember-float"
                    style={{ animationDelay: "1.1s" }}
                  />
                </g>

                {/* Grill Stand & Coal Basin */}
                <path
                  d="M70 112 L290 112 L274 146 L86 146 Z"
                  fill="#2A1508"
                  stroke="#8B3E13"
                  strokeWidth="2.5"
                />
                <rect
                  x="64"
                  y="106"
                  width="232"
                  height="9"
                  rx="4.5"
                  fill="#4A220D"
                  stroke="#B85B14"
                  strokeWidth="1.5"
                />
                <line x1="100" y1="146" x2="92" y2="164" stroke="#6C3C1B" strokeWidth="4" strokeLinecap="round" />
                <line x1="260" y1="146" x2="268" y2="164" stroke="#6C3C1B" strokeWidth="4" strokeLinecap="round" />

                {/* Hot Charcoal Bed */}
                <ellipse cx="180" cy="116" rx="84" ry="8" fill={ignited ? "#B91C1C" : "#7C2D12"} />

                {/* Flickering Charcoal Flames */}
                <g className="animate-flame-flicker">
                  <path d="M108 114 Q116 88 124 114 Z" fill="#EA580C" />
                  <path d="M138 114 Q148 80 158 114 Z" fill="#F59E0B" />
                  <path d="M172 114 Q182 78 192 114 Z" fill="#EA580C" />
                  <path d="M206 114 Q216 82 226 114 Z" fill="#F59E0B" />
                  <path d="M236 114 Q244 90 252 114 Z" fill="#EA580C" />
                </g>

                {/* 5 Ponorogo Flat-Cut Chicken Sate Skewers */}
                {[
                  { x: 108, delay: "0s" },
                  { x: 144, delay: "0.25s" },
                  { x: 180, delay: "0.5s" },
                  { x: 216, delay: "0.75s" },
                  { x: 252, delay: "1s" },
                ].map((skewer, idx) => (
                  <g
                    key={idx}
                    className="animate-sate-flip"
                    style={{ animationDelay: skewer.delay }}
                  >
                    <line
                      x1={skewer.x}
                      y1="44"
                      x2={skewer.x}
                      y2="112"
                      stroke="#FDE68A"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <rect
                      x={skewer.x - 10}
                      y="48"
                      width="20"
                      height="12"
                      rx="5"
                      fill="#9A3412"
                      stroke="#F59E0B"
                      strokeWidth="1"
                    />
                    <rect
                      x={skewer.x - 11}
                      y="62"
                      width="22"
                      height="12"
                      rx="5"
                      fill="#7C2D12"
                      stroke="#FBBF24"
                      strokeWidth="1"
                    />
                    <rect
                      x={skewer.x - 10}
                      y="76"
                      width="20"
                      height="12"
                      rx="5"
                      fill="#9A3412"
                      stroke="#F59E0B"
                      strokeWidth="1"
                    />
                  </g>
                ))}
              </svg>
            </div>

            {/* Editorial Hairline Tagline + Title (No AI pills) */}
            <div className="space-y-2.5 animate-intro-logo-in">
              <div className="inline-flex items-center justify-center gap-3 text-[11px] font-semibold tracking-[0.24em] uppercase text-amber-300/90">
                <span className="w-7 h-px bg-amber-400/60" />
                <span>{heroTagline}</span>
                <span className="w-7 h-px bg-amber-400/60" />
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
                {storeName}
              </h2>

              <p className="font-display italic text-lg sm:text-xl text-amber-300">
                &ldquo;Enak, Empuk &amp; Mengenyangkan&rdquo;
                {heroTitleHighlight ? ` \u2014 ${heroTitleHighlight}` : ""}
              </p>
            </div>

            {/* Interactive Sound Action / Seamless Status */}
            <div className="pt-1">
              {audioState === "blocked" ? (
                <button
                  type="button"
                  onClick={handleIgniteAndEnter}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-gradient-to-r from-[#B85B14] to-[#8B3E13] hover:from-[#A04D0E] hover:to-[#74330F] text-white text-xs sm:text-sm font-bold shadow-xl shadow-orange-950/60 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 16 16">
                    <path d="M11.536 14.01A8.47 8.47 0 0 0 14.026 8a8.47 8.47 0 0 0-2.49-6.01l-.708.707A7.48 7.48 0 0 1 13.025 8c0 2.071-.84 3.946-2.197 5.303z" />
                    <path d="M10.121 12.596A6.48 6.48 0 0 0 12.025 8a6.48 6.48 0 0 0-1.904-4.596l-.707.707A5.48 5.48 0 0 1 11.025 8a5.48 5.48 0 0 1-1.61 3.89z" />
                    <path d="M8.707 11.182A4.5 4.5 0 0 0 10.025 8a4.5 4.5 0 0 0-1.318-3.182L8 5.525A3.5 3.5 0 0 1 9.025 8 3.5 3.5 0 0 1 8 10.475zM6.717 3.55A.5.5 0 0 1 7 4v8a.5.5 0 0 1-.812.39L3.825 10.5H1.5A.5.5 0 0 1 1 10V6a.5.5 0 0 1 .5-.5h2.325l2.363-1.89a.5.5 0 0 1 .529-.06" />
                  </svg>
                  <span>Nyalakan Bara &amp; Masuk</span>
                </button>
              ) : (
                <p className="text-xs tracking-[0.14em] uppercase text-amber-200/75">
                  Membakar sate hangat di atas bara arang...
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Bottom-Left Replay Button (does not collide with FloatingWhatsApp on bottom-right) */}
      {showReplay && stage === "hidden" && (
        <button
          type="button"
          onClick={() => startIntro(true)}
          title="Putar ulang animasi bakar sate & suara"
          className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#1C0D05]/90 hover:bg-[#8B3E13] text-amber-100 border border-amber-400/25 shadow-lg backdrop-blur-md text-xs font-semibold transition-all hover:scale-105 active:scale-95 cursor-pointer"
        >
          <svg className="w-3.5 h-3.5 fill-amber-400 shrink-0" viewBox="0 0 16 16">
            <path d="M8 16c3.314 0 6-2 6-5.5 0-1.5-.5-4-2.5-6 .25 1.5-1.25 2-1.25 2C11 4 9 .5 6 0c.357 2 .5 4-2 6-1.25 1-2 2.729-2 4.5C2 14 4.686 16 8 16" />
          </svg>
          <span>Intro &amp; Suara</span>
        </button>
      )}
    </>
  );
}
