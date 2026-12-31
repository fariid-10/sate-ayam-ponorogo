"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/services/apiClient";
import type { AuthUser } from "@/types/tenant";

const AUTH_CHANNEL_NAME = "sate_auth_session";
const AUTH_STORAGE_KEY = "sate_auth_event_ts";

export function broadcastAuthSessionChange(type: "LOGIN" | "LOGOUT" | "REFRESH", userId?: number, role?: string) {
  if (typeof window === "undefined") return;
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(AUTH_CHANNEL_NAME);
      ch.postMessage({ type, userId, role, ts: Date.now() });
      ch.close();
    }
  } catch {
    // Fallback below
  }
  try {
    window.localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ type, userId, role, ts: Date.now() })
    );
  } catch {
    // Ignore storage errors
  }
}

export function useAuth(redirectIfUnauthenticated = true) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [lowStockBadgeCount, setLowStockBadgeCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const currentUserRef = useRef<{ id: number; role: string } | null>(null);

  const verifySession = useCallback(
    async (isInitial = false) => {
      try {
        const data = await apiFetch<{ user: AuthUser; lowStockBadgeCount: number }>("/auth/me");
        const prev = currentUserRef.current;
        const sessionSwitched =
          !isInitial &&
          prev !== null &&
          (prev.id !== data.user.id || prev.role !== data.user.role);

        currentUserRef.current = { id: data.user.id, role: data.user.role };
        setUser(data.user);
        setLowStockBadgeCount(data.lowStockBadgeCount);

        if (sessionSwitched && typeof window !== "undefined") {
          // Another tab switched account or role — force hard redirect to prevent stale UI / role collision
          const target = data.user.role === "kasir" ? "/terminal" : "/dashboard";
          window.location.replace(target);
        }
      } catch {
        currentUserRef.current = null;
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
    },
    [redirectIfUnauthenticated, router]
  );

  const refreshAuth = useCallback(async () => {
    await verifySession(false);
  }, [verifySession]);

  useEffect(() => {
    let active = true;
    const run = (isInitial: boolean) => {
      if (active) void verifySession(isInitial);
    };

    run(true);

    // Re-verify session when returning to this tab (catches cookie overwrites from another tab)
    const onFocus = () => run(false);
    const onVisibility = () => {
      if (document.visibilityState === "visible") run(false);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === AUTH_STORAGE_KEY && e.newValue) run(false);
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("storage", onStorage);

    let channel: BroadcastChannel | null = null;
    try {
      if ("BroadcastChannel" in window) {
        channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
        channel.onmessage = () => run(false);
      }
    } catch {
      // Ignore BroadcastChannel errors
    }

    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onStorage);
      channel?.close();
    };
  }, [verifySession]);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    } finally {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("sate_auth_token");
      }
      currentUserRef.current = null;
      setUser(null);
      broadcastAuthSessionChange("LOGOUT");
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
