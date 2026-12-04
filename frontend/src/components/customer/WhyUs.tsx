import { DEFAULT_CMS_DATA } from "@/lib/cmsDefaults";
import ScrollReveal from "@/components/customer/ScrollReveal";
import type { WhyUsSectionContent } from "@/types/tenant";

const FEATURE_ICONS = [
  <svg key="0" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0m-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z" />
  </svg>,
  <svg key="1" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M8 16c3.314 0 6-2 6-5.5 0-1.5-.5-4-2.5-6 .25 1.5-1.25 2-1.25 2C11 4 9 .5 6 0c.357 2 .5 4-2 6-1.25 1-2 2.729-2 4.5C2 14 4.686 16 8 16m0-1c-1.657 0-3-1-3-2.75 0-.75.25-2 1.25-3C6.125 10 7 10.5 7 10.5c-.375-1.25.5-3.25 2-3.5-.179 1-.25 2 1 3 .625.5 1 1.364 1 2.25C11 14 9.657 15 8 15" />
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
}: {
  section?: WhyUsSectionContent;
}) {
  return (
    <section className="py-20 sm:py-28 bg-[#FFFBF5]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        {/* HEADER SECTION */}
        <ScrollReveal className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
          <div className="inline-flex items-center justify-center gap-3 text-[11px] sm:text-xs font-semibold tracking-[0.22em] uppercase text-[#8B3E13]">
            <span className="w-7 h-px bg-[#B85B14]/60" />
            <span>{section.badge}</span>
            <span className="w-7 h-px bg-[#B85B14]/60" />
          </div>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold mt-4 text-[#2A1508] tracking-tight leading-tight">
            {section.heading}
          </h2>
          <p className="text-[#6B462C] text-sm sm:text-base mt-3.5 leading-relaxed">
            {section.subheading}
          </p>
        </ScrollReveal>

        {/* GRID KARTU EDITORIAL */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {section.features.map((item, idx) => (
            <ScrollReveal key={item.id || idx} delayMs={idx * 90} className="h-full">
              <div className="h-full bg-white border border-[#EADBCC] rounded-[1.75rem] p-7 sm:p-8 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-[#2A1508]/10 hover:border-[#8B3E13] flex flex-col justify-between group">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 bg-[#FFF5EA] text-[#8B3E13] rounded-2xl border border-[#F0D5B8] group-hover:bg-[#8B3E13] group-hover:text-white flex items-center justify-center shadow-xs transition-all duration-300">
                        {FEATURE_ICONS[idx % FEATURE_ICONS.length]}
                      </div>
                      <span className="font-display text-xl font-bold text-[#E6C8A2] group-hover:text-[#8B3E13] transition-colors tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-[#8B3E13] bg-[#FFF5EA] px-3 py-1 rounded-full border border-[#F0D5B8]">
                      {item.badge}
                    </span>
                  </div>

                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1C0D05] mb-1.5 group-hover:text-[#8B3E13] transition-colors leading-snug">
                    {item.title}
                  </h3>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#B85B14] mb-4">
                    {item.benefit}
                  </div>

                  <div className="w-10 h-[2px] bg-[#EADBCC] group-hover:w-16 group-hover:bg-[#8B3E13] transition-all duration-300 mb-4" />

                  <p className="text-sm text-[#5C4232] leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-7 pt-5 border-t border-[#F8EFE5] flex items-center gap-2 text-xs font-semibold text-emerald-800">
                  <svg className="w-4 h-4 fill-current text-emerald-600 shrink-0" viewBox="0 0 16 16">
                    <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
                  </svg>
                  <span>{section.footerLabel}</span>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
