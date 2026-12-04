"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRealtimePos, type PosRealtimeNotification } from "@/hooks/useRealtimePos";

function playChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Audio autoplay blocked until user gesture
  }
}

export default function IncomingOrderAlert({ onNewOrder }: { onNewOrder?: () => void }) {
  const [alertText, setAlertText] = useState<string | null>(null);

  const handleEvent = useCallback(
    (evt: PosRealtimeNotification) => {
      if (evt.type === "NEW_ORDER" || evt.type === "PAYMENT_CONFIRMED") {
        playChime();
        const orderInfo = evt.payload as { nomorAntrean?: string; namaPelanggan?: string } | undefined;
        setAlertText(
          evt.type === "NEW_ORDER"
            ? `Pesanan Web Baru Masuk: ${orderInfo?.nomorAntrean || ""} (${
                orderInfo?.namaPelanggan || "Pelanggan"
              })`
            : `Pembayaran QRIS Diterima: ${orderInfo?.nomorAntrean || ""}`
        );
        onNewOrder?.();
      }
    },
    [onNewOrder]
  );

  const { connected } = useRealtimePos(handleEvent);

  return (
    <div className="flex items-center gap-3">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
          connected
            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
            : "bg-slate-800 text-slate-400 border-slate-700"
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-400" : "bg-slate-500"}`}
        />
        {connected ? "Live POS Sync" : "Menghubungkan..."}
      </span>

      {alertText && (
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-bold shadow-sm">
          <span>{alertText}</span>
          <Link href="/orders" className="underline font-extrabold">
            Buka Antrean
          </Link>
          <button
            type="button"
            onClick={() => setAlertText(null)}
            className="ml-1 text-slate-900 hover:opacity-75"
          >
            &times;
          </button>
        </div>
      )}
    </div>
  );
}
