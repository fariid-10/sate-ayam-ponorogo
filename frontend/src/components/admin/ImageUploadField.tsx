"use client";

import { useRef, useState } from "react";
import { cmsService } from "@/services/cmsService";
import { ApiError } from "@/services/apiClient";
import ImageCropModal from "@/components/admin/ImageCropModal";

interface ImageUploadFieldProps {
  label: string;
  helperText?: string;
  value: string;
  defaultPreviewUrl?: string;
  aspectRatio?: number;
  aspectLabel?: string;
  targetWidth?: number;
  targetHeight?: number;
  mimeType?: "image/jpeg" | "image/png" | "image/webp";
  imageFit?: "cover" | "contain";
  allowOriginalBypass?: boolean;
  allowClear?: boolean;
  clearLabel?: string;
  stretch?: boolean;
  onChange: (nextUrl: string) => void;
  onError?: (msg: string) => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}

async function optimizeOriginalDataUrl(
  rawDataUrl: string,
  mime: "image/jpeg" | "image/png" | "image/webp"
): Promise<string> {
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      if (ratio >= 1 && rawDataUrl.length < 3_500_000) {
        resolve(rawDataUrl);
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * ratio));
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL(mime, 0.9));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export default function ImageUploadField({
  label,
  helperText,
  value,
  defaultPreviewUrl = "",
  aspectRatio = 16 / 9,
  aspectLabel = "16:9",
  targetWidth = 1200,
  targetHeight = 675,
  mimeType = "image/jpeg",
  imageFit = "cover",
  allowOriginalBypass = false,
  allowClear = true,
  clearLabel = "Hapus Gambar",
  stretch = false,
  onChange,
  onError,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [pendingCropSrc, setPendingCropSrc] = useState<string | null>(null);
  const [pendingFileName, setPendingFileName] = useState<string>("gambar.jpg");

  const displayUrl = value && value.trim() !== "" ? value : defaultPreviewUrl;
  const hasCustomValue = Boolean(value && value.trim() !== "");

  const uploadProcessedDataUrl = async (dataUrl: string, filename: string) => {
    setUploading(true);
    setLocalError(null);
    try {
      const res = await cmsService.uploadImage({
        filename,
        dataUrl,
      });
      onChange(res.url);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Gagal mengunggah gambar.";
      setLocalError(msg);
      onError?.(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setLocalError(null);

    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      const msg = "Format file tidak didukung. Gunakan gambar JPG, PNG, WebP, atau GIF.";
      setLocalError(msg);
      onError?.(msg);
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      const msg = "Ukuran file maksimal 15 MB sebelum dipotong & dikompres.";
      setLocalError(msg);
      onError?.(msg);
      return;
    }

    try {
      const rawDataUrl = await readFileAsDataUrl(file);
      setPendingFileName(file.name || "gambar.jpg");
      setPendingCropSrc(rawDataUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal membaca file gambar.";
      setLocalError(msg);
      onError?.(msg);
    }
  };

  const handleOpenCropExisting = () => {
    if (!displayUrl) return;
    setLocalError(null);
    setPendingFileName("gambar-crop.jpg");
    setPendingCropSrc(displayUrl);
  };

  return (
    <>
      <div
        className={`flex flex-col rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 gap-3${
          stretch ? " h-full" : ""
        }`}
      >
        {/* Card Header: Aligned title + helper + target size badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-neutral-900 leading-snug">
              {label}
            </span>
            {helperText && (
              <p className="mt-1 text-[11px] text-neutral-500 leading-relaxed">
                {helperText}
              </p>
            )}
          </div>
          <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-neutral-200 text-[10px] font-medium text-neutral-600 tabular-nums">
            {aspectLabel}
          </span>
        </div>

        {/* Aspect-Correct Preview Frame */}
        <div
          className={`relative w-full overflow-hidden rounded-lg border border-neutral-200 bg-white flex items-center justify-center${
            imageFit === "contain"
              ? " admin-checkerboard bg-[repeating-conic-gradient(#f5f5f5_0%_25%,#ffffff_0%_50%)] bg-[length:16px_16px]"
              : ""
          }`}
          style={{ aspectRatio: String(aspectRatio) }}
        >
          {displayUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={displayUrl}
              alt={label}
              className={
                imageFit === "contain"
                  ? "max-h-full max-w-full w-auto h-auto object-contain p-3"
                  : "w-full h-full object-cover"
              }
            />
          ) : (
            <div className="flex flex-col items-center justify-center px-4 text-center">
              <span className="text-xs font-medium text-neutral-600">
                Belum ada foto diunggah
              </span>
              <span className="text-[11px] text-neutral-400 mt-0.5">
                Pilih file dari komputer atau HP
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className={`flex flex-wrap items-center gap-2${stretch ? " mt-auto" : ""}`}>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-xs font-medium transition-colors"
          >
            {uploading
              ? "Mengunggah..."
              : displayUrl
                ? "Ganti Gambar"
                : "Upload Gambar"}
          </button>

          {displayUrl && (
            <button
              type="button"
              disabled={uploading}
              onClick={handleOpenCropExisting}
              className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-800 text-xs font-medium transition-colors"
            >
              Crop / Sesuaikan
            </button>
          )}

          {allowClear && hasCustomValue && (
            <button
              type="button"
              disabled={uploading}
              onClick={() => {
                setLocalError(null);
                onChange("");
              }}
              className="px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-600 text-xs font-medium transition-colors"
            >
              {clearLabel}
            </button>
          )}
        </div>

        {localError && <p className="text-xs text-red-700 font-medium">{localError}</p>}
      </div>

      <ImageCropModal
        open={Boolean(pendingCropSrc)}
        imageSrc={pendingCropSrc || ""}
        title={label}
        aspectRatio={aspectRatio}
        aspectLabel={aspectLabel}
        targetWidth={targetWidth}
        targetHeight={targetHeight}
        mimeType={mimeType}
        allowOriginalBypass={allowOriginalBypass}
        onCancel={() => setPendingCropSrc(null)}
        onConfirm={async (croppedDataUrl) => {
          const fname = pendingFileName;
          setPendingCropSrc(null);
          await uploadProcessedDataUrl(croppedDataUrl, fname);
        }}
        onUseOriginal={
          allowOriginalBypass
            ? async () => {
                if (!pendingCropSrc) return;
                const src = pendingCropSrc;
                const fname = pendingFileName;
                setPendingCropSrc(null);
                if (src.startsWith("data:")) {
                  const optimized = await optimizeOriginalDataUrl(src, mimeType);
                  await uploadProcessedDataUrl(optimized, fname);
                }
              }
            : undefined
        }
      />
    </>
  );
}
