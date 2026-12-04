import Link from "next/link";
import WhyUs from "@/components/customer/WhyUs";
import MenuPreview from "@/components/customer/MenuPreview";
import ArticleSection from "@/components/customer/ArticleSection";
import LocationSection from "@/components/customer/LocationSection";
import WelcomeIntro from "@/components/customer/WelcomeIntro";
import ScrollReveal from "@/components/customer/ScrollReveal";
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

  const marqueeItems = [
    content.storeName,
    content.heroTagline,
    ...content.heroHighlights,
  ].filter(Boolean);

  return (
    <div className="bg-[#FFFBF5] text-[#2A1508]">
      {/* ANIMATED WELCOME & GRILL SOUND INTRO */}
      <WelcomeIntro
        logoUrl={content.logoUrl}
        storeName={content.storeName}
        heroTagline={content.heroTagline}
        heroTitleHighlight={content.heroTitleHighlight}
      />

      {/* HERO SECTION EDITORIAL */}
      <section
        id="hero"
        className="relative min-h-[90vh] sm:min-h-screen flex flex-col justify-end overflow-hidden bg-[#1C0D05]"
      >
        {/* Subtle Animated Ken Burns Background */}
        <div
          aria-hidden="true"
          className="animate-hero-kenburns absolute inset-0 bg-cover bg-[center_35%]"
          style={{ backgroundImage: `url('${content.heroImageUrl || "/main-bg.jpg"}')` }}
        />

        {/* Editorial Warm Scrims */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#1C0D05]/88 via-[#1C0D05]/62 to-[#1C0D05]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1C0D05]/92 via-[#1C0D05]/55 to-transparent" />
        <div className="absolute -top-28 -left-28 w-[460px] h-[460px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 mx-auto max-w-6xl w-full px-4 sm:px-6 md:px-10 pt-36 sm:pt-44 pb-12 sm:pb-16">
          <div className="max-w-3xl text-left">
            {/* Editorial Hairline Tagline (No AI Pill Box) */}
            <div className="inline-flex items-center gap-3 text-amber-300/90 text-[11px] sm:text-xs font-semibold tracking-[0.24em] uppercase mb-5">
              <span className="w-8 sm:w-10 h-px bg-amber-400/75" />
              <span>{content.heroTagline}</span>
            </div>

            {/* Proportional Typography Hierarchy: Largest Title -> Clearly Smaller Italic Highlight */}
            <h1 className="font-display text-4xl sm:text-6xl lg:text-[68px] font-bold text-[#FFFBF5] leading-[1.06] tracking-[-0.02em] drop-shadow-xl mb-6">
              {content.heroTitle}
              {content.heroTitleHighlight && (
                <span className="font-display italic font-medium text-2xl sm:text-3xl lg:text-[34px] text-amber-300/95 leading-snug mt-2.5 sm:mt-3 block">
                  {content.heroTitleHighlight}
                </span>
              )}
            </h1>

            {/* Clean Editorial Description */}
            <p className="text-[15px] sm:text-base lg:text-[17px] text-amber-50/80 max-w-xl leading-[1.78] mb-9 font-normal">
              {content.heroDesc}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#B85B14] to-[#8B3E13] hover:from-[#A04D0E] hover:to-[#74330F] text-white px-7 py-3.5 rounded-full font-bold text-sm sm:text-[15px] shadow-xl shadow-orange-950/50 transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
              >
                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 16 16">
                  <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                </svg>
                <span>{content.heroPrimaryCtaLabel}</span>
              </a>

              <Link
                href="#menu"
                className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-amber-50 border border-amber-200/30 backdrop-blur-sm px-7 py-3.5 rounded-full font-semibold text-sm sm:text-[15px] transition-all duration-300 hover:-translate-y-0.5"
              >
                <span>{content.heroSecondaryCtaLabel}</span>
                <svg className="w-4 h-4 fill-current" viewBox="0 0 16 16">
                  <path
                    fillRule="evenodd"
                    d="M8 1a.5.5 0 0 1 .5.5v11.793l3.146-3.147a.5.5 0 0 1 .708.708l-4 4a.5.5 0 0 1-.708 0l-4-4a.5.5 0 0 1 .708-.708L7.5 13.293V1.5A.5.5 0 0 1 8 1"
                  />
                </svg>
              </Link>
            </div>
          </div>

          {/* Integrated Editorial Bottom Ledger Strip (Zero Boxes / Zero Pills) */}
          <div className="mt-14 sm:mt-16 pt-6 border-t border-amber-200/20 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-0 lg:divide-x lg:divide-amber-200/15 items-start">
            <div className="lg:col-span-7 lg:pr-8 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              {content.heroHighlights.map((highlight, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="text-[10px] font-semibold tracking-[0.2em] uppercase text-amber-400/80 tabular-nums">
                    {String(idx + 1).padStart(2, "0")}
                  </div>
                  <div className="text-xs sm:text-[13px] font-medium text-amber-50/90 leading-snug">
                    {highlight}
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 lg:pl-8 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-[13px]">
              <div className="space-y-1">
                <div className="text-[10px] font-semibold tracking-[0.2em] uppercase text-amber-400/80">
                  Jam Operasional Harian
                </div>
                <div className="text-amber-50/90 font-medium tabular-nums">
                  {content.footerHoursMorningLabel} {content.footerHoursMorningTime}
                  <span className="mx-2 text-amber-400/50">&middot;</span>
                  {content.footerHoursEveningLabel} {content.footerHoursEveningTime}
                </div>
                {locations.length > 0 && (
                  <div className="text-[11px] text-amber-200/70 truncate max-w-xs sm:max-w-sm">
                    {locations.map((loc) => loc.title).join(" & ")}
                  </div>
                )}
              </div>

              <Link
                href="/#lokasi"
                className="text-xs font-semibold text-amber-300 hover:text-white underline underline-offset-4 decoration-amber-400/50 hover:decoration-white transition-colors shrink-0"
              >
                Lihat Lokasi &amp; Peta &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* WARM CULINARY MARQUEE RIBBON */}
      <div
        aria-hidden="true"
        className="bg-[#1C0D05] border-y border-amber-500/20 text-[#F7E7CE] py-3.5 overflow-hidden select-none"
      >
        <div className="animate-marquee-scroll flex items-center gap-10 whitespace-nowrap w-max">
          {[...marqueeItems, ...marqueeItems, ...marqueeItems, ...marqueeItems].map(
            (text, idx) => (
              <div key={idx} className="flex items-center gap-10 text-xs sm:text-sm font-semibold tracking-wider uppercase">
                <span>{text}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              </div>
            )
          )}
        </div>
      </div>

      {/* SECTION KEUNGGULAN */}
      <WhyUs section={content.whyUsSection} />

      {/* SECTION TENTANG KAMI */}
      <section
        id="about"
        className="py-20 sm:py-28 bg-gradient-to-b from-[#FFFBF5] via-[#FFF3E4] to-[#FFFBF5] border-t border-[#F5E2CD] relative overflow-hidden"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
          <ScrollReveal className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
            <div className="inline-flex items-center justify-center gap-3 text-[11px] sm:text-xs font-semibold tracking-[0.22em] uppercase text-[#8B3E13]">
              <span className="w-7 h-px bg-[#B85B14]/60" />
              <span>{about.badge}</span>
              <span className="w-7 h-px bg-[#B85B14]/60" />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#2A1508] mt-4 tracking-tight leading-tight">
              {about.heading}
            </h2>
            <p className="text-[#5C4232] text-sm sm:text-base mt-3.5 leading-relaxed">
              {about.subheading}
            </p>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-stretch mb-16">
            {/* Left Philosophy Card */}
            <ScrollReveal className="lg:col-span-7 h-full">
              <div className="h-full bg-white border border-[#EADBCC] rounded-[2rem] p-6 sm:p-10 shadow-sm hover:shadow-xl hover:border-[#8B3E13] transition-all duration-300 flex flex-col justify-between group">
                <div className="space-y-4">
                  {about.imageUrl && (
                    <div className="relative h-56 sm:h-64 w-full rounded-2xl overflow-hidden border border-[#F0D5B8] bg-[#FFF5EA] mb-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={about.imageUrl}
                        alt={about.philosophyTitle}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-xs font-bold text-[#8B3E13] uppercase tracking-[0.15em]">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 16 16">
                      <path
                        fillRule="evenodd"
                        d="M2 15.5V2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v13.5a.5.5 0 0 1-.74.439L8 13.069l-5.26 2.87A.5.5 0 0 1 2 15.5M8 1a1 1 0 0 0-1 1v2.5a.5.5 0 0 0 1 0V2a1 1 0 0 0-1-1"
                      />
                    </svg>
                    <span>{about.philosophyLabel}</span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#1C0D05] group-hover:text-[#8B3E13] transition-colors leading-snug">
                    {about.philosophyTitle}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-[#5C4232] leading-relaxed">
                    {about.philosophyParagraph1}
                  </p>
                  <p className="text-sm sm:text-[15px] text-[#5C4232] leading-relaxed">
                    {about.philosophyParagraph2}
                  </p>
                </div>

                <div className="mt-7 pt-6 border-t border-[#F8EFE5] grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {about.highlights.map((h, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 text-xs font-bold text-[#1C0D05]"
                    >
                      <svg
                        className="w-4 h-4 fill-emerald-600 shrink-0"
                        viewBox="0 0 16 16"
                      >
                        <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
                      </svg>
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollReveal>

            {/* Right Owner Signature Quote Card */}
            <ScrollReveal delayMs={120} className="lg:col-span-5 h-full">
              <div className="h-full bg-gradient-to-br from-[#2A1508] via-[#221006] to-[#1C0D05] rounded-[2rem] p-7 sm:p-10 text-amber-50 shadow-xl border border-amber-500/25 hover:shadow-2xl hover:border-amber-400/50 transition-all duration-300 flex flex-col justify-between relative overflow-hidden">
                <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-amber-500/10 blur-2xl" />
                <div className="relative">
                  <div className="font-display text-amber-400 text-5xl mb-3 leading-none select-none">
                    &ldquo;
                  </div>
                  <p className="font-display italic text-lg sm:text-xl text-amber-50/95 leading-relaxed mb-8">
                    {about.quoteText}
                  </p>
                </div>

                <div className="relative border-t border-amber-500/20 pt-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-display font-bold text-amber-200 text-lg">
                      {about.quoteAuthor}
                    </div>
                    <div className="text-xs text-amber-300/75 mt-0.5">{about.quoteRole}</div>
                  </div>
                  <span className="text-xs bg-amber-400/15 text-amber-300 border border-amber-400/35 px-3.5 py-1.5 rounded-full font-bold">
                    {about.quoteBadge}
                  </span>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* 4-Step Craftsmanship Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
            {about.steps.map((item, idx) => (
              <ScrollReveal key={item.step || idx} delayMs={idx * 80} className="h-full">
                <div className="h-full bg-white border border-[#F0D5B8] hover:border-[#8B3E13] rounded-2xl p-6 shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 group">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#FFF5EA] text-[#8B3E13] border border-[#F0D5B8] group-hover:bg-[#8B3E13] group-hover:text-white flex items-center justify-center transition-colors">
                      {STORY_STEP_ICONS[idx % STORY_STEP_ICONS.length]}
                    </div>
                    <span className="font-display text-lg font-bold text-amber-900/35 group-hover:text-[#8B3E13] transition-colors">
                      {item.step}
                    </span>
                  </div>

                  <h4 className="font-display font-bold text-lg text-[#1C0D05] mb-2 group-hover:text-[#8B3E13] transition-colors">
                    {item.title}
                  </h4>
                  <p className="text-xs sm:text-[13px] text-[#6B462C] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <MenuPreview
        section={content.menuShowcaseSection}
        whatsappNo={content.whatsappNo}
      />

      <ArticleSection articles={articles} />

      <LocationSection
        section={content.locationsSection}
        whatsappNo={content.whatsappNo}
        reservationMessage={content.whatsappReservationMessage}
      />
    </div>
  );
}
