import Link from "next/link";
import Image from "next/image";
import { DEFAULT_CMS_DATA } from "@/lib/cmsDefaults";
import ScrollReveal from "@/components/customer/ScrollReveal";
import SectionHeading from "@/components/customer/SectionHeading";
import type { ArticlesSectionContent, WebsiteArticle } from "@/types/tenant";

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

export default function ArticleSection({
  articles,
  section = DEFAULT_CMS_DATA.articlesSection,
  sectionIndex = "04",
}: {
  articles: WebsiteArticle[];
  section?: ArticlesSectionContent;
  sectionIndex?: string;
}) {
  const publishedArticles = (articles || []).filter(
    (item) => item && item.isPublished !== false
  );

  if (publishedArticles.length === 0) {
    return null;
  }

  const header = section || DEFAULT_CMS_DATA.articlesSection;
  const [featured, ...rest] = publishedArticles;

  return (
    <section
      id="artikel"
      className="relative overflow-hidden border-t border-[#F0DFC8] bg-gradient-to-b from-[#FFF9F0] via-[#FBF1E2]/60 to-[#FFF9F0] py-14 sm:py-20 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="paper-grain pointer-events-none absolute inset-0 opacity-[0.28]"
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        <ScrollReveal className="mb-10 sm:mb-14">
          <SectionHeading
            index={sectionIndex}
            badge={header.badge}
            heading={header.heading}
            subheading={header.subheading}
          />
        </ScrollReveal>

        {featured.gambarUrl && (
          <ScrollReveal className="mb-8">
            <Link
              href={`/artikel/${featured.slug}`}
              className="group grid overflow-hidden rounded-[2rem] border border-[#EADBCC] bg-[#FFFCF7] shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-[#A8451A]/50 hover:shadow-xl md:grid-cols-12"
            >
              <div className="relative h-52 overflow-hidden border-b border-[#F0DFC8] sm:h-64 md:col-span-6 md:h-auto md:min-h-[280px] md:border-b-0 lg:col-span-7 lg:min-h-[330px]">
                <Image
                  src={featured.gambarUrl}
                  alt={featured.judul}
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
                <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-black/65 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-100">
                  Sorotan
                </span>
              </div>

              <div className="flex flex-col justify-between p-5 sm:p-8 md:col-span-6 lg:col-span-5 lg:p-9">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full border border-[#EAD3B4] bg-[#FFF9EE] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8B3E13]">
                      {featured.kategori}
                    </span>
                    <time
                      dateTime={featured.publishedAt || featured.createdAt}
                      className="text-[11px] font-medium tabular-nums text-[#8A6A50]"
                    >
                      {formatArticleDate(
                        featured.publishedAt || featured.createdAt
                      )}
                    </time>
                  </div>

                  <h3 className="mt-4 font-display text-xl font-bold leading-snug text-[#1C0D05] transition-colors group-hover:text-[#A8451A] sm:text-3xl">
                    {featured.judul}
                  </h3>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#5C4232]">
                    {featured.ringkasan}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#F2E3D2] pt-4">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8A6A50]">
                    Baca cerita lengkap
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#8B3E13]">
                    <span>Baca</span>
                    <svg
                      className="h-3.5 w-3.5 fill-current transition-transform duration-200 group-hover:translate-x-1"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"
                      />
                    </svg>
                  </span>
                </div>
              </div>
            </Link>
          </ScrollReveal>
        )}

        {!featured.gambarUrl && (
          <ScrollReveal className="mb-8">
            <Link
              href={`/artikel/${featured.slug}`}
              className="group flex flex-col justify-between gap-6 rounded-[2rem] border border-[#EADBCC] bg-[#1C0D05] p-6 text-amber-50 shadow-lg transition-[border-color] duration-300 hover:border-amber-400/40 sm:p-9"
            >
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
                    {featured.kategori}
                  </span>
                  <time
                    dateTime={featured.publishedAt || featured.createdAt}
                    className="text-[11px] font-medium tabular-nums text-amber-200/60"
                  >
                    {formatArticleDate(
                      featured.publishedAt || featured.createdAt
                    )}
                  </time>
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold leading-snug text-white transition-colors group-hover:text-amber-200 sm:text-3xl">
                  {featured.judul}
                </h3>
                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-amber-100/70">
                  {featured.ringkasan}
                </p>
              </div>
              <span className="inline-flex items-center gap-2 text-xs font-bold text-amber-300">
                <span>Baca cerita lengkap</span>
                <span aria-hidden="true">&rarr;</span>
              </span>
            </Link>
          </ScrollReveal>
        )}
        {rest.length > 0 && (
          <div
            className={`grid grid-cols-1 gap-6 ${
              rest.length === 1
                ? "max-w-xl"
                : rest.length === 2
                  ? "sm:grid-cols-2"
                  : "sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {rest.map((article, idx) => (
              <ScrollReveal
                key={article.id}
                delayMs={idx * 70}
                className={`h-full ${
                  rest.length === 3 && idx === 2
                    ? "sm:col-span-2 lg:col-span-1"
                    : ""
                }`}
              >
                <Link
                  href={`/artikel/${article.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-[#EADBCC] bg-[#FFFCF7] shadow-sm transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-[#A8451A]/50 hover:shadow-xl"
                >
                  {article.gambarUrl ? (
                    <div className="relative aspect-[16/10] overflow-hidden border-b border-[#F0DFC8]">
                      <Image
                        src={article.gambarUrl}
                        alt={article.judul}
                        fill
                        sizes="(max-width: 768px) 100vw, 360px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <div className="relative flex h-28 items-center overflow-hidden border-b border-[#F0DFC8] bg-[#1C0D05] px-6">
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(184,91,20,0.35),transparent_60%)]"
                      />
                      <span className="relative text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300/80">
                        Kabar Dapur
                      </span>
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-5 right-3 font-display text-7xl font-bold text-white/[0.06]"
                      >
                        {String(idx + 2).padStart(2, "0")}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full border border-[#EAD3B4] bg-[#FFF9EE] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#8B3E13]">
                        {article.kategori}
                      </span>
                      <time
                        dateTime={article.publishedAt || article.createdAt}
                        className="text-[10px] font-medium tabular-nums text-[#8A6A50]"
                      >
                        {formatArticleDate(
                          article.publishedAt || article.createdAt
                        )}
                      </time>
                    </div>

                    <h3 className="mt-3 line-clamp-2 font-display text-lg font-bold leading-snug text-[#1C0D05] transition-colors group-hover:text-[#A8451A]">
                      {article.judul}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-[#5C4232]">
                      {article.ringkasan}
                    </p>

                    <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[11px] font-bold text-[#8B3E13]">
                      <span>Baca Selengkapnya</span>
                      <svg
                        className="h-3 w-3 fill-current transition-transform duration-200 group-hover:translate-x-1"
                        viewBox="0 0 16 16"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"
                        />
                      </svg>
                    </span>
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
