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
import ParallaxLayer from "@/components/customer/ParallaxLayer";
import SpotlightCard from "@/components/customer/SpotlightCard";
import StickyStackSection from "@/components/customer/StickyStackSection";
import HeroAlmanacCard from "@/components/customer/HeroAlmanacCard";
import AboutCraftShowcase from "@/components/customer/AboutCraftShowcase";
import { KineticTextSwap, MagneticWrap } from "@/components/customer/KineticTextSwap";
import { buildWhatsAppUrl } from "@/lib/cmsDefaults";
import { getPublicWebsiteData } from "@/lib/cmsServer";

export const dynamic = "force-dynamic";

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
    <div className="bg-[#FFFBF5] text-[#1C0D05]">
      <WelcomeIntro
        logoUrl={content.logoUrl}
        heroImageUrl={content.heroImageUrl || "/main-bg.jpg"}
        storeName={content.storeName}
        heroTagline={content.heroTagline}
        heroTitle={content.heroTitle}
        heroTitleHighlight={content.heroTitleHighlight}
        intro={content.introSection}
      />

      {/* STICKY CHAPTER 0: HERO */}
      <StickyStackSection zIndexClass="z-[1]">
        <section
          id="hero"
          className="focus-ring-dark relative isolate min-h-[72svh] overflow-hidden bg-[#170B04] sm:min-h-[78svh] lg:min-h-[90svh]"
        >
          {/* Pure GPU translate3d Parallax Backdrop (no per-frame bitmap resampling) */}
          <ParallaxLayer
            speed={0.32}
            maxShift={120}
            useScrollY
            className="pointer-events-none absolute -inset-y-24 inset-x-0"
          >
          <Image
            src={content.heroImageUrl || "/main-bg.jpg"}
            alt=""
            aria-hidden="true"
            fill
            priority
            loading="eager"
            fetchPriority="high"
            sizes="100vw"
            className="object-cover object-[center_42%]"
          />
        </ParallaxLayer>

        {/* Warm Editorial Scrims: vivid photo on right, crisp AA contrast behind headline */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#170B04]/85 via-[#170B04]/48 to-[#170B04]/96" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#170B04]/92 via-[#170B04]/54 to-[#170B04]/10" />
        <div
          aria-hidden="true"
          className="paper-grain pointer-events-none absolute inset-0 opacity-[0.08]"
        />

        {/* Opposite-Moving Editorial Background Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[20%] z-0 select-none overflow-hidden"
        >
          <ParallaxLayer axis="x" speed={-0.36} maxShift={180} useScrollY>
            <span className="block whitespace-nowrap font-display text-[22vw] font-bold leading-none tracking-tighter text-[#F2C879]/[0.055]">
              {about.watermarkText || "PONOROGO"}
            </span>
          </ParallaxLayer>
        </div>

        <div className="relative z-10 mx-auto flex min-h-[72svh] w-full max-w-7xl flex-col justify-end px-4 pb-8 pt-24 sm:min-h-[78svh] sm:px-6 sm:pb-12 sm:pt-28 lg:min-h-[90svh] lg:pb-16 lg:pt-32 md:px-10">
          <div className="grid items-end gap-10 lg:grid-cols-12 lg:gap-8">
            <div className="min-w-0 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F2C879]">
                <span className="h-px w-8 bg-[#F2C879]/65" aria-hidden="true" />
                <span>{content.heroTagline}</span>
                {locations.length > 0 && (
                  <span className="text-[#E6CFB0]">
                    ({locations.length} Lokasi)
                  </span>
                )}
              </div>

              <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.15rem,6.6vw,4.5rem)] font-bold leading-[1.03] tracking-[-0.03em] text-[#FFF9F0] sm:mt-5">
                <span className="hero-line-clip">
                  <span className="hero-line-reveal block">{content.heroTitle}</span>
                </span>
                {content.heroTitleHighlight && (
                  <span className="hero-line-clip mt-2">
                    <span className="hero-line-reveal hero-line-delay-1 block text-[clamp(1.25rem,3.2vw,2.05rem)] font-medium italic leading-snug text-[#F2C879]">
                      {content.heroTitleHighlight}
                    </span>
                  </span>
                )}
              </h1>

              <p className="hero-line-reveal hero-line-delay-2 mt-4 max-w-xl text-sm leading-[1.7] text-[#FDEBD0] sm:mt-5 sm:text-base lg:text-[17px]">
                {content.heroDesc}
              </p>

              {/* Verified WCAG AA CTAs (#B84E10 w/ white = 5.08:1 PASS) */}
              <div className="hero-line-reveal hero-line-delay-3 mt-6 flex w-full flex-col items-stretch gap-3 sm:mt-8 sm:w-auto sm:flex-row sm:items-center">
                <MagneticWrap className="w-full sm:w-auto">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#B84E10] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-black/40 transition-colors hover:bg-[#9A3D12] active:scale-[0.98] sm:w-auto"
                  >
                    <KineticTextSwap>{content.heroPrimaryCtaLabel}</KineticTextSwap>
                  </a>
                </MagneticWrap>

                <Link
                  href="#menu"
                  className="group inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#F2C879]/45 bg-[#1C0D05]/85 px-6 py-3 text-sm font-semibold text-[#FFF9F0] transition-colors hover:border-[#F2C879] hover:bg-[#2A1508]"
                >
                  <KineticTextSwap>{content.heroSecondaryCtaLabel}</KineticTextSwap>
                </Link>

                <Link
                  href="/cart"
                  className="group inline-flex min-h-[46px] items-center justify-center rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-[#F2C879] transition-colors hover:border-[#F2C879]/60 hover:bg-white/10"
                >
                  <KineticTextSwap>Pesan Mandiri</KineticTextSwap>
                </Link>
              </div>

              {/* Compact Highlight Strip */}
              <div className="mt-6 border-t border-[#D9A45B]/25 pt-4 sm:mt-10 sm:pt-5">
                <div className="flex flex-wrap gap-2 sm:hidden">
                  {content.heroHighlights.map((highlight, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#D9A45B]/25 bg-[#1C0D05]/80 px-2.5 py-1 text-[11px] font-medium text-[#FDEBD0]"
                    >
                      <span className="font-display text-[10px] font-bold tabular-nums text-[#F2C879]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span>{highlight}</span>
                    </span>
                  ))}
                </div>

                <div className="hidden grid-cols-3 gap-x-6 gap-y-4 sm:grid">
                  {content.heroHighlights.map((highlight, idx) => (
                    <div key={idx} className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="font-display text-[11px] font-bold tabular-nums text-[#F2C879]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span
                          className="h-px flex-1 bg-[#D9A45B]/25"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-1.5 text-xs font-medium leading-snug text-[#FDEBD0] sm:text-[13px]">
                        {highlight}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Desktop Almanac Companion Card */}
            <aside className="hidden min-w-0 lg:col-span-4 lg:block">
              <HeroAlmanacCard
                logoUrl={content.logoUrl || "/logo.png"}
                storeName={content.storeName}
                locations={locations}
                whatsappNo={content.whatsappNo}
                whatsappDisplay={content.whatsappDisplay}
                whatsappDefaultMessage={content.whatsappDefaultMessage}
              />
            </aside>
          </div>
        </div>
        </section>
      </StickyStackSection>

      {/* STICKY CHAPTER 1: EMBER MARQUEE + KEUNGGULAN */}
      <StickyStackSection zIndexClass="z-[10]">
        <EmberMarquee items={marqueeItems} />
        <WhyUs
          section={content.whyUsSection}
          ctaLabel={content.heroSecondaryCtaLabel}
        />
      </StickyStackSection>

      {/* STICKY CHAPTER 2: TENTANG KAMI */}
      <StickyStackSection zIndexClass="z-[20]">
      <section
        id="about"
        className="relative -mt-6 overflow-x-clip rounded-t-[1.75rem] border-t border-[#E6D2B7] bg-[#F7EBDA] py-12 shadow-[0_-8px_22px_rgba(23,11,4,0.12)] sm:-mt-10 sm:rounded-t-[2.75rem] sm:py-20 lg:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 top-6 select-none overflow-hidden"
        >
          <ParallaxLayer axis="x" speed={0.35} maxShift={220}>
            <span className="block whitespace-nowrap font-display text-[20vw] font-bold leading-none tracking-tighter text-[#8B3E13]/[0.065]">
              {about.watermarkText || "PONOROGO"}
            </span>
          </ParallaxLayer>
        </div>

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
          <ScrollReveal variant="mask" className="mb-8 sm:mb-14">
            <SectionHeading
              index="02"
              badge={about.badge}
              heading={about.heading}
              subheading={about.subheading}
            />
          </ScrollReveal>

          {/* Overlapping Editorial Spread */}
          <div className="mb-8 grid grid-cols-1 items-center gap-5 sm:mb-12 lg:grid-cols-12 lg:gap-0">
            {/* Left Philosophy Card with Inner Photo Parallax */}
            <ScrollReveal variant="up" className="min-w-0 lg:col-span-7">
              <div className="overflow-hidden rounded-[1.75rem] border border-[#E2C8A8] bg-[#FFFBF5] shadow-sm">
                <div className="p-2.5 pb-0 sm:p-3 sm:pb-0">
                  <div className="relative overflow-hidden rounded-[1.35rem] border border-[#EAD3B4] bg-[#1C0D05]">
                    {about.imageUrl ? (
                      <div className="relative h-52 w-full overflow-hidden sm:h-64 lg:h-72">
                        <ParallaxLayer
                          speed={0.18}
                          maxShift={44}
                          className="absolute -inset-6"
                        >
                          <Image
                            src={about.imageUrl}
                            alt={about.philosophyTitle}
                            fill
                            sizes="(max-width: 1024px) 95vw, 620px"
                            className="object-cover"
                          />
                        </ParallaxLayer>
                      </div>
                    ) : (
                      <div className="grid h-52 grid-cols-5 gap-1.5 p-1.5 sm:h-64 lg:h-72">
                        <div className="relative col-span-3 overflow-hidden rounded-[1rem]">
                          <ParallaxLayer
                            speed={0.18}
                            maxShift={40}
                            className="absolute -inset-5"
                          >
                            <Image
                              src={content.heroImageUrl || "/main-bg.jpg"}
                              alt={`Bara arang dan sate ${content.storeName}`}
                              fill
                              sizes="(max-width: 1024px) 55vw, 380px"
                              className="object-cover object-[center_70%]"
                            />
                          </ParallaxLayer>
                        </div>
                        <div className="col-span-2 grid grid-rows-2 gap-1.5">
                          <div className="relative overflow-hidden rounded-[1rem] bg-[#FFF1DB] p-2">
                            <Image
                              src={content.logoUrl || "/logo.png"}
                              alt={content.storeName}
                              fill
                              sizes="(max-width: 1024px) 30vw, 220px"
                              className="object-contain p-2"
                            />
                          </div>
                          <div className="flex flex-col justify-center rounded-[1rem] bg-[#1C0D05] p-3 text-[#FFF9F0]">
                            <span className="font-display text-2xl font-bold leading-none text-[#F2C879] sm:text-3xl">
                              {String(about.steps.length).padStart(2, "0")}
                            </span>
                            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E6CFB0]">
                              Tahap Proses
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                    <span className="absolute bottom-3 left-3 rounded-md border border-[#E4C9A4] bg-[#FFF9EE] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#8B3E13]">
                      {about.philosophyLabel}
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-8 lg:pr-16">
                  <h3 className="font-display text-xl font-bold leading-snug text-[#1C0D05] sm:text-[1.65rem]">
                    {about.philosophyTitle}
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    <p className="text-sm leading-relaxed text-[#5C4232]">
                      {about.philosophyParagraph1}
                    </p>
                    <p className="text-sm leading-relaxed text-[#5C4232]">
                      {about.philosophyParagraph2}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#ECDBC4] pt-4 sm:grid sm:grid-cols-3 sm:gap-2">
                    {about.highlights.map((highlight, idx) => (
                      <div
                        key={idx}
                        className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[#1C0D05]"
                      >
                        <svg
                          className="h-3.5 w-3.5 shrink-0 fill-[#1E5631]"
                          viewBox="0 0 16 16"
                          aria-hidden="true"
                        >
                          <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
                        </svg>
                        <span>{highlight}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Right Overlapping Quote Card with Strong Reverse Parallax & Pointer Sheen */}
            <div className="z-10 min-w-0 lg:col-span-5 lg:-ml-10 lg:mt-10">
              <ParallaxLayer speed={-0.28} maxShift={96}>
                <ScrollReveal variant="scale" delayMs={100}>
                  <SpotlightCard
                    tilt
                    maxTilt={2}
                    className="rounded-[1.75rem] border border-[#D9A45B]/30 bg-[#1C0D05] text-[#FFF9F0] shadow-2xl shadow-[#170B04]/25"
                  >
                    <div className="p-6 sm:p-8">
                      <span className="inline-block rounded-md border border-[#F2C879]/35 bg-[#F2C879]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F2C879]">
                        {about.quoteCategoryLabel || "Catatan Peracik"}
                      </span>
                      <blockquote className="mt-5 font-display text-lg italic leading-relaxed text-[#FFF9F0] sm:text-[1.35rem]">
                        &ldquo;{about.quoteText}&rdquo;
                      </blockquote>
                      <div className="mt-6 flex flex-wrap items-end justify-between gap-3 border-t border-[#D9A45B]/25 pt-4">
                        <div>
                          <div className="font-display text-lg font-bold text-[#F2C879]">
                            {about.quoteAuthor}
                          </div>
                          <div className="text-[11px] font-medium text-[#E6CFB0]">
                            {about.quoteRole}
                          </div>
                        </div>
                        <span className="rounded-md border border-[#D9A45B]/35 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-[#F2C879]">
                          {about.quoteBadge}
                        </span>
                      </div>
                    </div>
                  </SpotlightCard>
                </ScrollReveal>
              </ParallaxLayer>
            </div>
          </div>

          {/* Interactive 4-Stage Process Explorer */}
          <ScrollReveal variant="up" delayMs={60}>
            <AboutCraftShowcase steps={about.steps} />
          </ScrollReveal>
        </div>
      </section>
      </StickyStackSection>

      {/* STICKY CHAPTER 3: MENU PREVIEW */}
      <StickyStackSection zIndexClass="z-[30]">
      <MenuPreview
        section={content.menuShowcaseSection}
        whatsappNo={content.whatsappNo}
        storeName={content.storeName}
        whatsappDefaultMessage={content.whatsappDefaultMessage}
      />
      </StickyStackSection>

      {/* STICKY CHAPTER 4: ARTIKEL */}
      {hasArticles && (
        <StickyStackSection zIndexClass="z-[40]">
        <ArticleSection
          articles={articles}
          section={content.articlesSection}
          sectionIndex={articleSectionIndex}
        />
        </StickyStackSection>
      )}

      {/* STICKY CHAPTER 5: LOKASI */}
      <StickyStackSection zIndexClass="z-[50]">
      <LocationSection
        section={content.locationsSection}
        whatsappNo={content.whatsappNo}
        reservationMessage={content.whatsappReservationMessage}
        sectionIndex={locationSectionIndex}
      />
      </StickyStackSection>
    </div>
  );
}
