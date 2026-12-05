import { DEFAULT_CMS_DATA } from "./cmsDefaults";
import type { LandingCmsContent, WebsiteArticle } from "@/types/tenant";

const BACKEND_URL = process.env.BACKEND_INTERNAL_URL || "http://localhost:4000";
const STORE_ID = process.env.NEXT_PUBLIC_STORE_ID || "sate-mas-yudi";

export async function getPublicWebsiteData(): Promise<{
  content: LandingCmsContent;
  articles: WebsiteArticle[];
}> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/landing-cms`, {
      headers: { "x-store-id": STORE_ID },
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });

    if (!res.ok) {
      return { content: DEFAULT_CMS_DATA, articles: [] };
    }

    const data = (await res.json()) as {
      content?: LandingCmsContent;
      articles?: WebsiteArticle[];
    };

    const publishedArticles = Array.isArray(data.articles)
      ? data.articles.filter((item) =>
          Boolean(
            item &&
              item.isPublished !== false &&
              item.slug?.trim() &&
              item.judul?.trim()
          )
        )
      : [];

    return {
      content: data.content || DEFAULT_CMS_DATA,
      articles: publishedArticles,
    };
  } catch {
    return { content: DEFAULT_CMS_DATA, articles: [] };
  }
}

export async function getPublicArticleBySlug(slug: string): Promise<WebsiteArticle | null> {
  try {
    const res = await fetch(
      `${BACKEND_URL}/api/v1/landing-cms/articles/public/${encodeURIComponent(slug)}`,
      {
        headers: { "x-store-id": STORE_ID },
        cache: "no-store",
        signal: AbortSignal.timeout(2500),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { article?: WebsiteArticle };
    return data.article || null;
  } catch {
    return null;
  }
}
