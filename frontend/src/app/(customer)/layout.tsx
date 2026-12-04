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

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: content.storeName,
    image: "https://sateayamponorogomasyudi.com/logo.png",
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
    <div className="flex min-h-screen flex-col bg-[#FFFBF5] text-[#2A1508] selection:bg-amber-200 selection:text-amber-950">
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
