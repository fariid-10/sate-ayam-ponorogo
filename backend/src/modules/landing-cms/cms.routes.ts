import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../../config/database";
import { authMiddleware } from "../../middlewares/authMiddleware";
import { roleMiddleware } from "../../middlewares/roleMiddleware";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  DEFAULT_CMS_DATA,
  extractCmsExtras,
  mergeWithDefaults,
  stripWhyUsExtras,
} from "./cms.defaults";

const router = Router();
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB max decoded size

function hasValidImageMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === "png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === "jpg" || ext === "jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === "gif") {
    const header = buf.subarray(0, 6).toString("ascii");
    return header === "GIF87a" || header === "GIF89a";
  }
  if (ext === "webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

const imagePathSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .refine(
    (val) => !val || val === "" || val.startsWith("/") || /^https?:\/\//i.test(val),
    "Path atau URL gambar tidak valid."
  );

function normalizeWhatsApp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

function slugifyTitle(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const whyUsFeatureSchema = z.object({
  id: z.string().min(1),
  badge: z.string().min(1).max(60),
  title: z.string().min(1).max(100),
  benefit: z.string().min(1).max(100),
  description: z.string().min(1).max(600),
});

const aboutStoryStepSchema = z.object({
  step: z.string().min(1).max(10),
  title: z.string().min(1).max(100),
  desc: z.string().min(1).max(400),
});

const menuShowcaseCardSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(120),
  badge: z.string().min(1).max(60),
  category: z.enum(["favorite", "regular"]),
  portionText: z.string().min(1).max(80),
  tagline: z.string().min(1).max(160),
  description: z.string().min(1).max(600),
  basePriceNote: z.string().min(1).max(300),
  waText: z.string().min(1).max(500),
  imageUrl: imagePathSchema,
});

const cateringPackageSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(120),
  tag: z.string().min(1).max(60),
  description: z.string().min(1).max(600),
  waText: z.string().min(1).max(500),
  imageUrl: imagePathSchema,
});

const locationItemSchema = z.object({
  id: z.string().min(1),
  badge: z.string().min(1).max(80),
  time: z.string().min(1).max(80),
  title: z.string().min(1).max(120),
  subtitle: z.string().min(1).max(160),
  address: z.string().min(3).max(400),
  note: z.string().max(600).default(""),
  mapsUrl: z.string().url("Link tujuan Google Maps harus berupa URL yang valid (https://...)."),
  mapsEmbedUrl: z.string().url("URL Embed Maps harus berupa URL yang valid."),
  waText: z.string().min(1).max(500),
  isPrimary: z.boolean().default(false),
});

const updateCmsSchema = z.object({
  storeName: z.string().min(1).max(160).optional(),
  logoUrl: imagePathSchema,
  heroImageUrl: imagePathSchema,
  heroTagline: z.string().min(1).max(120),
  heroTitle: z.string().min(1).max(160),
  heroTitleHighlight: z.string().max(80).optional(),
  heroDesc: z.string().min(1).max(800),
  heroPrimaryCtaLabel: z.string().min(1).max(80).optional(),
  heroSecondaryCtaLabel: z.string().min(1).max(80).optional(),
  heroHighlights: z.array(z.string().min(1).max(80)).max(6).optional(),
  whatsappNo: z.string().min(8).max(25),
  whatsappDisplay: z.string().min(6).max(35).optional(),
  whatsappDefaultMessage: z.string().min(1).max(500).optional(),
  whatsappReservationMessage: z.string().min(1).max(500).optional(),
  alamatRumah: z.string().min(3).max(400).optional(),
  alamatLapak: z.string().min(3).max(400).optional(),
  mapsPacet: z.string().url("Tautan Google Maps harus berupa URL valid.").optional(),
  footerDesc: z.string().min(1).max(500).optional(),
  footerHoursMorningLabel: z.string().min(1).max(50).optional(),
  footerHoursMorningTime: z.string().min(1).max(50).optional(),
  footerHoursEveningLabel: z.string().min(1).max(50).optional(),
  footerHoursEveningTime: z.string().min(1).max(50).optional(),
  whyUsSection: z
    .object({
      badge: z.string().min(1).max(80),
      heading: z.string().min(1).max(160),
      subheading: z.string().min(1).max(400),
      footerLabel: z.string().min(1).max(80),
      sideNote: z.string().max(120).optional(),
      features: z.array(whyUsFeatureSchema).min(1).max(6),
    })
    .optional(),
  aboutSection: z
    .object({
      badge: z.string().min(1).max(80),
      heading: z.string().min(1).max(160),
      subheading: z.string().min(1).max(400),
      imageUrl: imagePathSchema,
      watermarkText: z.string().max(40).optional(),
      philosophyLabel: z.string().min(1).max(100),
      philosophyTitle: z.string().min(1).max(180),
      philosophyParagraph1: z.string().min(1).max(800),
      philosophyParagraph2: z.string().min(1).max(800),
      highlights: z.array(z.string().min(1).max(80)).min(1).max(6),
      quoteCategoryLabel: z.string().max(80).optional(),
      quoteText: z.string().min(1).max(600),
      quoteAuthor: z.string().min(1).max(80),
      quoteRole: z.string().min(1).max(80),
      quoteBadge: z.string().min(1).max(80),
      steps: z.array(aboutStoryStepSchema).min(1).max(8),
    })
    .optional(),
  menuShowcaseSection: z
    .object({
      badge: z.string().min(1).max(80),
      heading: z.string().min(1).max(160),
      subheading: z.string().min(1).max(400),
      featuredBadge: z.string().min(1).max(80),
      featuredImageBadge: z.string().min(1).max(80),
      featuredImageUrl: imagePathSchema,
      featuredTitle: z.string().min(1).max(180),
      featuredDescription: z.string().min(1).max(600),
      featuredTags: z.array(z.string().min(1).max(80)).max(6),
      cateringBadge: z.string().min(1).max(80),
      cateringHeading: z.string().min(1).max(160),
      cateringSubheading: z.string().min(1).max(400),
      menus: z.array(menuShowcaseCardSchema).min(1).max(12),
      cateringPackages: z.array(cateringPackageSchema).min(1).max(6),
    })
    .optional(),
  locationsSection: z
    .object({
      badge: z.string().min(1).max(80),
      heading: z.string().min(1).max(160),
      subheading: z.string().min(1).max(400),
      reservationBadge: z.string().max(80).optional(),
      reservationTitle: z.string().min(1).max(200),
      reservationDesc: z.string().min(1).max(400),
      reservationCtaLabel: z.string().min(1).max(100),
      locations: z.array(locationItemSchema).min(1).max(6),
    })
    .optional(),
  introSection: z
    .object({
      enabled: z.boolean().default(true),
      motionBlurEnabled: z.boolean().default(true),
      soundEnabled: z.boolean().default(true),
      silhouetteText: z.string().min(1).max(180),
      headline: z.string().max(160).default(""),
      subheadline: z.string().max(120).default("Enak, Empuk & Mengenyangkan"),
      voiceText: z.string().max(240).default("Enak, empuk, dan mengenyangkan!"),
      logoCaption: z.string().max(120).default("Cita Rasa Warisan Asli Ponorogo"),
    })
    .optional(),
  articlesSection: z
    .object({
      badge: z.string().min(1).max(80),
      heading: z.string().min(1).max(160),
      subheading: z.string().min(1).max(400),
    })
    .optional(),
  footerOrderSection: z
    .object({
      orderBadge: z.string().min(1).max(80),
      orderHeading: z.string().min(1).max(200),
      orderSubheading: z.string().min(1).max(400),
      orderCtaLabel: z.string().min(1).max(100),
      hoursNote: z.string().min(1).max(200),
      copyrightTagline: z.string().min(1).max(120),
    })
    .optional(),
});

const articleSchema = z.object({
  judul: z.string().min(3, "Judul artikel minimal 3 karakter.").max(180),
  slug: z.string().max(180).optional(),
  kategori: z.string().min(1).max(60).default("Cerita & Berita"),
  ringkasan: z.string().min(10, "Ringkasan minimal 10 karakter.").max(500),
  konten: z.string().min(20, "Isi artikel minimal 20 karakter."),
  gambarUrl: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) => !val || val === "" || val.startsWith("/") || /^https?:\/\//i.test(val),
      "URL gambar harus diawali / atau http(s)://"
    ),
  isPublished: z.boolean().default(true),
});

// Public GET for Customer Landing Page
router.get(
  "/",
  asyncHandler(async (req, res) => {
    let row = await prisma.landingContent.findUnique({
      where: { storeId: req.storeId },
    });

    if (!row) {
      row = await prisma.landingContent.create({
        data: {
          storeId: req.storeId,
          storeName: DEFAULT_CMS_DATA.storeName,
          logoUrl: DEFAULT_CMS_DATA.logoUrl,
          heroImageUrl: DEFAULT_CMS_DATA.heroImageUrl,
          heroTagline: DEFAULT_CMS_DATA.heroTagline,
          heroTitle: DEFAULT_CMS_DATA.heroTitle,
          heroTitleHighlight: DEFAULT_CMS_DATA.heroTitleHighlight,
          heroDesc: DEFAULT_CMS_DATA.heroDesc,
          heroPrimaryCtaLabel: DEFAULT_CMS_DATA.heroPrimaryCtaLabel,
          heroSecondaryCtaLabel: DEFAULT_CMS_DATA.heroSecondaryCtaLabel,
          heroHighlights: DEFAULT_CMS_DATA.heroHighlights as Prisma.InputJsonValue,
          whatsappNo: DEFAULT_CMS_DATA.whatsappNo,
          whatsappDisplay: DEFAULT_CMS_DATA.whatsappDisplay,
          whatsappDefaultMessage: DEFAULT_CMS_DATA.whatsappDefaultMessage,
          whatsappReservationMessage: DEFAULT_CMS_DATA.whatsappReservationMessage,
          alamatRumah: DEFAULT_CMS_DATA.alamatRumah,
          alamatLapak: DEFAULT_CMS_DATA.alamatLapak,
          mapsPacet: DEFAULT_CMS_DATA.mapsPacet,
          footerDesc: DEFAULT_CMS_DATA.footerDesc,
          footerHoursMorningLabel: DEFAULT_CMS_DATA.footerHoursMorningLabel,
          footerHoursMorningTime: DEFAULT_CMS_DATA.footerHoursMorningTime,
          footerHoursEveningLabel: DEFAULT_CMS_DATA.footerHoursEveningLabel,
          footerHoursEveningTime: DEFAULT_CMS_DATA.footerHoursEveningTime,
          whyUsSection: {
            ...DEFAULT_CMS_DATA.whyUsSection,
            _extras: {
              introSection: DEFAULT_CMS_DATA.introSection,
              articlesSection: DEFAULT_CMS_DATA.articlesSection,
              footerOrderSection: DEFAULT_CMS_DATA.footerOrderSection,
            },
          } as unknown as Prisma.InputJsonValue,
          aboutSection: DEFAULT_CMS_DATA.aboutSection as unknown as Prisma.InputJsonValue,
          menuShowcaseSection: DEFAULT_CMS_DATA.menuShowcaseSection as unknown as Prisma.InputJsonValue,
          locationsSection: DEFAULT_CMS_DATA.locationsSection as unknown as Prisma.InputJsonValue,
        },
      });
    }

    const articles = await prisma.websiteArticle.findMany({
      where: { storeId: req.storeId, isPublished: true },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    });

    res.json({
      content: mergeWithDefaults(row as unknown as Record<string, unknown>),
      articles,
    });
  })
);

// Protected PUT for Admin CMS Editor
router.put(
  "/",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const parsed = updateCmsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Validasi konten website gagal. Periksa kembali isian Anda.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const data = parsed.data;
    const normalizedWa = normalizeWhatsApp(data.whatsappNo);
    if (normalizedWa.length < 9) {
      res.status(422).json({
        message: "Nomor WhatsApp tidak valid (minimal 9 digit angka).",
        errors: { whatsappNo: ["Nomor WhatsApp tidak valid."] },
      });
      return;
    }

    const locs = data.locationsSection?.locations;
    const primaryLoc = locs?.find((l) => l.isPrimary) ?? locs?.[1] ?? locs?.[0];
    const secondaryLoc = locs?.find((l) => !l.isPrimary) ?? locs?.[0];

    const alamatLapak = data.alamatLapak || primaryLoc?.address || DEFAULT_CMS_DATA.alamatLapak;
    const alamatRumah = data.alamatRumah || secondaryLoc?.address || DEFAULT_CMS_DATA.alamatRumah;
    const mapsPacet = data.mapsPacet || primaryLoc?.mapsUrl || DEFAULT_CMS_DATA.mapsPacet;

    const existing = await prisma.landingContent.findUnique({
      where: { storeId: req.storeId },
    });

    const existingExtras = extractCmsExtras(existing?.whyUsSection);
    const existingCleanWhyUs = stripWhyUsExtras(existing?.whyUsSection);
    const incomingCleanWhyUs = stripWhyUsExtras(data.whyUsSection);

    const mergedExtras = {
      introSection: {
        ...DEFAULT_CMS_DATA.introSection,
        ...(existingExtras.introSection ?? {}),
        ...(data.introSection ?? {}),
      },
      articlesSection: {
        ...DEFAULT_CMS_DATA.articlesSection,
        ...(existingExtras.articlesSection ?? {}),
        ...(data.articlesSection ?? {}),
      },
      footerOrderSection: {
        ...DEFAULT_CMS_DATA.footerOrderSection,
        ...(existingExtras.footerOrderSection ?? {}),
        ...(data.footerOrderSection ?? {}),
      },
    };

    const whyUsPayload = {
      ...(existingCleanWhyUs ?? DEFAULT_CMS_DATA.whyUsSection),
      ...(incomingCleanWhyUs ?? {}),
      _extras: mergedExtras,
    };

    const payload = {
      storeName: data.storeName ?? existing?.storeName ?? DEFAULT_CMS_DATA.storeName,
      logoUrl:
        data.logoUrl && data.logoUrl.trim() !== ""
          ? data.logoUrl.trim()
          : data.logoUrl === ""
            ? DEFAULT_CMS_DATA.logoUrl
            : existing?.logoUrl ?? DEFAULT_CMS_DATA.logoUrl,
      heroImageUrl:
        data.heroImageUrl && data.heroImageUrl.trim() !== ""
          ? data.heroImageUrl.trim()
          : data.heroImageUrl === ""
            ? DEFAULT_CMS_DATA.heroImageUrl
            : existing?.heroImageUrl ?? DEFAULT_CMS_DATA.heroImageUrl,
      heroTagline: data.heroTagline,
      heroTitle: data.heroTitle,
      heroTitleHighlight:
        data.heroTitleHighlight ?? existing?.heroTitleHighlight ?? DEFAULT_CMS_DATA.heroTitleHighlight,
      heroDesc: data.heroDesc,
      heroPrimaryCtaLabel:
        data.heroPrimaryCtaLabel ??
        existing?.heroPrimaryCtaLabel ??
        DEFAULT_CMS_DATA.heroPrimaryCtaLabel,
      heroSecondaryCtaLabel:
        data.heroSecondaryCtaLabel ??
        existing?.heroSecondaryCtaLabel ??
        DEFAULT_CMS_DATA.heroSecondaryCtaLabel,
      heroHighlights: (data.heroHighlights ??
        existing?.heroHighlights ??
        DEFAULT_CMS_DATA.heroHighlights) as Prisma.InputJsonValue,
      whatsappNo: normalizedWa,
      whatsappDisplay:
        data.whatsappDisplay ?? existing?.whatsappDisplay ?? `+${normalizedWa}`,
      whatsappDefaultMessage:
        data.whatsappDefaultMessage ??
        existing?.whatsappDefaultMessage ??
        DEFAULT_CMS_DATA.whatsappDefaultMessage,
      whatsappReservationMessage:
        data.whatsappReservationMessage ??
        existing?.whatsappReservationMessage ??
        DEFAULT_CMS_DATA.whatsappReservationMessage,
      alamatRumah,
      alamatLapak,
      mapsPacet,
      footerDesc: data.footerDesc ?? existing?.footerDesc ?? DEFAULT_CMS_DATA.footerDesc,
      footerHoursMorningLabel:
        data.footerHoursMorningLabel ??
        existing?.footerHoursMorningLabel ??
        DEFAULT_CMS_DATA.footerHoursMorningLabel,
      footerHoursMorningTime:
        data.footerHoursMorningTime ??
        existing?.footerHoursMorningTime ??
        DEFAULT_CMS_DATA.footerHoursMorningTime,
      footerHoursEveningLabel:
        data.footerHoursEveningLabel ??
        existing?.footerHoursEveningLabel ??
        DEFAULT_CMS_DATA.footerHoursEveningLabel,
      footerHoursEveningTime:
        data.footerHoursEveningTime ??
        existing?.footerHoursEveningTime ??
        DEFAULT_CMS_DATA.footerHoursEveningTime,
      whyUsSection: whyUsPayload as unknown as Prisma.InputJsonValue,
      aboutSection: (data.aboutSection ??
        existing?.aboutSection ??
        DEFAULT_CMS_DATA.aboutSection) as unknown as Prisma.InputJsonValue,
      menuShowcaseSection: (data.menuShowcaseSection ??
        existing?.menuShowcaseSection ??
        DEFAULT_CMS_DATA.menuShowcaseSection) as unknown as Prisma.InputJsonValue,
      locationsSection: (data.locationsSection ??
        existing?.locationsSection ??
        DEFAULT_CMS_DATA.locationsSection) as unknown as Prisma.InputJsonValue,
    };

    const updated = await prisma.landingContent.upsert({
      where: { storeId: req.storeId },
      update: payload,
      create: {
        storeId: req.storeId,
        ...payload,
      },
    });

    res.json({
      message: "Pengaturan konten website berhasil disimpan dan langsung diterapkan.",
      content: mergeWithDefaults(updated as unknown as Record<string, unknown>),
    });
  })
);

// Public Articles List
router.get(
  "/articles/public",
  asyncHandler(async (req, res) => {
    const articles = await prisma.websiteArticle.findMany({
      where: { storeId: req.storeId, isPublished: true },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    });
    res.json({ articles });
  })
);

// Public Single Article by Slug
router.get(
  "/articles/public/:slug",
  asyncHandler(async (req, res) => {
    const slug = String(req.params.slug);
    const article = await prisma.websiteArticle.findFirst({
      where: {
        storeId: req.storeId,
        slug,
        isPublished: true,
      },
    });
    if (!article) {
      res.status(404).json({ message: "Artikel tidak ditemukan." });
      return;
    }
    res.json({ article });
  })
);

// Admin List All Articles (Published & Draft)
router.get(
  "/articles",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const articles = await prisma.websiteArticle.findMany({
      where: { storeId: req.storeId },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    });
    res.json({ articles });
  })
);

// Admin Create Article
router.post(
  "/articles",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const parsed = articleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Validasi artikel gagal.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { judul, slug, kategori, ringkasan, konten, gambarUrl, isPublished } = parsed.data;
    const baseSlug = slugifyTitle(slug && slug.trim() !== "" ? slug : judul) || `artikel-${Date.now()}`;

    let finalSlug = baseSlug;
    let counter = 1;
    while (await prisma.websiteArticle.findUnique({ where: { slug: finalSlug } })) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const article = await prisma.websiteArticle.create({
      data: {
        storeId: req.storeId,
        slug: finalSlug,
        judul: judul.trim(),
        kategori: kategori.trim(),
        ringkasan: ringkasan.trim(),
        konten: konten.trim(),
        gambarUrl: gambarUrl && gambarUrl.trim() !== "" ? gambarUrl.trim() : null,
        isPublished,
        publishedAt: isPublished ? new Date() : null,
      },
    });

    res.status(201).json({
      message: "Artikel website berhasil ditambahkan.",
      article,
    });
  })
);

// Admin Update Article
router.put(
  "/articles/:id",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await prisma.websiteArticle.findFirst({
      where: { id, storeId: req.storeId },
    });
    if (!existing) {
      res.status(404).json({ message: "Artikel tidak ditemukan." });
      return;
    }

    const parsed = articleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Validasi artikel gagal.",
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { judul, slug, kategori, ringkasan, konten, gambarUrl, isPublished } = parsed.data;
    const requestedSlug =
      slug && slug.trim() !== "" ? slugifyTitle(slug) : existing.slug;
    let finalSlug = requestedSlug || existing.slug;

    if (finalSlug !== existing.slug) {
      const collision = await prisma.websiteArticle.findFirst({
        where: { slug: finalSlug, id: { not: id } },
      });
      if (collision) {
        finalSlug = `${finalSlug}-${id}`;
      }
    }

    const article = await prisma.websiteArticle.update({
      where: { id },
      data: {
        slug: finalSlug,
        judul: judul.trim(),
        kategori: kategori.trim(),
        ringkasan: ringkasan.trim(),
        konten: konten.trim(),
        gambarUrl: gambarUrl && gambarUrl.trim() !== "" ? gambarUrl.trim() : null,
        isPublished,
        publishedAt: isPublished ? existing.publishedAt ?? new Date() : null,
      },
    });

    res.json({
      message: "Artikel website berhasil diperbarui.",
      article,
    });
  })
);

// Admin Delete Article
router.delete(
  "/articles/:id",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await prisma.websiteArticle.findFirst({
      where: { id, storeId: req.storeId },
    });
    if (!existing) {
      res.status(404).json({ message: "Artikel tidak ditemukan." });
      return;
    }

    await prisma.websiteArticle.delete({ where: { id } });
    res.json({ message: "Artikel website berhasil dihapus." });
  })
);

// Admin Direct Image Upload (PC / Mobile file upload)
const uploadImageSchema = z.object({
  filename: z.string().min(1).max(200).optional(),
  dataUrl: z.string().min(30),
});

router.post(
  "/upload-image",
  authMiddleware,
  roleMiddleware(["admin"]),
  asyncHandler(async (req, res) => {
    const parsed = uploadImageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(422).json({
        message: "Data gambar tidak valid.",
      });
      return;
    }

    const match = parsed.data.dataUrl.match(
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\s]+)$/i
    );
    if (!match) {
      res.status(422).json({
        message: "Format gambar harus JPG, PNG, WebP, atau GIF.",
      });
      return;
    }

    const rawExt = match[1].toLowerCase();
    const ext = rawExt === "jpeg" ? "jpg" : rawExt;
    const base64Body = match[2].replace(/\s+/g, "");
    const buffer = Buffer.from(base64Body, "base64");

    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(422).json({
        message: "Ukuran gambar maksimal 5 MB setelah diproses.",
      });
      return;
    }

    if (!hasValidImageMagicBytes(buffer, ext)) {
      res.status(422).json({
        message: "Isi file tidak sesuai dengan format gambar yang diizinkan.",
      });
      return;
    }

    const uploadsDir = path.resolve(process.cwd(), "uploads");
    fs.mkdirSync(uploadsDir, { recursive: true });

    const safeStore = (req.storeId || "store").replace(/[^a-z0-9-]/gi, "");
    const safeFilename = `${safeStore}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
    const fullPath = path.join(uploadsDir, safeFilename);

    await fs.promises.writeFile(fullPath, buffer);

    res.status(201).json({
      message: "Gambar berhasil diunggah.",
      url: `/uploads/${safeFilename}`,
    });
  })
);

export default router;
