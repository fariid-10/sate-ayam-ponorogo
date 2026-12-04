"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AuthUser } from "@/types/tenant";

export interface PageMetaConfig {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export interface ConfirmDeleteConfig {
  message: string;
  onConfirm: () => Promise<void> | void;
}

interface AdminShellContextValue {
  user: AuthUser | null;
  lowStockBadgeCount: number;
  refreshAuth: () => Promise<void>;
  setPageMeta: (meta: PageMetaConfig) => void;
  flashSuccess: string | null;
  flashError: string | null;
  flashValidationErrors: string[];
  showSuccess: (msg: string, persistNextNavigation?: boolean) => void;
  showError: (msg: string, validationList?: string[]) => void;
  clearFlash: () => void;
  requestDelete: (cfg: ConfirmDeleteConfig) => void;
}

const AdminShellContext = createContext<AdminShellContextValue | null>(null);

export function useAdminShell() {
  const ctx = useContext(AdminShellContext);
  if (!ctx) {
    throw new Error("useAdminShell must be used inside AdminLayout");
  }
  return ctx;
}

export function useAdminPageHeader(title: string, subtitle?: string, actions?: ReactNode) {
  const { setPageMeta } = useAdminShell();
  useEffect(() => {
    setPageMeta({ title, subtitle, actions });
  }, [setPageMeta, title, subtitle, actions]);
}

export { AdminShellContext };

export function useFlashState(pathname: string) {
  const [flashSuccess, setFlashSuccess] = useState<string | null>(null);
  const [flashError, setFlashError] = useState<string | null>(null);
  const [flashValidationErrors, setFlashValidationErrors] = useState<string[]>([]);
  const persistHopRef = useRef(false);
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      if (persistHopRef.current) {
        persistHopRef.current = false;
      } else {
        setFlashSuccess(null);
        setFlashError(null);
        setFlashValidationErrors([]);
      }
    }
  }, [pathname]);

  const showSuccess = useCallback((msg: string, persistNextNavigation = false) => {
    persistHopRef.current = persistNextNavigation;
    setFlashError(null);
    setFlashValidationErrors([]);
    setFlashSuccess(msg);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const showError = useCallback((msg: string, validationList: string[] = []) => {
    persistHopRef.current = false;
    setFlashSuccess(null);
    if (validationList.length > 0) {
      setFlashError(null);
      setFlashValidationErrors(validationList);
    } else {
      setFlashValidationErrors([]);
      setFlashError(msg);
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const clearFlash = useCallback(() => {
    persistHopRef.current = false;
    setFlashSuccess(null);
    setFlashError(null);
    setFlashValidationErrors([]);
  }, []);

  return {
    flashSuccess,
    flashError,
    flashValidationErrors,
    showSuccess,
    showError,
    clearFlash,
  };
}
