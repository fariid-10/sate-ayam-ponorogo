import Link from "next/link";
import Image from "next/image";
import WhyUs from "@/components/customer/WhyUs";
import MenuPreview from "@/components/customer/MenuPreview";
import ArticleSection from "@/components/customer/ArticleSection";
import LocationSection from "@/components/customer/LocationSection";
import WelcomeIntro from "@/components/customer/WelcomeIntro";
import ScrollReveal from "@/components/customer/ScrollReveal";
import SectionHeading from "@/components/customer/SectionHeading";
import EmberMarquee from "@/components/customer/EmberMarquee";
import { buildWhatsAppUrl } from "@/lib/cmsDefaults";
import { getPublicWebsiteData } from "@/lib/cmsServer";

export const dynamic = "force-dynamic";

const STORY_STEP_ICONS = [
  <svg key="0" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M5.338 1.59a61 61 0 0 0-2.837.856.48.48 0 0 0-.328.39c-.554 4.157.726 7.19 2.253 9.188a10.7 10.7 0 0 0 2.287 2.233c.346.244.652.42.893.533q.18.085.293.118a1 1 0 0 0 .101.025 1 1 0 0 0 .1-.025q.114-.034.294-.118c.24-.113.547-.29.893-.533a10.7 10.7 0 0 0 2.287-2.233c1.527-1.997 2.807-5.031 2.253-9.188a.48.48 0 0 0-.328-.39c-.651-.213-1.75-.56-2.837-.855C9.552 1.29 8.531 1.067 8 1.067c-.53 0-1.552.223-2.662.524zM5.072.56C6.157.265 7.31 0 8 0s1.843.265 2.928.56c1.11.3 2.229.655 2.887.87a1.54 1.54 0 0 1 1.044 1.262c.596 4.477-.787 7.795-2.465 9.99a11.8 11.8 0 0 1-2.517 2.453 7 7 0 0 1-1.048.625c-.28.132-.581.24-.829.24s-.548-.108-.829-.24a7 7 0 0 1-1.048-.625 11.8 11.8 0 0 1-2.517-2.453C1.928 10.487.545 7.169 1.141 2.692A1.54 1.54 0 0 1 2.185 1.43 63 63 0 0 1 5.072.56" />
    <path d="M10.854 5.146a.5.5 0 0 1 0 .708l-3 3a.5.5 0 0 1-.708 0l-1.5-1.5a.5.5 0 1 1 .708-.708L7.5 7.793l2.646-2.647a.5.5 0 0 1 .708 0" />
  </svg>,
  <svg key="1" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M3.5 3.5c-.614-.884-.074-1.962.858-2.5L8 7.226 11.642 1c.932.538 1.472 1.616.858 2.5L8.81 8.61l1.556 2.66a2.5 2.5 0 1 1-.794.637L8 9.73l-1.572 2.177a2.5 2.5 0 1 1-.794-.637L7.19 8.61zm2.5 10a1.5 1.5 0 1 0-3 0 1.5 1.5 0 0 0 3 0m7 0a1.5 1.5 0 1 0-3 0 1.5 1.5 0 0 0 3 0" />
  </svg>,
  <svg key="2" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M7.21.8C7.69.295 8 0 8 0q.164.544.371 1.038c.812 1.946 2.073 3.35 3.197 4.6C12.878 7.096 14 8.345 14 10a6 6 0 0 1-12 0C2 6.668 4.02 4.634 6.07 2.522 6.43 2.153 6.79 1.78 7.13 1.4c.027-.03.054-.06.08-.09zM4.07 6.685C3.381 7.598 3 8.742 3 10a5 5 0 0 0 5 5v-1.074c-.534-.05-1.048-.198-1.5-.444-.645-.35-1.15-.892-1.428-1.574-.108-.266-.17-.56-.17-.882 0-.317.06-.607.168-.868.27-.655.76-1.18 1.38-1.528.435-.244.93-.388 1.45-.43V7.202c-.754.05-1.472.274-2.1.65-.635.38-1.157.94-1.47 1.63" />
  </svg>,
  <svg key="3" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.282.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z" />
  </svg>,
];

export default async function Home() {
  const { content, articles } = await getPublicWebsiteData();
  const whatsappUrl = buildWhatsAppUrl(
    content.whatsappNo,
    content.whatsappDefaultMessage
  );
  const about = content.aboutSection;
  const locations = content.locationsSection?.locations || [];
  const hasArticles = articles.length > 0;
  const articleSectionIndex = "04";
  const locationSectionIndex = hasArticles ? "05" : "04";

  const marqueeItems = [
    content.storeName,
    content.heroTagline,
    ...content.heroHighlights,
  ].filter(Boolean);

  return (
    <div className="bg-[#FFFBF5] text-[#2A1508]">
      {/* ANIMATED KINETIC SILHOUETTE & MOTION-BLUR INTRO */}
      <WelcomeIntro
        logoUrl={content.logoUrl}
        storeName={content.storeName}
        heroTagline={content.heroTagline}
        heroTitle={content.heroTitle}
        heroTitleHighlight={content.heroTitleHighlight}
        intro={content.introSection}
      />

      {/* HERO SECTION EDITORIAL */}
      <section
        id="hero"
        className="relative isolate min-h-[82svh] overflow-hidden bg-[#170B04] sm:min-h-[74svh] lg:min-h-[92svh]"
      >
        {/* Cinematic Grilled-Sate Backdrop (Priority LCP Image) */}
        <Image
          src={content.heroImageUrl || "/main-bg.jpg"}
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_42%]"
        />

        {/* Editorial Warm Scrims (Zero GPU Blur Passes) */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#170B04]/92 via-[#170B04]/62 to-[#170B04]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#170B04]/95 via-[#170B04]/62 to-[#170B04]/10" />
        <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/50 to-transparent" />
        <div aria-hidden="true" className="paper-grain pointer-events-none absolute inset-0 opacity-[0.12]" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_55%,rgba(184,91,20,0.22),transparent_48%),radial-gradient(circle_at_90%_88%,rgba(251,191,36,0.10),transparent_45%)]"
        />

        <div className="relative z-10 mx-auto flex min-h-[82svh] w-full max-w-7xl flex-col justify-end px-4 pb-10 pt-24 sm:min-h-[74svh] sm:px-6 sm:pb-12 sm:pt-28 lg:min-h-[92svh] lg:pt-40 lg:pb-16 md:px-10">
          <div className="grid items-end gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-8">
              {/* Editorial Hairline Tagline */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-amber-200/90 sm:gap-x-4 sm:tracking-[0.26em] sm:text-[11px]">
                <span className="h-px w-8 bg-amber-300/60 sm:w-10" />
                <span>{content.heroTagline}</span>
                {locations.length > 0 && (
                  <>
                    <span
                      aria-hidden="true"
                      className="hidden h-1 w-1 rounded-full bg-amber-400/70 sm:inline-block"
                    />
                    <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-0.5 text-amber-200/80 sm:border-0 sm:bg-transparent sm:p-0 sm:text-amber-200/65">
                      {locations.length} Titik Lokasi
                    </span>
                  </>
                )}
              </div>

              {/* Proportional Typography Hierarchy: Largest Title -> Italic Highlight */}
              <h1 className="mt-5 sm:mt-6 max-w-3xl font-display text-[clamp(2.15rem,6.6vw,4.4rem)] font-bold leading-[1.03] tracking-[-0.03em] text-[#FFF9F0] drop-shadow-xl">
                {content.heroTitle}
                {content.heroTitleHighlight && (
                  <span className="mt-2.5 sm:mt-3 block text-[clamp(1.25rem,3.2vw,2.05rem)] font-medium italic leading-snug text-[#F2C879]">
                    <span className="relative inline-block">
                      {content.heroTitleHighlight}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 180 10"
                        preserveAspectRatio="none"
                        className="absolute -bottom-2 left-0 h-2 w-full text-[#D9A45B]/70"
                      >
                        <path
                          d="M2 7c38-5 82-6 176-2"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </span>
                )}
              </h1>

              {/* Clean Editorial Description */}
              <p className="mt-6 max-w-xl text-[15px] font-normal leading-[1.8] text-amber-50/80 sm:text-base lg:text-[17px]">
                {content.heroDesc}
              </p>

              {/* Primary & Secondary CTAs */}
              <div className="mt-7 sm:mt-9 flex w-full flex-col items-stretch gap-3.5 sm:w-auto sm:flex-row sm:items-center">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#C25E14] to-[#8B3E13] px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-orange-950/50 transition-transform duration-200 hover:-translate-y-0.5 hover:from-[#A94F0E] hover:to-[#74330F] active:scale-95 sm:text-[15px]"
                >
                  <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                  </svg>
                  <span>{content.heroPrimaryCtaLabel}</span>
                </a>

                <Link
                  href="#menu"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-amber-200/30 bg-[#2A1508]/75 px-7 py-3.5 text-sm font-semibold text-amber-50 transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5 hover:border-amber-200/55 hover:bg-[#3B1E0B]/85 sm:text-[15px]"
                >
                  <span>{content.heroSecondaryCtaLabel}</span>
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M8 1a.5.5 0 0 1 .5.5v11.793l3.146-3.147a.5.5 0 0 1 .708.708l-4 4a.5.5 0 0 1-.708 0l-4-4a.5.5 0 0 1 .708-.708L7.5 13.293V1.5A.5.5 0 0 1 8 1"
                    />
                  </svg>
                </Link>
              </div>
              {/* Keunggulan Folio Row */}
              <div className="mt-7 border-t border-amber-200/15 pt-4 sm:mt-14 sm:pt-6">
                {/* Compact Horizontal Pills on Phone */}
                <div className="flex flex-wrap gap-2 sm:hidden">
                  {content.heroHighlights.map((highlight, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-amber-50/85"
                    >
                      <span className="font-display text-[10px] font-bold tabular-nums text-amber-400/85">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span>{highlight}</span>
                    </span>
                  ))}
                </div>

                {/* 3-Column Folio Strip on Tablet & Desktop */}
                <div className="hidden grid-cols-3 gap-x-6 gap-y-4 sm:grid">
                  {content.heroHighlights.map((highlight, idx) => (
                    <div key={idx}>
                      <div className="flex items-center gap-2.5">
                        <span className="font-display text-[11px] font-bold tabular-nums text-amber-400/85">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="h-px flex-1 bg-amber-200/15" />
                      </div>
                      <p className="mt-2 text-xs font-medium leading-snug text-amber-50/85 sm:text-[13px]">
                        {highlight}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Compact Mobile Outlet & WhatsApp Strip */}
              <div className="mt-6 rounded-2xl border border-amber-300/20 bg-[#1F0F06]/92 p-3.5 sm:mt-8 sm:p-4 lg:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/15 pb-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300/85">
                    Outlet &amp; Jam Buka
                  </span>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold tabular-nums text-[#F2C879] hover:text-white"
                  >
                    <span>{content.whatsappDisplay}</span>
                    <span aria-hidden="true">&rarr;</span>
                  </a>
                </div>
                {locations.length > 0 ? (
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {locations.slice(0, 2).map((loc, idx) => (
                      <Link
                        key={loc.id || idx}
                        href="/#lokasi"
                        className="group flex items-start justify-between gap-2 rounded-xl border border-amber-300/10 bg-white/[0.03] px-3 py-2 transition-colors hover:border-amber-300/30"
                      >
                        <div className="min-w-0">
                          <span className="block truncate text-[11px] font-bold text-amber-50 group-hover:text-[#F2C879]">
                            {loc.title}
                          </span>
                          <span className="mt-0.5 block text-[10px] tabular-nums text-amber-200/65">
                            {loc.time}
                          </span>
                        </div>
                        <span aria-hidden="true" className="text-xs text-amber-300/70">
                          &rarr;
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2.5 text-xs text-amber-100/75">{content.alamatLapak}</p>
                )}
              </div>
            </div>

            {/* Floating Paper Almanac */}
            <aside className="hidden lg:col-span-4 lg:block">
              <div className="relative ml-auto max-w-[352px]">
                <div
                  aria-hidden="true"
                  className="absolute -inset-3 rounded-[1.9rem] border border-amber-300/20"
                />
                <div className="relative overflow-hidden rounded-[1.6rem] border border-[#E8D2B0] bg-[#FFF9EE] p-6 text-[#221006] shadow-2xl shadow-black/45">
                  <div
                    aria-hidden="true"
                    className="paper-grain pointer-events-none absolute inset-0 opacity-30"
                  />

                  <div className="relative flex items-center justify-between gap-3">
                    <Image
                      src={content.logoUrl || "/logo.png"}
                      alt={content.storeName}
                      width={120}
                      height={54}
                      className="h-9 w-auto object-contain"
                    />
                    <span className="rounded-full border border-[#E4C9A4] bg-white/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8B3E13]">
                      {locations.length} Titik
                    </span>
                  </div>

                  <div className="relative mt-5 space-y-4">
                    {locations.map((loc, idx) => (
                      <Link
                        key={loc.id || idx}
                        href="/#lokasi"
                        className="group flex items-start gap-3"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#EAD3B4] bg-white text-[#A8451A] transition-colors group-hover:bg-[#A8451A] group-hover:text-white">
                          <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
                          </svg>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-[#A8451A]">
                            {loc.badge}
                          </span>
                          <span className="mt-0.5 block text-[11px] font-bold leading-snug text-[#2A1508] transition-colors group-hover:text-[#8B3E13]">
                            {loc.title}
                          </span>
                          <span className="mt-0.5 block text-[10px] font-semibold tabular-nums text-[#7A5133]">
                            {loc.time}
                          </span>
                        </span>
                      </Link>
                    ))}

                    {locations.length === 0 && (
                      <p className="text-xs leading-relaxed text-[#6B4A33]">
                        {content.alamatLapak}
                      </p>
                    )}
                  </div>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative mt-5 flex items-center justify-between gap-3 border-t border-[#EAD3B4] pt-4 transition-colors"
                  >
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#8B3E13]">
                        Pemesanan
                      </p>
                      <p className="mt-0.5 text-xs font-bold tabular-nums text-[#221006] transition-colors group-hover:text-[#8B3E13]">
                        {content.whatsappDisplay}
                      </p>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600/10 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                      <svg className="h-4 w-4 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                      </svg>
                    </span>
                  </a>

                  <Link
                    href="/#menu"
                    className="relative mt-5 flex items-center justify-between gap-3 rounded-xl bg-[#1C0D05] px-4 py-3 text-xs font-bold text-[#FFF3DC] transition-colors hover:bg-[#8B3E13]"
                  >
                    <span>{content.heroSecondaryCtaLabel}</span>
                    <span aria-hidden="true">&rarr;</span>
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* SIGNATURE EMBER RIBBON (Auto-Pauses Offscreen) */}
      <EmberMarquee items={marqueeItems} />

      {/* SECTION KEUNGGULAN */}
      <WhyUs
        section={content.whyUsSection}
        ctaLabel={content.heroSecondaryCtaLabel}
      />

      {/* SECTION TENTANG KAMI */}
      <section
        id="about"
        className="relative overflow-hidden border-t border-[#F0DFC8] bg-gradient-to-b from-[#FFF9F0] via-[#FBF1E2] to-[#FFF9F0] py-14 sm:py-20 lg:py-28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-6 select-none font-display text-[22vw] font-bold leading-none tracking-tighter text-[#A8451A]/[0.045]"
        >
          {about.watermarkText || "PONOROGO"}
        </div>
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
          <ScrollReveal className="mb-10 sm:mb-16">
            <SectionHeading
              index="02"
              badge={about.badge}
              heading={about.heading}
              subheading={about.subheading}
            />
          </ScrollReveal>

          <div className="mb-12 sm:mb-16 grid grid-cols-1 items-stretch gap-7 lg:grid-cols-12 lg:gap-8">
            {/* Left Philosophy Card */}
            <ScrollReveal className="h-full lg:col-span-7">
              <div className="group relative h-full">
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute -inset-2 rounded-[2.25rem] border border-[#E3C9A6]/50"
                />
                <div className="relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-[#EADBCC] bg-[#FFFCF6] shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-[#A8451A]/45 hover:shadow-xl">
                  <div className="p-3 pb-0">
                    <div className="relative overflow-hidden rounded-[1.5rem] border border-[#F0D5B8] bg-[#FFF5EA]">
                      {about.imageUrl ? (
                        <div className="relative h-60 w-full sm:h-72">
                          <Image
                            src={about.imageUrl}
                            alt={about.philosophyTitle}
                            fill
                            sizes="(max-width: 1024px) 90vw, 620px"
                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        </div>
                      ) : (
                        <div className="grid h-60 grid-cols-5 gap-1.5 p-1.5 sm:h-72">
                          <div className="relative col-span-3 overflow-hidden rounded-[1.2rem]">
                            <Image
                              src={content.heroImageUrl || "/main-bg.jpg"}
                              alt={`Bara arang dan sate ${content.storeName}`}
                              fill
                              sizes="(max-width: 1024px) 55vw, 380px"
                              className="object-cover object-[center_70%] transition-transform duration-700 group-hover:scale-105"
                            />
                          </div>
                          <div className="col-span-2 grid grid-rows-2 gap-1.5">
                            <div className="relative overflow-hidden rounded-[1.2rem] bg-[#FFF1DB] p-3">
                              <Image
                                src={content.logoUrl || "/logo.png"}
                                alt={content.storeName}
                                fill
                                sizes="(max-width: 1024px) 30vw, 220px"
                                className="object-contain p-2"
                              />
                            </div>
                            <div className="flex flex-col justify-center rounded-[1.2rem] bg-[#1C0D05] p-4 text-amber-50">
                              <span className="font-display text-3xl font-bold leading-none text-amber-300">
                                {String(about.steps.length).padStart(2, "0")}
                              </span>
                              <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-amber-100/60">
                                Langkah Proses
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                      <span className="absolute bottom-3 left-3 max-w-[calc(60%-1rem)] truncate rounded-full border border-[#E4C9A4] bg-[#FFF9EE]/96 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B3E13] shadow-sm inline-flex items-center gap-2 sm:max-w-none sm:tracking-[0.14em]">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#A8451A]"
                        />
                        <span className="truncate">{about.philosophyLabel}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-8">
                    <div>
                      <h3 className="font-display text-2xl font-bold leading-snug text-[#1C0D05] transition-colors group-hover:text-[#8B3E13] sm:text-[1.75rem]">
                        {about.philosophyTitle}
                      </h3>

                      <div className="mt-4 space-y-3.5">
                        <p className="text-sm leading-relaxed text-[#5C4232] sm:text-[15px]">
                          {about.philosophyParagraph1}
                        </p>
                        <p className="text-sm leading-relaxed text-[#5C4232] sm:text-[15px]">
                          {about.philosophyParagraph2}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#F2E3D2] pt-5 sm:grid sm:grid-cols-3 sm:gap-2.5">
                      {about.highlights.map((highlight, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 text-[11px] font-bold leading-snug text-[#3B2211]"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-700/10 text-emerald-700">
                            <svg className="h-3 w-3 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                              <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
                            </svg>
                          </span>
                          <span>{highlight}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Right Owner Signature Quote Card */}
            <ScrollReveal delayMs={120} className="h-full lg:col-span-5">
              <div className="relative h-full">
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute -inset-2 rounded-[2.25rem] border border-[#8B3E13]/20"
                />
                <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[2rem] border border-amber-500/20 bg-gradient-to-br from-[#2A1508] via-[#201007] to-[#160B04] p-5 text-amber-50 shadow-xl transition-colors duration-300 hover:border-amber-400/40 sm:p-8 lg:p-10">
                  <div
                    aria-hidden="true"
                    className="paper-grain pointer-events-none absolute inset-0 opacity-20"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_92%_12%,rgba(245,158,11,0.14),transparent_48%),radial-gradient(circle_at_10%_92%,rgba(184,91,20,0.18),transparent_48%)]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute right-5 top-3 select-none font-display text-[5rem] leading-none text-amber-400/10 sm:text-[7rem]"
                  >
                    &ldquo;
                  </div>

                  <div className="relative">
                    <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400"
                      />
                      {about.quoteCategoryLabel || "Catatan Peracik"}
                    </span>
                    <p className="mt-6 font-display text-lg italic leading-relaxed text-amber-50/95 sm:text-[22px]">
                      {about.quoteText}
                    </p>
                  </div>

                  <div className="relative mt-8 border-t border-amber-400/15 pt-5">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <div className="font-display text-xl font-bold text-amber-200">
                          {about.quoteAuthor}
                        </div>
                        <div className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-amber-300/70">
                          {about.quoteRole}
                        </div>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 120 16"
                          className="mt-2 h-3.5 w-28 text-amber-400/55"
                        >
                          <path
                            d="M2 12c18-7 38-9 58-7 12 1 23 4 58 1"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                      <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-300">
                        {about.quoteBadge}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* 4-Step Craftsmanship Timeline */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute bottom-6 left-[1.35rem] top-6 w-px bg-gradient-to-b from-[#C89A63]/60 via-[#C89A63]/35 to-transparent sm:hidden"
            />
            <div
              aria-hidden="true"
              className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-transparent via-[#C89A63]/50 to-transparent lg:block"
            />
            <div className="space-y-5 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-8 lg:grid-cols-4 lg:gap-6">
              {about.steps.map((item, idx) => (
                <ScrollReveal
                  key={item.step || idx}
                  delayMs={idx * 80}
                  className="h-full"
                >
                  <div className="group relative flex h-full flex-row items-start gap-4 sm:flex-col sm:gap-0">
                    <div className="relative z-10 flex shrink-0 items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E3C9A6] bg-[#FFF9EE] font-display text-sm font-bold text-[#8B3E13] shadow-sm transition-colors duration-300 group-hover:bg-[#1C0D05] group-hover:text-amber-200 sm:h-14 sm:w-14 sm:text-lg">
                        {item.step}
                      </span>
                      <span className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[#EADBCC] bg-white text-[#A8451A] transition-colors duration-300 group-hover:border-[#A8451A] group-hover:bg-[#A8451A] group-hover:text-white sm:flex">
                        {STORY_STEP_ICONS[idx % STORY_STEP_ICONS.length]}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="font-display text-lg font-bold leading-snug text-[#1C0D05] transition-colors group-hover:text-[#8B3E13] sm:mt-5 sm:text-xl">
                        {item.title}
                      </h4>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B4A33] sm:mt-2">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <MenuPreview
        section={content.menuShowcaseSection}
        whatsappNo={content.whatsappNo}
        storeName={content.storeName}
        whatsappDefaultMessage={content.whatsappDefaultMessage}
      />

      {hasArticles && (
        <ArticleSection
          articles={articles}
          section={content.articlesSection}
          sectionIndex={articleSectionIndex}
        />
      )}

      <LocationSection
        section={content.locationsSection}
        whatsappNo={content.whatsappNo}
        reservationMessage={content.whatsappReservationMessage}
        sectionIndex={locationSectionIndex}
      />
    </div>
  );
}
