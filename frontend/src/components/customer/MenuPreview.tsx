"use client";

import { useState } from "react";
import Image from "next/image";
import { DEFAULT_CMS_DATA, buildWhatsAppUrl } from "@/lib/cmsDefaults";
import ScrollReveal from "@/components/customer/ScrollReveal";
import SectionHeading from "@/components/customer/SectionHeading";
import type {
  MenuShowcaseCardItem,
  MenuShowcaseSectionContent,
} from "@/types/tenant";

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

function MenuCardArt({
  item,
  index,
}: {
  item: MenuShowcaseCardItem;
  index: number;
}) {
  return (
    <div className="relative h-24 overflow-hidden border-b border-[#F0D5B8] bg-[#1C0D05] sm:h-48">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_30%,rgba(184,91,20,0.48),transparent_58%)]" />
      <div
        aria-hidden="true"
        className="paper-grain absolute inset-0 opacity-20"
      />

      <svg
        aria-hidden="true"
        viewBox="0 0 320 180"
        className="absolute inset-0 h-full w-full"
      >
        <g stroke="#D9A45B" strokeOpacity="0.14" strokeWidth="1">
          {[0, 1, 2, 3, 4, 5].map((line) => (
            <line
              key={line}
              x1={-60 + line * 62}
              y1="180"
              x2={20 + line * 62}
              y2="0"
            />
          ))}
        </g>
        <g transform="translate(214 22) rotate(16)">
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="122"
            stroke="#FDE68A"
            strokeWidth="3"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />
          {[18, 40, 62].map((offsetY) => (
            <rect
              key={offsetY}
              x="-12"
              y={offsetY}
              width="24"
              height="15"
              rx="6"
              fill="#9A3412"
              stroke="#F59E0B"
              strokeOpacity="0.65"
            />
          ))}
        </g>
        <circle
          cx="58"
          cy="54"
          r="3"
          fill="#FBBF24"
          fillOpacity="0.65"
        />
        <circle
          cx="122"
          cy="30"
          r="2"
          fill="#FBBF24"
          fillOpacity="0.55"
        />
      </svg>

      <span
        aria-hidden="true"
        className="absolute -bottom-4 right-3 select-none font-display text-[4.25rem] font-bold leading-none text-white/[0.06] sm:-bottom-6 sm:text-[6.5rem]"
      >
        {String(index + 1).padStart(2, "0")}
      </span>

      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4">
        <span className="rounded-full border border-amber-200/30 bg-black/65 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-100">
          {item.badge}
        </span>
        <span className="rounded-full border border-white/15 bg-black/70 px-3 py-1 text-[10px] font-bold text-white">
          {item.portionText}
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#1C0D05] to-transparent" />
    </div>
  );
}

export default function MenuPreview({
  section = DEFAULT_CMS_DATA.menuShowcaseSection,
  whatsappNo = DEFAULT_CMS_DATA.whatsappNo,
  storeName = DEFAULT_CMS_DATA.storeName,
  whatsappDefaultMessage = DEFAULT_CMS_DATA.whatsappDefaultMessage,
}: {
  section?: MenuShowcaseSectionContent;
  whatsappNo?: string;
  storeName?: string;
  whatsappDefaultMessage?: string;
}) {
  const [activeTab, setActiveTab] = useState<"all" | "favorite">("all");

  const favoriteCount = section.menus.filter((m) => m.category === "favorite").length;
  const filteredMenus =
    activeTab === "favorite"
      ? section.menus.filter((m) => m.category === "favorite")
      : section.menus;

  const isCustomFeaturedImg =
    Boolean(section.featuredImageUrl) &&
    section.featuredImageUrl !== "/ko.jpg" &&
    section.featuredImageUrl !== "/main-bg.jpg";

  return (
    <section
      id="menu"
      className="relative overflow-hidden border-t border-[#F0DFC8] bg-[#FFFBF5] py-14 sm:py-20 lg:py-28"
    >
      <div
        aria-hidden="true"
        className="paper-grain pointer-events-none absolute inset-0 opacity-[0.3]"
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <ScrollReveal>
            <SectionHeading
              align="left"
              index="03"
              badge={section.badge}
              heading={section.heading}
              subheading={section.subheading}
            />
          </ScrollReveal>

          <ScrollReveal delayMs={100} className="shrink-0">
            <a
              href={buildWhatsAppUrl(whatsappNo, whatsappDefaultMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 rounded-full border border-[#E3C9A6] bg-[#FFF9EE] px-5 py-2.5 text-xs font-bold text-[#8B3E13] transition-[border-color,background-color] duration-200 hover:border-[#8B3E13] hover:bg-white"
            >
              <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
              </svg>
              <span>Tanya Menu via WhatsApp</span>
            </a>
          </ScrollReveal>
        </div>

        {/* TABS */}
        <div
          role="tablist"
          aria-label="Filter varian menu"
          className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-[#E6D2B7]"
        >
          <button
            type="button"
            role="tab"
            id="menu-tab-all"
            aria-selected={activeTab === "all"}
            aria-controls="menu-panel"
            onClick={() => setActiveTab("all")}
            className={`relative -mb-px inline-flex cursor-pointer items-center gap-2 border-b-2 px-0.5 pb-3.5 pt-1 text-xs font-bold transition-colors sm:text-sm ${
              activeTab === "all"
                ? "border-[#A8451A] text-[#221006]"
                : "border-transparent text-[#8A6A50] hover:text-[#221006]"
            }`}
          >
            Semua Varian Sate
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] tabular-nums ${
                activeTab === "all"
                  ? "bg-[#A8451A] text-white"
                  : "bg-[#F3E6D3] text-[#8B3E13]"
              }`}
            >
              {section.menus.length}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            id="menu-tab-favorite"
            aria-selected={activeTab === "favorite"}
            aria-controls="menu-panel"
            onClick={() => setActiveTab("favorite")}
            className={`relative -mb-px inline-flex cursor-pointer items-center gap-2 border-b-2 px-0.5 pb-3.5 pt-1 text-xs font-bold transition-colors sm:text-sm ${
              activeTab === "favorite"
                ? "border-[#A8451A] text-[#221006]"
                : "border-transparent text-[#8A6A50] hover:text-[#221006]"
            }`}
          >
            Paling Populer
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] tabular-nums ${
                activeTab === "favorite"
                  ? "bg-[#A8451A] text-white"
                  : "bg-[#F3E6D3] text-[#8B3E13]"
              }`}
            >
              {favoriteCount}
            </span>
          </button>
        </div>

        {/* SIGNATURE SHOWCASE */}
        <ScrollReveal className="mt-8 sm:mt-12">
          <div className="relative overflow-hidden rounded-[2rem] border border-amber-400/15 bg-[#1C0D05] p-2 shadow-2xl shadow-[#1C0D05]/20">
            <div className="grid overflow-hidden rounded-[1.6rem] lg:grid-cols-12">
              <div className="relative min-h-[240px] bg-[#090402] sm:min-h-[300px] lg:col-span-7 lg:min-h-[400px]">
                <Image
                  src={section.featuredImageUrl || "/ko.jpg"}
                  alt={section.featuredTitle || "Sate ayam dibakar di atas arang"}
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className={`transition-transform duration-700 hover:scale-105 ${
                    isCustomFeaturedImg
                      ? "object-cover object-center"
                      : "object-contain p-4 pb-12 sm:p-6 sm:pb-14 lg:p-0 lg:object-cover lg:object-[center_60%]"
                  }`}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120702]/80 via-transparent to-[#120702]/25" />
                <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/20 bg-black/70 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-100 sm:text-[11px]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400"
                  />
                  <span>{section.featuredImageBadge}</span>
                </div>
              </div>

              <div className="relative flex flex-col justify-center gap-4 p-5 sm:gap-5 sm:p-9 lg:col-span-5 lg:p-10">
                <div
                  aria-hidden="true"
                  className="paper-grain pointer-events-none absolute inset-0 opacity-15"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_12%,rgba(245,158,11,0.12),transparent_48%)]"
                />

                <div className="relative">
                  <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300/90">
                    <span className="h-px w-6 bg-amber-400/50" />
                    {section.featuredBadge}
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-bold leading-snug text-white sm:text-[1.9rem]">
                    {section.featuredTitle}
                  </h3>
                  <p className="mt-3.5 text-sm leading-relaxed text-amber-100/70">
                    {section.featuredDescription}
                  </p>
                </div>

                <div className="relative flex flex-wrap gap-2">
                  {section.featuredTags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5 text-[11px] font-semibold text-amber-100/90"
                    >
                      <svg className="h-3 w-3 shrink-0 fill-emerald-400" viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425z" />
                      </svg>
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>

                <a
                  href={buildWhatsAppUrl(
                    whatsappNo,
                    `Halo ${storeName}, saya tertarik dengan "${section.featuredTitle}". Boleh info pilihan menu dan harganya?`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative inline-flex w-fit items-center gap-2 text-xs font-bold text-amber-300 transition-colors hover:text-white"
                >
                  <span>Tanyakan Signature Ini</span>
                  <span aria-hidden="true">&rarr;</span>
                </a>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* MENU CARDS GRID */}
        <div
          id="menu-panel"
          role="tabpanel"
          aria-labelledby={
            activeTab === "all" ? "menu-tab-all" : "menu-tab-favorite"
          }
          className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-7"
        >
          {filteredMenus.map((item, idx) => {
            const waLink = buildWhatsAppUrl(whatsappNo, item.waText);

            return (
              <ScrollReveal key={item.id} delayMs={idx * 70} className="h-full">
                <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-[#EADBCC] bg-[#FFFCF7] shadow-sm transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-[#A8451A]/60 hover:shadow-xl hover:shadow-[#221006]/10">
                  {item.imageUrl ? (
                    <div className="relative h-40 overflow-hidden border-b border-[#F0D5B8] bg-[#1C0D05] sm:h-48">
                      <Image
                        src={item.imageUrl}
                        alt={item.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 560px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
                      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4">
                        <span className="rounded-full border border-[#E6C8A2] bg-[#FFFBF5]/96 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#1C0D05] shadow-sm">
                          {item.badge}
                        </span>
                        <span className="rounded-full border border-white/15 bg-black/70 px-3 py-1 text-[10px] font-bold text-white">
                          {item.portionText}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <MenuCardArt item={item} index={idx} />
                  )}

                  <div className="flex flex-1 flex-col p-5 sm:p-7">
                    <div>
                      <h3 className="font-display text-xl font-bold leading-snug text-[#1C0D05] transition-colors group-hover:text-[#A8451A] sm:text-2xl">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#B85B14]">
                        {item.tagline}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-[#5C4232]">
                        {item.description}
                      </p>
                      <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#F0DFC8] bg-[#FFF9EE] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#7A5133]">
                        <svg
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-[#B85B14]/75"
                          viewBox="0 0 16 16"
                          aria-hidden="true"
                        >
                          <path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.282.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z" />
                        </svg>
                        <span>{item.basePriceNote}</span>
                      </div>
                    </div>

                    <div className="mt-auto pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F2E3D2] pt-4">
                        <span className="text-[11px] font-semibold text-[#7A5133]">
                          Dine-in &amp; Bungkus
                        </span>
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1C0D05] px-4 py-2.5 text-[11px] font-bold text-[#FFF3DC] transition-colors hover:bg-[#A8451A] sm:w-auto sm:py-2"
                        >
                          <svg
                            className="h-3 w-3 shrink-0 fill-emerald-400"
                            viewBox="0 0 16 16"
                            aria-hidden="true"
                          >
                            <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                          </svg>
                          <span>Pesan via WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}

          {filteredMenus.length === 0 && (
            <div className="col-span-full rounded-[1.75rem] border border-[#EADBCC] bg-[#FFFCF7] p-8 text-center">
              <p className="font-display text-lg font-bold text-[#1C0D05]">
                Belum ada menu pada kategori ini
              </p>
              <p className="mt-1.5 text-xs text-[#6B4A33]">
                Tampilkan semua varian sate yang tersedia untuk melihat seluruh menu kami.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1C0D05] px-5 py-2 text-xs font-bold text-[#FFF3DC] transition-colors hover:bg-[#8B3E13]"
              >
                Lihat Semua Varian Sate
              </button>
            </div>
          )}
        </div>

        {/* CATERING HEARTH */}
        <ScrollReveal className="mt-10 sm:mt-16">
          <div className="relative overflow-hidden rounded-[2.25rem] border border-amber-400/15 bg-gradient-to-br from-[#241207] via-[#1C0D05] to-[#170B04] p-5 text-amber-50 shadow-xl sm:p-10 lg:p-12">
            <div
              aria-hidden="true"
              className="paper-grain pointer-events-none absolute inset-0 opacity-20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_92%_8%,rgba(245,158,11,0.12),transparent_45%),radial-gradient(circle_at_8%_92%,rgba(184,91,20,0.18),transparent_48%)]"
            />

            <div className="relative grid gap-7 sm:gap-10 lg:grid-cols-12 lg:gap-8">
              <div className="lg:col-span-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                  <span className="h-px w-5 bg-amber-400/50" />
                  {section.cateringBadge}
                </span>
                <h3 className="mt-5 font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
                  {section.cateringHeading}
                </h3>
                <p className="mt-3.5 text-sm leading-relaxed text-amber-100/65">
                  {section.cateringSubheading}
                </p>
                <div
                  aria-hidden="true"
                  className="mt-7 h-px w-24 bg-gradient-to-r from-amber-400/60 to-transparent"
                />
              </div>

              <div className="lg:col-span-8">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {section.cateringPackages.map((pkg, idx) => (
                    <div
                      key={pkg.id || idx}
                      className={`group flex h-full flex-col rounded-2xl border border-amber-300/15 bg-white/[0.045] p-5 transition-[border-color,background-color] duration-300 hover:border-amber-300/35 hover:bg-white/[0.07] ${
                        section.cateringPackages.length === 3 && idx === 2
                          ? "sm:col-span-2 lg:col-span-1"
                          : ""
                      }`}
                    >
                      {pkg.imageUrl && (
                        <div className="relative mb-4 h-28 overflow-hidden rounded-xl border border-white/10">
                          <Image
                            src={pkg.imageUrl}
                            alt={pkg.title}
                            fill
                            sizes="(max-width: 768px) 100vw, 240px"
                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-300/20 bg-amber-400/10 text-amber-300">
                          {CATERING_ICONS[idx % CATERING_ICONS.length]}
                        </span>
                        <span className="rounded-full border border-amber-300/20 bg-amber-400/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-amber-200/85">
                          {pkg.tag}
                        </span>
                      </div>

                      <h4 className="mt-4 font-display text-lg font-bold leading-snug text-white">
                        {pkg.title}
                      </h4>
                      <p className="mt-2 flex-1 text-xs leading-relaxed text-amber-100/60">
                        {pkg.description}
                      </p>
                      <a
                        href={buildWhatsAppUrl(whatsappNo, pkg.waText)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300/25 bg-amber-400/12 px-4 py-2.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-400/20 lg:mt-5 lg:w-fit lg:justify-start lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:text-[11px] lg:text-amber-300 lg:hover:bg-transparent lg:hover:text-white"
                      >
                        <span>Pesan / Konsultasi</span>
                        <span aria-hidden="true">&rarr;</span>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
