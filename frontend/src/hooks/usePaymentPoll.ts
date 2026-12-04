"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/services/apiClient";
import type { OrderStatus, PaymentMethod } from "@/types/order";

export interface PaymentStatusState {
  id: number;
  nomorAntrean: string;
  statusPesanan: OrderStatus;
  statusBayar: boolean;
  totalBayar: number;
  metodePembayaran: PaymentMethod;
  qrisReference: string | null;
}

export function usePaymentPoll(nomorAntrean: string | null, intervalMs = 3000) {
  const [payment, setPayment] = useState<PaymentStatusState | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(nomorAntrean));

  useEffect(() => {
    if (!nomorAntrean) return;

    let active = true;
    const checkStatus = async () => {
      try {
        const res = await apiFetch<{ payment: PaymentStatusState }>(
          `/payments/status/${encodeURIComponent(nomorAntrean)}`
        );
        if (active) {
          setPayment(res.payment);
          setLoading(false);
        }
      } catch {
        if (active) setLoading(false);
      }
    };

    checkStatus();
    const timer = window.setInterval(checkStatus, intervalMs);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [nomorAntrean, intervalMs]);

  return { payment, loading, isPaid: Boolean(payment?.statusBayar) };
}
