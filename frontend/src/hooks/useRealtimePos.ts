"use client";

import { useEffect, useState } from "react";

export interface PosRealtimeNotification {
  type: "CONNECTED" | "NEW_ORDER" | "ORDER_UPDATED" | "PAYMENT_CONFIRMED" | "SALE_CREATED";
  storeId: string;
  payload?: unknown;
  timestamp?: string;
}

export function useRealtimePos(onEvent?: (event: PosRealtimeNotification) => void) {
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<PosRealtimeNotification | null>(null);

  useEffect(() => {
    const baseApi = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
    const es = new EventSource(`${baseApi}/orders/stream`, { withCredentials: true });

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (msg) => {
      try {
        const parsed = JSON.parse(msg.data) as PosRealtimeNotification;
        setLastEvent(parsed);
        if (onEvent && parsed.type !== "CONNECTED") {
          onEvent(parsed);
        }
      } catch {
        // Ignore malformed ping
      }
    };

    return () => {
      es.close();
    };
  }, [onEvent]);

  return { connected, lastEvent };
}
