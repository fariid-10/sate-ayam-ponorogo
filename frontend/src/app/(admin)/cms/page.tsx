"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { cmsService } from "@/services/cmsService";
import type { LandingCmsContent, WebsiteArticle } from "@/types/tenant";
import LandingEditorForm from "@/components/admin/LandingEditorForm";
import { useAdminPageHeader, useAdminShell } from "@/components/admin/AdminShellContext";

export default function AdminCmsPage() {
  const { showSuccess, showError } = useAdminShell();
  const [content, setContent] = useState<LandingCmsContent | null>(null);
  const [articles, setArticles] = useState<WebsiteArticle[]>([]);
  const [loading, setLoading] = useState(true);

  const headerActions = useMemo(
    () => (
      <Link
        href="/"
        target="_blank"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs sm:text-sm font-medium transition-colors"
      >
        Lihat Website &rarr;
      </Link>
    ),
    []
  );

  useAdminPageHeader(
    "Pengelola Website & Artikel (CMS)",
    "Atur konten utama, nomor tujuan WhatsApp, lokasi Google Maps, dan artikel website pelanggan",
    headerActions
  );

  const fetchArticles = useCallback(async () => {
    try {
      const res = await cmsService.getArticles();
      setArticles(res.articles);
    } catch {
      // Ignored if silent refresh fails
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([cmsService.getLandingContent(), cmsService.getArticles()])
      .then(([cmsRes, artRes]) => {
        if (!active) return;
        setContent(cmsRes.content);
        setArticles(artRes.articles);
      })
      .catch(() => {
        if (active) showError("Gagal memuat konfigurasi CMS website.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showError]);

  if (loading) {
    return (
      <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center text-sm text-neutral-500">
        Memuat konfigurasi konten website &amp; artikel...
      </div>
    );
  }

  if (!content) return null;

  return (
    <LandingEditorForm
      initialContent={content}
      articles={articles}
      onRefreshArticles={fetchArticles}
      onSaved={showSuccess}
      onError={showError}
    />
  );
}
