"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { DEFAULT_CMS_DATA, buildWhatsAppUrl } from "@/lib/cmsDefaults";
import ParallaxLayer from "@/components/customer/ParallaxLayer";
import SpotlightCard from "@/components/customer/SpotlightCard";
import ScrollReveal from "@/components/customer/ScrollReveal";
import SectionHeading from "@/components/customer/SectionHeading";
import type {
  MenuShowcaseCardItem,
  MenuShowcaseSectionContent,
} from "@/types/tenant";

const AUTO_SCROLL_INTERVAL_MS = 2600;
const DEFAULT_CARD_GAP_PX = 20;
const LOOP_COPIES = 5;
const MIDDLE_COPY = 2;
const SPRING_STIFFNESS = 92;
const SPRING_DAMPING = 18.5;

const CATERING_ICONS = [
  <svg key="0" className="h-5 w-5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8.186 1.113a.5.5 0 0 0-.372 0L1.846 3.5l2.404.961L10.404 2zm3.564 1.426L5.596 5 8 5.961 14.154 3.5zm3.25 1.7-6.5 2.6v7.922l6.5-2.6V4.24zM7.5 14.762V6.838L1 4.239v7.923zM7.443.184a1.5 1.5 0 0 1 1.114 0l6.29 2.518a.5.5 0 0 1 .307.46v9.066a1.5 1.5 0 0 1-.94 1.393l-6.5 2.6a1.5 1.5 0 0 1-1.128 0l-6.5-2.6A1.5 1.5 0 0 1 0 13.228V4.162a.5.5 0 0 1 .307-.46z" />
  </svg>,
  <svg key="1" className="h-5 w-5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M6.5 1A1.5 1.5 0 0 0 5 2.5V3H1.5A1.5 1.5 0 0 0 0 4.5v8A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 14.5 3H11v-.5A1.5 1.5 0 0 0 9.5 1zm0 1h3a.5.5 0 0 1 .5.5V3H6v-.5a.5.5 0 0 1 .5-.5m1.886 6.914L15 7.151V12.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5V7.15l6.614 1.764a1.5 1.5 0 0 0 .772 0M1.5 4h13a.5.5 0 0 1 .5.5v1.616L8.129 7.948a.5.5 0 0 1-.258 0L1 6.116V4.5a.5.5 0 0 1 .5-.5" />
  </svg>,
  <svg key="2" className="h-5 w-5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M7 14s-1 0-1-1 1-4 5-4 5 3 5 4-1 1-1 1zm4-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6m-5.784 6A2.24 2.24 0 0 1 5 13c0-1.355.68-2.75 1.936-3.72A6.3 6.3 0 0 0 5 9c-4 0-5 3-5 4s1 1 1 1zM4.5 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5" />
  </svg>,
];

function MenuCardArt({
  item,
  index,
  tall = false,
}: {
  item: MenuShowcaseCardItem;
  index: number;
  tall?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden border-b border-[#E6C8A2]/40 bg-[#1C0D05] ${
        tall ? "h-48 sm:h-56" : "h-36 sm:h-44"
      }`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_30%,rgba(184,78,16,0.5),transparent_58%)]" />
      <svg
        aria-hidden="true"
        viewBox="0 0 320 180"
        className="absolute inset-0 h-full w-full"
      >
        <g transform="translate(222 18) rotate(16)">
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="122"
            stroke="#F2C879"
            strokeWidth="3"
            strokeLinecap="round"
            strokeOpacity="0.78"
          />
          {[18, 40, 62].map((offsetY) => (
            <rect
              key={offsetY}
              x="-12"
              y={offsetY}
              width="24"
              height="15"
              rx="6"
              fill="#8B3E13"
              stroke="#F2C879"
              strokeOpacity="0.65"
            />
          ))}
        </g>
      </svg>

      <span
        aria-hidden="true"
        className="absolute -bottom-3 right-3 select-none font-display text-[4.5rem] font-bold leading-none text-white/[0.08]"
      >
        {String(index + 1).padStart(2, "0")}
      </span>

      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
        <span className="rounded-md border border-[#F2C879]/35 bg-[#170B04]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#FDEBD0]">
          {item.badge}
        </span>
        <span className="shrink-0 whitespace-nowrap rounded-md border border-white/25 bg-[#170B04]/90 px-2.5 py-1 text-[10px] font-bold text-white">
          {item.portionText}
        </span>
      </div>
    </div>
  );
}

export default function MenuPreview({
  section = DEFAULT_CMS_DATA.menuShowcaseSection,
  whatsappNo = DEFAULT_CMS_DATA.whatsappNo,
  storeName = DEFAULT_CMS_DATA.storeName,
  whatsappDefaultMessage = DEFAULT_CMS_DATA.whatsappDefaultMessage,
}: {
  section?: MenuShowcaseSectionContent;
  whatsappNo?: string;
  storeName?: string;
  whatsappDefaultMessage?: string;
}) {
  const [activeTab, setActiveTab] = useState<"all" | "favorite">("all");
  const [viewMode, setViewMode] = useState<"deck" | "ledger">("deck");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeRealIndex, setActiveRealIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [timerCycle, setTimerCycle] = useState(0);

  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [expandedLedgerId, setExpandedLedgerId] = useState<string | null>(null);
  const [activeDetail, setActiveDetail] = useState<{
    item: MenuShowcaseCardItem;
    index: number;
  } | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const metricsRef = useRef({
    viewportWidth: 1024,
    cardWidth: 348,
    stepWidth: 348 + DEFAULT_CARD_GAP_PX,
  });
  const physRef = useRef({
    currentPos: 0,
    targetPos: 0,
    velocity: 0,
    isDragging: false,
    dragStartPos: 0,
    lastTime: 0,
    rafId: 0,
  });
  const dragRef = useRef({
    active: false,
    locked: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velPxPerSec: 0,
    dx: 0,
  });
  const wasDraggingRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const menuCountRef = useRef(0);
  const canLoopRef = useRef(false);
  const startSpringRef = useRef<() => void>(() => {});
  const applyTransformsRef = useRef<() => void>(() => {});

  const cateringDeckRef = useRef<HTMLDivElement | null>(null);
  const [cateringIndex, setCateringIndex] = useState(0);
  const modalCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastModalTriggerRef = useRef<HTMLElement | null>(null);

  const showSearch = section.menus.length > 6;
  const favoriteCount = section.menus.filter((m) => m.category === "favorite").length;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  const filteredMenus = useMemo(() => {
    const byCategory =
      activeTab === "favorite"
        ? section.menus.filter((m) => m.category === "favorite")
        : section.menus;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return byCategory;
    return byCategory.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.tagline.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q)
    );
  }, [activeTab, searchQuery, section.menus]);

  const menuCount = filteredMenus.length;
  const canLoop = menuCount > 1;
  const safeActiveRealIndex =
    menuCount > 0 ? ((activeRealIndex % menuCount) + menuCount) % menuCount : 0;

  // 5 seamless copies so flanking cards always fill both sides evenly
  const loopedMenus = useMemo(() => {
    if (!canLoop) {
      return filteredMenus.map((item, idx) => ({
        item,
        realIndex: idx,
        cloneKey: `0-${item.id || idx}`,
      }));
    }
    return Array.from({ length: LOOP_COPIES }, (_, copyIdx) => copyIdx).flatMap(
      (copyIdx) =>
        filteredMenus.map((item, idx) => ({
          item,
          realIndex: idx,
          cloneKey: `${copyIdx}-${item.id || idx}`,
        }))
    );
  }, [canLoop, filteredMenus]);

  // Keep refs synchronized and set up GPU spring-physics loop (zero React re-renders during drag/glide)
  useEffect(() => {
    reducedMotionRef.current = prefersReducedMotion;
    menuCountRef.current = menuCount;
    canLoopRef.current = canLoop;
    cardRefs.current.length = loopedMenus.length;

    const applyTransforms = () => {
      const track = trackRef.current;
      if (!track) return;
      const p = physRef.current;
      const { viewportWidth, cardWidth, stepWidth } = metricsRef.current;
      const centerOffset = (viewportWidth - cardWidth) / 2;
      const tx = centerOffset - p.currentPos * stepWidth;
      track.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0)`;

      const cards = cardRefs.current;
      const isReduced = reducedMotionRef.current;
      for (let i = 0; i < cards.length; i += 1) {
        const cardEl = cards[i];
        if (!cardEl) continue;
        const dist = Math.abs(i - p.currentPos);
        const t = Math.max(0, 1 - Math.min(1, dist));
        const ease = t * t * (3 - 2 * t);

        if (isReduced) {
          const isCenter = ease > 0.5;
          cardEl.style.transform = isCenter
            ? "translate3d(0, -10px, 0) scale3d(1.03, 1.03, 1)"
            : "translate3d(0, 6px, 0) scale3d(0.94, 0.94, 1)";
          cardEl.style.opacity = isCenter ? "1" : "0.72";
          cardEl.style.zIndex = isCenter ? "20" : "10";
          cardEl.dataset.centerActive = isCenter ? "true" : "false";
        } else {
          const scale = 0.9 + 0.14 * ease;
          const liftY = 10 - 24 * ease;
          const opacity = 0.68 + 0.32 * ease;
          cardEl.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, 1)`;
          cardEl.style.opacity = opacity.toFixed(3);
          cardEl.style.zIndex = ease > 0.5 ? "20" : "10";
          cardEl.dataset.centerActive = ease > 0.55 ? "true" : "false";
        }
      }
    };

    const wrapInfiniteBounds = () => {
      const count = menuCountRef.current;
      if (!canLoopRef.current || count <= 1) return;
      const p = physRef.current;

      if (!p.isDragging) {
        if (p.currentPos >= count * 3 && p.targetPos >= count * 3) {
          p.currentPos -= count;
          p.targetPos -= count;
        } else if (p.currentPos < count * 2 && p.targetPos < count * 2) {
          p.currentPos += count;
          p.targetPos += count;
        }
      }

      if (p.currentPos >= count * 4) {
        p.currentPos -= count;
        p.targetPos -= count;
        p.dragStartPos -= count;
      } else if (p.currentPos < count) {
        p.currentPos += count;
        p.targetPos += count;
        p.dragStartPos += count;
      }
    };

    const tickPhysics = (now: number) => {
      const p = physRef.current;
      p.rafId = 0;

      if (p.isDragging) {
        wrapInfiniteBounds();
        applyTransforms();
        return;
      }

      if (reducedMotionRef.current) {
        p.currentPos = p.targetPos;
        p.velocity = 0;
        p.lastTime = 0;
        wrapInfiniteBounds();
        applyTransforms();
        return;
      }

      const dt =
        p.lastTime > 0
          ? Math.min(0.032, Math.max(0.001, (now - p.lastTime) / 1000))
          : 0.016;
      p.lastTime = now;

      const displacement = p.targetPos - p.currentPos;
      const accel =
        SPRING_STIFFNESS * displacement - SPRING_DAMPING * p.velocity;
      p.velocity += accel * dt;
      p.currentPos += p.velocity * dt;

      wrapInfiniteBounds();
      applyTransforms();

      if (
        Math.abs(p.targetPos - p.currentPos) < 0.0008 &&
        Math.abs(p.velocity) < 0.002
      ) {
        p.currentPos = p.targetPos;
        p.velocity = 0;
        p.lastTime = 0;
        wrapInfiniteBounds();
        applyTransforms();
        return;
      }

      p.rafId = window.requestAnimationFrame(tickPhysics);
    };

    const startSpring = () => {
      const p = physRef.current;
      if (reducedMotionRef.current) {
        if (p.rafId !== 0) {
          window.cancelAnimationFrame(p.rafId);
          p.rafId = 0;
        }
        p.currentPos = p.targetPos;
        p.velocity = 0;
        p.lastTime = 0;
        wrapInfiniteBounds();
        applyTransforms();
        return;
      }
      if (p.rafId === 0) {
        p.lastTime = 0;
        p.rafId = window.requestAnimationFrame(tickPhysics);
      }
    };

    applyTransformsRef.current = applyTransforms;
    startSpringRef.current = startSpring;
    applyTransforms();

    const phys = physRef.current;
    return () => {
      if (phys.rafId !== 0) {
        window.cancelAnimationFrame(phys.rafId);
        phys.rafId = 0;
      }
    };
  }, [prefersReducedMotion, menuCount, canLoop, loopedMenus.length]);

  // Measure viewport & card width cleanly via ResizeObserver (ZERO reads during glides/drags!)
  useEffect(() => {
    const vp = viewportRef.current;
    const track = trackRef.current;
    if (!vp || !track || viewMode !== "deck") return;

    const measure = () => {
      const viewportWidth = vp.clientWidth;
      const firstCard = track.querySelector<HTMLElement>("[data-menu-card]");
      const cardWidth = firstCard ? firstCard.offsetWidth : 348;
      const gapRaw = parseFloat(window.getComputedStyle(track).columnGap);
      const gap = Number.isFinite(gapRaw) ? gapRaw : DEFAULT_CARD_GAP_PX;
      if (viewportWidth > 0 && cardWidth > 0) {
        metricsRef.current = {
          viewportWidth,
          cardWidth,
          stepWidth: cardWidth + gap,
        };
        applyTransformsRef.current();
      }
    };

    measure();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      ro.observe(vp);
    } else {
      window.addEventListener("resize", measure, { passive: true });
    }
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [viewMode, menuCount]);

  // Reset cleanly to middle copy whenever filter / mode changes
  useEffect(() => {
    if (viewMode !== "deck") return;
    const startIdx = canLoop ? menuCount * MIDDLE_COPY : 0;
    const p = physRef.current;
    if (p.rafId !== 0) {
      window.cancelAnimationFrame(p.rafId);
      p.rafId = 0;
    }
    p.currentPos = startIdx;
    p.targetPos = startIdx;
    p.velocity = 0;
    p.isDragging = false;
    p.dragStartPos = startIdx;
    p.lastTime = 0;
    const raf = requestAnimationFrame(() => {
      applyTransformsRef.current();
      setActiveRealIndex(0);
      setTimerCycle((c) => c + 1);
    });
    return () => cancelAnimationFrame(raf);
  }, [viewMode, activeTab, searchQuery, canLoop, menuCount]);

  const goToVirtualIndex = useCallback(
    (nextTarget: number) => {
      if (!canLoop || menuCount <= 1) return;
      const p = physRef.current;
      p.targetPos = nextTarget;
      const real = ((nextTarget % menuCount) + menuCount) % menuCount;
      setActiveRealIndex(real);
      setTimerCycle((c) => c + 1);
      startSpringRef.current();
    },
    [canLoop, menuCount]
  );

  const stepDeck = useCallback(
    (delta: number) => {
      if (!canLoop || menuCount <= 1) return;
      const nextTarget = Math.round(physRef.current.targetPos) + delta;
      goToVirtualIndex(nextTarget);
    },
    [canLoop, menuCount, goToVirtualIndex]
  );

  // 1:1 Pointer Drag + Momentum Flick (vertical scroll stays native via touch-pan-y!)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canLoop || viewMode !== "deck") return;
    const target = e.target as HTMLElement;
    if (target.closest("a, button")) return;
    const now = performance.now();
    dragRef.current = {
      active: true,
      locked: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: now,
      velPxPerSec: 0,
      dx: 0,
    };
    physRef.current.dragStartPos = physRef.current.currentPos;
    physRef.current.velocity = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const now = performance.now();

    if (!d.locked) {
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
        d.locked = true;
        wasDraggingRef.current = true;
        physRef.current.isDragging = true;
        if (physRef.current.rafId !== 0) {
          window.cancelAnimationFrame(physRef.current.rafId);
          physRef.current.rafId = 0;
        }
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
      } else if (Math.abs(dy) > 10) {
        d.active = false;
        return;
      } else {
        return;
      }
    }

    const stepDt = Math.max(1, now - d.lastTime);
    const instantVel = ((e.clientX - d.lastX) / stepDt) * 1000;
    d.velPxPerSec = d.velPxPerSec * 0.45 + instantVel * 0.55;
    d.lastX = e.clientX;
    d.lastTime = now;
    d.dx = dx;

    const { stepWidth } = metricsRef.current;
    const nextPos = physRef.current.dragStartPos - dx / Math.max(1, stepWidth);
    physRef.current.currentPos = nextPos;
    applyTransformsRef.current();
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId) return;
    const wasLocked = d.locked;
    const velPx = d.velPxPerSec;
    d.active = false;
    d.locked = false;
    d.dx = 0;
    d.velPxPerSec = 0;

    if (!wasLocked) return;
    physRef.current.isDragging = false;
    setIsDragging(false);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }

    const { stepWidth } = metricsRef.current;
    const p = physRef.current;
    const vCards = -velPx / Math.max(1, stepWidth);
    const anchor = Math.round(p.dragStartPos);
    const projected = Math.round(p.currentPos + vCards * 0.22);
    const clampedTarget = Math.max(anchor - 2, Math.min(anchor + 2, projected));
    p.velocity = Math.max(-6, Math.min(6, vCards * 0.55));
    goToVirtualIndex(clampedTarget);

    requestAnimationFrame(() => {
      wasDraggingRef.current = false;
    });
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!canLoop || viewMode !== "deck") return;
    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, select")) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepDeck(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepDeck(1);
    }
  };

  const isAutoScrollPaused =
    isUserPaused ||
    isHovered ||
    isFocused ||
    isDragging ||
    Boolean(activeDetail) ||
    prefersReducedMotion ||
    viewMode !== "deck" ||
    !canLoop;

  // Automatic smooth GPU slide every 2.6 seconds
  useEffect(() => {
    if (isAutoScrollPaused) return;
    const id = window.setInterval(() => {
      stepDeck(1);
    }, AUTO_SCROLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isAutoScrollPaused, stepDeck, timerCycle]);

  // Mobile catering slide indicator
  useEffect(() => {
    const el = cateringDeckRef.current;
    if (!el) return;
    const onScroll = () => {
      const first = el.querySelector<HTMLElement>("[data-catering-card]");
      const step = first ? first.offsetWidth + 14 : 290;
      const idx = Math.max(
        0,
        Math.min(
          Math.max(0, section.cateringPackages.length - 1),
          Math.round(el.scrollLeft / step)
        )
      );
      setCateringIndex(idx);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [section.cateringPackages.length]);

  const openDetailModal = (
    item: MenuShowcaseCardItem,
    index: number,
    trigger: HTMLElement
  ) => {
    lastModalTriggerRef.current = trigger;
    setActiveDetail({ item, index });
  };

  const closeDetailModal = useCallback(() => {
    setActiveDetail(null);
    requestAnimationFrame(() => {
      lastModalTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!activeDetail) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => {
      modalCloseBtnRef.current?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDetailModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [activeDetail, closeDetailModal]);

  const resetFilters = () => {
    setActiveTab("all");
    setSearchQuery("");
    setSpotlightIndex(0);
  };

  const handleTabChange = (nextTab: "all" | "favorite") => {
    setActiveTab(nextTab);
    setSpotlightIndex(0);
  };

  const safeSpotlight = Math.max(
    0,
    Math.min(spotlightIndex, Math.max(0, menuCount - 1))
  );
  const spotlightItem = filteredMenus[safeSpotlight] ?? filteredMenus[0];

  const isCustomFeaturedImg =
    Boolean(section.featuredImageUrl) &&
    section.featuredImageUrl !== "/ko.jpg" &&
    section.featuredImageUrl !== "/main-bg.jpg";

  return (
    <section
      id="menu"
      className="relative -mt-6 overflow-x-clip rounded-t-[1.75rem] border-t border-[#E6D2B7] bg-[#FFFBF5] pt-10 pb-14 shadow-[0_-8px_22px_rgba(23,11,4,0.1)] sm:-mt-10 sm:rounded-t-[2.75rem] sm:pt-16 sm:pb-20 lg:pt-22 lg:pb-24"
    >
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        {/* Heading & Quick Actions */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <ScrollReveal variant="mask">
            <SectionHeading
              align="left"
              index="03"
              badge={section.badge}
              heading={section.heading}
              subheading={section.subheading}
            />
          </ScrollReveal>

          <ScrollReveal delayMs={80} className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Link
              href="/cart"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#1C0D05] px-5 py-2.5 text-xs font-bold text-[#FFF9F0] transition-colors hover:bg-[#8B3E13]"
            >
              Buka Pemesanan Mandiri
            </Link>
            <a
              href={buildWhatsAppUrl(whatsappNo, whatsappDefaultMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#D8BC95] bg-[#FFF9EE] px-4 py-2.5 text-xs font-bold text-[#8B3E13] transition-colors hover:border-[#8B3E13] hover:bg-white"
            >
              Tanya via WhatsApp
            </a>
          </ScrollReveal>
        </div>

        {/* Compact Signature Hearth Card (pure translate3d parallax, zero bitmap resample) */}
        <ScrollReveal variant="scale" className="mt-7 sm:mt-10">
          <SpotlightCard className="focus-ring-dark rounded-[1.75rem] border border-[#D9A45B]/25 bg-[#1C0D05] shadow-lg shadow-[#1C0D05]/15">
            <div className="grid lg:grid-cols-12">
              <div
                className={`group relative h-48 min-w-0 overflow-hidden sm:h-64 lg:col-span-6 lg:h-auto lg:min-h-[290px] ${
                  isCustomFeaturedImg ? "bg-[#090402]" : "bg-black"
                }`}
              >
                <ParallaxLayer
                  speed={0.18}
                  maxShift={32}
                  className="absolute inset-0"
                >
                  <Image
                    src={section.featuredImageUrl || "/ko.jpg"}
                    alt={section.featuredTitle || "Sate ayam dibakar di atas arang"}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className={`transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 motion-reduce:transition-none ${
                      isCustomFeaturedImg
                        ? "object-cover object-center"
                        : "object-contain p-3 sm:p-4"
                    }`}
                  />
                </ParallaxLayer>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120702]/75 via-transparent to-transparent" />
                {!isCustomFeaturedImg && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 hidden w-20 bg-gradient-to-l from-[#1C0D05] to-transparent lg:block"
                  />
                )}
                <span className="absolute bottom-3 left-3 rounded-md border border-white/25 bg-[#170B04]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#FDEBD0]">
                  {section.featuredImageBadge}
                </span>
              </div>

              <div className="flex min-w-0 flex-col justify-center gap-3.5 p-5 sm:p-8 lg:col-span-6">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F2C879]">
                  {section.featuredBadge}
                </span>
                <h3 className="font-display text-xl font-bold leading-snug text-[#FFF9F0] sm:text-2xl">
                  {section.featuredTitle}
                </h3>
                <p className="text-xs leading-relaxed text-[#E6CFB0] sm:text-sm">
                  {section.featuredDescription}
                </p>

                <div className="flex flex-wrap gap-2">
                  {section.featuredTags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="rounded-md border border-[#F2C879]/30 bg-[#F2C879]/10 px-2.5 py-1 text-[11px] font-medium text-[#FDEBD0]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <a
                  href={buildWhatsAppUrl(
                    whatsappNo,
                    `Halo ${storeName}, saya tertarik dengan "${section.featuredTitle}". Boleh info pilihan menu dan harganya?`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-fit items-center text-xs font-bold text-[#F2C879] underline underline-offset-4 transition-colors hover:text-white"
                >
                  Tanyakan Menu Andalan Ini
                </a>
              </div>
            </div>
          </SpotlightCard>
        </ScrollReveal>

        {/* Filter Tabs + Conditional Search + View Switcher */}
        <div className="mt-8 flex flex-col gap-3 border-b border-[#DFC7A8] pb-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            <div
              role="tablist"
              aria-label="Filter varian menu"
              className="flex items-center gap-2 overflow-x-auto snap-scroll-hide"
            >
              <button
                type="button"
                role="tab"
                id="menu-tab-all"
                aria-selected={activeTab === "all"}
                aria-controls="menu-panel"
                onClick={() => handleTabChange("all")}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors ${
                  activeTab === "all"
                    ? "bg-[#1C0D05] text-[#FFF9F0]"
                    : "border border-[#DFC7A8] bg-[#FFF9EE] text-[#5C4232] hover:bg-white"
                }`}
              >
                <span>Semua Varian</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                    activeTab === "all"
                      ? "bg-white/20 text-[#F2C879]"
                      : "bg-[#EFE0C9] text-[#6B4A33]"
                  }`}
                >
                  {section.menus.length}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                id="menu-tab-favorite"
                aria-selected={activeTab === "favorite"}
                aria-controls="menu-panel"
                onClick={() => handleTabChange("favorite")}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors ${
                  activeTab === "favorite"
                    ? "bg-[#1C0D05] text-[#FFF9F0]"
                    : "border border-[#DFC7A8] bg-[#FFF9EE] text-[#5C4232] hover:bg-white"
                }`}
              >
                <span>Paling Populer</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] tabular-nums ${
                    activeTab === "favorite"
                      ? "bg-white/20 text-[#F2C879]"
                      : "bg-[#EFE0C9] text-[#6B4A33]"
                  }`}
                >
                  {favoriteCount}
                </span>
              </button>
            </div>

            {showSearch && (
              <div className="min-w-0">
                <label htmlFor="menu-search-input" className="sr-only">
                  Cari varian menu
                </label>
                <input
                  id="menu-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSpotlightIndex(0);
                  }}
                  placeholder="Cari menu..."
                  className="min-h-[44px] w-full rounded-xl border border-[#D8BC95] bg-white px-3.5 text-base text-[#1C0D05] placeholder:text-[#6B4A33] sm:w-52 sm:text-sm"
                />
              </div>
            )}
          </div>

          <div
            role="group"
            aria-label="Pilih tampilan daftar menu"
            className="inline-flex w-fit shrink-0 items-center rounded-xl border border-[#DFC7A8] bg-[#FFF9EE] p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode("deck")}
              aria-pressed={viewMode === "deck"}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-bold transition-colors ${
                viewMode === "deck"
                  ? "bg-[#8B3E13] text-white"
                  : "text-[#5C4232] hover:text-[#1C0D05]"
              }`}
            >
              Showcase Otomatis
            </button>
            <button
              type="button"
              onClick={() => setViewMode("ledger")}
              aria-pressed={viewMode === "ledger"}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-bold transition-colors ${
                viewMode === "ledger"
                  ? "bg-[#8B3E13] text-white"
                  : "text-[#5C4232] hover:text-[#1C0D05]"
              }`}
            >
              Daftar Ringkas
            </button>
          </div>
        </div>

        {/* MENU PANEL */}
        <div
          id="menu-panel"
          role="tabpanel"
          aria-labelledby={activeTab === "all" ? "menu-tab-all" : "menu-tab-favorite"}
          className="mt-6"
        >
          {menuCount === 0 ? (
            <div className="rounded-2xl border border-[#EADBCC] bg-[#FFFCF7] p-8 text-center">
              <p className="font-display text-lg font-bold text-[#1C0D05]">
                Menu tidak ditemukan
              </p>
              <p className="mt-1.5 text-xs text-[#5C4232]">
                Coba kata kunci lain atau tampilkan semua varian sate yang tersedia.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#1C0D05] px-5 text-xs font-bold text-[#FFF9F0] hover:bg-[#8B3E13]"
              >
                Lihat Semua Varian
              </button>
            </div>
          ) : viewMode === "ledger" ? (
            /* 2-Column Editorial Ledger + Desktop Sticky Spotlight + Mobile Expand */
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="min-w-0 rounded-[1.75rem] border border-[#E2C8A8] bg-[#FFFCF7] p-4 sm:p-6 lg:col-span-7">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B4A33]">
                  <span className="hidden lg:inline">
                    Arahkan kursor atau fokus ke baris menu untuk pratinjau
                  </span>
                  <span className="lg:hidden">
                    Ketuk baris menu untuk membuka detail &amp; pesan
                  </span>
                </p>

                <ul className="divide-y divide-[#EFE0C9]">
                  {filteredMenus.map((item, idx) => {
                    const itemKey = item.id || String(idx);
                    const isDesktopActive = idx === safeSpotlight;
                    const isMobileExpanded = expandedLedgerId === itemKey;
                    const waLink = buildWhatsAppUrl(whatsappNo, item.waText);

                    return (
                      <li key={itemKey} className="py-2">
                        <button
                          type="button"
                          onMouseEnter={() => setSpotlightIndex(idx)}
                          onFocus={() => setSpotlightIndex(idx)}
                          onClick={() => {
                            setSpotlightIndex(idx);
                            setExpandedLedgerId((prev) =>
                              prev === itemKey ? null : itemKey
                            );
                          }}
                          aria-expanded={isMobileExpanded}
                          className={`flex min-h-[48px] w-full flex-col justify-center rounded-xl px-3 py-2 text-left transition-colors ${
                            isDesktopActive
                              ? "lg:bg-[#FFF9EE]"
                              : "hover:bg-[#FFF9EE]/70"
                          }`}
                        >
                          <div className="flex w-full items-baseline gap-2">
                            <span
                              className={`font-display text-base font-bold transition-colors ${
                                isDesktopActive
                                  ? "text-[#1C0D05] lg:text-[#8B3E13]"
                                  : "text-[#1C0D05]"
                              }`}
                            >
                              {item.title}
                            </span>
                            <span
                              aria-hidden="true"
                              className="min-w-4 flex-1 -translate-y-1 border-b border-dotted border-[#C89A63]"
                            />
                            <span className="shrink-0 text-xs font-bold tabular-nums text-[#8B3E13]">
                              {item.portionText}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B4A33]">
                            <span>{item.tagline}</span>
                            <span className="font-semibold text-[#8B3E13]">
                              {item.badge}
                            </span>
                          </div>
                        </button>

                        {isMobileExpanded && (
                          <div className="animate-panel-enter mt-2 rounded-xl border border-[#EAD3B4] bg-[#FFF9EE] p-3.5 lg:hidden">
                            <p className="text-xs leading-relaxed text-[#5C4232]">
                              {item.description}
                            </p>
                            <p className="mt-2 text-[11px] font-medium text-[#6B4A33]">
                              {item.basePriceNote}
                            </p>
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#1C0D05] px-4 text-xs font-bold text-[#FFF9F0] hover:bg-[#8B3E13]"
                            >
                              Pesan Varian Ini via WA
                            </a>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="hidden min-w-0 lg:col-span-5 lg:block">
                {spotlightItem && (
                  <div className="sticky top-24 overflow-hidden rounded-[1.75rem] border border-[#D8BC95] bg-[#FFFCF7] shadow-lg">
                    <div
                      key={spotlightItem.id || safeSpotlight}
                      className="animate-panel-enter"
                    >
                      {spotlightItem.imageUrl ? (
                        <div className="relative h-48 overflow-hidden border-b border-[#EAD3B4] bg-[#1C0D05]">
                          <Image
                            src={spotlightItem.imageUrl}
                            alt={spotlightItem.title}
                            fill
                            sizes="400px"
                            className="object-cover"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
                          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
                            <span className="rounded-md border border-[#E6C8A2] bg-[#FFFBF5] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#1C0D05]">
                              {spotlightItem.badge}
                            </span>
                            <span className="rounded-md border border-white/20 bg-[#170B04]/90 px-2.5 py-1 text-[10px] font-bold text-white">
                              {spotlightItem.portionText}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <MenuCardArt
                          item={spotlightItem}
                          index={safeSpotlight}
                          tall
                        />
                      )}

                      <div className="p-6">
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8B3E13]">
                          {spotlightItem.tagline}
                        </p>
                        <h3 className="mt-1.5 font-display text-2xl font-bold leading-snug text-[#1C0D05]">
                          {spotlightItem.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#5C4232]">
                          {spotlightItem.description}
                        </p>
                        <p className="mt-4 rounded-xl border border-[#EFE0C9] bg-[#FFF9EE] px-3.5 py-2.5 text-xs text-[#6B4A33]">
                          {spotlightItem.basePriceNote}
                        </p>
                        <a
                          href={buildWhatsAppUrl(whatsappNo, spotlightItem.waText)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#1C0D05] px-5 text-xs font-bold text-[#FFF9F0] transition-colors hover:bg-[#8B3E13]"
                        >
                          Pesan Varian Ini via WA
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* PURE GPU SPRING-PHYSICS CENTER-LIFTED UNLIMITED SLIDER */
            <div
              tabIndex={0}
              onKeyDown={handleSliderKeyDown}
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              onFocus={() => setIsFocused(true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setIsFocused(false);
                }
              }}
              className="relative rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8B3E13]"
            >
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-30 hidden w-14 bg-gradient-to-r from-[#FFFBF5] to-transparent sm:block lg:w-20"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 z-30 hidden w-14 bg-gradient-to-l from-[#FFFBF5] to-transparent sm:block lg:w-20"
                />

                <div
                  ref={viewportRef}
                  aria-label="Daftar menu bergulir otomatis tanpa batas"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={finishPointerDrag}
                  onPointerCancel={finishPointerDrag}
                  className={`overflow-x-clip py-8 sm:py-10 touch-pan-y select-none ${
                    canLoop ? "cursor-grab active:cursor-grabbing" : ""
                  }`}
                >
                  <div
                    ref={trackRef}
                    data-menu-gpu-track=""
                    className="flex items-stretch gap-3.5 will-change-transform sm:gap-5"
                  >
                    {loopedMenus.map(({ item, realIndex, cloneKey }, loopPos) => {
                      const waLink = buildWhatsAppUrl(whatsappNo, item.waText);

                      return (
                        <div
                          key={cloneKey}
                          ref={(el) => {
                            cardRefs.current[loopPos] = el;
                          }}
                          data-menu-card
                          data-center-active="false"
                          onClick={(e) => {
                            if (wasDraggingRef.current) return;
                            if ((e.target as HTMLElement).closest("a, button")) {
                              return;
                            }
                            if (
                              canLoop &&
                              loopPos !== Math.round(physRef.current.targetPos)
                            ) {
                              goToVirtualIndex(loopPos);
                            }
                          }}
                          className="group/card relative w-[68vw] max-w-[244px] shrink-0 origin-center will-change-transform sm:w-[310px] sm:max-w-none lg:w-[348px]"
                        >
                          <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-[#E2C8A8] bg-[#FFFCF7] shadow-sm transition-[border-color,box-shadow] duration-300 group-data-[center-active=true]/card:border-[#B84E10]/75 group-data-[center-active=true]/card:shadow-[0_24px_48px_-14px_rgba(28,13,5,0.28)]">
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px] bg-gradient-to-r from-[#B84E10] via-[#F2C879] to-[#B84E10] opacity-0 transition-opacity duration-300 group-data-[center-active=true]/card:opacity-100"
                            />
                            {item.imageUrl ? (
                              <div className="relative h-36 overflow-hidden border-b border-[#F0D5B8] bg-[#1C0D05] sm:h-44">
                                <Image
                                  src={item.imageUrl}
                                  alt={item.title}
                                  fill
                                  sizes="(max-width: 640px) 68vw, 348px"
                                  draggable={false}
                                  className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                                />
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
                                <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
                                  <span className="rounded-md border border-[#E6C8A2] bg-[#FFFBF5] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#1C0D05]">
                                    {item.badge}
                                  </span>
                                  <span className="shrink-0 whitespace-nowrap rounded-md border border-white/20 bg-[#170B04]/90 px-2.5 py-1 text-[10px] font-bold text-white">
                                    {item.portionText}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <MenuCardArt item={item} index={realIndex} />
                            )}

                            <div className="flex flex-1 flex-col p-3.5 sm:p-5">
                              <h3 className="font-display text-base font-bold leading-snug text-[#1C0D05] sm:text-xl">
                                {item.title}
                              </h3>
                              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.11em] text-[#8B3E13] sm:text-[11px] sm:tracking-[0.12em]">
                                {item.tagline}
                              </p>
                              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#5C4232] sm:text-[13px]">
                                {item.description}
                              </p>

                              <div className="mt-auto grid grid-cols-2 gap-2 pt-3.5 sm:pt-4">
                                <button
                                  type="button"
                                  onClick={(e) =>
                                    openDetailModal(item, realIndex, e.currentTarget)
                                  }
                                  className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-xl border border-[#D8BC95] bg-[#FFF9EE] px-2 text-[11px] font-bold text-[#8B3E13] transition-colors hover:border-[#8B3E13] hover:bg-white sm:px-3 sm:text-xs"
                                >
                                  Lihat Detail
                                </button>
                                <a
                                  href={waLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-xl bg-[#1C0D05] px-2 text-[11px] font-bold text-[#FFF9F0] transition-colors hover:bg-[#8B3E13] sm:px-3 sm:text-xs"
                                >
                                  Pesan WA
                                </a>
                              </div>
                            </div>
                          </article>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Unlimited Carousel Controls + 2.6s Countdown Rail + Pause/Play */}
              {canLoop && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-[160px] flex-1 items-center gap-3">
                    <span className="shrink-0 text-xs font-bold tabular-nums text-[#1C0D05]">
                      {String(safeActiveRealIndex + 1).padStart(2, "0")} /{" "}
                      {String(menuCount).padStart(2, "0")}
                    </span>

                    <div
                      aria-hidden="true"
                      className="relative h-[3px] flex-1 max-w-xs overflow-hidden rounded-full bg-[#EFE0C9]"
                    >
                      <div
                        key={timerCycle}
                        className={`h-full w-full rounded-full bg-[#8B3E13] animate-carousel-timer ${
                          isAutoScrollPaused ? "is-paused" : ""
                        }`}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsUserPaused((p) => !p)}
                      aria-pressed={isUserPaused}
                      aria-label={
                        isUserPaused
                          ? "Putar geser menu otomatis"
                          : "Jeda geser menu otomatis"
                      }
                      className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#D8BC95] bg-[#FFF9EE] px-4 text-xs font-bold text-[#1C0D05] transition-colors hover:border-[#8B3E13] hover:bg-white"
                    >
                      {isUserPaused ? (
                        <>
                          <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M4 3.5l8 4.5-8 4.5v-9z" />
                          </svg>
                          <span>Putar</span>
                        </>
                      ) : (
                        <>
                          <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M5 3h2.5v10H5V3zm4.5 0H12v10H9.5V3z" />
                          </svg>
                          <span>Jeda</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => stepDeck(-1)}
                      aria-label="Menu sebelumnya"
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D8BC95] bg-[#FFF9EE] text-[#1C0D05] transition-colors hover:border-[#8B3E13] hover:bg-white"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => stepDeck(1)}
                      aria-label="Menu berikutnya"
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D8BC95] bg-[#FFF9EE] text-[#1C0D05] transition-colors hover:border-[#8B3E13] hover:bg-white"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* CATERING HEARTH */}
        <ScrollReveal className="mt-10 sm:mt-14">
          <SpotlightCard className="focus-ring-dark rounded-[2rem] border border-[#D9A45B]/25 bg-[#1C0D05] text-[#FFF9F0] shadow-lg">
            <div className="p-5 sm:p-9 lg:p-10">
              <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
                <div className="min-w-0 lg:col-span-4">
                  <span className="inline-block rounded-md border border-[#F2C879]/35 bg-[#F2C879]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F2C879]">
                    {section.cateringBadge}
                  </span>
                  <h3 className="mt-4 break-words font-display text-2xl font-bold leading-tight text-[#FFF9F0] sm:text-3xl">
                    {section.cateringHeading}
                  </h3>
                  <p className="mt-2.5 break-words text-xs leading-relaxed text-[#E6CFB0] sm:text-sm">
                    {section.cateringSubheading}
                  </p>
                  <p className="mt-4 text-[11px] font-semibold tabular-nums text-[#F2C879] md:hidden">
                    Geser paket {String(cateringIndex + 1).padStart(2, "0")} /{" "}
                    {String(section.cateringPackages.length).padStart(2, "0")}
                  </p>
                </div>

                <div className="min-w-0 lg:col-span-8">
                  <div
                    ref={cateringDeckRef}
                    className="-mx-5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-1 snap-scroll-hide md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0"
                  >
                    {section.cateringPackages.map((pkg, idx) => (
                      <div
                        key={pkg.id || idx}
                        data-catering-card
                        className="group relative flex w-[82vw] max-w-[290px] shrink-0 snap-center flex-col overflow-hidden rounded-2xl border border-[#D9A45B]/25 bg-white/[0.06] p-4 transition-colors hover:border-[#F2C879]/60 hover:bg-white/[0.09] sm:p-5 md:w-auto md:max-w-none"
                      >
                        {pkg.imageUrl && (
                          <div className="relative mb-3 h-24 overflow-hidden rounded-xl border border-white/15">
                            <Image
                              src={pkg.imageUrl}
                              alt={pkg.title}
                              fill
                              sizes="(max-width: 768px) 82vw, 240px"
                              className="object-cover"
                            />
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#F2C879]/30 bg-[#F2C879]/10 text-[#F2C879]">
                            {CATERING_ICONS[idx % CATERING_ICONS.length]}
                          </span>
                          <span className="shrink-0 whitespace-nowrap rounded-md border border-[#F2C879]/30 bg-[#F2C879]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#FDEBD0]">
                            {pkg.tag}
                          </span>
                        </div>

                        <h4 className="mt-3 font-display text-base font-bold leading-snug text-[#FFF9F0]">
                          {pkg.title}
                        </h4>
                        <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#E6CFB0]">
                          {pkg.description}
                        </p>
                        <a
                          href={buildWhatsAppUrl(whatsappNo, pkg.waText)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#F2C879]/40 bg-[#F2C879]/15 px-3 text-xs font-bold text-[#FDEBD0] transition-colors hover:bg-[#F2C879] hover:text-[#1C0D05]"
                        >
                          Konsultasi Paket
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </ScrollReveal>
      </div>

      {/* QUICK-VIEW DETAIL MODAL (z-[90] above all stacked sticky sheets) */}
      {activeDetail && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="menu-detail-modal-title"
        >
          <div
            onClick={closeDetailModal}
            className="absolute inset-0 bg-[#120702]/75"
          />

          <div className="animate-panel-enter relative z-10 max-h-[90svh] w-full max-w-lg overflow-y-auto rounded-[1.75rem] border border-[#D8BC95] bg-[#FFFBF5] shadow-2xl">
            <div className="relative">
              {activeDetail.item.imageUrl ? (
                <div className="relative h-52 overflow-hidden border-b border-[#EAD3B4] bg-[#1C0D05] sm:h-60">
                  <Image
                    src={activeDetail.item.imageUrl}
                    alt={activeDetail.item.title}
                    fill
                    sizes="520px"
                    className="object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
                  <div className="absolute left-3 top-3 flex items-center gap-2">
                    <span className="rounded-md border border-[#E6C8A2] bg-[#FFFBF5] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#1C0D05]">
                      {activeDetail.item.badge}
                    </span>
                    <span className="rounded-md border border-white/25 bg-[#170B04]/90 px-2.5 py-1 text-[10px] font-bold text-white">
                      {activeDetail.item.portionText}
                    </span>
                  </div>
                </div>
              ) : (
                <MenuCardArt
                  item={activeDetail.item}
                  index={activeDetail.index}
                  tall
                />
              )}

              <button
                ref={modalCloseBtnRef}
                type="button"
                onClick={closeDetailModal}
                aria-label="Tutup detail menu"
                className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#E8D2B0] bg-[#170B04]/90 text-[#FFF9F0] shadow-lg transition-colors hover:bg-[#8B3E13]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8B3E13]">
                {activeDetail.item.tagline}
              </p>
              <h3
                id="menu-detail-modal-title"
                className="mt-1.5 font-display text-2xl font-bold leading-snug text-[#1C0D05]"
              >
                {activeDetail.item.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#5C4232]">
                {activeDetail.item.description}
              </p>
              <div className="mt-4 rounded-xl border border-[#EAD3B4] bg-[#FFF9EE] p-3.5 text-xs leading-relaxed text-[#6B4A33]">
                {activeDetail.item.basePriceNote}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <a
                  href={buildWhatsAppUrl(whatsappNo, activeDetail.item.waText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#B84E10] px-4 text-xs font-bold text-white transition-colors hover:bg-[#9A3D12]"
                >
                  Pesan via WhatsApp
                </a>
                <Link
                  href="/cart"
                  onClick={closeDetailModal}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#D8BC95] bg-[#1C0D05] px-4 text-xs font-bold text-[#FFF9F0] transition-colors hover:bg-[#8B3E13]"
                >
                  Pesan Mandiri
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
