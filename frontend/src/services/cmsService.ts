import { apiFetch } from "./apiClient";
import type { LandingCmsContent, WebsiteArticle } from "@/types/tenant";

export interface ArticlePayload {
  judul: string;
  slug?: string;
  kategori: string;
  ringkasan: string;
  konten: string;
  gambarUrl?: string | null;
  isPublished: boolean;
}

export const cmsService = {
  getLandingContent: () =>
    apiFetch<{ content: LandingCmsContent; articles: WebsiteArticle[] }>("/landing-cms"),

  updateLandingContent: (payload: Omit<LandingCmsContent, "id" | "storeId" | "updatedAt">) =>
    apiFetch<{ message: string; content: LandingCmsContent }>("/landing-cms", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  getArticles: () =>
    apiFetch<{ articles: WebsiteArticle[] }>("/landing-cms/articles"),

  getPublicArticles: () =>
    apiFetch<{ articles: WebsiteArticle[] }>("/landing-cms/articles/public"),

  createArticle: (payload: ArticlePayload) =>
    apiFetch<{ message: string; article: WebsiteArticle }>("/landing-cms/articles", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateArticle: (id: number | string, payload: ArticlePayload) =>
    apiFetch<{ message: string; article: WebsiteArticle }>(`/landing-cms/articles/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteArticle: (id: number | string) =>
    apiFetch<{ message: string }>(`/landing-cms/articles/${id}`, {
      method: "DELETE",
    }),

  uploadImage: (payload: { filename: string; dataUrl: string }) =>
    apiFetch<{ message: string; url: string }>("/landing-cms/upload-image", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
