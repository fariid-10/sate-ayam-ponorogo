import type { Metadata } from "next";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import FloatingWhatsApp from "@/components/customer/FloatingWhatsApp";
import { getPublicWebsiteData } from "@/lib/cmsServer";

export const dynamic = "force-dynamic";

const SITE_BASE_URL = "https://sateayamponorogomasyudi.com";

function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_BASE_URL}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

function parseHoursRange(
  raw: string | undefined,
  fallbackOpens: string,
  fallbackCloses: string
): { opens: string; closes: string } {
  if (!raw) return { opens: fallbackOpens, closes: fallbackCloses };
  const matches = raw.match(/\b(\d{1,2})[.:](\d{2})\b/g);
  if (!matches || matches.length < 2) {
    return { opens: fallbackOpens, closes: fallbackCloses };
  }
  const normalizeTime = (token: string) => {
    const [hh, mm] = token.replace(".", ":").split(":");
    return `${hh.padStart(2, "0")}:${mm}`;
  };
  return {
    opens: normalizeTime(matches[0]),
    closes: normalizeTime(matches[1]),
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await getPublicWebsiteData();
  const title = content.heroTagline
    ? `${content.storeName} | ${content.heroTagline}`
    : content.storeName;
  const description = content.heroDesc;
  const ogImage = toAbsoluteUrl(content.heroImageUrl || "/main-bg.jpg");

  return {
    title,
    description,
    openGraph: {
      title: content.storeName,
      description,
      url: SITE_BASE_URL,
      siteName: content.storeName,
      locale: "id_ID",
      type: "website",
      images: [
        {
          url: ogImage,
          alt: content.storeName,
        },
      ],
    },
  };
}

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { content, articles } = await getPublicWebsiteData();
  const hasArticles = articles.length > 0;
  const locations = content.locationsSection?.locations || [];
  const schemaLogo = toAbsoluteUrl(content.logoUrl || "/logo.png");
  const morningHours = parseHoursRange(content.footerHoursMorningTime, "08:00", "17:00");
  const eveningHours = parseHoursRange(content.footerHoursEveningTime, "17:00", "22:00");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: content.storeName,
    image: schemaLogo,
    telephone: `+${content.whatsappNo.replace(/\D/g, "")}`,
    servesCuisine: "Indonesian",
    priceRange: "$$",
    address: locations.map((loc) => ({
      "@type": "PostalAddress",
      streetAddress: loc.address,
      addressLocality: "Mojokerto",
      addressRegion: "Jawa Timur",
      addressCountry: "ID",
    })),
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: morningHours.opens,
        closes: morningHours.closes,
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: eveningHours.opens,
        closes: eveningHours.closes,
      },
    ],
  };

  return (
    <div className="customer-editorial flex min-h-screen flex-col bg-[#FFFBF5] text-[#2A1508] selection:bg-amber-200 selection:text-amber-950">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Great+Vibes&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,500;1,600&display=swap"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header content={content} hasArticles={hasArticles} />
      <main className="flex-1">{children}</main>
      <Footer content={content} hasArticles={hasArticles} />
      <FloatingWhatsApp content={content} />
    </div>
  );
}
