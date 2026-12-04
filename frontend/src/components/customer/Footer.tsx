import Link from "next/link";
import Image from "next/image";
import { DEFAULT_CMS_DATA, buildWhatsAppUrl } from "@/lib/cmsDefaults";
import type { LandingCmsContent } from "@/types/tenant";

interface FooterProps {
  content?: LandingCmsContent;
  hasArticles?: boolean;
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

  return (
    <footer className="relative w-full overflow-hidden border-t border-amber-400/20 bg-gradient-to-b from-[#170B04] via-[#1C0D05] to-[#221006] pb-8 pt-14 text-amber-100/85">
      <div
        aria-hidden="true"
        className="paper-grain pointer-events-none absolute inset-0 opacity-15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_12%,rgba(184,91,20,0.14),transparent_42%)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 md:px-12">
        {/* ORDER STRIP */}
        <div className="flex flex-col gap-7 border-b border-amber-400/15 pb-12 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300/80">
              <span className="h-px w-6 bg-amber-400/50" />
              {footerOrder.orderBadge}
            </span>
            <h2 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-[1.1] text-[#FFF6E5] sm:text-4xl">
              {footerOrder.orderHeading}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-amber-100/60">
              {footerOrder.orderSubheading}
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#FFF3DC] px-6 py-3 text-sm font-bold text-[#221006] shadow-lg shadow-black/30 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-white"
            >
              <svg
                className="h-4 w-4 fill-emerald-600"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
              </svg>
              <span>{footerOrder.orderCtaLabel}</span>
              <span aria-hidden="true">&rarr;</span>
            </a>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-semibold tabular-nums text-amber-200/65 transition-colors hover:text-[#F2C879]"
            >
              {content.whatsappDisplay}
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-10 border-b border-amber-400/15 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {/* BRAND / LOGO & DESKRIPSI */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-1">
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
                    className="group inline-flex items-center gap-2 text-amber-100/70 transition-colors duration-200 hover:text-amber-200"
                  >
                    <span
                      aria-hidden="true"
                      className="h-px w-3 bg-amber-400/40 transition-all duration-200 group-hover:w-5 group-hover:bg-amber-400"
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
              <li className="flex items-center justify-between gap-3 border-b border-amber-400/10 py-3">
                <span className="text-amber-100/60">
                  {content.footerHoursMorningLabel}
                </span>
                <span className="font-semibold tabular-nums text-amber-200">
                  {content.footerHoursMorningTime}
                </span>
              </li>
              <li className="flex items-center justify-between gap-3 py-3">
                <span className="text-amber-100/60">
                  {content.footerHoursEveningLabel}
                </span>
                <span className="font-semibold tabular-nums text-amber-200">
                  {content.footerHoursEveningTime}
                </span>
              </li>
            </ul>
            <p className="mt-2 text-[10px] leading-relaxed text-amber-200/40">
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
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/10 bg-amber-950/60 text-amber-300">
                  <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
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
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-200/90 transition-colors hover:text-[#F2C879]"
                        >
                          <span>{loc.title}</span>
                          <span aria-hidden="true">&rarr;</span>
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
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/10 bg-amber-950/60 text-emerald-400">
                  <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.016-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                  </svg>
                </span>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold tabular-nums text-amber-100/75 transition-colors hover:text-amber-200"
                >
                  {content.whatsappDisplay}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* COPYRIGHT */}
        <div className="relative z-10 flex flex-col items-center justify-between gap-3 pt-8 text-center text-[11px] text-amber-200/45 sm:flex-row sm:text-left">
          <p>
            © {new Date().getFullYear()} {content.storeName}. All Rights
            Reserved.
          </p>
          <p className="text-amber-200/40">
            {footerOrder.copyrightTagline}
          </p>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-5 right-2 z-0 select-none font-display text-[clamp(4rem,13vw,9rem)] font-bold italic leading-none text-amber-200/[0.04] sm:right-8"
      >
        {content.heroTitleHighlight || content.storeName}
      </div>
    </footer>
  );
}
