import Link from "next/link";
import Image from "next/image";
import { DEFAULT_CMS_DATA } from "@/lib/cmsDefaults";
import ParallaxLayer from "@/components/customer/ParallaxLayer";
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
      className="relative -mt-6 overflow-x-clip rounded-t-[1.75rem] border-t border-[#E6D2B7] bg-[#F7EBDA] py-10 shadow-[0_-8px_22px_rgba(23,11,4,0.1)] sm:-mt-10 sm:rounded-t-[2.75rem] sm:py-16 lg:py-22"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-6 top-6 select-none overflow-hidden"
      >
        <ParallaxLayer axis="x" speed={0.28} maxShift={140}>
          <span className="block whitespace-nowrap font-display text-[18vw] font-bold leading-none tracking-tighter text-[#8B3E13]/[0.05]">
            JURNAL
          </span>
        </ParallaxLayer>
      </div>
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        <ScrollReveal variant="mask" className="mb-7 sm:mb-12">
          <SectionHeading
            index={sectionIndex}
            badge={header.badge}
            heading={header.heading}
            subheading={header.subheading}
          />
        </ScrollReveal>

        {/* Featured Article */}
        <ScrollReveal variant="scale" className="mb-6">
          {featured.gambarUrl ? (
            <Link
              href={`/artikel/${featured.slug}`}
              className="group grid overflow-hidden rounded-[1.75rem] border border-[#E2C8A8] bg-[#FFFBF5] shadow-sm transition-shadow hover:shadow-lg md:grid-cols-12"
            >
              <div className="relative h-48 min-w-0 overflow-hidden border-b border-[#F0DFC8] sm:h-60 md:col-span-6 md:h-auto md:min-h-[260px] md:border-b-0">
                <Image
                  src={featured.gambarUrl}
                  alt={featured.judul}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
                <span className="absolute left-3.5 top-3.5 rounded-md border border-white/25 bg-[#170B04]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#FDEBD0]">
                  Sorotan
                </span>
              </div>

              <div className="flex min-w-0 flex-col justify-between p-5 sm:p-7 md:col-span-6">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-md border border-[#EAD3B4] bg-[#FFF9EE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B3E13]">
                      {featured.kategori}
                    </span>
                    <time
                      dateTime={featured.publishedAt || featured.createdAt}
                      className="text-xs font-medium tabular-nums text-[#6B4A33]"
                    >
                      {formatArticleDate(featured.publishedAt || featured.createdAt)}
                    </time>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-bold leading-snug text-[#1C0D05] group-hover:text-[#8B3E13] sm:text-2xl">
                    {featured.judul}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#5C4232]">
                    {featured.ringkasan}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center text-xs font-bold text-[#8B3E13] underline underline-offset-4">
                  Baca Artikel Lengkap
                </span>
              </div>
            </Link>
          ) : (
            <Link
              href={`/artikel/${featured.slug}`}
              className="focus-ring-dark group block rounded-[1.75rem] border border-[#D9A45B]/25 bg-[#1C0D05] p-6 text-[#FFF9F0] shadow-lg sm:p-8"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-md border border-[#F2C879]/35 bg-[#F2C879]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#F2C879]">
                  {featured.kategori}
                </span>
                <time
                  dateTime={featured.publishedAt || featured.createdAt}
                  className="text-xs font-medium tabular-nums text-[#E6CFB0]"
                >
                  {formatArticleDate(featured.publishedAt || featured.createdAt)}
                </time>
              </div>
              <h3 className="mt-3 font-display text-xl font-bold leading-snug text-[#FFF9F0] group-hover:text-[#F2C879] sm:text-2xl">
                {featured.judul}
              </h3>
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#E6CFB0]">
                {featured.ringkasan}
              </p>
              <span className="mt-4 inline-block text-xs font-bold text-[#F2C879] underline underline-offset-4">
                Baca Artikel Lengkap
              </span>
            </Link>
          )}
        </ScrollReveal>

        {/* Remaining Articles: Horizontal Scroll-Snap on Mobile, Grid on Desktop */}
        {rest.length > 0 && (
          <div>
            <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold text-[#6B4A33] sm:hidden">
              <span>Geser artikel lainnya</span>
              <span className="tabular-nums">{rest.length} artikel</span>
            </div>
            <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 snap-scroll-hide sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-3">
              {rest.map((article, idx) => (
                <ScrollReveal
                  key={article.id}
                  delayMs={Math.min(idx * 60, 180)}
                  className="h-full w-[82vw] max-w-[304px] shrink-0 snap-start sm:w-auto sm:max-w-none"
                >
                  <Link
                    href={`/artikel/${article.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-[#E2C8A8] bg-[#FFFBF5] shadow-sm transition-shadow hover:shadow-lg"
                  >
                    {article.gambarUrl ? (
                      <div className="relative aspect-[16/10] overflow-hidden border-b border-[#F0DFC8]">
                        <Image
                          src={article.gambarUrl}
                          alt={article.judul}
                          fill
                          sizes="(max-width: 640px) 82vw, 340px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                        />
                      </div>
                    ) : (
                      <div className="relative flex h-24 items-center overflow-hidden border-b border-[#F0DFC8] bg-[#1C0D05] px-5">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#F2C879]">
                          Kabar Dapur
                        </span>
                      </div>
                    )}

                    <div className="flex flex-1 flex-col p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-md border border-[#EAD3B4] bg-[#FFF9EE] px-2 py-0.5 text-[10px] font-bold text-[#8B3E13]">
                          {article.kategori}
                        </span>
                        <time
                          dateTime={article.publishedAt || article.createdAt}
                          className="text-[11px] font-medium tabular-nums text-[#6B4A33]"
                        >
                          {formatArticleDate(article.publishedAt || article.createdAt)}
                        </time>
                      </div>
                      <h3 className="mt-2.5 line-clamp-2 font-display text-base font-bold leading-snug text-[#1C0D05] group-hover:text-[#8B3E13] sm:text-lg">
                        {article.judul}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5C4232]">
                        {article.ringkasan}
                      </p>
                      <span className="mt-auto pt-3 text-xs font-bold text-[#8B3E13] underline underline-offset-4">
                        Baca Selengkapnya
                      </span>
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
