import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { buildWhatsAppUrl } from "@/lib/cmsDefaults";
import { getPublicArticleBySlug, getPublicWebsiteData } from "@/lib/cmsServer";

export const dynamic = "force-dynamic";

function formatArticleDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [article, website] = await Promise.all([
    getPublicArticleBySlug(slug),
    getPublicWebsiteData(),
  ]);

  if (!article) {
    return {
      title: `Artikel Tidak Ditemukan | ${website.content.storeName}`,
    };
  }

  return {
    title: `${article.judul} | ${website.content.storeName}`,
    description: article.ringkasan,
    openGraph: {
      title: article.judul,
      description: article.ringkasan,
      type: "article",
      locale: "id_ID",
      ...(article.gambarUrl ? { images: [{ url: article.gambarUrl, alt: article.judul }] } : {}),
    },
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, website] = await Promise.all([
    getPublicArticleBySlug(slug),
    getPublicWebsiteData(),
  ]);

  if (!article) {
    notFound();
  }

  const publishedText = formatArticleDate(article.publishedAt || article.createdAt);
  const paragraphs = article.konten
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const wordCount = article.konten.trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const waUrl = buildWhatsAppUrl(
    website.content.whatsappNo,
    `Halo ${website.content.storeName}, saya baru membaca artikel "${article.judul}" dan ingin memesan sate.`
  );

  const relatedArticles = (website.articles || [])
    .filter((item) => item.slug !== article.slug)
    .slice(0, 2);

  return (
    <article className="relative overflow-hidden bg-[#FFFBF5] pb-16 pt-24 sm:pb-24 sm:pt-32 text-[#2A1508]">
      <div
        aria-hidden="true"
        className="paper-grain pointer-events-none absolute inset-0 opacity-[0.3]"
      />

      <div className="relative mx-auto max-w-4xl px-4 sm:px-6 md:px-10 space-y-10">
        {/* Top Back Link & Editorial Header */}
        <div>
          <Link
            href="/#artikel"
            className="inline-flex items-center gap-2 rounded-full border border-[#E3C9A6] bg-[#FFF9EE] px-4 py-2 text-xs font-bold text-[#8B3E13] transition-colors hover:border-[#8B3E13] hover:bg-white"
          >
            <span aria-hidden="true">&larr;</span>
            <span>Kembali ke Cerita &amp; Artikel</span>
          </Link>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-[#EAD3B4] bg-[#FFF9EE] px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8B3E13]">
              {article.kategori}
            </span>
            {publishedText && (
              <time
                dateTime={article.publishedAt || article.createdAt}
                className="text-xs font-medium tabular-nums text-[#7A5133]"
              >
                {publishedText}
              </time>
            )}
            <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[#C89A63]" />
            <span className="text-xs font-medium tabular-nums text-[#7A5133]">
              {readingMinutes} menit baca
            </span>
          </div>

          <h1 className="mt-4 sm:mt-5 font-display text-[1.7rem] font-bold leading-[1.12] tracking-tight text-[#1C0D05] sm:text-4xl sm:leading-[1.1] lg:text-[2.85rem]">
            {article.judul}
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#5C4232] sm:text-lg">
            {article.ringkasan}
          </p>
        </div>

        {/* Double-Framed Featured Photo */}
        {article.gambarUrl && (
          <div className="relative">
            <div
              aria-hidden="true"
              className="hidden sm:block absolute -inset-2 rounded-[2.25rem] border border-[#E3C9A6]/55"
            />
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[2rem] border border-[#EADBCC] bg-[#1C0D05] shadow-lg">
              <Image
                src={article.gambarUrl}
                alt={article.judul}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 896px"
                className="object-cover"
              />
            </div>
          </div>
        )}

        {/* Warm Paper Article Body */}
        <div className="relative rounded-2xl border border-[#EADBCC] bg-[#FFFCF7] px-4 py-6 shadow-sm sm:rounded-[2rem] sm:p-10 lg:p-12">
          <div className="space-y-5">
            {paragraphs.map((p, idx) => (
              <p
                key={idx}
                className="text-[15px] leading-[1.85] text-[#3B2211] sm:text-base"
              >
                {p}
              </p>
            ))}
          </div>
        </div>

        {/* Lightweight Reader Navigation on Mobile & Tablet (avoids double dark WA banners above Footer) */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E3C9A6] bg-[#FFF9EE] p-5 sm:flex-row sm:items-center sm:justify-between lg:hidden">
          <Link
            href="/#artikel"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E3C9A6] bg-white px-5 py-2.5 text-xs font-bold text-[#8B3E13] transition-colors hover:border-[#8B3E13]"
          >
            <span aria-hidden="true">&larr;</span>
            <span>Semua Artikel</span>
          </Link>
          <Link
            href="/#menu"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1C0D05] px-5 py-2.5 text-xs font-bold text-[#FFF3DC] transition-colors hover:bg-[#8B3E13]"
          >
            <span>Lihat Pilihan Menu</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>

        {/* Dark Espresso Order CTA (Desktop only) */}
        <div className="relative hidden overflow-hidden rounded-[2rem] border border-amber-400/20 bg-gradient-to-r from-[#2A1508] via-[#1C0D05] to-[#170B04] p-5 text-amber-50 shadow-2xl sm:p-9 lg:block">
          <div
            aria-hidden="true"
            className="paper-grain pointer-events-none absolute inset-0 opacity-15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_14%,rgba(245,158,11,0.12),transparent_48%)]"
          />

          <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300/80">
                Pesan Langsung
              </p>
              <h2 className="mt-2 font-display text-xl font-bold leading-snug text-white sm:text-2xl">
                Ingin Menikmati {website.content.storeName}?
              </h2>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-amber-100/70 sm:text-sm">
                Hubungi langsung via WhatsApp untuk pemesanan cepat, oleh-oleh besek, atau reservasi rombongan.
              </p>
            </div>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[#FFF3DC] px-6 py-3 text-xs font-bold text-[#2A1508] shadow-lg transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-white sm:w-auto sm:text-sm"
            >
              <svg
                className="h-4 w-4 fill-emerald-600 shrink-0"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
              </svg>
              <span>Pesan via WhatsApp</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </div>

        {/* Related Stories */}
        {relatedArticles.length > 0 && (
          <section aria-labelledby="related-articles-heading" className="border-t border-[#E6D2B7] pt-10">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#A8451A]">
                  Bacaan Lainnya
                </span>
                <h2
                  id="related-articles-heading"
                  className="mt-1 font-display text-2xl font-bold text-[#1C0D05]"
                >
                  Cerita &amp; Artikel Lainnya
                </h2>
              </div>
              <Link
                href="/#artikel"
                className="text-xs font-bold text-[#8B3E13] hover:underline underline-offset-4"
              >
                Semua Artikel &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {relatedArticles.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/artikel/${rel.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-[#EADBCC] bg-[#FFFCF7] shadow-sm transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-[#A8451A]/50 hover:shadow-xl"
                >
                  {rel.gambarUrl && (
                    <div className="relative aspect-[16/10] overflow-hidden border-b border-[#F0DFC8]">
                      <Image
                        src={rel.gambarUrl}
                        alt={rel.judul}
                        fill
                        sizes="(max-width: 768px) 100vw, 420px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-[#EAD3B4] bg-[#FFF9EE] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#8B3E13]">
                        {rel.kategori}
                      </span>
                      <time
                        dateTime={rel.publishedAt || rel.createdAt}
                        className="text-[10px] font-medium tabular-nums text-[#8A6A50]"
                      >
                        {formatArticleDate(rel.publishedAt || rel.createdAt)}
                      </time>
                    </div>
                    <h3 className="mt-3 line-clamp-2 font-display text-lg font-bold leading-snug text-[#1C0D05] transition-colors group-hover:text-[#A8451A]">
                      {rel.judul}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#5C4232]">
                      {rel.ringkasan}
                    </p>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[11px] font-bold text-[#8B3E13]">
                      <span>Baca Selengkapnya</span>
                      <span aria-hidden="true">&rarr;</span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
