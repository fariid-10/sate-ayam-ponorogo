"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/services/apiClient";
import type { OrderStatus, PaymentMethod } from "@/types/order";

export interface PaymentStatusItem {
  id: number;
  qty: number;
  hargaSatuan: number;
  subtotal: number;
  product?: { namaProduk: string } | null;
}

export interface PaymentStatusState {
  id: number;
  nomorAntrean: string;
  namaPelanggan?: string;
  tipePesanan?: string;
  nomorMeja?: string | null;
  waktuAmbil?: string | null;
  statusPesanan: OrderStatus;
  statusBayar: boolean;
  totalBayar: number;
  metodePembayaran: PaymentMethod;
  paymentProvider?: string | null;
  qrisReference: string | null;
  qrisPayload?: string | null;
  paymentUrl?: string | null;
  paymentExpiredAt?: string | null;
  saleId?: number | null;
  createdAt?: string;
  items?: PaymentStatusItem[];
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
