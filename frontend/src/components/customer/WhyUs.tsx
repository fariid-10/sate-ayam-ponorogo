import { DEFAULT_CMS_DATA } from "@/lib/cmsDefaults";
import ScrollReveal from "@/components/customer/ScrollReveal";
import SectionHeading from "@/components/customer/SectionHeading";
import type { WhyUsSectionContent } from "@/types/tenant";

const FEATURE_ICONS = [
  <svg key="0" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0m-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z" />
  </svg>,
  <svg key="1" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M8 1l1.85 5.15L15 8l-5.15 1.85L8 15l-1.85-5.15L1 8l5.15-1.85z" />
  </svg>,
  <svg key="2" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path
      fillRule="evenodd"
      d="M8 1.314C12.438-3.248 23.534 4.735 8 15-7.534 4.736 3.562-3.248 8 1.314"
    />
  </svg>,
];

export default function WhyUs({
  section = DEFAULT_CMS_DATA.whyUsSection,
  ctaLabel = DEFAULT_CMS_DATA.heroSecondaryCtaLabel,
}: {
  section?: WhyUsSectionContent;
  ctaLabel?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-[#FFFBF5] py-14 sm:py-20 lg:py-28">
      <div
        aria-hidden="true"
        className="paper-grain pointer-events-none absolute inset-0 opacity-[0.35]"
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left editorial rail */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <ScrollReveal>
                <SectionHeading
                  align="left"
                  index="01"
                  badge={section.badge}
                  heading={section.heading}
                  subheading={section.subheading}
                />
              </ScrollReveal>

              <ScrollReveal delayMs={120} className="mt-8 hidden lg:block">
                <a
                  href="#menu"
                  className="group inline-flex items-center gap-3 rounded-full border border-[#E3C9A6] bg-[#FFF9EE] px-5 py-2.5 text-xs font-bold text-[#8B3E13] transition-[border-color,background-color] duration-200 hover:border-[#8B3E13] hover:bg-white"
                >
                  <span>{ctaLabel}</span>
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-300 group-hover:translate-x-0.5"
                  >
                    &rarr;
                  </span>
                </a>
              </ScrollReveal>

              <ScrollReveal delayMs={180} className="mt-10 hidden lg:block">
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#D7B183]" />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A7150]">
                    {section.sideNote || "Resep keluarga, dijaga setiap hari"}
                  </p>
                </div>
              </ScrollReveal>
            </div>
          </div>

          {/* Feature list */}
          <div className="lg:col-span-8">
            <div className="border-t border-[#E6D2B7]">
              {section.features.map((item, idx) => (
                <ScrollReveal key={item.id || idx} delayMs={idx * 80}>
                  <article className="group relative grid gap-3.5 border-b border-[#E6D2B7] py-5 sm:grid-cols-[auto_1fr] sm:gap-7 sm:py-9">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-1 top-5 hidden select-none font-display text-[5rem] font-bold leading-none tracking-tighter text-[#A8451A]/[0.06] sm:block"
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>

                    <div className="flex items-center gap-3 sm:flex-col sm:items-start">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#EAD3B4] bg-[#FFF9EE] text-[#A8451A] shadow-xs transition-[border-color,background-color,color] duration-200 group-hover:border-[#A8451A] group-hover:bg-[#A8451A] group-hover:text-white sm:h-12 sm:w-12">
                        {FEATURE_ICONS[idx % FEATURE_ICONS.length]}
                      </span>
                      <span className="font-display text-sm font-bold tabular-nums text-[#B88A55] sm:hidden">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <div className="relative">
                      <div className="flex flex-wrap items-center gap-2.5 pr-0 sm:pr-14">
                        <span className="rounded-full border border-[#EAD3B4] bg-[#FFF9EE] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8B3E13]">
                          {item.badge}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B85B14]">
                          {item.benefit}
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-2xl font-bold leading-snug text-[#1C0D05] transition-colors group-hover:text-[#A8451A] sm:text-[1.7rem]">
                        {item.title}
                      </h3>
                      <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5C4232]">
                        {item.description}
                      </p>
                    </div>
                  </article>
                </ScrollReveal>
              ))}
            </div>

            <div className="mt-6 flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-800">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-700/10">
                <svg
                  className="h-3 w-3 fill-current text-emerald-700"
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                >
                  <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
                </svg>
              </span>
              <span>{section.footerLabel}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
