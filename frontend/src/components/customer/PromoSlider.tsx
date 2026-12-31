"use client";

import { useEffect, useState } from "react";
import { orderService } from "@/services/orderService";
import type { PromoBannerRecord } from "@/types/order";

export default function PromoSlider() {
  const [promos, setPromos] = useState<PromoBannerRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    orderService
      .getPublicPromos()
      .then((res) => {
        if (active) setPromos(res.promos || []);
      })
      .catch(() => {
        if (active) setPromos([]);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  if (!loaded || promos.length === 0) {
    return null;
  }

  return (
    <div
      className={`grid grid-cols-1 gap-4 ${
        promos.length === 1 ? "md:grid-cols-1" : promos.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"
      }`}
    >
      {promos.map((p) => (
        <div
          key={p.id}
          className="rounded-2xl bg-gradient-to-r from-[#2A1508] to-[#1C0D05] text-amber-50 p-5 border border-amber-800/40 shadow-sm"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-amber-400/15 px-2.5 py-0.5 rounded-full">
            {p.badge}
          </span>
          <h3 className="text-base font-bold text-white mt-2">{p.title}</h3>
          <p className="text-xs text-amber-100/80 mt-1 leading-relaxed">{p.description}</p>
        </div>
      ))}
    </div>
  );
}
