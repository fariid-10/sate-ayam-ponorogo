import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sate Ayam Ponorogo Mas Yudi | Cita Rasa Autentik Jawa Timur",
  description:
    "Sate Ayam Ponorogo Mas Yudi dengan irisan daging pipih memanjang yang empuk, bumbu rempah tradisi meresap, dan bumbu kacang sangrai gurih. Melayani dine-in di Pacet, pick-up Mojosari, besek oleh-oleh, hingga catering hajatan.",
  keywords: [
    "Sate Ayam Ponorogo",
    "Sate Mas Yudi",
    "Sate Pacet Mojokerto",
    "Sate Mojosari",
    "Sate Ayam Enak Pacet",
    "Kuliner Pacet",
    "Sate Besek Bambu",
    "Catering Sate Ponorogo",
  ],
  openGraph: {
    title: "Sate Ayam Ponorogo Mas Yudi",
    description:
      "Daging diiris pipih memanjang khas Ponorogo, sangat empuk dan meresap sempurna dengan bumbu kacang lembut gurih.",
    url: "https://sateayamponorogomasyudi.com",
    siteName: "Sate Ayam Ponorogo Mas Yudi",
    locale: "id_ID",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased scroll-smooth font-sans">
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
