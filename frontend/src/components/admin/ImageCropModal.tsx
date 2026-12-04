"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Modal from "@/components/ui/Modal";

interface ImageCropModalProps {
  open: boolean;
  imageSrc: string;
  title: string;
  aspectRatio: number;
  aspectLabel: string;
  targetWidth: number;
  targetHeight: number;
  mimeType?: "image/jpeg" | "image/png" | "image/webp";
  allowOriginalBypass?: boolean;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
  onUseOriginal?: () => void;
}

interface CropWorkspaceProps {
  imageSrc: string;
  title: string;
  aspectRatio: number;
  aspectLabel: string;
  targetWidth: number;
  targetHeight: number;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  allowOriginalBypass: boolean;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
  onUseOriginal?: () => void;
}

function CropWorkspace({
  imageSrc,
  title,
  aspectRatio,
  aspectLabel,
  targetWidth,
  targetHeight,
  mimeType,
  allowOriginalBypass,
  onCancel,
  onConfirm,
  onUseOriginal,
}: CropWorkspaceProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    baseOffsetX: number;
    baseOffsetY: number;
  } | null>(null);

  const [frameSize, setFrameSize] = useState({ width: 520, height: 292 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [cropError, setCropError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  // Measure frame dynamically via ResizeObserver & rAF (async callback avoids React 19 set-state-in-effect)
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ width: rect.width, height: rect.height });
      }
    };

    const rafId = requestAnimationFrame(updateSize);
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [aspectRatio]);

  const baseScale = useMemo(() => {
    if (naturalSize.width <= 0 || naturalSize.height <= 0) return 1;
    return Math.max(
      frameSize.width / naturalSize.width,
      frameSize.height / naturalSize.height
    );
  }, [frameSize.width, frameSize.height, naturalSize.width, naturalSize.height]);

  const effectiveScale = baseScale * zoom;
  const displayW = naturalSize.width * effectiveScale;
  const displayH = naturalSize.height * effectiveScale;

  const clampOffset = useCallback(
    (x: number, y: number, currentZoom: number) => {
      const s = baseScale * currentZoom;
      const w = naturalSize.width * s;
      const h = naturalSize.height * s;
      const maxX = Math.max(0, (w - frameSize.width) / 2);
      const maxY = Math.max(0, (h - frameSize.height) / 2);
      return {
        x: Math.max(-maxX, Math.min(maxX, x)),
        y: Math.max(-maxY, Math.min(maxY, y)),
      };
    },
    [baseScale, naturalSize.width, naturalSize.height, frameSize.width, frameSize.height]
  );

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.max(1, Math.min(3, nextZoom));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (naturalSize.width <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseOffsetX: offset.x,
      baseOffsetY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragStartRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    setOffset(clampOffset(d.baseOffsetX + dx, d.baseOffsetY + dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current?.pointerId === e.pointerId) {
      dragStartRef.current = null;
    }
  };

  const handleApplyCrop = () => {
    const img = imgRef.current;
    if (!img || naturalSize.width <= 0 || effectiveScale <= 0) return;
    setProcessing(true);
    setCropError(null);

    try {
      const imgLeft = frameSize.width / 2 + offset.x - displayW / 2;
      const imgTop = frameSize.height / 2 + offset.y - displayH / 2;

      const rawSx = -imgLeft / effectiveScale;
      const rawSy = -imgTop / effectiveScale;
      const rawSw = frameSize.width / effectiveScale;
      const rawSh = frameSize.height / effectiveScale;

      const sx = Math.max(0, Math.min(naturalSize.width - 1, rawSx));
      const sy = Math.max(0, Math.min(naturalSize.height - 1, rawSy));
      const sw = Math.max(1, Math.min(naturalSize.width - sx, rawSw));
      const sh = Math.max(1, Math.min(naturalSize.height - sy, rawSh));

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setCropError("Browser tidak mendukung pemrosesan canvas gambar.");
        setProcessing(false);
        return;
      }

      if (mimeType !== "image/png") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);

      const resultDataUrl = canvas.toDataURL(mimeType, 0.9);
      onConfirm(resultDataUrl);
    } catch {
      setCropError(
        "Gambar tidak dapat dipotong langsung. Silakan upload ulang file gambar dari komputer atau HP."
      );
    } finally {
      setProcessing(false);
    }
  };

  const activeOffset = clampOffset(offset.x, offset.y, zoom);

  return (
    <div className="p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-3 border-b border-neutral-200 pb-3">
        <div>
          <h3 id="crop-modal-title" className="text-sm sm:text-base font-semibold text-neutral-950">
            Sesuaikan &amp; Crop Foto &mdash; {title}
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Target ukuran landing page: <strong className="text-neutral-800">{aspectLabel}</strong> ({targetWidth} &times; {targetHeight} px). Geser foto dan atur zoom agar pas.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-neutral-500 hover:text-neutral-900 shrink-0"
        >
          Tutup
        </button>
      </div>

      {/* Crop Viewport Area */}
      <div className="bg-neutral-950 rounded-xl p-3 sm:p-4 flex items-center justify-center">
        <div
          ref={frameRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            aspectRatio: `${aspectRatio}`,
            touchAction: "none",
          }}
          className="relative w-full max-w-[540px] max-h-[50vh] overflow-hidden rounded-lg border-2 border-white/80 bg-neutral-900 cursor-grab active:cursor-grabbing select-none"
        >
          {imageSrc && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Pratinjau area crop"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                  setNaturalSize({ width: el.naturalWidth, height: el.naturalHeight });
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }
              }}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                maxWidth: "none",
                maxHeight: "none",
                width: naturalSize.width > 0 ? `${displayW}px` : "100%",
                height: naturalSize.width > 0 ? `${displayH}px` : "100%",
                transform:
                  naturalSize.width > 0
                    ? `translate(calc(-50% + ${activeOffset.x}px), calc(-50% + ${activeOffset.y}px))`
                    : "translate(-50%, -50%)",
              }}
              className="pointer-events-none select-none"
            />
          )}

          {/* Rule of thirds alignment guide */}
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            <div className="border-r border-b border-white/25" />
            <div className="border-r border-b border-white/25" />
            <div className="border-b border-white/25" />
            <div className="border-r border-b border-white/25" />
            <div className="border-r border-b border-white/25" />
            <div className="border-b border-white/25" />
            <div className="border-r border-white/25" />
            <div className="border-r border-white/25" />
            <div />
          </div>
        </div>
      </div>

      {/* Zoom & Center Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-50 border border-neutral-200 rounded-lg px-4 py-2.5">
        <div className="flex items-center gap-3 flex-1 min-w-[200px]">
          <span className="text-xs font-medium text-neutral-700 shrink-0">Zoom</span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.02"
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="w-full accent-neutral-900 cursor-pointer"
          />
          <span className="text-xs font-mono text-neutral-700 tabular-nums w-11 text-right">
            {Math.round(zoom * 100)}%
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setOffset({ x: 0, y: 0 });
          }}
          className="px-2.5 py-1 rounded-md border border-neutral-300 bg-white hover:bg-neutral-100 text-xs font-medium text-neutral-700"
        >
          Reset Posisi
        </button>
      </div>

      {cropError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {cropError}
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-200">
        <div>
          {allowOriginalBypass && onUseOriginal && (
            <button
              type="button"
              disabled={processing}
              onClick={onUseOriginal}
              className="px-3 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-medium text-neutral-700"
            >
              Upload Ukuran Asli (Tanpa Crop)
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            disabled={processing}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs sm:text-sm font-medium text-neutral-700"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={processing || naturalSize.width <= 0}
            onClick={handleApplyCrop}
            className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-xs sm:text-sm font-medium transition-colors"
          >
            {processing ? "Memproses..." : "Crop & Simpan Foto"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ImageCropModal({
  open,
  imageSrc,
  title,
  aspectRatio,
  aspectLabel,
  targetWidth,
  targetHeight,
  mimeType = "image/jpeg",
  allowOriginalBypass = false,
  onCancel,
  onConfirm,
  onUseOriginal,
}: ImageCropModalProps) {
  return (
    <Modal open={open} onClose={onCancel} maxWidthClass="max-w-2xl" labelledBy="crop-modal-title">
      {open && imageSrc && (
        <CropWorkspace
          key={`${imageSrc.slice(0, 80)}-${aspectRatio}`}
          imageSrc={imageSrc}
          title={title}
          aspectRatio={aspectRatio}
          aspectLabel={aspectLabel}
          targetWidth={targetWidth}
          targetHeight={targetHeight}
          mimeType={mimeType}
          allowOriginalBypass={allowOriginalBypass}
          onCancel={onCancel}
          onConfirm={onConfirm}
          onUseOriginal={onUseOriginal}
        />
      )}
    </Modal>
  );
}
