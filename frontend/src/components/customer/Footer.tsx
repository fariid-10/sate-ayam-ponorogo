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
    { name: "Home", href: "/#hero" },
    { name: "Tentang Kami", href: "/#about" },
    { name: "Pilihan Menu", href: "/#menu" },
    ...(hasArticles ? [{ name: "Artikel & Cerita", href: "/#artikel" }] : []),
    { name: "Lokasi & Kontak", href: "/#lokasi" },
  ];

  const signature = getSignatureLines(content);

  return (
    <footer className="relative w-full overflow-hidden border-t border-[#D9A45B]/25 bg-gradient-to-b from-[#150903] via-[#1B0C05] to-[#110602] pt-11 pb-3 text-amber-100/85 sm:pt-14 sm:pb-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D9A45B]/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="paper-grain pointer-events-none absolute inset-0 opacity-15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_6%_94%,rgba(217,164,91,0.16),transparent_42%),radial-gradient(circle_at_94%_8%,rgba(184,91,20,0.16),transparent_44%),radial-gradient(ellipse_60%_35%_at_55%_100%,rgba(217,164,91,0.08),transparent_70%)]"
      />

      {/* Subtle Javanese Kawung Geometric Lattice Overlay */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full opacity-[0.05]"
      >
        <defs>
          <pattern
            id="footer-kawung-pattern"
            width="64"
            height="64"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M32 0 C44 12, 52 20, 64 32 C52 44, 44 52, 32 64 C20 52, 12 44, 0 32 C12 20, 20 12, 32 0 Z"
              fill="none"
              stroke="#D9A45B"
              strokeWidth="0.9"
            />
            <path
              d="M0 0 C12 12, 20 20, 32 32 M64 0 C52 12, 44 20, 32 32 M0 64 C12 52, 20 44, 32 32 M64 64 C52 52, 44 44, 32 32"
              fill="none"
              stroke="#D9A45B"
              strokeWidth="0.7"
            />
            <circle cx="32" cy="32" r="2" fill="#D9A45B" />
            <circle cx="0" cy="0" r="1.5" fill="#D9A45B" />
            <circle cx="64" cy="0" r="1.5" fill="#D9A45B" />
            <circle cx="0" cy="64" r="1.5" fill="#D9A45B" />
            <circle cx="64" cy="64" r="1.5" fill="#D9A45B" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#footer-kawung-pattern)" />
      </svg>

      {/* Subtle Architectural Quarter-Circle Brass Arcs at Far Bottom-Left */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 320"
        fill="none"
        className="pointer-events-none absolute bottom-0 left-0 z-0 h-48 w-48 opacity-90 sm:h-80 sm:w-80"
      >
        <circle
          cx="0"
          cy="320"
          r="150"
          stroke="rgba(217,164,91,0.12)"
          strokeWidth="1"
        />
        <circle
          cx="0"
          cy="320"
          r="210"
          stroke="rgba(217,164,91,0.08)"
          strokeWidth="1"
          strokeDasharray="3 6"
        />
        <circle
          cx="0"
          cy="320"
          r="285"
          stroke="rgba(217,164,91,0.12)"
          strokeWidth="1"
        />
      </svg>

      {/* Mirrored Architectural Quarter-Circle Brass Arcs & Star Orbit at Top-Right */}
      <svg
        aria-hidden="true"
        viewBox="0 0 360 360"
        fill="none"
        className="pointer-events-none absolute top-0 right-0 z-0 h-72 w-72 opacity-90 sm:h-96 sm:w-96"
      >
        <circle
          cx="360"
          cy="0"
          r="155"
          stroke="rgba(217,164,91,0.12)"
          strokeWidth="1"
        />
        <circle
          cx="360"
          cy="0"
          r="225"
          stroke="rgba(217,164,91,0.08)"
          strokeWidth="1"
          strokeDasharray="3 6"
        />
        <circle
          cx="360"
          cy="0"
          r="305"
          stroke="rgba(217,164,91,0.11)"
          strokeWidth="1"
        />
        <path
          d="M180 135 L182.5 141.5 L189 144 L182.5 146.5 L180 153 L177.5 146.5 L171 144 L177.5 141.5 Z"
          fill="rgba(242,200,121,0.22)"
        />
        <path
          d="M112 204 L113.8 208.2 L118 210 L113.8 211.8 L112 216 L110.2 211.8 L106 210 L110.2 208.2 Z"
          fill="rgba(242,200,121,0.18)"
        />
      </svg>

      {/* Delicate Scattered 4-Point Brass Star Accents in Peripheral Margins */}
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="pointer-events-none absolute top-8 left-4 z-0 h-3.5 w-3.5 select-none sm:left-8"
      >
        <path
          d="M8 1 L9.6 6.4 L15 8 L9.6 9.6 L8 15 L6.4 9.6 L1 8 L6.4 6.4 Z"
          fill="rgba(242,200,121,0.22)"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="pointer-events-none absolute top-1/2 left-3 z-0 hidden h-3 w-3 select-none md:block"
      >
        <path
          d="M8 1 L9.6 6.4 L15 8 L9.6 9.6 L8 15 L6.4 9.6 L1 8 L6.4 6.4 Z"
          fill="rgba(242,200,121,0.18)"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="pointer-events-none absolute top-24 right-1/3 z-0 hidden h-2.5 w-2.5 select-none lg:block"
      >
        <path
          d="M8 1 L9.6 6.4 L15 8 L9.6 9.6 L8 15 L6.4 9.6 L1 8 L6.4 6.4 Z"
          fill="rgba(242,200,121,0.2)"
        />
      </svg>

      {/* Complementary Top-Right Calligraphic Flourish */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-4 right-5 z-0 hidden select-none text-right sm:block lg:right-10"
      >
        <span className="block whitespace-nowrap bg-gradient-to-bl from-[#F9E2AE]/20 via-[#D9A45B]/10 to-transparent bg-clip-text px-3 pt-2 pb-1 font-signature text-[clamp(1.85rem,3.2vw,3rem)] leading-[0.95] text-transparent">
          Warisan Rasa
        </span>
        <div className="mt-0.5 flex items-center justify-end gap-2 pr-3">
          <span className="h-px w-6 bg-gradient-to-l from-[#D9A45B]/40 to-transparent" />
          <span className="text-[8.5px] font-semibold uppercase tracking-[0.34em] text-[#F2C879]/24">
            Resep Tradisi
          </span>
        </div>
      </div>

      {/* Stacked Gold-Leaf Calligraphic Signature at Far Bottom-Left (Desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-11 left-8 z-0 hidden select-none lg:block"
      >
        <span className="block whitespace-nowrap bg-gradient-to-br from-[#F9E2AE]/28 via-[#D9A45B]/16 to-[#D9A45B]/[0.04] bg-clip-text pb-1 pr-4 font-signature text-[clamp(2.35rem,4.6vw,4.25rem)] leading-[0.88] text-transparent">
          {signature.line1}
        </span>
        <span className="-mt-2 block whitespace-nowrap bg-gradient-to-br from-[#FFF1D2]/22 via-[#D9A45B]/13 to-transparent bg-clip-text pb-2 pl-12 pr-5 font-signature text-[clamp(2.35rem,4.6vw,4.25rem)] leading-[0.95] text-transparent">
          {signature.line2}
        </span>
        <div className="mt-0.5 flex items-center gap-2.5 pl-14">
          <span className="h-px w-7 bg-gradient-to-r from-[#D9A45B]/45 to-transparent" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#F2C879]/28">
            {signature.accent}
          </span>
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 md:px-12">
        {/* ORDER STRIP */}
        <div className="relative flex flex-col gap-7 pb-11 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300/85">
              <span aria-hidden="true" className="h-px w-7 bg-[#D9A45B]/60" />
              {footerOrder.orderBadge}
            </span>
            <h2 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-[1.12] text-[#FFF7E8] text-balance sm:text-4xl">
              {footerOrder.orderHeading}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-amber-100/65">
              {footerOrder.orderSubheading}
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#FFF3DC] px-6 py-3.5 text-sm font-bold text-[#1C0D05] shadow-lg shadow-black/35 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-white sm:w-auto"
            >
              <svg
                className="h-4 w-4 shrink-0 fill-emerald-600"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
              </svg>
              <span>{footerOrder.orderCtaLabel}</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                &rarr;
              </span>
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-semibold tabular-nums text-amber-200/70 transition-colors hover:text-[#F2C879]"
            >
              {content.whatsappDisplay}
            </a>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-[#D9A45B]/30 via-[#D9A45B]/15 to-transparent"
          />
        </div>

        {/* 4-COLUMN DIRECTORY */}
        <div className="pt-10 pb-4 sm:pt-12 sm:pb-6 lg:pt-12 lg:pb-20">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-4 lg:gap-9">
            {/* BRAND / LOGO & DESKRIPSI */}
            <div className="space-y-4">
              <Link
                href="/"
                className="inline-block transition-transform duration-300 hover:scale-105"
              >
                <Image
                  src={content.logoUrl || "/logo.png"}
                  alt={content.storeName}
                  width={200}
                  height={70}
                  className="h-14 w-auto object-contain drop-shadow-md"
                />
              </Link>
              {content.heroTagline && (
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D9A45B]/65">
                  {content.heroTagline}
                </p>
              )}
              <p className="max-w-xs text-sm leading-relaxed text-amber-100/65">
                {content.footerDesc}
              </p>
            </div>

            {/* NAVIGASI CEPAT */}
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300/80">
                Navigasi
              </h3>
              <ul className="mt-5 space-y-3 text-sm">
                {navItems.map((item, idx) => (
                  <li key={idx}>
                    <Link
                      href={item.href}
                      className="group inline-flex items-center gap-2 py-1.5 text-amber-100/70 transition-colors duration-200 hover:text-amber-200 lg:py-0"
                    >
                      <span
                        aria-hidden="true"
                        className="h-px w-3 bg-[#D9A45B]/50 transition-all duration-200 group-hover:w-5 group-hover:bg-[#F2C879]"
                      />
                      <span>{item.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* JAM OPERASIONAL */}
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300/80">
                Jam Operasional
              </h3>
              <ul className="mt-5 text-sm">
                <li className="flex items-center justify-between gap-3 border-b border-amber-400/12 py-3.5">
                  <span className="text-amber-100/65">
                    {content.footerHoursMorningLabel}
                  </span>
                  <span className="font-semibold tabular-nums text-[#FFF3DC]">
                    {content.footerHoursMorningTime}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3 py-3.5">
                  <span className="text-amber-100/65">
                    {content.footerHoursEveningLabel}
                  </span>
                  <span className="font-semibold tabular-nums text-[#FFF3DC]">
                    {content.footerHoursEveningTime}
                  </span>
                </li>
              </ul>
              <p className="mt-2 text-[11px] leading-relaxed text-amber-200/45">
                {footerOrder.hoursNote}
              </p>
            </div>

            {/* KONTAK */}
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300/80">
                Kontak
              </h3>
              <ul className="mt-5 space-y-4 text-sm">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D9A45B]/20 bg-[#261207]/80 text-[#F2C879]">
                    <svg
                      className="h-3.5 w-3.5 fill-current"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                    >
                      <path d="M8 16s6-5.686 6-10A6 6 0 0 0 2 6c0 4.314 6 10 6 10m0-7a3 3 0 1 1 0-6 3 3 0 0 1 0 6" />
                    </svg>
                  </span>
                  <div className="space-y-2.5">
                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-amber-300/70">
                      Alamat &amp; Lokasi
                    </p>
                    {footerLocations.length > 0 ? (
                      footerLocations.map((loc, idx) => (
                        <div key={loc.id || idx} className="space-y-0.5">
                          <a
                            href={loc.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group inline-flex items-center gap-1 py-1 text-[11px] font-bold text-amber-200/90 transition-colors hover:text-[#F2C879] lg:py-0"
                          >
                            <span>{loc.title}</span>
                            <span
                              aria-hidden="true"
                              className="transition-transform duration-200 group-hover:translate-x-0.5"
                            >
                              &rarr;
                            </span>
                          </a>
                          <p className="text-[12px] leading-relaxed text-amber-100/60">
                            {loc.address}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="mt-1 text-[13px] leading-relaxed text-amber-100/65">
                        {content.alamatLapak || content.alamatRumah}
                      </p>
                    )}
                  </div>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-950/50 text-emerald-400">
                    <svg
                      className="h-3.5 w-3.5 fill-current"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                    >
                      <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                    </svg>
                  </span>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold tabular-nums text-amber-100/80 transition-colors hover:text-[#FFF3DC]"
                  >
                    {content.whatsappDisplay}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* IN-FLOW CALLIGRAPHIC SIGNATURE (Mobile & Tablet only, sits cleanly above divider) */}
        <div aria-hidden="true" className="select-none pb-4 lg:hidden">
          <span className="block whitespace-nowrap bg-gradient-to-br from-[#F9E2AE]/28 via-[#D9A45B]/16 to-[#D9A45B]/[0.04] bg-clip-text pb-1 pr-4 font-signature text-[clamp(2.15rem,9vw,2.75rem)] leading-[0.88] text-transparent sm:text-[clamp(2.5rem,4.5vw,3.25rem)]">
            {signature.line1}
          </span>
          <span className="-mt-2 block whitespace-nowrap bg-gradient-to-br from-[#FFF1D2]/22 via-[#D9A45B]/13 to-transparent bg-clip-text pb-2 pl-7 pr-5 font-signature text-[clamp(2.15rem,9vw,2.75rem)] leading-[0.95] text-transparent sm:pl-12 sm:text-[clamp(2.5rem,4.5vw,3.25rem)]">
            {signature.line2}
          </span>
          <div className="mt-0.5 flex items-center gap-2.5 pl-8 sm:pl-14">
            <span className="h-px w-7 bg-gradient-to-r from-[#D9A45B]/45 to-transparent" />
            <span className="text-[9px] font-semibold uppercase tracking-[0.34em] text-[#F2C879]/28 sm:text-[10px]">
              {signature.accent}
            </span>
          </div>
        </div>

        {/* COPYRIGHT */}
        <div className="flex flex-col items-start justify-between gap-1 border-t border-[#D9A45B]/15 pt-4 pb-1 pr-28 text-left text-[11px] text-amber-200/45 sm:flex-row sm:items-center sm:gap-3 sm:pt-7 sm:pb-4 sm:pr-36 lg:pb-1 lg:pr-36">
          <p>
            © {new Date().getFullYear()} {content.storeName}. All Rights
            Reserved.
          </p>
          <p className="text-amber-200/40">{footerOrder.copyrightTagline}</p>
        </div>
      </div>
    </footer>
  );
}
