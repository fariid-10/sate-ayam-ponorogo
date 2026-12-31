"use client";

export interface ScrollProgressMetrics {
  y: number;
  progress: number;
  isMobile: boolean;
}

export interface ParallaxOptions {
  speed: number;
  axis?: "y" | "x";
  maxShift?: number;
  scaleFrom?: number;
  scaleTo?: number;
  rotateFrom?: number;
  rotateTo?: number;
  opacityFrom?: number;
  opacityTo?: number;
  useScrollY?: boolean;
}

interface ParallaxEntry {
  el: HTMLElement;
  measureEl: HTMLElement;
  opts: ParallaxOptions;
  docTop: number;
  height: number;
  current: number;
  target: number;
  currentScale: number;
  targetScale: number;
  currentRotate: number;
  targetRotate: number;
  currentOpacity: number;
  targetOpacity: number;
}

interface SectionProgressEntry {
  el: HTMLElement;
  docTop: number;
  height: number;
  cb: (progress: number) => void;
  lastProgress: number;
}

type ProgressListener = (metrics: ScrollProgressMetrics) => void;

const progressListeners = new Set<ProgressListener>();
const parallaxEntries = new Map<HTMLElement, ParallaxEntry>();
const sectionProgressEntries = new Map<HTMLElement, SectionProgressEntry>();

let listenersAttached = false;
let bodyObserver: ResizeObserver | null = null;
let measureTimer: ReturnType<typeof setTimeout> | null = null;
let rafId = 0;
let lastFrameTime = 0;
let cachedWidth = 1024;
let cachedHeight = 800;
let cachedMaxScroll = 1;
let cachedReducedMotion = false;
let motionQuery: MediaQueryList | null = null;
let lastY = 0;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function withUnstuckLayout<T>(fn: () => T): T {
  const stickyNodes = document.querySelectorAll<HTMLElement>("[data-sticky-stack]");
  const saved: Array<[HTMLElement, string, string]> = [];
  stickyNodes.forEach((node) => {
    saved.push([node, node.style.position, node.style.top]);
    node.style.position = "relative";
    node.style.top = "0px";
  });
  try {
    return fn();
  } finally {
    for (let i = 0; i < saved.length; i += 1) {
      saved[i][0].style.position = saved[i][1];
      saved[i][0].style.top = saved[i][2];
    }
  }
}

function measureAll() {
  if (typeof window === "undefined") return;
  const scrollY = window.scrollY || 0;
  cachedWidth = window.innerWidth || 1024;
  cachedHeight = window.innerHeight || 800;
  cachedMaxScroll = Math.max(
    1,
    document.documentElement.scrollHeight - cachedHeight
  );
  lastY = scrollY;

  withUnstuckLayout(() => {
    parallaxEntries.forEach((entry) => {
      if (entry.opts.useScrollY) {
        entry.docTop = 0;
        entry.height = cachedHeight;
        return;
      }
      const rect = entry.measureEl.getBoundingClientRect();
      entry.docTop = rect.top + scrollY;
      entry.height = rect.height;
    });

    sectionProgressEntries.forEach((entry) => {
      const rect = entry.el.getBoundingClientRect();
      entry.docTop = rect.top + scrollY;
      entry.height = rect.height;
    });
  });
}

function scheduleRemeasure() {
  if (measureTimer) return;
  measureTimer = setTimeout(() => {
    measureTimer = null;
    measureAll();
    parallaxEntries.forEach((entry) => computeEntryTarget(entry, true));
    notifyProgressListeners();
    notifySectionProgress(true);
  }, 150);
}

function computeEntryTarget(entry: ParallaxEntry, snap = false) {
  const isMobile = cachedWidth < 768;
  const hasScale =
    entry.opts.scaleFrom !== undefined && entry.opts.scaleTo !== undefined;
  const hasRotate =
    entry.opts.rotateFrom !== undefined && entry.opts.rotateTo !== undefined;
  const hasOpacity =
    entry.opts.opacityFrom !== undefined && entry.opts.opacityTo !== undefined;

  if (cachedReducedMotion) {
    entry.target = 0;
    entry.targetScale = 1;
    entry.targetRotate = 0;
    entry.targetOpacity = 1;
    if (snap) {
      entry.current = 0;
      entry.currentScale = 1;
      entry.currentRotate = 0;
      entry.currentOpacity = 1;
      entry.el.style.transform = "";
      if (hasOpacity) entry.el.style.opacity = "";
    }
    return;
  }

  const vh = cachedHeight || 800;
  const mobileScale = isMobile ? 0.6 : 1;
  const maxShift = (entry.opts.maxShift ?? 110) * mobileScale;
  let viewProgress = 0;

  // Pure arithmetic using cached docTop & height (ZERO layout reads during scroll!)
  if (entry.opts.useScrollY) {
    const rawShift = lastY * entry.opts.speed * mobileScale;
    entry.target = Math.max(-maxShift, Math.min(maxShift, rawShift));
    viewProgress = clamp01(lastY / vh);
  } else {
    const rectTop = entry.docTop - lastY;
    const centerOffset = rectTop + entry.height / 2 - vh / 2;
    const rawShift = -centerOffset * entry.opts.speed * mobileScale;
    entry.target = Math.max(-maxShift, Math.min(maxShift, rawShift));
    viewProgress = clamp01((vh - rectTop) / Math.max(1, vh + entry.height));
  }

  entry.targetScale = hasScale
    ? entry.opts.scaleFrom! +
      (entry.opts.scaleTo! - entry.opts.scaleFrom!) * viewProgress
    : 1;

  entry.targetRotate = hasRotate
    ? (entry.opts.rotateFrom! +
        (entry.opts.rotateTo! - entry.opts.rotateFrom!) * viewProgress) *
      mobileScale
    : 0;

  entry.targetOpacity = hasOpacity
    ? entry.opts.opacityFrom! +
      (entry.opts.opacityTo! - entry.opts.opacityFrom!) * viewProgress
    : 1;

  if (snap) {
    entry.current = entry.target;
    entry.currentScale = entry.targetScale;
    entry.currentRotate = entry.targetRotate;
    entry.currentOpacity = entry.targetOpacity;
    applyEntryTransform(entry);
  }
}

function applyEntryTransform(entry: ParallaxEntry) {
  const hasOpacity =
    entry.opts.opacityFrom !== undefined && entry.opts.opacityTo !== undefined;
  if (cachedReducedMotion) {
    entry.el.style.transform = "";
    if (hasOpacity) entry.el.style.opacity = "";
    return;
  }

  const hasScale =
    entry.opts.scaleFrom !== undefined && entry.opts.scaleTo !== undefined;
  const hasRotate =
    entry.opts.rotateFrom !== undefined && entry.opts.rotateTo !== undefined;

  const shift = entry.current.toFixed(2);
  const translate =
    entry.opts.axis === "x"
      ? `translate3d(${shift}px, 0, 0)`
      : `translate3d(0, ${shift}px, 0)`;
  const rotatePart = hasRotate ? ` rotate(${entry.currentRotate.toFixed(2)}deg)` : "";
  const scalePart = hasScale
    ? ` scale3d(${entry.currentScale.toFixed(4)}, ${entry.currentScale.toFixed(4)}, 1)`
    : "";

  entry.el.style.transform = `${translate}${rotatePart}${scalePart}`;
  if (hasOpacity) {
    entry.el.style.opacity = entry.currentOpacity.toFixed(3);
  }
}

function notifyProgressListeners() {
  const isMobile = cachedWidth < 768;
  const progress = clamp01(lastY / cachedMaxScroll);
  const metrics: ScrollProgressMetrics = {
    y: lastY,
    progress,
    isMobile,
  };
  progressListeners.forEach((cb) => cb(metrics));
}

function notifySectionProgress(force = false) {
  const vh = cachedHeight || 800;
  sectionProgressEntries.forEach((entry) => {
    const rectTop = entry.docTop - lastY;
    const totalTravel = Math.max(1, entry.height - vh * 0.25);
    const traveled = vh * 0.45 - rectTop;
    const nextProgress = clamp01(traveled / totalTravel);
    if (force || Math.abs(nextProgress - entry.lastProgress) > 0.002) {
      entry.lastProgress = nextProgress;
      entry.cb(nextProgress);
    }
  });
}

function tick(now: number) {
  rafId = 0;
  const dt =
    lastFrameTime > 0
      ? Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000))
      : 0.016;
  lastFrameTime = now;

  // Single DOM read per animation frame!
  lastY = window.scrollY || 0;
  notifyProgressListeners();
  notifySectionProgress(false);

  let needsMore = false;
  if (!cachedReducedMotion) {
    const isMobile = cachedWidth < 768;
    const factor = isMobile ? 1 : 1 - Math.exp(-15 * dt);

    parallaxEntries.forEach((entry) => {
      if (!entry.opts.useScrollY) {
        const rectTop = entry.docTop - lastY;
        if (
          rectTop > cachedHeight * 1.65 ||
          rectTop + entry.height < -cachedHeight * 0.65
        ) {
          return;
        }
      }

      computeEntryTarget(entry, false);

      if (isMobile) {
        entry.current = entry.target;
        entry.currentScale = entry.targetScale;
        entry.currentRotate = entry.targetRotate;
        entry.currentOpacity = entry.targetOpacity;
        applyEntryTransform(entry);
        return;
      }

      const diff = entry.target - entry.current;
      const scaleDiff = entry.targetScale - entry.currentScale;
      const rotateDiff = entry.targetRotate - entry.currentRotate;
      const opacityDiff = entry.targetOpacity - entry.currentOpacity;

      if (Math.abs(diff) < 0.15) {
        entry.current = entry.target;
      } else {
        entry.current += diff * factor;
        needsMore = true;
      }

      if (Math.abs(scaleDiff) < 0.001) {
        entry.currentScale = entry.targetScale;
      } else {
        entry.currentScale += scaleDiff * factor;
        needsMore = true;
      }

      if (Math.abs(rotateDiff) < 0.03) {
        entry.currentRotate = entry.targetRotate;
      } else {
        entry.currentRotate += rotateDiff * factor;
        needsMore = true;
      }

      if (Math.abs(opacityDiff) < 0.005) {
        entry.currentOpacity = entry.targetOpacity;
      } else {
        entry.currentOpacity += opacityDiff * factor;
        needsMore = true;
      }

      applyEntryTransform(entry);
    });
  }

  if (needsMore) {
    rafId = window.requestAnimationFrame(tick);
  } else {
    lastFrameTime = 0;
  }
}

function handleScroll() {
  if (rafId === 0) {
    rafId = window.requestAnimationFrame(tick);
  }
}

function handleResize() {
  measureAll();
  parallaxEntries.forEach((entry) => computeEntryTarget(entry, true));
  notifyProgressListeners();
  notifySectionProgress(true);
}

function handleMotionChange() {
  cachedReducedMotion = motionQuery?.matches ?? false;
  parallaxEntries.forEach((entry) => computeEntryTarget(entry, true));
  notifyProgressListeners();
  notifySectionProgress(true);
}

function ensureListeners() {
  if (listenersAttached || typeof window === "undefined") return;
  listenersAttached = true;
  motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
  cachedReducedMotion = motionQuery?.matches ?? false;
  measureAll();
  window.addEventListener("scroll", handleScroll, { passive: true });
  window.addEventListener("resize", handleResize, { passive: true });
  window.addEventListener("load", scheduleRemeasure, { passive: true });
  motionQuery?.addEventListener?.("change", handleMotionChange);

  if (typeof ResizeObserver !== "undefined" && document.body) {
    bodyObserver = new ResizeObserver(scheduleRemeasure);
    bodyObserver.observe(document.body);
  }
}

function cleanupIfIdle() {
  if (!listenersAttached) return;
  if (
    progressListeners.size > 0 ||
    parallaxEntries.size > 0 ||
    sectionProgressEntries.size > 0
  ) {
    return;
  }
  if (rafId !== 0) {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
  lastFrameTime = 0;
  if (measureTimer) {
    clearTimeout(measureTimer);
    measureTimer = null;
  }
  window.removeEventListener("scroll", handleScroll);
  window.removeEventListener("resize", handleResize);
  window.removeEventListener("load", scheduleRemeasure);
  motionQuery?.removeEventListener?.("change", handleMotionChange);
  bodyObserver?.disconnect();
  bodyObserver = null;
  motionQuery = null;
  listenersAttached = false;
}

export function subscribeScrollProgress(cb: ProgressListener): () => void {
  if (typeof window === "undefined") return () => {};
  ensureListeners();
  progressListeners.add(cb);
  cb({
    y: lastY,
    progress: clamp01(lastY / cachedMaxScroll),
    isMobile: cachedWidth < 768,
  });

  return () => {
    progressListeners.delete(cb);
    cleanupIfIdle();
  };
}

export function registerSectionProgress(
  el: HTMLElement,
  cb: (progress: number) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  ensureListeners();
  const rect = withUnstuckLayout(() => el.getBoundingClientRect());
  const entry: SectionProgressEntry = {
    el,
    docTop: rect.top + (window.scrollY || 0),
    height: rect.height,
    cb,
    lastProgress: -1,
  };
  sectionProgressEntries.set(el, entry);
  notifySectionProgress(true);

  return () => {
    sectionProgressEntries.delete(el);
    cleanupIfIdle();
  };
}

export function registerParallaxTarget(
  el: HTMLElement,
  opts: ParallaxOptions
): () => void {
  if (typeof window === "undefined") return () => {};
  ensureListeners();
  const measureEl = el.parentElement ?? el;
  const rect = opts.useScrollY
    ? null
    : withUnstuckLayout(() => measureEl.getBoundingClientRect());
  const entry: ParallaxEntry = {
    el,
    measureEl,
    opts,
    docTop: rect ? rect.top + (window.scrollY || 0) : 0,
    height: rect ? rect.height : cachedHeight,
    current: 0,
    target: 0,
    currentScale: opts.scaleFrom ?? 1,
    targetScale: opts.scaleFrom ?? 1,
    currentRotate: opts.rotateFrom ?? 0,
    targetRotate: opts.rotateFrom ?? 0,
    currentOpacity: opts.opacityFrom ?? 1,
    targetOpacity: opts.opacityFrom ?? 1,
  };
  parallaxEntries.set(el, entry);
  computeEntryTarget(entry, true);

  return () => {
    parallaxEntries.delete(el);
    el.style.transform = "";
    el.style.opacity = "";
    cleanupIfIdle();
  };
}
