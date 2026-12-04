import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import FloatingWhatsApp from "@/components/customer/FloatingWhatsApp";
import { getPublicWebsiteData } from "@/lib/cmsServer";

export const dynamic = "force-dynamic";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { content, articles } = await getPublicWebsiteData();
  const hasArticles = articles.length > 0;
  const locations = content.locationsSection?.locations || [];
  const rawLogo = content.logoUrl || "/logo.png";
  const schemaLogo = /^https?:\/\//i.test(rawLogo)
    ? rawLogo
    : `https://sateayamponorogomasyudi.com${rawLogo.startsWith("/") ? rawLogo : `/${rawLogo}`}`;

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
        opens: "08:00",
        closes: "15:00",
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
        opens: "17:00",
        closes: "22:00",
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
        href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,500;1,600&display=swap"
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
