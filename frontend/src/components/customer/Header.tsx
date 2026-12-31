"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { DEFAULT_CMS_DATA, buildWhatsAppUrl } from "@/lib/cmsDefaults";
import { subscribeScrollProgress } from "@/lib/scrollEngine";
import { KineticTextSwap } from "@/components/customer/KineticTextSwap";
import type { LandingCmsContent } from "@/types/tenant";

interface HeaderProps {
  content?: LandingCmsContent;
  hasArticles?: boolean;
}

type SectionKey = "hero" | "keunggulan" | "about" | "menu" | "artikel" | "lokasi";
type NavStage = "top" | "capsule" | "compact";

interface NavItem {
  key: SectionKey;
  index: string;
  label: string;
  href: string;
}

const DESKTOP_COMPACT_W = 168;
const MOBILE_COMPACT_W = 150;
const DESKTOP_CAP_R = 27;
const MOBILE_CAP_R = 26;
const HOVER_CLOSE_DELAY_MS = 240;

export default function Header({
  content = DEFAULT_CMS_DATA,
  hasArticles = false,
}: HeaderProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const [navStage, setNavStage] = useState<NavStage>(() =>
    isHome ? "top" : "capsule"
  );
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionKey>("hero");
  const [isHoverExpanded, setIsHoverExpanded] = useState(false);
  const [isPinnedExpanded, setIsPinnedExpanded] = useState(false);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  const shellFrameRef = useRef<HTMLDivElement | null>(null);
  const wideControlsRef = useRef<HTMLDivElement | null>(null);
  const badgeBtnRef = useRef<HTMLButtonElement | null>(null);
  const badgeRingRef = useRef<SVGRectElement | null>(null);
  const capsuleProgressRef = useRef<HTMLDivElement | null>(null);
  const mobileTopTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeSheetBtnRef = useRef<HTMLButtonElement | null>(null);
  const mobileSheetOverlayRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const hoverCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stageRef = useRef<NavStage>(isHome ? "top" : "capsule");
  const backToTopRef = useRef(false);
  const activeSectionRef = useRef<SectionKey>("hero");
  const sectionOffsetsRef = useRef<Array<{ key: SectionKey; top: number }>>([]);
  const lastProgressRef = useRef(0);

  const waUrl = buildWhatsAppUrl(
    content.whatsappNo,
    content.whatsappDefaultMessage
  );

  const locations = content.locationsSection?.locations || [];
  const mobileHoursText =
    locations.length > 0
      ? locations
          .map((loc) => loc.time)
          .filter(Boolean)
          .join(" / ")
      : `${content.footerHoursMorningTime} / ${content.footerHoursEveningTime}`;

  const navLinks: NavItem[] = useMemo(() => {
    const items: Array<{ key: SectionKey; label: string; href: string }> = [
      { key: "hero", label: "Beranda", href: "/#hero" },
      { key: "keunggulan", label: "Keunggulan", href: "/#keunggulan" },
      { key: "about", label: "Cerita", href: "/#about" },
      { key: "menu", label: "Menu", href: "/#menu" },
      ...(hasArticles
        ? [{ key: "artikel" as const, label: "Artikel", href: "/#artikel" }]
        : []),
      { key: "lokasi", label: "Lokasi", href: "/#lokasi" },
    ];
    return items.map((item, idx) => ({
      ...item,
      index: String(idx).padStart(2, "0"),
    }));
  }, [hasArticles]);

  const effectiveActive: SectionKey | "" =
    pathname.startsWith("/artikel") && hasArticles
      ? "artikel"
      : isHome
        ? activeSection
        : "";

  const activeNavItem =
    navLinks.find((item) => item.key === effectiveActive) ?? navLinks[0];

  const isExpandedFromCompact = isHoverExpanded || isPinnedExpanded;
  const isCompactCollapsed = navStage === "compact" && !isExpandedFromCompact;
  const isCapsuleVisual =
    navStage === "capsule" || (navStage === "compact" && isExpandedFromCompact);

  const clearHoverCloseTimer = useCallback(() => {
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  const closeAllMenus = useCallback(() => {
    clearHoverCloseTimer();
    setIsHoverExpanded(false);
    setIsPinnedExpanded(false);
    setIsMobileSheetOpen(false);
  }, [clearHoverCloseTimer]);

  const collapseCompact = useCallback(() => {
    clearHoverCloseTimer();
    setIsHoverExpanded(false);
    setIsPinnedExpanded(false);
  }, [clearHoverCloseTimer]);

  const handleHoverEnter = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (typeof window === "undefined") return;
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        return;
      }
      if (stageRef.current !== "compact") return;
      clearHoverCloseTimer();
      setIsHoverExpanded(true);
    },
    [clearHoverCloseTimer]
  );

  const handleShellPointerEnter = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      clearHoverCloseTimer();
    },
    [clearHoverCloseTimer]
  );

  const handleShellPointerLeave = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (stageRef.current !== "compact" || isPinnedExpanded) return;
      clearHoverCloseTimer();
      hoverCloseTimerRef.current = setTimeout(() => {
        hoverCloseTimerRef.current = null;
        setIsHoverExpanded(false);
      }, HOVER_CLOSE_DELAY_MS);
    },
    [clearHoverCloseTimer, isPinnedExpanded]
  );

  const toggleMobileSheet = useCallback((trigger?: HTMLElement | null) => {
    setIsMobileSheetOpen((prev) => {
      if (!prev) {
        lastFocusedRef.current =
          trigger ??
          (document.activeElement as HTMLElement | null) ??
          badgeBtnRef.current ??
          mobileTopTriggerRef.current;
      }
      return !prev;
    });
  }, []);

  useEffect(() => {
    return () => clearHoverCloseTimer();
  }, [clearHoverCloseTimer]);

  useEffect(() => {
    document.documentElement.classList.add("customer-no-scrollbar");
    return () => {
      document.documentElement.classList.remove("customer-no-scrollbar");
    };
  }, []);

  // Measure capsule frame width once on mount/resize and expose GPU transform CSS variables
  useEffect(() => {
    const frame = shellFrameRef.current;
    if (!frame || typeof window === "undefined") return;

    const updateVars = () => {
      const fullW = frame.clientWidth || 1024;
      const isDesktop = window.innerWidth >= 640;
      const compactW = isDesktop ? DESKTOP_COMPACT_W : MOBILE_COMPACT_W;
      const capR = isDesktop ? DESKTOP_CAP_R : MOBILE_CAP_R;
      const dx = Math.max(0, (fullW - compactW) / 2);
      const midExpanded = Math.max(1, fullW - 2 * capR + 2);
      const midCompact = Math.max(1, compactW - 2 * capR + 2);
      const midScale = Math.min(1, midCompact / midExpanded);
      const logoPadExpanded =
        window.innerWidth >= 1024 ? 24 : window.innerWidth >= 640 ? 16 : 14;
      const logoPadCompact = isDesktop ? 14 : 12;
      const logoDx = Math.max(0, dx + logoPadCompact - logoPadExpanded);

      frame.style.setProperty("--pill-dx", `${dx.toFixed(2)}px`);
      frame.style.setProperty("--pill-mid-scale", midScale.toFixed(5));
      frame.style.setProperty("--pill-logo-dx", `${logoDx.toFixed(2)}px`);
      frame.style.setProperty(
        "--pill-compact-inset",
        `${(dx + logoPadCompact).toFixed(2)}px`
      );
    };

    updateVars();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateVars);
      ro.observe(frame);
    } else {
      window.addEventListener("resize", updateVars, { passive: true });
    }
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateVars);
    };
  }, []);

  // Fast 3-stage scroll transitions driven by shared zero-thrash scrollEngine
  useEffect(() => {
    return subscribeScrollProgress(({ y, progress }) => {
      lastProgressRef.current = progress;

      if (badgeRingRef.current) {
        const offset = 100 * (1 - progress);
        badgeRingRef.current.style.strokeDashoffset = offset.toFixed(2);
      }
      if (capsuleProgressRef.current) {
        capsuleProgressRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      let nextStage: NavStage;
      if (!isHome) {
        nextStage = y > 140 ? "compact" : "capsule";
      } else if (y <= 48) {
        nextStage = "top";
      } else if (y <= 460) {
        nextStage = "capsule";
      } else {
        nextStage = "compact";
      }

      if (nextStage !== stageRef.current) {
        stageRef.current = nextStage;
        setNavStage(nextStage);
        if (nextStage !== "compact") {
          clearHoverCloseTimer();
          setIsHoverExpanded(false);
          setIsPinnedExpanded(false);
        }
      }

      const nextBackToTop = y > 460;
      if (nextBackToTop !== backToTopRef.current) {
        backToTopRef.current = nextBackToTop;
        setShowBackToTop(nextBackToTop);
      }

      if (isHome) {
        if (y <= 48) {
          if (activeSectionRef.current !== "hero") {
            activeSectionRef.current = "hero";
            setActiveSection("hero");
          }
        } else if (sectionOffsetsRef.current.length > 0) {
          const offsets = sectionOffsetsRef.current;
          const marker = y + 320;
          let matched: SectionKey = offsets[0].key;
          for (let i = 0; i < offsets.length; i += 1) {
            if (offsets[i].top <= marker) {
              matched = offsets[i].key;
            }
          }
          if (matched !== activeSectionRef.current) {
            activeSectionRef.current = matched;
            setActiveSection(matched);
          }
        }
      }
    });
  }, [isHome, clearHoverCloseTimer]);

  // Sync SVG progress offset and inert states whenever expansion changes
  useEffect(() => {
    if (badgeRingRef.current) {
      badgeRingRef.current.style.strokeDashoffset = (
        100 *
        (1 - lastProgressRef.current)
      ).toFixed(2);
    }
    if (capsuleProgressRef.current) {
      capsuleProgressRef.current.style.transform = `scaleX(${lastProgressRef.current.toFixed(4)})`;
    }
    if (wideControlsRef.current) {
      (wideControlsRef.current as HTMLElement & { inert: boolean }).inert =
        isCompactCollapsed;
    }
    if (badgeBtnRef.current) {
      (badgeBtnRef.current as HTMLElement & { inert: boolean }).inert =
        !isCompactCollapsed;
    }
  }, [isCompactCollapsed, navStage]);

  // Deterministic unstuck document-offset scroll-spy (immune to position: sticky!)
  useEffect(() => {
    if (!isHome || typeof window === "undefined") return;

    const sectionOrder: SectionKey[] = navLinks.map((item) => item.key);

    const measureOffsets = () => {
      const scrollY = window.scrollY || 0;
      const stickyNodes =
        document.querySelectorAll<HTMLElement>("[data-sticky-stack]");
      const saved: Array<[HTMLElement, string, string]> = [];
      stickyNodes.forEach((node) => {
        saved.push([node, node.style.position, node.style.top]);
        node.style.position = "relative";
        node.style.top = "0px";
      });

      const nextOffsets: Array<{ key: SectionKey; top: number }> = [];
      try {
        for (const key of sectionOrder) {
          const el = document.getElementById(key);
          if (el) {
            nextOffsets.push({
              key,
              top: el.getBoundingClientRect().top + scrollY,
            });
          }
        }
      } finally {
        for (let i = 0; i < saved.length; i += 1) {
          saved[i][0].style.position = saved[i][1];
          saved[i][0].style.top = saved[i][2];
        }
      }

      sectionOffsetsRef.current = nextOffsets;
      if (scrollY <= 48) {
        if (activeSectionRef.current !== "hero") {
          activeSectionRef.current = "hero";
          setActiveSection("hero");
        }
      } else if (nextOffsets.length > 0) {
        const marker = scrollY + 320;
        let matched: SectionKey = nextOffsets[0].key;
        for (let i = 0; i < nextOffsets.length; i += 1) {
          if (nextOffsets[i].top <= marker) {
            matched = nextOffsets[i].key;
          }
        }
        if (matched !== activeSectionRef.current) {
          activeSectionRef.current = matched;
          setActiveSection(matched);
        }
      }
    };

    measureOffsets();
    window.addEventListener("resize", measureOffsets, { passive: true });
    window.addEventListener("load", measureOffsets, { passive: true });

    let ro: ResizeObserver | null = null;
    let roTimer: ReturnType<typeof setTimeout> | null = null;
    if (typeof ResizeObserver !== "undefined" && document.body) {
      ro = new ResizeObserver(() => {
        if (roTimer) return;
        roTimer = setTimeout(() => {
          roTimer = null;
          measureOffsets();
        }, 180);
      });
      ro.observe(document.body);
    }

    return () => {
      if (roTimer) clearTimeout(roTimer);
      ro?.disconnect();
      window.removeEventListener("resize", measureOffsets);
      window.removeEventListener("load", measureOffsets);
    };
  }, [isHome, navLinks]);

  // Keep closed Mobile Floating Pocket Sheet completely inert for assistive tech & keyboard
  useEffect(() => {
    if (mobileSheetOverlayRef.current) {
      (mobileSheetOverlayRef.current as HTMLElement & { inert: boolean }).inert =
        !isMobileSheetOpen;
    }
  }, [isMobileSheetOpen]);

  // Collapse expanded desktop capsule on Escape / outside click
  useEffect(() => {
    if (!isExpandedFromCompact || navStage !== "compact") return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        collapseCompact();
        requestAnimationFrame(() => badgeBtnRef.current?.focus());
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        shellFrameRef.current &&
        !shellFrameRef.current.contains(event.target as Node)
      ) {
        collapseCompact();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [isExpandedFromCompact, navStage, collapseCompact]);

  // Focus trap + Escape + focus return for mobile Floating Editorial Pocket Sheet
  useEffect(() => {
    if (!isMobileSheetOpen) return;

    const prevOverflow = document.body.style.overflow;
    const triggerSnapshot = badgeBtnRef.current ?? mobileTopTriggerRef.current;
    document.body.style.overflow = "hidden";

    const focusRaf = requestAnimationFrame(() => {
      closeSheetBtnRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsMobileSheetOpen(false);
        return;
      }

      if (event.key !== "Tab" || !sheetRef.current) return;
      const focusable = sheetRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey) {
        if (
          document.activeElement === first ||
          !sheetRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          last.focus();
        }
      } else if (
        document.activeElement === last ||
        !sheetRef.current.contains(document.activeElement)
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(focusRaf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      const returnTarget = lastFocusedRef.current ?? triggerSnapshot;
      if (returnTarget && document.body.contains(returnTarget)) {
        returnTarget.focus();
      }
    };
  }, [isMobileSheetOpen]);

  const scrollToTop = () => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  // Pure GPU transform values (ZERO width / height / padding animation!)
  const leftCapTransform = isCompactCollapsed
    ? "translate3d(var(--pill-dx, 428px), 0, 0)"
    : "translate3d(0, 0, 0)";
  const rightCapTransform = isCompactCollapsed
    ? "translate3d(calc(var(--pill-dx, 428px) * -1), 0, 0)"
    : "translate3d(0, 0, 0)";
  const middleTransform = isCompactCollapsed
    ? "scaleX(var(--pill-mid-scale, 0.1175))"
    : "scaleX(1)";
  const logoTransform = isCompactCollapsed
    ? "translate3d(var(--pill-logo-dx, 418px), 0, 0)"
    : "translate3d(0, 0, 0)";

  const gpuEase = "duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)]";

  return (
    <>
      <header className="focus-ring-dark pointer-events-none fixed inset-x-0 top-0 z-[80]">
        {/* Subtle top gradient scrim visible only at top hero stage */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#170B04]/90 via-[#170B04]/45 to-transparent transition-opacity duration-300 motion-reduce:transition-none ${
            navStage === "top" ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* ============================================================
            100% GPU COMPOSITOR 3-PART MORPHING CAPSULE
            Zero width/height/padding animation: ONLY translate3d, scaleX, opacity!
            Desktop hover opens compact badge smoothly; click pins it open.
            ============================================================ */}
        <div className="relative flex justify-center px-3 pt-3 sm:px-6 sm:pt-4 md:px-10">
          <div
            ref={shellFrameRef}
            data-nav-shell=""
            data-nav-stage={isCompactCollapsed ? "compact" : navStage}
            data-nav-expanded={isExpandedFromCompact ? "true" : "false"}
            onPointerEnter={handleShellPointerEnter}
            onPointerLeave={handleShellPointerLeave}
            className={`group relative h-[52px] w-full max-w-[1024px] sm:h-[54px] ${
              isCompactCollapsed ? "pointer-events-none" : "pointer-events-auto"
            }`}
          >
            {/* True Rounded-Pill Shadow (Wide Capsule): opacity-only GPU fade, zero scaleX corner distortion */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 rounded-full shadow-[0_12px_28px_-8px_rgba(28,13,5,0.38),0_4px_10px_-3px_rgba(28,13,5,0.18)] transition-opacity motion-reduce:transition-none ${
                isCapsuleVisual
                  ? "opacity-100 duration-[220ms] delay-[140ms]"
                  : "opacity-0 duration-[100ms]"
              }`}
            />

            {/* True Rounded-Pill Shadow (Compact Badge): exact pill silhouette matching 168x54 / 150x52 */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute left-1/2 top-0 h-full w-[150px] -translate-x-1/2 rounded-full shadow-[0_10px_24px_-6px_rgba(28,13,5,0.42),0_3px_8px_-2px_rgba(28,13,5,0.2)] transition-opacity motion-reduce:transition-none sm:w-[168px] ${
                isCompactCollapsed
                  ? "opacity-100 duration-[220ms] delay-[180ms]"
                  : "opacity-0 duration-[90ms]"
              }`}
            />

            {/* 3-Part GPU Pill Surface (zero seam, crisp 1px borders at every frame) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none ${
                navStage === "top" ? "opacity-0" : "opacity-100"
              }`}
            >
              {/* Middle Strip (scaleX only; border-y stays crisp 1px!) */}
              <div
                style={{ transform: middleTransform }}
                className={`absolute inset-y-0 left-[25px] right-[25px] origin-center border-y border-[#D9A45B]/35 bg-[#1C0D05] will-change-transform transition-transform ${gpuEase} motion-reduce:transition-none sm:left-[26px] sm:right-[26px]`}
              />
              {/* Left Rounded End-Cap (translate3d only!) */}
              <div
                style={{ transform: leftCapTransform }}
                className={`absolute inset-y-0 left-0 z-10 w-[26px] rounded-l-full border-y border-l border-[#D9A45B]/35 bg-[#1C0D05] will-change-transform transition-[transform,border-color] ${gpuEase} motion-reduce:transition-none sm:w-[27px] ${
                  isCompactCollapsed ? "group-hover:border-[#F2C879]/75" : ""
                }`}
              />
              {/* Right Rounded End-Cap (translate3d only!) */}
              <div
                style={{ transform: rightCapTransform }}
                className={`absolute inset-y-0 right-0 z-10 w-[26px] rounded-r-full border-y border-r border-[#D9A45B]/35 bg-[#1C0D05] will-change-transform transition-[transform,border-color] ${gpuEase} motion-reduce:transition-none sm:w-[27px] ${
                  isCompactCollapsed ? "group-hover:border-[#F2C879]/75" : ""
                }`}
              />
            </div>

            {/* Fixed-Size Perimeter Contour SVG Progress Border (never stretched!) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 168 54"
              className={`pointer-events-none absolute left-1/2 top-1/2 z-20 h-[52px] w-[150px] -translate-x-1/2 -translate-y-1/2 transition-opacity motion-reduce:transition-none sm:h-[54px] sm:w-[168px] ${
                isCompactCollapsed
                  ? "opacity-100 duration-[240ms] delay-[200ms]"
                  : "opacity-0 duration-[80ms]"
              }`}
            >
              <rect
                x="1.5"
                y="1.5"
                width="165"
                height="51"
                rx="25.5"
                ry="25.5"
                fill="none"
                stroke="rgba(242, 200, 121, 0.14)"
                strokeWidth="1.5"
              />
              <rect
                ref={badgeRingRef}
                x="1.5"
                y="1.5"
                width="165"
                height="51"
                rx="25.5"
                ry="25.5"
                pathLength={100}
                fill="none"
                stroke="#F2C879"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="100"
                strokeDashoffset="100"
              />
            </svg>

            {/* Slim GPU Scroll Progress Hairline inside expanded capsule */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-7 bottom-0 z-20 h-[2px] overflow-hidden rounded-full bg-white/10 transition-opacity motion-reduce:transition-none ${
                isCapsuleVisual
                  ? "opacity-100 duration-[240ms] delay-[160ms]"
                  : "opacity-0 duration-[90ms]"
              }`}
            >
              <div
                ref={capsuleProgressRef}
                style={{ transform: "scaleX(0)" }}
                className="h-full w-full origin-left bg-gradient-to-r from-[#B84E10] to-[#F2C879] will-change-transform"
              />
            </div>

            {/* SINGLE PERSISTENT LOGO (glides strictly via GPU translate3d!) */}
            <div
              style={{ transform: logoTransform }}
              className={`absolute inset-y-0 left-3.5 z-30 flex items-center will-change-transform transition-transform ${gpuEase} motion-reduce:transition-none sm:left-4 lg:left-6 ${
                isCompactCollapsed ? "pointer-events-none" : ""
              }`}
            >
              <Link
                href="/"
                onClick={closeAllMenus}
                tabIndex={isCompactCollapsed ? -1 : 0}
                aria-hidden={isCompactCollapsed || undefined}
                aria-label={`Beranda ${content.storeName}`}
                className="flex shrink-0 items-center transition-transform duration-200 hover:scale-[1.03]"
              >
                <Image
                  src={content.logoUrl || "/logo.png"}
                  alt={content.storeName}
                  width={160}
                  height={50}
                  className="h-8 w-auto object-contain sm:h-9"
                  priority
                />
              </Link>
            </div>

            {/* WIDE CONTROLS ROW (pure GPU opacity + scale3d, never wraps or crushes!) */}
            <div
              ref={wideControlsRef}
              className={`absolute inset-0 z-20 flex items-center justify-end px-3.5 sm:px-4 lg:px-6 will-change-[opacity,transform] transition-[opacity,transform] motion-reduce:transition-none ${
                isCompactCollapsed
                  ? "pointer-events-none scale-[0.96] opacity-0 duration-[150ms] ease-out"
                  : "pointer-events-auto scale-100 opacity-100 duration-[280ms] delay-[130ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              }`}
            >
              {/* Desktop spacer for logo slot */}
              <span
                aria-hidden="true"
                className="hidden shrink-0 md:block md:w-[86px] lg:w-[136px]"
              />

              {/* Desktop Navigation Links */}
              <nav
                aria-label="Navigasi utama"
                className="mx-auto hidden items-center whitespace-nowrap font-medium tracking-wide text-[#FFF9F0] md:flex md:gap-3 md:text-[12px] lg:gap-7 lg:text-[14px]"
              >
                {navLinks.map((item) => {
                  const isActive = effectiveActive === item.key;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={collapseCompact}
                      aria-current={isActive ? "location" : undefined}
                      className={`group/link relative whitespace-nowrap py-1.5 transition-colors ${
                        isActive
                          ? "font-semibold text-[#F2C879]"
                          : "text-[#FDEBD0] hover:text-[#FFF9F0]"
                      }`}
                    >
                      <KineticTextSwap>{item.label}</KineticTextSwap>
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-0 bottom-0 h-[1.5px] origin-left rounded-full bg-[#F2C879] transition-transform duration-300 ${
                          isActive
                            ? "scale-x-100"
                            : "scale-x-0 group-hover/link:scale-x-100"
                        }`}
                      />
                    </Link>
                  );
                })}
              </nav>

              {/* Desktop CTAs */}
              <div className="hidden shrink-0 items-center gap-1.5 md:flex lg:gap-2">
                <Link
                  href="/cart"
                  onClick={collapseCompact}
                  className="inline-flex min-h-[38px] items-center justify-center whitespace-nowrap rounded-full border border-[#D9A45B]/35 bg-[#1C0D05]/75 px-3 text-[11px] font-semibold text-[#FFF9F0] transition-colors hover:border-[#F2C879] hover:bg-[#2A1508] lg:px-3.5 lg:text-xs"
                >
                  Pesan Mandiri
                </Link>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={collapseCompact}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#E8D2B0] bg-[#FFF8E7] px-3 text-[11px] font-bold text-[#1C0D05] transition-colors hover:bg-white lg:px-4 lg:text-xs"
                >
                  <svg
                    className="h-3.5 w-3.5 shrink-0 fill-[#15803D]"
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                  >
                    <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                  </svg>
                  <span>Pesan Sekarang</span>
                </a>

                {navStage === "compact" && isPinnedExpanded && (
                  <button
                    type="button"
                    onClick={() => {
                      collapseCompact();
                      requestAnimationFrame(() => badgeBtnRef.current?.focus());
                    }}
                    aria-label="Perkecil kembali menjadi logo"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#FDEBD0] transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                )}
              </div>

              {/* Mobile Hamburger-Free Interactive Chapter Pill Trigger */}
              <button
                ref={mobileTopTriggerRef}
                type="button"
                onClick={(e) => toggleMobileSheet(e.currentTarget)}
                aria-label="Buka navigasi halaman"
                aria-expanded={isMobileSheetOpen}
                aria-controls="mobile-nav-sheet"
                className="inline-flex min-h-[42px] max-w-[196px] shrink-0 items-center gap-2 rounded-full border border-[#D9A45B]/40 bg-[#2A1508]/92 px-3.5 text-xs font-bold text-[#FFF9F0] transition-colors hover:border-[#F2C879] active:scale-[0.97] md:hidden"
              >
                <span className="font-display text-[11px] font-bold tabular-nums text-[#F2C879]">
                  {activeNavItem.index}
                </span>
                <span className="min-w-0 truncate">{activeNavItem.label}</span>
                <svg
                  className={`h-3.5 w-3.5 shrink-0 text-[#F2C879] transition-transform duration-200 ${
                    isMobileSheetOpen ? "rotate-180" : "rotate-0"
                  }`}
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5.5 7.5 10 12l4.5-4.5" />
                </svg>
              </button>
            </div>

            {/* COMPACT RIGHT INDICATOR (sits inside fixed compact center zone) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute left-1/2 top-1/2 z-30 flex w-[150px] -translate-x-1/2 -translate-y-1/2 items-center justify-end pr-3 transition-[opacity,transform] motion-reduce:transition-none sm:w-[168px] sm:pr-3.5 ${
                isCompactCollapsed
                  ? "translate-y-[-50%] opacity-100 duration-[240ms] delay-[190ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  : "translate-y-[-46%] opacity-0 duration-[90ms] ease-out"
              }`}
            >
              <span className="mr-2 h-5 w-px shrink-0 bg-[#D9A45B]/30 sm:mr-2.5" />
              <span className="flex shrink-0 items-center gap-0.5 text-[#F2C879]">
                <span className="font-display text-[11px] font-bold tabular-nums">
                  {activeNavItem.index}
                </span>
                <svg
                  className={`h-3 w-3 transition-transform duration-200 ${
                    isMobileSheetOpen ? "rotate-180" : "rotate-0"
                  }`}
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5.5 7.5 10 12l4.5-4.5" />
                </svg>
              </span>
            </div>

            {/* COMPACT HIT TARGET (hover opens on desktop; click pins desktop / opens mobile sheet) */}
            <button
              ref={badgeBtnRef}
              type="button"
              tabIndex={isCompactCollapsed ? 0 : -1}
              aria-hidden={!isCompactCollapsed || undefined}
              onPointerEnter={handleHoverEnter}
              onClick={(e) => {
                if (typeof window !== "undefined" && window.innerWidth < 768) {
                  toggleMobileSheet(e.currentTarget);
                } else {
                  clearHoverCloseTimer();
                  setIsPinnedExpanded(true);
                  setIsHoverExpanded(true);
                }
              }}
              aria-label={`Buka menu navigasi ${content.storeName}`}
              aria-expanded={isExpandedFromCompact || isMobileSheetOpen}
              aria-controls={isMobileSheetOpen ? "mobile-nav-sheet" : undefined}
              className={`absolute left-1/2 top-0 z-40 h-full w-[150px] -translate-x-1/2 rounded-full sm:w-[168px] ${
                isCompactCollapsed ? "pointer-events-auto" : "pointer-events-none"
              }`}
            />
          </div>
        </div>
      </header>

      {/* ================================================================
          MOBILE FLOATING EDITORIAL POCKET SHEET (Zero Hamburger / Zero Sidebar)
          ================================================================ */}
      <div
        ref={mobileSheetOverlayRef}
        className={`fixed inset-0 z-[90] transition-opacity duration-[250ms] md:hidden ${
          isMobileSheetOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        aria-hidden={!isMobileSheetOpen}
      >
        <div
          onClick={closeAllMenus}
          className="fixed inset-0 bg-[#120702]/65"
        />

        <div
          ref={sheetRef}
          id="mobile-nav-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi halaman"
          className={`focus-ring-dark fixed inset-x-3 top-[70px] mx-auto max-h-[calc(100dvh-86px)] w-auto max-w-[380px] origin-top overflow-y-auto rounded-[1.75rem] border border-[#D9A45B]/30 bg-[#170B04]/[0.98] p-4 text-[#FFF9F0] shadow-[0_24px_60px_-12px_rgba(12,5,1,0.85)] transition-[transform,opacity] duration-[320ms] ease-[cubic-bezier(0.34,1.25,0.64,1)] motion-reduce:transition-none ${
            isMobileSheetOpen
              ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
              : "pointer-events-none -translate-y-3 scale-[0.92] opacity-0"
          }`}
        >
          {/* Compact Header Row */}
          <div className="flex items-center justify-between gap-3 border-b border-[#D9A45B]/20 pb-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Image
                src={content.logoUrl || "/logo.png"}
                alt={content.storeName}
                width={84}
                height={32}
                className="h-7 w-auto shrink-0 object-contain"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#F2C879]">
                  Jelajah Halaman
                </p>
                <p className="truncate text-[11px] text-[#D8BC95]">
                  {content.storeName}
                </p>
              </div>
            </div>

            <button
              ref={closeSheetBtnRef}
              type="button"
              onClick={closeAllMenus}
              aria-label="Tutup navigasi"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D9A45B]/35 bg-[#2A1508]/80 text-[#FFF9F0] transition-colors hover:border-[#F2C879] hover:bg-[#3B1E0B]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* 2-Column Interactive Chapter Tile Grid */}
          <nav aria-label="Daftar bagian halaman" className="mt-3">
            <ul className="grid grid-cols-2 gap-2">
              {navLinks.map((item) => {
                const isActive = effectiveActive === item.key;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={closeAllMenus}
                      aria-current={isActive ? "location" : undefined}
                      className={`flex min-h-[68px] flex-col justify-between rounded-2xl border px-3 py-2.5 transition-colors ${
                        isActive
                          ? "border-[#F2C879]/65 bg-[#2A1508] text-[#FFF9F0]"
                          : "border-[#D9A45B]/20 bg-white/[0.04] text-[#FDEBD0] hover:border-[#D9A45B]/50 hover:bg-white/[0.08]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-display text-xs font-bold tabular-nums ${
                            isActive ? "text-[#F2C879]" : "text-[#D8BC95]"
                          }`}
                        >
                          {item.index}
                        </span>
                        {isActive && (
                          <span className="rounded-md border border-[#F2C879]/40 bg-[#F2C879]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-[#F2C879]">
                            Aktif
                          </span>
                        )}
                      </div>
                      <span
                        className={`mt-1 truncate font-display text-base leading-tight ${
                          isActive ? "font-bold text-[#F2C879]" : "font-semibold"
                        }`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Split CTA Row */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              href="/cart"
              onClick={closeAllMenus}
              className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#D9A45B]/40 bg-[#2A1508] px-3 text-center text-xs font-bold text-[#FFF9F0] transition-colors hover:border-[#F2C879] hover:bg-[#3B1E0B]"
            >
              Pesan Mandiri
            </Link>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeAllMenus}
              className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#FFF3DC] px-3 text-center text-xs font-bold text-[#1C0D05] transition-colors hover:bg-white"
            >
              Pesan via WA
            </a>
          </div>

          {/* Compact Operational Footer Strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[#D9A45B]/15 pt-2.5 text-[11px] text-[#D8BC95]">
            <p className="font-semibold tabular-nums">{content.whatsappDisplay}</p>
            <p className="tabular-nums">{mobileHoursText}</p>
          </div>
        </div>
      </div>

      {/* BACK-TO-TOP BUTTON (above all stacked sections, cleanly above FloatingWhatsApp) */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Kembali ke atas"
        title="Kembali ke atas"
        tabIndex={showBackToTop ? 0 : -1}
        className={`focus-ring-dark group fixed bottom-[76px] right-4 z-[65] flex h-11 w-11 items-center justify-center rounded-full border border-[#D9A45B]/45 bg-[#170B04] text-[#F2C879] shadow-lg shadow-black/30 transition-[opacity,transform,background-color] duration-300 hover:-translate-y-0.5 hover:bg-[#8B3E13] hover:text-white active:scale-95 sm:bottom-[92px] sm:right-6 ${
          showBackToTop
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        <svg
          className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 19V5" />
          <path d="m5 12 7-7 7 7" />
        </svg>
      </button>
    </>
  );
}
