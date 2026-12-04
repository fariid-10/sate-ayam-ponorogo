import Link from "next/link";
import { notFound } from "next/navigation";
import { buildWhatsAppUrl } from "@/lib/cmsDefaults";
import { getPublicArticleBySlug, getPublicWebsiteData } from "@/lib/cmsServer";

export const dynamic = "force-dynamic";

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

  const publishedText = new Date(
    article.publishedAt || article.createdAt
  ).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const paragraphs = article.konten
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const waUrl = buildWhatsAppUrl(
    website.content.whatsappNo,
    `Halo Mas Yudi, saya baru membaca artikel "${article.judul}" dan ingin memesan sate.`
  );

  return (
    <article className="pt-28 pb-20 px-4 sm:px-6 bg-[#FFFBF5]">
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <Link
            href="/#artikel"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8B3E13] hover:underline mb-4"
          >
            &larr; Kembali ke Beranda
          </Link>

          <div className="flex flex-wrap items-center gap-3 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8B3E13] bg-[#FFF5EA] px-3 py-1 rounded-full border border-[#F0D5B8]">
              {article.kategori}
            </span>
            <span className="text-xs text-[#6B462C]">{publishedText}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1C0D05] leading-tight">
            {article.judul}
          </h1>
          <p className="text-sm sm:text-base text-[#5C4232] mt-3 leading-relaxed">
            {article.ringkasan}
          </p>
        </div>

        {article.gambarUrl && (
          <div className="rounded-3xl overflow-hidden border border-[#EADBCC] shadow-sm bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.gambarUrl}
              alt={article.judul}
              className="w-full max-h-[420px] object-cover"
            />
          </div>
        )}

        <div className="bg-white border border-[#EADBCC] rounded-3xl p-6 sm:p-10 shadow-sm space-y-5">
          {paragraphs.map((p, idx) => (
            <p
              key={idx}
              className="text-sm sm:text-base text-[#3D210E] leading-relaxed"
            >
              {p}
            </p>
          ))}
        </div>

        <div className="bg-[#2A1508] text-amber-50 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 border border-amber-900/40">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Ingin Menikmati {website.content.storeName}?
            </h2>
            <p className="text-xs sm:text-sm text-amber-200/80 mt-1">
              Hubungi langsung via WhatsApp untuk pemesanan cepat atau reservasi rombongan.
            </p>
          </div>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center bg-[#FFF8E7] hover:bg-[#F5E6C8] text-[#3D1E0B] font-bold text-xs sm:text-sm px-6 py-3 rounded-xl shadow transition-colors"
          >
            Pesan via WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
}
