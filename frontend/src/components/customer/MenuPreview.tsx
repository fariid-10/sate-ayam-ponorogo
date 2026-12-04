"use client";

import { useState } from "react";
import Image from "next/image";
import { DEFAULT_CMS_DATA, buildWhatsAppUrl } from "@/lib/cmsDefaults";
import ScrollReveal from "@/components/customer/ScrollReveal";
import type { MenuShowcaseSectionContent } from "@/types/tenant";

const CATERING_ICONS = [
  <svg key="0" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M8.186 1.113a.5.5 0 0 0-.372 0L1.846 3.5l2.404.961L10.404 2zm3.564 1.426L5.596 5 8 5.961 14.154 3.5zm3.25 1.7-6.5 2.6v7.922l6.5-2.6V4.24zM7.5 14.762V6.838L1 4.239v7.923zM7.443.184a1.5 1.5 0 0 1 1.114 0l6.29 2.518a.5.5 0 0 1 .307.46v9.066a1.5 1.5 0 0 1-.94 1.393l-6.5 2.6a1.5 1.5 0 0 1-1.128 0l-6.5-2.6A1.5 1.5 0 0 1 0 13.228V4.162a.5.5 0 0 1 .307-.46z" />
  </svg>,
  <svg key="1" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M6.5 1A1.5 1.5 0 0 0 5 2.5V3H1.5A1.5 1.5 0 0 0 0 4.5v8A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 14.5 3H11v-.5A1.5 1.5 0 0 0 9.5 1zm0 1h3a.5.5 0 0 1 .5.5V3H6v-.5a.5.5 0 0 1 .5-.5m1.886 6.914L15 7.151V12.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5V7.15l6.614 1.764a1.5 1.5 0 0 0 .772 0M1.5 4h13a.5.5 0 0 1 .5.5v1.616L8.129 7.948a.5.5 0 0 1-.258 0L1 6.116V4.5a.5.5 0 0 1 .5-.5" />
  </svg>,
  <svg key="2" className="w-5 h-5 fill-current" viewBox="0 0 16 16">
    <path d="M7 14s-1 0-1-1 1-4 5-4 5 3 5 4-1 1-1 1zm4-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6m-5.784 6A2.24 2.24 0 0 1 5 13c0-1.355.68-2.75 1.936-3.72A6.3 6.3 0 0 0 5 9c-4 0-5 3-5 4s1 1 1 1zM4.5 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5" />
  </svg>,
];

export default function MenuPreview({
  section = DEFAULT_CMS_DATA.menuShowcaseSection,
  whatsappNo = DEFAULT_CMS_DATA.whatsappNo,
}: {
  section?: MenuShowcaseSectionContent;
  whatsappNo?: string;
}) {
  const [activeTab, setActiveTab] = useState<"all" | "favorite">("all");

  const favoriteCount = section.menus.filter((m) => m.category === "favorite").length;
  const filteredMenus =
    activeTab === "favorite"
      ? section.menus.filter((m) => m.category === "favorite")
      : section.menus;

  return (
    <section id="menu" className="py-20 sm:py-28 bg-[#FFFBF5] border-t border-[#F5E2CD]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        {/* HEADER SECTION */}
        <ScrollReveal className="text-center mb-12 max-w-2xl mx-auto">
          <div className="inline-flex items-center justify-center gap-3 text-[11px] sm:text-xs font-semibold tracking-[0.22em] uppercase text-[#8B3E13]">
            <span className="w-7 h-px bg-[#B85B14]/60" />
            <span>{section.badge}</span>
            <span className="w-7 h-px bg-[#B85B14]/60" />
          </div>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1C0D05] mt-4 tracking-tight leading-tight">
            {section.heading}
          </h2>
          <p className="text-[#6B462C] text-sm sm:text-base mt-3.5 leading-relaxed">
            {section.subheading}
          </p>
        </ScrollReveal>

        {/* TABS FILTER */}
        <div className="flex items-center justify-center gap-3 mb-12 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
              activeTab === "all"
                ? "bg-[#8B3E13] text-white shadow-md shadow-orange-950/20 scale-[1.03]"
                : "bg-white text-[#7C5339] border border-[#EADBCC] hover:bg-[#FFF5EA] hover:border-[#8B3E13]/40"
            }`}
          >
            Semua Varian Sate ({section.menus.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("favorite")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
              activeTab === "favorite"
                ? "bg-[#8B3E13] text-white shadow-md shadow-orange-950/20 scale-[1.03]"
                : "bg-white text-[#7C5339] border border-[#EADBCC] hover:bg-[#FFF5EA] hover:border-[#8B3E13]/40"
            }`}
          >
            Paling Populer ({favoriteCount})
          </button>
        </div>

        {/* FOTO SHOWCASE EDITORIAL SPLIT */}
        <ScrollReveal className="mb-14">
          <div className="bg-white border border-[#EADBCC] rounded-[2rem] p-5 sm:p-8 shadow-sm hover:shadow-xl transition-all duration-300 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 group">
            <div className="lg:col-span-6 relative h-64 sm:h-80 w-full rounded-2xl overflow-hidden bg-amber-950">
              <Image
                src={section.featuredImageUrl || "/ko.jpg"}
                alt={section.featuredTitle || "Sate Ayam Ponorogo Mas Yudi Asli"}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
              <div className="absolute top-4 left-4 bg-black/65 backdrop-blur-md text-amber-200 text-xs font-semibold px-3.5 py-1.5 rounded-full border border-white/20 flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 fill-amber-400 shrink-0" viewBox="0 0 16 16">
                  <path d="M8 16c3.314 0 6-2 6-5.5 0-1.5-.5-4-2.5-6 .25 1.5-1.25 2-1.25 2C11 4 9 .5 6 0c.357 2 .5 4-2 6-1.25 1-2 2.729-2 4.5C2 14 4.686 16 8 16" />
                </svg>
                <span>{section.featuredImageBadge}</span>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <span className="inline-block text-xs font-bold text-[#8B3E13] uppercase tracking-[0.15em] bg-[#FFF5EA] px-3.5 py-1 rounded-full border border-[#F0D5B8]">
                {section.featuredBadge}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#1C0D05] leading-snug">
                {section.featuredTitle}
              </h3>
              <p className="text-sm sm:text-[15px] text-[#5C4232] leading-relaxed">
                {section.featuredDescription}
              </p>

              <div className="pt-2 flex flex-wrap gap-2.5">
                {section.featuredTags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-bold text-[#8B3E13] bg-[#FFF5EA] border border-[#F0D5B8] px-3.5 py-1.5 rounded-xl flex items-center gap-1.5"
                  >
                    <svg className="w-3.5 h-3.5 fill-emerald-600 shrink-0" viewBox="0 0 16 16">
                      <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0m-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z" />
                    </svg>
                    <span>{tag}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* MENU CARDS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7 mb-16">
          {filteredMenus.map((item, idx) => {
            const waLink = buildWhatsAppUrl(whatsappNo, item.waText);

            return (
              <ScrollReveal key={item.id} delayMs={idx * 70} className="h-full">
                <div className="h-full bg-white border border-[#EADBCC] rounded-[1.75rem] overflow-hidden shadow-sm hover:shadow-2xl hover:border-[#8B3E13] transition-all duration-300 flex flex-col justify-between group">
                  <div>
                    {item.imageUrl ? (
                      <div className="relative h-52 sm:h-56 w-full overflow-hidden border-b border-[#F0D5B8] bg-[#FFF5EA]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15 pointer-events-none" />
                        <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1C0D05] bg-[#FFFBF5]/95 backdrop-blur-sm px-3 py-1 rounded-full border border-[#E6C8A2] shadow-sm">
                            {item.badge}
                          </span>
                          <span className="text-[11px] font-bold text-white bg-black/60 backdrop-blur-sm px-3 py-1 rounded-full border border-white/15">
                            {item.portionText}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="px-7 pt-7 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B3E13] bg-[#FFF5EA] px-3.5 py-1 rounded-full border border-[#F0D5B8]">
                          {item.badge}
                        </span>
                        <span className="text-xs font-semibold text-[#7C5339]">
                          {item.portionText}
                        </span>
                      </div>
                    )}

                    <div className="p-7 pt-5">
                      <h3 className="font-display text-2xl font-bold text-[#1C0D05] mb-1 group-hover:text-[#8B3E13] transition-colors leading-snug">
                        {item.title}
                      </h3>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#B85B14] mb-3.5">
                        {item.tagline}
                      </div>

                      <p className="text-sm text-[#5C4232] leading-relaxed mb-4">
                        {item.description}
                      </p>

                      <div className="text-[11px] text-[#7C5339] italic bg-[#FFFBF5] px-3.5 py-2 rounded-xl border border-[#F0D5B8]">
                        {item.basePriceNote}
                      </div>
                    </div>
                  </div>

                  <div className="px-7 pb-7 pt-4 border-t border-[#F8EFE5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#7C5339]">
                      Dine-in &amp; Bungkus
                    </span>
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#8B3E13] hover:bg-[#6C3C1B] text-white font-bold py-2.5 px-6 rounded-full text-xs shadow-md transition-all hover:scale-[1.03] active:scale-95 text-center"
                    >
                      <span>Pesan via WhatsApp</span>
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 16 16">
                        <path
                          fillRule="evenodd"
                          d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"
                        />
                      </svg>
                    </a>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* PAVILION LAYANAN BESEK BAMBU & ACARA */}
        <ScrollReveal>
          <div className="bg-white border border-[#EADBCC] rounded-[2rem] p-6 sm:p-10 lg:p-12 shadow-md">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#8B3E13] bg-[#FFF5EA] px-3.5 py-1.5 rounded-full border border-[#F0D5B8] inline-block mb-3">
                {section.cateringBadge}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1C0D05]">
                {section.cateringHeading}
              </h3>
              <p className="text-sm sm:text-base text-[#6B462C] mt-2.5 leading-relaxed">
                {section.cateringSubheading}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {section.cateringPackages.map((pkg, idx) => (
                <div
                  key={pkg.id || idx}
                  className="bg-[#FFFBF5] border border-[#F0D5B8] hover:border-[#8B3E13] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-lg hover:-translate-y-1.5 group"
                >
                  <div>
                    {pkg.imageUrl && (
                      <div className="relative h-40 w-full overflow-hidden border-b border-[#F0D5B8] bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pkg.imageUrl}
                          alt={pkg.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                      </div>
                    )}

                    <div className="p-6 pb-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-10 h-10 rounded-xl bg-[#FFF5EA] text-[#8B3E13] border border-[#F0D5B8] group-hover:bg-[#8B3E13] group-hover:text-white flex items-center justify-center transition-colors">
                          {CATERING_ICONS[idx % CATERING_ICONS.length]}
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B3E13] bg-white px-2.5 py-1 rounded-full border border-[#F0D5B8]">
                          {pkg.tag}
                        </span>
                      </div>

                      <h4 className="font-display text-lg font-bold text-[#1C0D05] mb-2 group-hover:text-[#8B3E13] transition-colors">
                        {pkg.title}
                      </h4>
                      <p className="text-xs sm:text-[13px] text-[#6B462C] leading-relaxed">
                        {pkg.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-2">
                    <a
                      href={buildWhatsAppUrl(whatsappNo, pkg.waText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#8B3E13] text-[#8B3E13] hover:text-white border border-[#F0D5B8] py-2.5 px-3 rounded-full text-xs font-bold transition-all shadow-xs"
                    >
                      <span>Pesan / Konsultasi via WA</span>
                      <svg className="w-3 h-3 fill-current" viewBox="0 0 16 16">
                        <path
                          fillRule="evenodd"
                          d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"
                        />
                      </svg>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
