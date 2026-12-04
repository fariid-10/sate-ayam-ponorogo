export interface HeroHighlightItem {
  label: string;
}

export interface WhyUsFeatureItem {
  id: string;
  badge: string;
  title: string;
  benefit: string;
  description: string;
}

export interface WhyUsSectionData {
  badge: string;
  heading: string;
  subheading: string;
  footerLabel: string;
  sideNote?: string;
  features: WhyUsFeatureItem[];
}

export interface AboutStoryStepItem {
  step: string;
  title: string;
  desc: string;
}

export interface AboutSectionData {
  badge: string;
  heading: string;
  subheading: string;
  imageUrl?: string;
  watermarkText?: string;
  philosophyLabel: string;
  philosophyTitle: string;
  philosophyParagraph1: string;
  philosophyParagraph2: string;
  highlights: string[];
  quoteCategoryLabel?: string;
  quoteText: string;
  quoteAuthor: string;
  quoteRole: string;
  quoteBadge: string;
  steps: AboutStoryStepItem[];
}

export interface MenuShowcaseCardItem {
  id: string;
  title: string;
  badge: string;
  category: "favorite" | "regular";
  portionText: string;
  tagline: string;
  description: string;
  basePriceNote: string;
  waText: string;
  imageUrl?: string;
}

export interface CateringPackageItem {
  id: string;
  title: string;
  tag: string;
  description: string;
  waText: string;
  imageUrl?: string;
}

export interface MenuShowcaseSectionData {
  badge: string;
  heading: string;
  subheading: string;
  featuredBadge: string;
  featuredImageBadge: string;
  featuredImageUrl?: string;
  featuredTitle: string;
  featuredDescription: string;
  featuredTags: string[];
  cateringBadge: string;
  cateringHeading: string;
  cateringSubheading: string;
  menus: MenuShowcaseCardItem[];
  cateringPackages: CateringPackageItem[];
}

export interface LocationItemData {
  id: string;
  badge: string;
  time: string;
  title: string;
  subtitle: string;
  address: string;
  note: string;
  mapsUrl: string;
  mapsEmbedUrl: string;
  waText: string;
  isPrimary: boolean;
}

export interface LocationsSectionData {
  badge: string;
  heading: string;
  subheading: string;
  reservationBadge?: string;
  reservationTitle: string;
  reservationDesc: string;
  reservationCtaLabel: string;
  locations: LocationItemData[];
}

export interface IntroSectionData {
  enabled: boolean;
  motionBlurEnabled: boolean;
  soundEnabled: boolean;
  silhouetteText: string;
  headline: string;
  subheadline: string;
  voiceText: string;
  logoCaption: string;
}

export interface ArticlesSectionData {
  badge: string;
  heading: string;
  subheading: string;
}

export interface FooterOrderSectionData {
  orderBadge: string;
  orderHeading: string;
  orderSubheading: string;
  orderCtaLabel: string;
  hoursNote: string;
  copyrightTagline: string;
}

export const DEFAULT_CMS_DATA = {
  storeId: "sate-mas-yudi",
  storeName: "Sate Ayam Ponorogo Mas Yudi",
  logoUrl: "/logo.png",
  heroImageUrl: "/main-bg.jpg",
  heroTagline: "Cita Rasa Autentik Jawa Timur",
  heroTitle: "Sate Ayam Ponorogo",
  heroTitleHighlight: "Mas Yudi",
  heroDesc:
    "Daging diiris pipih memanjang khas Ponorogo yang lembut, dimarinasi bumbu rempah tradisi dan disiram bumbu kacang gurih beraroma sangrai otentik.",
  heroPrimaryCtaLabel: "Pesan Sekarang via WA",
  heroSecondaryCtaLabel: "Lihat Pilihan Menu",
  heroHighlights: [
    "100% Daging Ayam Pilihan",
    "Bumbu Kacang Halus Sangrai",
    "Kemasan Besek & Acara",
  ],
  whatsappNo: "6285850125627",
  whatsappDisplay: "+62 858-5012-5627",
  whatsappDefaultMessage:
    "Halo Mas Yudi, saya mau pesan Sate Ayam Ponorogo dari website.",
  whatsappReservationMessage:
    "Halo Mas Yudi, saya mau reservasi tempat makan sate di Pacet bersama rombongan.",
  alamatRumah:
    "Perum. Grand Mansion B4 No.50 Kalipuro, Pungging, Mojosari, Mojokerto, Jawa Timur",
  alamatLapak:
    "Lapak Sate Ponorogo Mas Yudi, Kawasan Wisata Pacet, Mojokerto, Jawa Timur",
  mapsPacet: "https://maps.app.goo.gl/qQEKK8RTYV8iDsER6",
  footerDesc:
    "Sate ayam khas Ponorogo dengan daging empuk pilihan, diolah dengan rempah-rempah khusus sehingga mempunyai cita rasa khas dan autentik.",
  footerHoursMorningLabel: "Pagi",
  footerHoursMorningTime: "08.00 - 17.00",
  footerHoursEveningLabel: "Malam",
  footerHoursEveningTime: "17.00 - 22.00",
  whyUsSection: {
    badge: "Keunggulan Kami",
    heading: "Mengapa Pilih Sate Mas Yudi?",
    subheading:
      "Dedikasi kami menjaga standar cita rasa autentik Ponorogo terbaik di setiap tusukan.",
    footerLabel: "Standar Mutu Mas Yudi",
    sideNote: "Resep keluarga, dijaga setiap hari",
    features: [
      {
        id: "sayat-pipih",
        badge: "Tekstur Juara",
        title: "Daging Sayat Pipih",
        benefit: "Empuk & Matang Merata",
        description:
          "Dipotong pipih memanjang khas Ponorogo dengan teknik fillet presisi, menghasilkan tekstur daging yang empuk, tidak alot, dan bumbu meresap sempurna hingga ke dalam.",
      },
      {
        id: "rempah-marinasi",
        badge: "Resep Warisan",
        title: "Rempah Marinasi Meresap",
        benefit: "Racikan Bumbu Tradisi",
        description:
          "Sebelum dibakar di atas arang, setiap tusuk daging dimarinasi dengan racikan rempah rahasia keluarga. Gurih bumbunya merata dan terasa nikmat di setiap gigitan.",
      },
      {
        id: "bumbu-kacang",
        badge: "Racikan Khas",
        title: "Bumbu Kacang Halus Sangrai",
        benefit: "Kental, Lembut & Legit",
        description:
          "Kacang tanah pilihan disangrai dan digiling halus hingga lembut berkrim. Paduan rasa manis dan gurihnya pas seimbang, beraroma sangrai otentik tanpa minyak berlebih.",
      },
    ],
  } satisfies WhyUsSectionData,
  aboutSection: {
    badge: "Tentang Kami & Cerita Tradisi",
    heading: "Merawat Resep Warisan Asli Ponorogo",
    subheading:
      "Kisah di balik kelembutan daging dan bumbu rempah khas yang membuat Sate Mas Yudi selalu dirindukan.",
    imageUrl: "",
    watermarkText: "PONOROGO",
    philosophyLabel: "Filosofi Sate Asli Ponorogo",
    philosophyTitle: "Bukan Sekadar Sate Biasa, Ini Perjalanan Rasa Turun-Temurun",
    philosophyParagraph1:
      "Berbeda dari sate ayam pada umumnya yang dipotong dadu tebal, Sate Ayam Ponorogo Mas Yudi mempertahankan tradisi luhur berupa teknik sayat pipih memanjang.",
    philosophyParagraph2:
      "Teknik fillet ini memungkinkan daging menyerap cairan bumbu marinasi rempah hingga ke serat terdalam sebelum dibakar di atas arang batok kelapa. Hasilnya, daging matang merata tanpa ada bagian luar yang gosong namun bagian dalam masih mentah.",
    highlights: [
      "Tanpa Lemak Berlebih",
      "Marinasi Rempah Tradisi",
      "Bumbu Kacang Halus",
    ],
    quoteCategoryLabel: "Catatan Peracik",
    quoteText:
      "Kenikmatan sate sejati ada pada kelembutan daging dan kematangan bumbu yang merata. Kami menjaga resep asli keluarga agar setiap gigitan membawa kehangatan Ponorogo langsung ke meja Anda.",
    quoteAuthor: "Mas Yudi",
    quoteRole: "Pemilik & Peracik Resep",
    quoteBadge: "Resep Asli Ponorogo",
    steps: [
      {
        step: "01",
        title: "Daging Segar Pilihan",
        desc: "Dipilih dari daging dada dan paha ayam segar setiap hari, tanpa campuran lemak berlebih atau kulit sisa.",
      },
      {
        step: "02",
        title: "Sayat Pipih Memanjang",
        desc: "Teknik sayat fillet khas Ponorogo yang presisi agar tekstur daging empuk merata dan mudah menyerap bumbu marinasi.",
      },
      {
        step: "03",
        title: "Marinasi Rempah Tradisi",
        desc: "Perendaman dengan racikan bumbu rempah rahasia keluarga sebelum dibakar di atas bara arang batok kelapa.",
      },
      {
        step: "04",
        title: "Bumbu Kacang Halus Sangrai",
        desc: "Kacang tanah sangrai digiling lembut berkrim dengan rasa manis-gurih khas yang harum menggugah selera.",
      },
    ],
  } satisfies AboutSectionData,
  menuShowcaseSection: {
    badge: "Daftar Menu Pilihan",
    heading: "Varian Sate Mas Yudi",
    subheading:
      "Semua menu disajikan lengkap dengan siraman bumbu kacang sangrai lembut, sambal segar, dan irisan bawang merah khas Ponorogo.",
    featuredBadge: "Cita Rasa Otentik",
    featuredImageBadge: "Dibakar Segar Setiap Pesanan",
    featuredImageUrl: "/ko.jpg",
    featuredTitle: "Disajikan Hangat dengan Siraman Bumbu Kacang Halus Lembut",
    featuredDescription:
      "Daging ayam diiris pipih memanjang khas Ponorogo dan dimarinasi bumbu sebelum dibakar. Bumbu kacangnya bertekstur kental halus dengan aroma wangi sangrai alami yang gurih-manis pas.",
    featuredTags: [
      "Tersedia Lontong & Nasi",
      "Bumbu Kacang Terpisah untuk Takeaway",
    ],
    cateringBadge: "Pesanan Khusus & Oleh-Oleh",
    cateringHeading: "Paket Besek Bambu & Catering Acara",
    cateringSubheading:
      "Kemasan bersih, rapi, dan tradisional untuk buah tangan perjalanan atau sajian pesta keluarga Anda.",
    menus: [
      {
        id: "daging",
        title: "Sate Daging Full",
        badge: "Best Seller",
        category: "favorite",
        portionText: "10 Tusuk / Porsi",
        tagline: "100% Daging Dada & Paha Pilihan",
        description:
          "Irisan daging ayam murni dipotong pipih memanjang khas Ponorogo. Sangat empuk, bebas gajih, dan bumbu rempahnya meresap sempurna hingga ke dalam serat.",
        basePriceNote:
          "Lengkap bumbu kacang halus, sambal pedas & irisan bawang merah",
        waText:
          "Halo Mas Yudi, saya mau pesan Sate Daging Full. Boleh info harga dan minimal ordernya?",
      },
      {
        id: "campur",
        title: "Sate Campur (Spesial)",
        badge: "Paling Diminati",
        category: "favorite",
        portionText: "10 Tusuk / Porsi",
        tagline: "Kombinasi Daging + Kulit + Jeroan",
        description:
          "Pilihan komplit untuk mencicipi semua varian! Perpaduan daging empuk, kulit kenyal gurih, serta hati & ampela lezat dalam satu piring hangat.",
        basePriceNote:
          "Komposisi tusukan dapat disesuaikan dengan selera pesanan Anda",
        waText:
          "Halo Mas Yudi, saya mau pesan Sate Campur (Daging + Kulit + Jeroan). Boleh info harga per porsinya?",
      },
      {
        id: "kulit",
        title: "Sate Kulit",
        badge: "Favorit Gurih",
        category: "regular",
        portionText: "10 Tusuk / Porsi",
        tagline: "Kenyal, Gurih & Bumbu Meresap",
        description:
          "Tusukan full kulit ayam segar yang dibersihkan higienis, dimarinasi rempah, dan dibakar harum menggoda tanpa tekstur alot atau bau amis.",
        basePriceNote:
          "Tekstur kenyal pas berpadu bumbu kacang legit khas Ponorogo",
        waText:
          "Halo Mas Yudi, saya mau pesan Sate Kulit. Apakah masih tersedia malam ini?",
      },
      {
        id: "jeroan",
        title: "Sate Jeroan (Hati & Ampela)",
        badge: "Khas Tradisi",
        category: "regular",
        portionText: "10 Tusuk / Porsi",
        tagline: "Higienis, Segar & Bebas Amis",
        description:
          "Hati dan ampela ayam segar diolah khusus dengan rempah penetral aroma. Menghasilkan rasa gurih mantap khas bumbu tradisional Jawa Timur.",
        basePriceNote: "Diolah segar setiap hari dengan standar higienis keluarga",
        waText:
          "Halo Mas Yudi, saya mau pesan Sate Jeroan (Hati & Ampela). Apakah masih ada?",
      },
    ],
    cateringPackages: [
      {
        id: "besek",
        title: "Besek Bambu Tradisional",
        tag: "Oleh-Oleh Khas",
        description:
          "Dikemas rapi dalam besek anyaman bambu alami beralas daun pisang dengan bumbu kacang terpisah. Sangat aman dan higienis untuk perjalanan jauh.",
        waText:
          "Halo Mas Yudi, saya mau pesan Sate Kemasan Besek Bambu Tradisional untuk oleh-oleh.",
      },
      {
        id: "box",
        title: "Paket Box Rapat & Gathering",
        tag: "Praktis & Rapi",
        description:
          "Paket makan satuan berisi sate ayam, lontong/nasi, bumbu kacang gurih, sambal dan alat makan higienis. Siap santap untuk rapat kerja, instansi, dan seminar.",
        waText:
          "Halo Mas Yudi, saya mau tanya paket Sate Box Praktis untuk konsumsi rapat/acara kantor.",
      },
      {
        id: "catering",
        title: "Catering Prasmanan (Live-Grill)",
        tag: "Pondokan Resepsi",
        description:
          "Pondokan sate di pesta pernikahan, syukuran, atau arisan keluarga. Sate dibakar hangat langsung di lokasi acara dengan aroma khas yang memikat tamu undangan.",
        waText:
          "Halo Mas Yudi, saya mau konsultasi paket catering live-grill sate untuk acara pernikahan/keluarga.",
      },
    ],
  } satisfies MenuShowcaseSectionData,
  locationsSection: {
    badge: "Lokasi & Google Maps",
    heading: "Kunjungi Lapak atau Ambil Pesanan",
    subheading:
      "Tersedia dua titik operasional dengan panduan rute Google Maps resmi untuk memudahkan perjalanan Anda.",
    reservationBadge: "Reservasi & Rombongan",
    reservationTitle: "Rencana Makan di Lapak Pacet Bersama Rombongan?",
    reservationDesc:
      "Disarankan melakukan reservasi beberapa jam sebelumnya agar ketersediaan porsi sate dan tempat duduk disiapkan maksimal.",
    reservationCtaLabel: "Reservasi Rombongan via WA",
    locations: [
      {
        id: "mojosari",
        badge: "Sesi Pagi - Siang",
        time: "08.00 - 15.00 WIB",
        title: "Pengambilan di Rumah (Mojosari)",
        subtitle: "Khusus Pick-up & Pesanan Ambil Sendiri",
        address:
          "Perum. Grand Mansion B4 No.50 Kalipuro, Pungging, Mojosari, Mojokerto, Jawa Timur",
        note: "Harap konfirmasi via WhatsApp terlebih dahulu agar sate dibakar hangat & disiapkan tepat waktu saat Anda tiba.",
        mapsUrl:
          "https://www.google.com/maps/search/?api=1&query=Perumahan+Grand+Mansion+Pungging+Mojosari+Mojokerto",
        mapsEmbedUrl:
          "https://maps.google.com/maps?q=Perumahan%20Grand%20Mansion%20Pungging%20Mojosari%20Mojokerto&t=&z=16&ie=UTF8&iwloc=&output=embed",
        waText:
          "Halo Mas Yudi, saya mau konfirmasi ambil pesanan sate di rumah Mojosari.",
        isPrimary: false,
      },
      {
        id: "pacet",
        badge: "Sesi Sore - Malam",
        time: "17.00 - Habis",
        title: "Lapak Utama Pacet (Dine-in)",
        subtitle: "Santap di Tempat & Bungkus (Takeaway)",
        address:
          "Lapak Sate Ponorogo Mas Yudi, Kawasan Wisata Pacet, Mojokerto, Jawa Timur",
        note: "Nikmati sate ayam bakar hangat langsung di tempat dengan suasana udara sejuk khas pegunungan Pacet.",
        mapsUrl: "https://maps.app.goo.gl/qQEKK8RTYV8iDsER6",
        mapsEmbedUrl:
          "https://maps.google.com/maps?q=Pacet%2C%20Mojokerto%2C%20Jawa%20Timur&t=&z=16&ie=UTF8&iwloc=&output=embed",
        waText:
          "Halo Mas Yudi, apakah lapak sate di Pacet malam ini buka? Saya berencana mampir.",
        isPrimary: true,
      },
    ],
  } satisfies LocationsSectionData,
  introSection: {
    enabled: true,
    motionBlurEnabled: true,
    soundEnabled: false,
    silhouetteText: "PONOROGO • SATE AYAM • MAS YUDI • BUMBU KACANG SANGRAI",
    headline: "",
    subheadline: "Enak, Empuk & Mengenyangkan",
    voiceText: "Enak, empuk, dan mengenyangkan!",
    logoCaption: "Cita Rasa Warisan Asli Ponorogo",
  } satisfies IntroSectionData,
  articlesSection: {
    badge: "Artikel & Informasi",
    heading: "Kabar Terbaru & Cerita Dapur",
    subheading:
      "Catatan kuliner, info promo musiman, dan cerita di balik proses pembuatan Sate Ayam Ponorogo Mas Yudi.",
  } satisfies ArticlesSectionData,
  footerOrderSection: {
    orderBadge: "Pesan Langsung",
    orderHeading: "Sate hangat, siap dibungkus atau disantap di tempat.",
    orderSubheading:
      "Hubungi WhatsApp kami untuk pesanan bungkus, oleh-oleh besek, atau reservasi rombongan.",
    orderCtaLabel: "Pesan via WhatsApp",
    hoursNote: "Jam dapat berubah pada hari libur atau momen khusus.",
    copyrightTagline: "Dibuat dengan rasa & kehangatan.",
  } satisfies FooterOrderSectionData,
};

export interface CmsExtrasPayload {
  introSection?: Partial<IntroSectionData>;
  articlesSection?: Partial<ArticlesSectionData>;
  footerOrderSection?: Partial<FooterOrderSectionData>;
}

export function extractCmsExtras(rawWhyUs: unknown): CmsExtrasPayload {
  if (!rawWhyUs || typeof rawWhyUs !== "object") return {};
  const extras = (rawWhyUs as Record<string, unknown>)._extras;
  if (!extras || typeof extras !== "object") return {};
  return extras as CmsExtrasPayload;
}

export function stripWhyUsExtras(rawWhyUs: unknown): Record<string, unknown> | undefined {
  if (!rawWhyUs || typeof rawWhyUs !== "object") return undefined;
  const clone = { ...(rawWhyUs as Record<string, unknown>) };
  delete clone._extras;
  return clone;
}

export function mergeWithDefaults(row: Record<string, unknown> | null | undefined) {
  if (!row) return { ...DEFAULT_CMS_DATA };

  const extras = extractCmsExtras(row.whyUsSection);
  const cleanWhyUs = stripWhyUsExtras(row.whyUsSection);

  return {
    id: row.id as number | undefined,
    storeId: (row.storeId as string) || DEFAULT_CMS_DATA.storeId,
    storeName: (row.storeName as string) || DEFAULT_CMS_DATA.storeName,
    logoUrl: (row.logoUrl as string) || DEFAULT_CMS_DATA.logoUrl,
    heroImageUrl: (row.heroImageUrl as string) || DEFAULT_CMS_DATA.heroImageUrl,
    heroTagline: (row.heroTagline as string) || DEFAULT_CMS_DATA.heroTagline,
    heroTitle: (row.heroTitle as string) || DEFAULT_CMS_DATA.heroTitle,
    heroTitleHighlight:
      (row.heroTitleHighlight as string) ?? DEFAULT_CMS_DATA.heroTitleHighlight,
    heroDesc: (row.heroDesc as string) || DEFAULT_CMS_DATA.heroDesc,
    heroPrimaryCtaLabel:
      (row.heroPrimaryCtaLabel as string) || DEFAULT_CMS_DATA.heroPrimaryCtaLabel,
    heroSecondaryCtaLabel:
      (row.heroSecondaryCtaLabel as string) || DEFAULT_CMS_DATA.heroSecondaryCtaLabel,
    heroHighlights:
      Array.isArray(row.heroHighlights) && row.heroHighlights.length > 0
        ? (row.heroHighlights as string[])
        : DEFAULT_CMS_DATA.heroHighlights,
    whatsappNo: (row.whatsappNo as string) || DEFAULT_CMS_DATA.whatsappNo,
    whatsappDisplay:
      (row.whatsappDisplay as string) || DEFAULT_CMS_DATA.whatsappDisplay,
    whatsappDefaultMessage:
      (row.whatsappDefaultMessage as string) || DEFAULT_CMS_DATA.whatsappDefaultMessage,
    whatsappReservationMessage:
      (row.whatsappReservationMessage as string) ||
      DEFAULT_CMS_DATA.whatsappReservationMessage,
    alamatRumah: (row.alamatRumah as string) || DEFAULT_CMS_DATA.alamatRumah,
    alamatLapak: (row.alamatLapak as string) || DEFAULT_CMS_DATA.alamatLapak,
    mapsPacet: (row.mapsPacet as string) || DEFAULT_CMS_DATA.mapsPacet,
    footerDesc: (row.footerDesc as string) || DEFAULT_CMS_DATA.footerDesc,
    footerHoursMorningLabel:
      (row.footerHoursMorningLabel as string) ||
      DEFAULT_CMS_DATA.footerHoursMorningLabel,
    footerHoursMorningTime:
      (row.footerHoursMorningTime as string) || DEFAULT_CMS_DATA.footerHoursMorningTime,
    footerHoursEveningLabel:
      (row.footerHoursEveningLabel as string) ||
      DEFAULT_CMS_DATA.footerHoursEveningLabel,
    footerHoursEveningTime:
      (row.footerHoursEveningTime as string) || DEFAULT_CMS_DATA.footerHoursEveningTime,
    whyUsSection: cleanWhyUs
      ? { ...DEFAULT_CMS_DATA.whyUsSection, ...cleanWhyUs }
      : DEFAULT_CMS_DATA.whyUsSection,
    aboutSection:
      row.aboutSection && typeof row.aboutSection === "object"
        ? { ...DEFAULT_CMS_DATA.aboutSection, ...(row.aboutSection as object) }
        : DEFAULT_CMS_DATA.aboutSection,
    menuShowcaseSection:
      row.menuShowcaseSection && typeof row.menuShowcaseSection === "object"
        ? {
            ...DEFAULT_CMS_DATA.menuShowcaseSection,
            ...(row.menuShowcaseSection as object),
          }
        : DEFAULT_CMS_DATA.menuShowcaseSection,
    locationsSection:
      row.locationsSection && typeof row.locationsSection === "object"
        ? {
            ...DEFAULT_CMS_DATA.locationsSection,
            ...(row.locationsSection as object),
          }
        : DEFAULT_CMS_DATA.locationsSection,
    introSection: {
      ...DEFAULT_CMS_DATA.introSection,
      ...(extras.introSection ?? {}),
    },
    articlesSection: {
      ...DEFAULT_CMS_DATA.articlesSection,
      ...(extras.articlesSection ?? {}),
    },
    footerOrderSection: {
      ...DEFAULT_CMS_DATA.footerOrderSection,
      ...(extras.footerOrderSection ?? {}),
    },
    updatedAt: row.updatedAt as string | undefined,
  };
}
