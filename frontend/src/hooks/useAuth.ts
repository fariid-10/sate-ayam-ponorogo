"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/services/apiClient";
import type { AuthUser } from "@/types/tenant";

export function useAuth(redirectIfUnauthenticated = true) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [lowStockBadgeCount, setLowStockBadgeCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: AuthUser; lowStockBadgeCount: number }>("/auth/me");
      setUser(data.user);
      setLowStockBadgeCount(data.lowStockBadgeCount);
    } catch {
      setUser(null);
      if (redirectIfUnauthenticated) {
        try {
          await apiFetch("/auth/logout", { method: "POST" });
        } catch {
          // Ignore logout cleanup error
        }
        router.replace("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [redirectIfUnauthenticated, router]);

  useEffect(() => {
    let active = true;
    apiFetch<{ user: AuthUser; lowStockBadgeCount: number }>("/auth/me")
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setLowStockBadgeCount(data.lowStockBadgeCount);
      })
      .catch(async () => {
        if (!active) return;
        setUser(null);
        if (redirectIfUnauthenticated) {
          try {
            await apiFetch("/auth/logout", { method: "POST" });
          } catch {
            // Ignore logout cleanup error
          }
          router.replace("/login");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [redirectIfUnauthenticated, router]);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    } finally {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("sate_auth_token");
      }
      setUser(null);
      router.replace("/login");
    }
  }, [router]);

  return {
    user,
    lowStockBadgeCount,
    isAdmin: user?.role === "admin",
    isKasir: user?.role === "kasir",
    loading,
    refreshAuth,
    logout,
  };
}
