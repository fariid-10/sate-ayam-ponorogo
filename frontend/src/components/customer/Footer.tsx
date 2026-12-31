import Link from "next/link";
import Image from "next/image";
import { DEFAULT_CMS_DATA, buildWhatsAppUrl } from "@/lib/cmsDefaults";
import type { LandingCmsContent } from "@/types/tenant";

interface FooterProps {
  content?: LandingCmsContent;
  hasArticles?: boolean;
}

function getSignatureLines(content: LandingCmsContent): {
  line1: string;
  line2: string;
  accent: string;
} {
  const storeName = (content.storeName || "Sate Ayam Ponorogo Mas Yudi").trim();
  const fallbackHighlight = content.heroTitleHighlight?.trim();
  const fallbackAccent =
    fallbackHighlight && fallbackHighlight.length <= 20
      ? fallbackHighlight
      : content.heroTagline?.trim() || "Cita Rasa Asli";

  const ponorogoMatch = storeName.match(/^(.*?\bPonorogo)\s+(.+)$/i);
  if (ponorogoMatch) {
    const prefixWords = ponorogoMatch[1].trim().split(/\s+/);
    const trailingBrand = ponorogoMatch[2].trim();
    if (prefixWords.length >= 2) {
      return {
        line1: prefixWords.slice(0, -1).join(" "),
        line2: prefixWords[prefixWords.length - 1],
        accent: trailingBrand,
      };
    }
    return {
      line1: ponorogoMatch[1].trim(),
      line2: trailingBrand,
      accent: fallbackAccent,
    };
  }

  const words = storeName.split(/\s+/);
  if (words.length >= 3) {
    const mid = Math.ceil(words.length / 2);
    return {
      line1: words.slice(0, mid).join(" "),
      line2: words.slice(mid).join(" "),
      accent: fallbackAccent,
    };
  }

  if (words.length === 2) {
    return {
      line1: words[0],
      line2: words[1],
      accent: fallbackAccent,
    };
  }

  return {
    line1: storeName,
    line2: fallbackAccent,
    accent: "Jawa Timur",
  };
}

/**
 * Asymmetric 3-zone culinary footer (avoids 4-column SaaS template per R-05),
 * keeping every text pairing at verified WCAG AA contrast on deep charcoal (#150903).
 */
export default function Footer({
  content = DEFAULT_CMS_DATA,
  hasArticles = false,
}: FooterProps) {
  const waUrl = buildWhatsAppUrl(
    content.whatsappNo,
    content.whatsappDefaultMessage
  );

  const rawLocations = content.locationsSection?.locations || [];
  const footerLocations = [...rawLocations]
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))
    .slice(0, 2);

  const footerOrder = {
    ...DEFAULT_CMS_DATA.footerOrderSection,
    ...(content.footerOrderSection ?? {}),
  };

  const navItems = [
    { name: "Beranda", href: "/#hero" },
    { name: "Keunggulan", href: "/#keunggulan" },
    { name: "Cerita Tradisi", href: "/#about" },
    { name: "Pilihan Menu", href: "/#menu" },
    ...(hasArticles ? [{ name: "Artikel & Cerita", href: "/#artikel" }] : []),
    { name: "Lokasi & Kontak", href: "/#lokasi" },
  ];

  const signature = getSignatureLines(content);

  return (
    <footer className="focus-ring-dark relative z-[60] -mt-6 w-full overflow-hidden rounded-t-[1.75rem] border-t border-[#D9A45B]/30 bg-[#150903] pt-12 pb-6 text-[#E6CFB0] shadow-[0_-10px_24px_rgba(18,7,2,0.22)] sm:-mt-10 sm:rounded-t-[2.75rem] sm:pt-16 sm:pb-8">
      <div
        aria-hidden="true"
        className="paper-grain pointer-events-none absolute inset-0 opacity-[0.1]"
      />

      {/* Subtle architectural quarter-circle brass arcs framing corners */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 320"
        fill="none"
        className="pointer-events-none absolute bottom-0 left-0 z-0 h-44 w-44 sm:h-72 sm:w-72"
      >
        <circle cx="0" cy="320" r="150" stroke="rgba(217,164,91,0.12)" strokeWidth="1" />
        <circle cx="0" cy="320" r="245" stroke="rgba(217,164,91,0.09)" strokeWidth="1" />
      </svg>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 md:px-10">
        {/* Asymmetric 3-Zone Layout (5 / 4 / 3) */}
        <div className="grid grid-cols-1 gap-10 pb-10 lg:grid-cols-12 lg:gap-10">
          {/* Zone 1 (5 cols): Brand identity + Direct Order Callout */}
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <Link
              href="/"
              className="inline-block transition-transform duration-200 hover:scale-[1.02]"
            >
              <Image
                src={content.logoUrl || "/logo.png"}
                alt={content.storeName}
                width={180}
                height={60}
                className="h-12 w-auto object-contain sm:h-14"
              />
            </Link>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F2C879]">
                {footerOrder.orderBadge}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold leading-snug text-[#FFF9F0] sm:text-3xl">
                {footerOrder.orderHeading}
              </h2>
              <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[#E6CFB0]">
                {footerOrder.orderSubheading || content.footerDesc}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FFF3DC] px-5 text-sm font-bold text-[#1C0D05] transition-colors hover:bg-white"
              >
                {footerOrder.orderCtaLabel}
              </a>
              <Link
                href="/cart"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#D9A45B]/40 bg-[#1C0D05] px-5 text-sm font-semibold text-[#FFF9F0] transition-colors hover:border-[#F2C879] hover:bg-[#2A1508]"
              >
                Pesan Mandiri
              </Link>
            </div>
          </div>

          {/* Zone 2 (4 cols): Jam Operasional & Titik Outlet */}
          <div className="space-y-6 lg:col-span-4">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F2C879]">
                Jam Operasional
              </h3>
              <ul className="mt-3 divide-y divide-[#D9A45B]/15 text-sm">
                <li className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-[#E6CFB0]">
                    {content.footerHoursMorningLabel}
                  </span>
                  <span className="font-semibold tabular-nums text-[#FFF9F0]">
                    {content.footerHoursMorningTime}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-[#E6CFB0]">
                    {content.footerHoursEveningLabel}
                  </span>
                  <span className="font-semibold tabular-nums text-[#FFF9F0]">
                    {content.footerHoursEveningTime}
                  </span>
                </li>
              </ul>
              <p className="mt-2 text-xs leading-relaxed text-[#D8BC95]">
                {footerOrder.hoursNote}
              </p>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F2C879]">
                Lokasi Outlet
              </h3>
              <div className="mt-3 space-y-3.5">
                {footerLocations.length > 0 ? (
                  footerLocations.map((loc, idx) => (
                    <div key={loc.id || idx}>
                      <a
                        href={loc.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center text-xs font-bold text-[#FFF9F0] underline decoration-[#D9A45B]/60 underline-offset-4 transition-colors hover:text-[#F2C879]"
                      >
                        {loc.title}
                      </a>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#D8BC95]">
                        {loc.address}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs leading-relaxed text-[#D8BC95]">
                    {content.alamatLapak || content.alamatRumah}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Zone 3 (3 cols): Navigasi & Kontak Langsung */}
          <div className="space-y-6 lg:col-span-3">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F2C879]">
                Navigasi
              </h3>
              <ul className="mt-3 space-y-1 text-sm">
                {navItems.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-flex min-h-[44px] items-center text-[#E6CFB0] transition-colors hover:text-[#F2C879] lg:min-h-[34px]"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F2C879]">
                WhatsApp
              </h3>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-[44px] items-center text-sm font-bold tabular-nums text-[#FFF9F0] underline decoration-[#D9A45B]/60 underline-offset-4 transition-colors hover:text-[#F2C879] lg:min-h-[32px]"
              >
                {content.whatsappDisplay}
              </a>
              <p className="mt-1 text-xs leading-relaxed text-[#D8BC95]">
                {content.footerDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Calligraphic Brand Signature */}
        <div
          aria-hidden="true"
          className="select-none border-t border-[#D9A45B]/15 pt-6 pb-4"
        >
          <div className="flex flex-col items-start sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <span className="block bg-gradient-to-br from-[#F9E2AE]/40 via-[#D9A45B]/25 to-transparent bg-clip-text font-signature text-[clamp(2.2rem,5vw,3.6rem)] leading-[0.9] text-transparent">
                {signature.line1} {signature.line2}
              </span>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#D8BC95]">
                {signature.accent}
              </p>
            </div>
          </div>
        </div>

        {/* Copyright (clear of right-edge floating controls) */}
        <div className="flex flex-col items-start justify-between gap-1.5 border-t border-[#D9A45B]/15 pt-5 pr-20 text-xs text-[#D8BC95] sm:flex-row sm:items-center sm:pr-24">
          <p>
            &copy; {new Date().getFullYear()} {content.storeName}. Seluruh hak cipta dilindungi.
          </p>
          <p>{footerOrder.copyrightTagline}</p>
        </div>
      </div>
    </footer>
  );
}
