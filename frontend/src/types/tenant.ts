export type UserRole = "admin" | "kasir";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  kodeAkun?: string | null;
  storeId: string;
  isActive?: boolean;
}

export type PaymentProviderType = "midtrans" | "xendit" | "manual_qris";
export type PaymentEnvironmentType = "sandbox" | "production";

export interface StoreSettingsData {
  storeId: string;
  paymentProvider: PaymentProviderType;
  paymentEnvironment: PaymentEnvironmentType;
  midtransMerchantId: string;
  midtransClientKey: string;
  hasMidtransServerKey: boolean;
  midtransServerKeyMasked: string;
  xenditPublicKey: string;
  hasXenditSecretKey: boolean;
  xenditSecretKeyMasked: string;
  hasXenditCallbackToken: boolean;
  xenditCallbackTokenMasked: string;
  hasWebhookSecret: boolean;
  webhookSecretMasked: string;
  isStoreOpen: boolean;
  enableSelfOrder: boolean;
  gatewayStatus: "configured" | "incomplete" | "manual";
  webhookUrls: {
    midtrans: string;
    xendit: string;
  };
  updatedAt: string | null;
}

export interface PaymentTestResult {
  ok: boolean;
  status: "ready" | "warning" | "incomplete";
  checks: Array<{
    label: string;
    ok: boolean;
    detail: string;
  }>;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  current_page: number;
  last_page: number;
  per_page: number;
}

export interface WhyUsFeatureItem {
  id: string;
  badge: string;
  title: string;
  benefit: string;
  description: string;
}

export interface WhyUsSectionContent {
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

export interface AboutSectionContent {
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

export interface MenuShowcaseSectionContent {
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

export interface LocationItemContent {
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

export interface LocationsSectionContent {
  badge: string;
  heading: string;
  subheading: string;
  reservationBadge?: string;
  reservationTitle: string;
  reservationDesc: string;
  reservationCtaLabel: string;
  locations: LocationItemContent[];
}

export interface IntroSectionContent {
  enabled: boolean;
  motionBlurEnabled: boolean;
  soundEnabled: boolean;
  silhouetteText: string;
  headline: string;
  subheadline: string;
  voiceText: string;
  logoCaption: string;
}

export interface ArticlesSectionContent {
  badge: string;
  heading: string;
  subheading: string;
}

export interface FooterOrderSectionContent {
  orderBadge: string;
  orderHeading: string;
  orderSubheading: string;
  orderCtaLabel: string;
  hoursNote: string;
  copyrightTagline: string;
}

export interface LandingCmsContent {
  id?: number;
  storeId: string;
  storeName: string;
  logoUrl: string;
  heroImageUrl: string;
  heroTagline: string;
  heroTitle: string;
  heroTitleHighlight: string;
  heroDesc: string;
  heroPrimaryCtaLabel: string;
  heroSecondaryCtaLabel: string;
  heroHighlights: string[];
  whatsappNo: string;
  whatsappDisplay: string;
  whatsappDefaultMessage: string;
  whatsappReservationMessage: string;
  alamatRumah: string;
  alamatLapak: string;
  mapsPacet: string;
  footerDesc: string;
  footerHoursMorningLabel: string;
  footerHoursMorningTime: string;
  footerHoursEveningLabel: string;
  footerHoursEveningTime: string;
  whyUsSection: WhyUsSectionContent;
  aboutSection: AboutSectionContent;
  menuShowcaseSection: MenuShowcaseSectionContent;
  locationsSection: LocationsSectionContent;
  introSection?: IntroSectionContent;
  articlesSection?: ArticlesSectionContent;
  footerOrderSection?: FooterOrderSectionContent;
  updatedAt?: string;
}

export interface WebsiteArticle {
  id: number;
  storeId: string;
  slug: string;
  judul: string;
  kategori: string;
  ringkasan: string;
  konten: string;
  gambarUrl: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
