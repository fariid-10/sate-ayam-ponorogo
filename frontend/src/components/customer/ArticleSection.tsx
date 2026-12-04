import Link from "next/link";
import type { WebsiteArticle } from "@/types/tenant";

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

export default function ArticleSection({ articles }: { articles: WebsiteArticle[] }) {
  if (!articles || articles.length === 0) {
    return null;
  }

  return (
    <section
      id="artikel"
      className="py-20 sm:py-24 bg-[#FFFBF5] border-t border-[#F5E2CD]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <span className="text-[#8B3E13] text-xs sm:text-sm font-bold tracking-widest uppercase bg-[#F7E7CE] border border-[#E6C8A2] px-4 py-1.5 rounded-full inline-block shadow-sm">
            Artikel &amp; Informasi
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1C0D05] mt-4 tracking-tight">
            Kabar Terbaru &amp; Cerita Dapur
          </h2>
          <p className="text-[#6B462C] text-sm sm:text-base mt-3 leading-relaxed">
            Artikel kuliner, info promo musiman, dan cerita proses pembuatan Sate Ayam Ponorogo Mas Yudi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {articles.map((article) => (
            <article
              key={article.id}
              className="bg-white border border-[#EADBCC] hover:border-[#8B3E13] rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                {article.gambarUrl && (
                  <div className="h-48 w-full bg-[#F7E7CE]/40 overflow-hidden border-b border-[#F5E2CD]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={article.gambarUrl}
                      alt={article.judul}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                )}

                <div className="p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B3E13] bg-[#FFF5EA] px-3 py-1 rounded-full border border-[#F0D5B8]">
                      {article.kategori}
                    </span>
                    <span className="text-xs text-[#7C5339]">
                      {formatArticleDate(article.publishedAt || article.createdAt)}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-[#1C0D05] group-hover:text-[#8B3E13] transition-colors leading-snug mb-2.5">
                    {article.judul}
                  </h3>

                  <p className="text-sm text-[#5C4232] leading-relaxed line-clamp-3">
                    {article.ringkasan}
                  </p>
                </div>
              </div>

              <div className="px-6 sm:px-7 pb-6 pt-3 border-t border-[#F8EFE5]">
                <Link
                  href={`/artikel/${article.slug}`}
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#8B3E13] hover:text-[#6C3C1B] transition-colors"
                >
                  <span>Baca Selengkapnya</span>
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 16 16">
                    <path
                      fillRule="evenodd"
                      d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"
                    />
                  </svg>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
