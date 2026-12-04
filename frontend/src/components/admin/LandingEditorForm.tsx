"use client";

import { useState } from "react";
import { cmsService } from "@/services/cmsService";
import {
  DEFAULT_CMS_DATA,
  buildGoogleMapsEmbedUrl,
  buildWhatsAppUrl,
  normalizeWhatsAppDigits,
} from "@/lib/cmsDefaults";
import { ApiError } from "@/services/apiClient";
import type {
  ArticlesSectionContent,
  CateringPackageItem,
  FooterOrderSectionContent,
  IntroSectionContent,
  LandingCmsContent,
  LocationItemContent,
  MenuShowcaseCardItem,
  WebsiteArticle,
  WhyUsFeatureItem,
} from "@/types/tenant";
import WebsiteArticlesManager from "@/components/admin/WebsiteArticlesManager";
import ImageUploadField from "@/components/admin/ImageUploadField";

interface LandingEditorFormProps {
  initialContent: LandingCmsContent;
  articles: WebsiteArticle[];
  onRefreshArticles: () => Promise<void>;
  onSaved: (message: string) => void;
  onError: (message: string, list?: string[]) => void;
}

type CmsTabKey =
  | "utama"
  | "intro"
  | "lokasi"
  | "artikel"
  | "tentang"
  | "menu";

type EditableLandingForm = Omit<
  LandingCmsContent,
  "id" | "storeId" | "updatedAt" | "introSection" | "articlesSection" | "footerOrderSection"
> & {
  introSection: IntroSectionContent;
  articlesSection: ArticlesSectionContent;
  footerOrderSection: FooterOrderSectionContent;
};

function toEditableFormState(source: LandingCmsContent): EditableLandingForm {
  return {
    storeName: source.storeName,
    logoUrl: source.logoUrl || "/logo.png",
    heroImageUrl: source.heroImageUrl || "/main-bg.jpg",
    heroTagline: source.heroTagline,
    heroTitle: source.heroTitle,
    heroTitleHighlight: source.heroTitleHighlight,
    heroDesc: source.heroDesc,
    heroPrimaryCtaLabel: source.heroPrimaryCtaLabel,
    heroSecondaryCtaLabel: source.heroSecondaryCtaLabel,
    heroHighlights:
      source.heroHighlights?.length > 0
        ? source.heroHighlights
        : DEFAULT_CMS_DATA.heroHighlights,
    whatsappNo: source.whatsappNo,
    whatsappDisplay: source.whatsappDisplay,
    whatsappDefaultMessage: source.whatsappDefaultMessage,
    whatsappReservationMessage: source.whatsappReservationMessage,
    alamatRumah: source.alamatRumah,
    alamatLapak: source.alamatLapak,
    mapsPacet: source.mapsPacet,
    footerDesc: source.footerDesc,
    footerHoursMorningLabel: source.footerHoursMorningLabel,
    footerHoursMorningTime: source.footerHoursMorningTime,
    footerHoursEveningLabel: source.footerHoursEveningLabel,
    footerHoursEveningTime: source.footerHoursEveningTime,
    whyUsSection: {
      ...DEFAULT_CMS_DATA.whyUsSection,
      ...source.whyUsSection,
      sideNote:
        source.whyUsSection?.sideNote ?? DEFAULT_CMS_DATA.whyUsSection.sideNote,
    },
    aboutSection: {
      ...DEFAULT_CMS_DATA.aboutSection,
      ...source.aboutSection,
      imageUrl: source.aboutSection?.imageUrl || "",
      watermarkText:
        source.aboutSection?.watermarkText ??
        DEFAULT_CMS_DATA.aboutSection.watermarkText,
      quoteCategoryLabel:
        source.aboutSection?.quoteCategoryLabel ??
        DEFAULT_CMS_DATA.aboutSection.quoteCategoryLabel,
      highlights:
        source.aboutSection?.highlights?.length > 0
          ? source.aboutSection.highlights
          : DEFAULT_CMS_DATA.aboutSection.highlights,
    },
    menuShowcaseSection: {
      ...DEFAULT_CMS_DATA.menuShowcaseSection,
      ...source.menuShowcaseSection,
      featuredImageUrl: source.menuShowcaseSection?.featuredImageUrl || "/ko.jpg",
      featuredTags: Array.isArray(source.menuShowcaseSection?.featuredTags)
        ? source.menuShowcaseSection.featuredTags
        : DEFAULT_CMS_DATA.menuShowcaseSection.featuredTags,
    },
    locationsSection: {
      ...DEFAULT_CMS_DATA.locationsSection,
      ...source.locationsSection,
      reservationBadge:
        source.locationsSection?.reservationBadge ??
        DEFAULT_CMS_DATA.locationsSection.reservationBadge,
    },
    introSection: {
      ...DEFAULT_CMS_DATA.introSection,
      ...(source.introSection ?? {}),
      soundEnabled: false,
    },
    articlesSection: {
      ...DEFAULT_CMS_DATA.articlesSection,
      ...(source.articlesSection ?? {}),
    },
    footerOrderSection: {
      ...DEFAULT_CMS_DATA.footerOrderSection,
      ...(source.footerOrderSection ?? {}),
    },
  };
}

export default function LandingEditorForm({
  initialContent,
  articles,
  onRefreshArticles,
  onSaved,
  onError,
}: LandingEditorFormProps) {
  const [activeTab, setActiveTab] = useState<CmsTabKey>("utama");
  const [form, setForm] = useState<EditableLandingForm>(() =>
    toEditableFormState(initialContent)
  );
  const [saving, setSaving] = useState(false);

  const persistCmsForm = async (customSuccessMsg?: string) => {
    if (saving) return;
    setSaving(true);
    try {
      const normalizedWa = normalizeWhatsAppDigits(form.whatsappNo);
      const locs = form.locationsSection.locations;
      const primaryLoc = locs.find((l) => l.isPrimary) ?? locs[1] ?? locs[0];
      const secondaryLoc = locs.find((l) => !l.isPrimary) ?? locs[0];

      const res = await cmsService.updateLandingContent({
        ...form,
        introSection: {
          ...form.introSection,
          soundEnabled: false,
        },
        whatsappNo: normalizedWa,
        alamatLapak: primaryLoc?.address || form.alamatLapak,
        alamatRumah: secondaryLoc?.address || form.alamatRumah,
        mapsPacet: primaryLoc?.mapsUrl || form.mapsPacet,
      });
      if (res.content) {
        setForm(toEditableFormState(res.content));
      }
      onSaved(
        customSuccessMsg || res.message || "Pengaturan website berhasil disimpan."
      );
    } catch (err) {
      if (err instanceof ApiError) {
        onError(err.message, err.allMessages());
      } else {
        onError("Gagal memperbarui konten website.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistCmsForm();
  };

  const updateLocation = (idx: number, patch: Partial<LocationItemContent>) => {
    const next = form.locationsSection.locations.map((loc, i) =>
      i === idx ? { ...loc, ...patch } : loc
    );
    setForm({
      ...form,
      locationsSection: { ...form.locationsSection, locations: next },
    });
  };

  const addLocation = () => {
    const newLoc: LocationItemContent = {
      id: `cabang-${Date.now()}`,
      badge: "Sesi Buka",
      time: "10.00 - 21.00 WIB",
      title: "Cabang Baru",
      subtitle: "Dine-in & Takeaway",
      address: "Mojokerto, Jawa Timur",
      note: "",
      mapsUrl: "https://maps.google.com/?q=Mojokerto+Jawa+Timur",
      mapsEmbedUrl: buildGoogleMapsEmbedUrl("Mojokerto, Jawa Timur"),
      waText: "Halo Mas Yudi, saya mau menanyakan informasi cabang ini.",
      isPrimary: false,
    };
    setForm({
      ...form,
      locationsSection: {
        ...form.locationsSection,
        locations: [...form.locationsSection.locations, newLoc],
      },
    });
  };

  const removeLocation = (idx: number) => {
    if (form.locationsSection.locations.length <= 1) return;
    setForm({
      ...form,
      locationsSection: {
        ...form.locationsSection,
        locations: form.locationsSection.locations.filter((_, i) => i !== idx),
      },
    });
  };

  const updateMenu = (idx: number, patch: Partial<MenuShowcaseCardItem>) => {
    const next = form.menuShowcaseSection.menus.map((m, i) =>
      i === idx ? { ...m, ...patch } : m
    );
    setForm({
      ...form,
      menuShowcaseSection: { ...form.menuShowcaseSection, menus: next },
    });
  };

  const addMenu = () => {
    const nextItem: MenuShowcaseCardItem = {
      id: `menu-${Date.now()}`,
      title: "Menu Baru",
      badge: "Pilihan Baru",
      category: "regular",
      portionText: "10 Tusuk / Porsi",
      tagline: "Rasa Khas Ponorogo",
      description: "Deskripsi singkat menu...",
      basePriceNote: "Lengkap bumbu kacang & irisan bawang merah",
      waText: "Halo Mas Yudi, saya mau pesan Menu Baru ini.",
      imageUrl: "",
    };
    setForm({
      ...form,
      menuShowcaseSection: {
        ...form.menuShowcaseSection,
        menus: [...form.menuShowcaseSection.menus, nextItem],
      },
    });
  };

  const removeMenu = (idx: number) => {
    if (form.menuShowcaseSection.menus.length <= 1) return;
    setForm({
      ...form,
      menuShowcaseSection: {
        ...form.menuShowcaseSection,
        menus: form.menuShowcaseSection.menus.filter((_, i) => i !== idx),
      },
    });
  };

  const addWhyUsFeature = () => {
    if (form.whyUsSection.features.length >= 6) return;
    const nextItem: WhyUsFeatureItem = {
      id: `keunggulan-${Date.now()}`,
      badge: "Mutu Terjaga",
      title: "Keunggulan Baru",
      benefit: "Cita Rasa Konsisten",
      description: "Penjelasan singkat mengenai keunggulan kualitas bahan atau pengolahan.",
    };
    setForm({
      ...form,
      whyUsSection: {
        ...form.whyUsSection,
        features: [...form.whyUsSection.features, nextItem],
      },
    });
  };

  const removeWhyUsFeature = (idx: number) => {
    if (form.whyUsSection.features.length <= 1) return;
    setForm({
      ...form,
      whyUsSection: {
        ...form.whyUsSection,
        features: form.whyUsSection.features.filter((_, i) => i !== idx),
      },
    });
  };

  const addCateringPackage = () => {
    if (form.menuShowcaseSection.cateringPackages.length >= 6) return;
    const nextPkg: CateringPackageItem = {
      id: `paket-${Date.now()}`,
      title: "Paket Acara Baru",
      tag: "Pesanan Khusus",
      description: "Deskripsi ringkas isi paket, kemasan, dan keunggulan untuk acara.",
      waText: "Halo Mas Yudi, saya mau menanyakan detail Paket Acara Baru.",
      imageUrl: "",
    };
    setForm({
      ...form,
      menuShowcaseSection: {
        ...form.menuShowcaseSection,
        cateringPackages: [...form.menuShowcaseSection.cateringPackages, nextPkg],
      },
    });
  };

  const removeCateringPackage = (idx: number) => {
    if (form.menuShowcaseSection.cateringPackages.length <= 1) return;
    setForm({
      ...form,
      menuShowcaseSection: {
        ...form.menuShowcaseSection,
        cateringPackages: form.menuShowcaseSection.cateringPackages.filter((_, i) => i !== idx),
      },
    });
  };

  const previewWaUrl = buildWhatsAppUrl(
    form.whatsappNo,
    form.whatsappDefaultMessage
  );

  const tabs: Array<{ key: CmsTabKey; label: string }> = [
    { key: "utama", label: "Utama & WhatsApp" },
    { key: "intro", label: "Intro & Animasi" },
    { key: "lokasi", label: "Lokasi, Peta & Footer" },
    { key: "artikel", label: `Artikel Website (${articles.length})` },
    { key: "tentang", label: "Tentang & Keunggulan" },
    { key: "menu", label: "Menu & Paket Website" },
  ];

  return (
    <div className="space-y-6">
      {/* Segmented Control Tabs */}
      <div className="bg-white border border-neutral-200 rounded-xl p-1.5 flex flex-wrap gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-neutral-900 text-white"
                : "text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Artikel Website (Header Editor + Articles CRUD) */}
      {activeTab === "artikel" ? (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await persistCmsForm("Judul & deskripsi bagian artikel berhasil disimpan.");
            }}
            className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-neutral-950">
                  Judul &amp; Deskripsi Bagian Artikel di Beranda
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Mengatur teks judul dan deskripsi seksi &ldquo;04 Artikel &amp; Informasi&rdquo; yang tampil di halaman depan.
                </p>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-xs font-medium transition-colors"
              >
                {saving ? "Menyimpan..." : "Simpan Header Artikel"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-neutral-100">
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Badge Seksi Artikel
                </label>
                <input
                  type="text"
                  required
                  value={form.articlesSection.badge}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      articlesSection: {
                        ...form.articlesSection,
                        badge: e.target.value,
                      },
                    })
                  }
                  className="block w-full rounded-lg border-neutral-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Judul Seksi Artikel
                </label>
                <input
                  type="text"
                  required
                  value={form.articlesSection.heading}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      articlesSection: {
                        ...form.articlesSection,
                        heading: e.target.value,
                      },
                    })
                  }
                  className="block w-full rounded-lg border-neutral-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Subjudul Seksi Artikel
                </label>
                <input
                  type="text"
                  required
                  value={form.articlesSection.subheading}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      articlesSection: {
                        ...form.articlesSection,
                        subheading: e.target.value,
                      },
                    })
                  }
                  className="block w-full rounded-lg border-neutral-300 text-xs"
                />
              </div>
            </div>
          </form>

          <WebsiteArticlesManager articles={articles} onRefresh={onRefreshArticles} />
        </div>
      ) : (
        <form onSubmit={handleSaveCms} className="space-y-6">
          {/* TAB 1: UTAMA & WHATSAPP */}
          {activeTab === "utama" && (
            <div className="space-y-6">
              {/* Visual Images Row */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-950">
                    Foto Utama &amp; Logo Usaha
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Unggah foto langsung dari komputer atau HP untuk mengganti gambar latar depan dan logo website.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                  <ImageUploadField
                    label="Foto Latar Belakang Beranda (Hero)"
                    helperText="Menjadi latar belakang layar paling atas ketika website pertama dibuka. Otomatis di-crop 16:9 agar pas memenuhi layar."
                    value={form.heroImageUrl === "/main-bg.jpg" ? "" : form.heroImageUrl}
                    defaultPreviewUrl="/main-bg.jpg"
                    aspectRatio={16 / 9}
                    aspectLabel="16:9 • 1600×900"
                    targetWidth={1600}
                    targetHeight={900}
                    mimeType="image/jpeg"
                    imageFit="cover"
                    clearLabel="Kembalikan Default"
                    onChange={(url) =>
                      setForm({ ...form, heroImageUrl: url || "/main-bg.jpg" })
                    }
                    onError={(msg) => onError(msg)}
                  />

                  <ImageUploadField
                    label="Logo Usaha (Navbar & Footer)"
                    helperText="Tampil di pojok kiri atas navigasi website dan di footer. Bisa disesuaikan via crop atau diunggah langsung agar transparansi PNG tetap terjaga."
                    value={form.logoUrl === "/logo.png" ? "" : form.logoUrl}
                    defaultPreviewUrl="/logo.png"
                    aspectRatio={2 / 1}
                    aspectLabel="2:1 • 1200×600 PNG"
                    targetWidth={1200}
                    targetHeight={600}
                    mimeType="image/png"
                    imageFit="contain"
                    allowOriginalBypass
                    clearLabel="Kembalikan Default"
                    onChange={(url) =>
                      setForm({ ...form, logoUrl: url || "/logo.png" })
                    }
                    onError={(msg) => onError(msg)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-neutral-200">
                    <h2 className="text-sm font-semibold text-neutral-950">
                      Teks Utama Beranda (Hero &amp; Identitas)
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Teks yang pertama kali dilihat pengunjung saat membuka beranda website.
                    </p>
                  </div>

                  <div className="p-6 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-neutral-800 mb-1">
                          Nama Usaha / Brand
                        </label>
                        <input
                          type="text"
                          required
                          value={form.storeName}
                          onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                          className="block w-full rounded-lg border-neutral-300 text-sm"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">
                          Tampil pada judul tab browser, hak cipta footer, dan halaman artikel.
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-neutral-800 mb-1">
                          Label / Tagline Atas Hero
                        </label>
                        <input
                          type="text"
                          required
                          value={form.heroTagline}
                          onChange={(e) => setForm({ ...form, heroTagline: e.target.value })}
                          className="block w-full rounded-lg border-neutral-300 text-sm"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">
                          Teks pil kecil di paling atas judul utama hero (contoh: Cita Rasa Autentik Jawa Timur).
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-neutral-800 mb-1">
                          Judul Utama Hero (Baris Pertama)
                        </label>
                        <input
                          type="text"
                          required
                          value={form.heroTitle}
                          onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
                          className="block w-full rounded-lg border-neutral-300 text-sm"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">
                          Judul besar berwarna putih di tengah layar pembuka.
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-neutral-800 mb-1">
                          Kata Sorotan (Baris Kedua Berwarna Emas)
                        </label>
                        <input
                          type="text"
                          value={form.heroTitleHighlight}
                          onChange={(e) =>
                            setForm({ ...form, heroTitleHighlight: e.target.value })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-sm"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">
                          Nama brand / sorotan baris kedua di bawah judul utama.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-neutral-800 mb-1">
                        Deskripsi Singkat Hero
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={form.heroDesc}
                        onChange={(e) => setForm({ ...form, heroDesc: e.target.value })}
                        className="block w-full rounded-lg border-neutral-300 text-sm"
                      />
                      <p className="text-[11px] text-neutral-500 mt-1">
                        Kalimat pengenalan singkat tepat di bawah judul hero.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-neutral-800 mb-1">
                          Teks Tombol Utama (WhatsApp)
                        </label>
                        <input
                          type="text"
                          required
                          value={form.heroPrimaryCtaLabel}
                          onChange={(e) =>
                            setForm({ ...form, heroPrimaryCtaLabel: e.target.value })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-sm"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">
                          Tombol oranye yang langsung membuka chat WhatsApp pemesanan.
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-neutral-800 mb-1">
                          Teks Tombol Kedua (Gulir ke Menu)
                        </label>
                        <input
                          type="text"
                          required
                          value={form.heroSecondaryCtaLabel}
                          onChange={(e) =>
                            setForm({ ...form, heroSecondaryCtaLabel: e.target.value })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-sm"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">
                          Tombol transparan di samping tombol WA untuk menuju daftar menu.
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <label className="block text-sm font-medium text-neutral-800">
                          Poin Sorotan di Bawah Tombol Hero (Maks. 6)
                        </label>
                        {form.heroHighlights.length < 6 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                heroHighlights: [...form.heroHighlights, "Kualitas Terjamin"],
                              })
                            }
                            className="text-xs font-medium text-neutral-800 underline underline-offset-2"
                          >
                            + Tambah Poin
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 mb-2">
                        Tampil sebagai baris bernomor (01–0{form.heroHighlights.length}) di bagian bawah hero serta pita berjalan.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {form.heroHighlights.map((hl, idx) => (
                          <div key={idx}>
                            <div className="flex items-center justify-between mb-1">
                              <label className="block text-[11px] font-medium text-neutral-600">
                                Poin Sorotan #{idx + 1}
                              </label>
                              {form.heroHighlights.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm({
                                      ...form,
                                      heroHighlights: form.heroHighlights.filter(
                                        (_, i) => i !== idx
                                      ),
                                    })
                                  }
                                  className="text-[11px] text-red-700 hover:underline"
                                >
                                  Hapus
                                </button>
                              )}
                            </div>
                            <input
                              type="text"
                              required
                              value={hl}
                              onChange={(e) => {
                                const next = [...form.heroHighlights];
                                next[idx] = e.target.value;
                                setForm({ ...form, heroHighlights: next });
                              }}
                              className="block w-full rounded-lg border-neutral-300 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pengaturan Link Tujuan WhatsApp */}
                <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="px-6 py-4 border-b border-neutral-200">
                      <h2 className="text-sm font-semibold text-neutral-950">
                        Nomor &amp; Link Tujuan WhatsApp
                      </h2>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Mengubah nomor di sini otomatis memperbarui seluruh tombol WA di navbar, hero, menu, footer, dan widget pojok kanan bawah.
                      </p>
                    </div>

                    <div className="p-6 space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-neutral-800 mb-1">
                          Nomor WhatsApp Tujuan (Format 62...)
                        </label>
                        <input
                          type="text"
                          required
                          value={form.whatsappNo}
                          onChange={(e) => setForm({ ...form, whatsappNo: e.target.value })}
                          placeholder="6285850125627"
                          className="block w-full rounded-lg border-neutral-300 text-sm font-mono"
                        />
                        <p className="mt-1 text-[11px] text-neutral-500">
                          Awali dengan <strong>62</strong> tanpa tanda + atau spasi (atau ketik 08... dan sistem mengubah otomatis).
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-800 mb-1">
                          Format Nomor Tampil di Footer
                        </label>
                        <input
                          type="text"
                          required
                          value={form.whatsappDisplay}
                          onChange={(e) =>
                            setForm({ ...form, whatsappDisplay: e.target.value })
                          }
                          placeholder="+62 858-5012-5627"
                          className="block w-full rounded-lg border-neutral-300 text-sm"
                        />
                        <p className="mt-1 text-[11px] text-neutral-500">
                          Format tulisan nomor yang mudah dibaca pelanggan pada bagian bawah halaman.
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-800 mb-1">
                          Template Pesan Pemesanan Utama
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={form.whatsappDefaultMessage}
                          onChange={(e) =>
                            setForm({ ...form, whatsappDefaultMessage: e.target.value })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="mt-1 text-[11px] text-neutral-500">
                          Pesan otomatis yang muncul saat pengunjung menekan tombol Pesan Sekarang di navbar atau hero.
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-neutral-800 mb-1">
                          Template Pesan Reservasi Rombongan
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={form.whatsappReservationMessage}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              whatsappReservationMessage: e.target.value,
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="mt-1 text-[11px] text-neutral-500">
                          Pesan otomatis saat pengunjung mengklik tombol Reservasi Rombongan di bagian lokasi.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-lg bg-neutral-50 border border-neutral-200 space-y-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                          Pratinjau Link Tujuan WhatsApp
                        </div>
                        <div className="text-xs font-mono text-neutral-700 break-all">
                          {previewWaUrl}
                        </div>
                        <a
                          href={previewWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-900 underline underline-offset-4"
                        >
                          Uji Buka Link WhatsApp &rarr;
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INTRO & ANIMASI MOTION */}
          {activeTab === "intro" && (
            <div className="space-y-6">
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-950">
                    Animasi Pembuka Website (Kinetic Silhouette &amp; Motion Blur)
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Mengatur pembukaan website saat pertama kali dibuka: siluet tulisan bergerak, motion judul &amp; tagline, kemunculan logo sate yang ditarik ke atas, hingga halaman utama naik dari bawah ke atas.
                  </p>
                </div>

                {/* Koreografi Visual 4 Tahap */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  {[
                    {
                      step: "01",
                      title: "Siluet & Motion Tulisan",
                      desc: "Tulisan siluet raksasa melintas di latar dengan motion blur, disusul judul & subjudul.",
                    },
                    {
                      step: "02",
                      title: "Muncul Logo Sate",
                      desc: "Plakat logo usaha tampil fokus di tengah layar beserta keterangan singkatnya.",
                    },
                    {
                      step: "03",
                      title: "Logo Ditarik ke Atas",
                      desc: "Logo menghilang dan tertarik cepat ke atas dengan efek blur vertikal.",
                    },
                    {
                      step: "04",
                      title: "Landing Page Naik",
                      desc: "Tirai pembuka terangkat ke atas sambil landing page meluncur masuk dari bawah.",
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="rounded-lg border border-neutral-200 bg-white p-3 space-y-1"
                    >
                      <div className="text-[11px] font-bold text-neutral-900">
                        Tahap {item.step}: {item.title}
                      </div>
                      <p className="text-[11px] text-neutral-500 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Toggle Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 cursor-pointer hover:border-neutral-400 transition-colors">
                    <input
                      type="checkbox"
                      checked={form.introSection.enabled}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          introSection: {
                            ...form.introSection,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="mt-0.5 rounded border-neutral-300"
                    />
                    <div>
                      <span className="block text-xs font-semibold text-neutral-900">
                        Aktifkan Animasi Pembuka
                      </span>
                      <span className="block text-[11px] text-neutral-500 mt-0.5">
                        Matikan jika ingin pengunjung langsung masuk ke halaman utama tanpa intro.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 cursor-pointer hover:border-neutral-400 transition-colors">
                    <input
                      type="checkbox"
                      checked={form.introSection.motionBlurEnabled}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          introSection: {
                            ...form.introSection,
                            motionBlurEnabled: e.target.checked,
                          },
                        })
                      }
                      className="mt-0.5 rounded border-neutral-300"
                    />
                    <div>
                      <span className="block text-xs font-semibold text-neutral-900">
                        Aktifkan Efek Motion Blur
                      </span>
                      <span className="block text-[11px] text-neutral-500 mt-0.5">
                        Memberi efek sapuan gerak halus pada tulisan siluet &amp; logo saat ditarik ke atas.
                      </span>
                    </div>
                  </label>
                </div>

                {/* Text Fields */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Teks Siluet Latar Belakang Bergerak (3 Baris)
                    </label>
                    <input
                      type="text"
                      required
                      value={form.introSection.silhouetteText}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          introSection: {
                            ...form.introSection,
                            silhouetteText: e.target.value,
                          },
                        })
                      }
                      placeholder="PONOROGO • SATE AYAM • MAS YUDI • BUMBU KACANG SANGRAI"
                      className="block w-full rounded-lg border-neutral-300 text-xs font-medium"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">
                      Teks besar samar di latar belakang yang bergerak terus seperti desain Tentang Kami (PONOROGO).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Judul Utama Motion Tulisan (Opsional)
                      </label>
                      <input
                        type="text"
                        value={form.introSection.headline}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            introSection: {
                              ...form.introSection,
                              headline: e.target.value,
                            },
                          })
                        }
                        placeholder="Kosongkan agar otomatis memakai Judul Hero"
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                      <p className="text-[11px] text-neutral-500 mt-1">
                        Jika dikosongkan, otomatis mengikuti Judul Utama Hero pada tab Utama.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Subjudul Emas Miring di Motion Awal
                      </label>
                      <input
                        type="text"
                        value={form.introSection.subheadline}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            introSection: {
                              ...form.introSection,
                              subheadline: e.target.value,
                            },
                          })
                        }
                        placeholder="Enak, Empuk & Mengenyangkan"
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                      <p className="text-[11px] text-neutral-500 mt-1">
                        Teks miring bergaris emas tepat di bawah judul motion tulisan.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Keterangan Kecil Di Bawah Logo Sate
                    </label>
                    <input
                      type="text"
                      value={form.introSection.logoCaption}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          introSection: {
                            ...form.introSection,
                            logoCaption: e.target.value,
                          },
                        })
                      }
                      placeholder="Cita Rasa Warisan Asli Ponorogo"
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">
                      Tampil di bawah gambar logo pada tahap kedua animasi sebelum ditarik ke atas.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LOKASI, GOOGLE MAPS & FOOTER */}
          {activeTab === "lokasi" && (
            <div className="space-y-6">
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-neutral-950">
                      Daftar Lokasi &amp; Titik Google Maps
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Kelola alamat cabang, jam buka, link rute Google Maps, dan peta interaktif di website.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addLocation}
                    className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-medium"
                  >
                    + Tambah Titik Lokasi
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-neutral-100">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Badge Bagian Lokasi
                    </label>
                    <input
                      type="text"
                      value={form.locationsSection.badge}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          locationsSection: {
                            ...form.locationsSection,
                            badge: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">Label pil di atas judul bagian lokasi.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Judul Bagian Lokasi
                    </label>
                    <input
                      type="text"
                      value={form.locationsSection.heading}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          locationsSection: {
                            ...form.locationsSection,
                            heading: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">Judul besar di atas daftar peta cabang.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Subjudul Lokasi
                    </label>
                    <input
                      type="text"
                      value={form.locationsSection.subheading}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          locationsSection: {
                            ...form.locationsSection,
                            subheading: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">Keterangan singkat di bawah judul lokasi.</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {form.locationsSection.locations.map((loc, idx) => (
                  <div
                    key={loc.id}
                    className="bg-white border border-neutral-200 rounded-xl overflow-hidden"
                  >
                    <div className="px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
                      <span className="text-xs font-semibold text-neutral-900">
                        Lokasi #{idx + 1}: {loc.title}
                      </span>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 text-xs text-neutral-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={loc.isPrimary}
                            onChange={(e) =>
                              updateLocation(idx, { isPrimary: e.target.checked })
                            }
                            className="rounded border-neutral-300"
                          />
                          <span>Cabang Utama</span>
                        </label>
                        {form.locationsSection.locations.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLocation(idx)}
                            className="text-xs font-medium text-red-700 hover:underline"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="p-5 space-y-3.5">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-neutral-700 mb-1">
                            Label Sesi (Pagi/Malam)
                          </label>
                          <input
                            type="text"
                            required
                            value={loc.badge}
                            onChange={(e) => updateLocation(idx, { badge: e.target.value })}
                            className="block w-full rounded-lg border-neutral-300 text-xs"
                          />
                          <p className="text-[11px] text-neutral-500 mt-1">Badge waktu di pojok kiri kartu.</p>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-700 mb-1">
                            Jam Buka Cabang
                          </label>
                          <input
                            type="text"
                            required
                            value={loc.time}
                            onChange={(e) => updateLocation(idx, { time: e.target.value })}
                            className="block w-full rounded-lg border-neutral-300 text-xs"
                          />
                          <p className="text-[11px] text-neutral-500 mt-1">Jam operasional lokasi ini.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-neutral-700 mb-1">
                            Nama Lokasi / Cabang
                          </label>
                          <input
                            type="text"
                            required
                            value={loc.title}
                            onChange={(e) => updateLocation(idx, { title: e.target.value })}
                            className="block w-full rounded-lg border-neutral-300 text-xs"
                          />
                          <p className="text-[11px] text-neutral-500 mt-1">Nama lapak atau rumah ambil pesanan.</p>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-700 mb-1">
                            Keterangan Layanan
                          </label>
                          <input
                            type="text"
                            required
                            value={loc.subtitle}
                            onChange={(e) =>
                              updateLocation(idx, { subtitle: e.target.value })
                            }
                            className="block w-full rounded-lg border-neutral-300 text-xs"
                          />
                          <p className="text-[11px] text-neutral-500 mt-1">Contoh: Dine-in &amp; Bungkus atau Khusus Pick-up.</p>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Alamat Lengkap
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={loc.address}
                          onChange={(e) =>
                            updateLocation(idx, { address: e.target.value })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">Alamat detail yang tampil pada kartu peta &amp; Google Maps.</p>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Catatan Tambahan (Opsional)
                        </label>
                        <input
                          type="text"
                          value={loc.note}
                          onChange={(e) => updateLocation(idx, { note: e.target.value })}
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">Catatan khusus seperti saran konfirmasi sebelum datang.</p>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Link Tujuan Google Maps (Saat Tombol Rute Diklik)
                        </label>
                        <input
                          type="url"
                          required
                          value={loc.mapsUrl}
                          onChange={(e) =>
                            updateLocation(idx, { mapsUrl: e.target.value })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs font-mono"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">Tempel link Share dari aplikasi Google Maps.</p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-medium text-neutral-700">
                            URL Embed Peta Interaktif (Iframe Website)
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              updateLocation(idx, {
                                mapsEmbedUrl: buildGoogleMapsEmbedUrl(loc.address),
                              })
                            }
                            className="text-[11px] font-medium text-neutral-800 underline underline-offset-2"
                          >
                            Buat Otomatis dari Alamat
                          </button>
                        </div>
                        <input
                          type="url"
                          required
                          value={loc.mapsEmbedUrl}
                          onChange={(e) =>
                            updateLocation(idx, { mapsEmbedUrl: e.target.value })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs font-mono"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">Klik &quot;Buat Otomatis dari Alamat&quot; jika Anda baru mengubah alamat di atas.</p>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Pesan WA Saat Klik Chat di Kartu Lokasi Ini
                        </label>
                        <input
                          type="text"
                          required
                          value={loc.waText}
                          onChange={(e) =>
                            updateLocation(idx, { waText: e.target.value })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">Teks pesan WhatsApp otomatis ketika tombol chat di kartu lokasi diklik.</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Banner Reservasi & Footer Settings */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <h3 className="text-sm font-semibold text-neutral-950">
                    Banner Reservasi Rombongan
                  </h3>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Label Kecil Atas Banner Reservasi
                    </label>
                    <input
                      type="text"
                      value={form.locationsSection.reservationBadge ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          locationsSection: {
                            ...form.locationsSection,
                            reservationBadge: e.target.value,
                          },
                        })
                      }
                      placeholder="Reservasi & Rombongan"
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Judul Banner Reservasi
                    </label>
                    <input
                      type="text"
                      value={form.locationsSection.reservationTitle}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          locationsSection: {
                            ...form.locationsSection,
                            reservationTitle: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Deskripsi Ajakan Reservasi
                    </label>
                    <textarea
                      rows={2}
                      value={form.locationsSection.reservationDesc}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          locationsSection: {
                            ...form.locationsSection,
                            reservationDesc: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Teks Tombol Reservasi
                    </label>
                    <input
                      type="text"
                      value={form.locationsSection.reservationCtaLabel}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          locationsSection: {
                            ...form.locationsSection,
                            reservationCtaLabel: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                  </div>
                </div>

                <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
                  <h3 className="text-sm font-semibold text-neutral-950">
                    Strip Ajakan Pesan, Jam Buka &amp; Footer Website
                  </h3>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Deskripsi Singkat Brand di Footer
                    </label>
                    <textarea
                      rows={2}
                      value={form.footerDesc}
                      onChange={(e) => setForm({ ...form, footerDesc: e.target.value })}
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Label Sesi 1 (Contoh: Pagi)
                      </label>
                      <input
                        type="text"
                        value={form.footerHoursMorningLabel}
                        onChange={(e) =>
                          setForm({ ...form, footerHoursMorningLabel: e.target.value })
                        }
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Jam Sesi 1 (Contoh: 08.00 - 17.00)
                      </label>
                      <input
                        type="text"
                        value={form.footerHoursMorningTime}
                        onChange={(e) =>
                          setForm({ ...form, footerHoursMorningTime: e.target.value })
                        }
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Label Sesi 2 (Contoh: Malam)
                      </label>
                      <input
                        type="text"
                        value={form.footerHoursEveningLabel}
                        onChange={(e) =>
                          setForm({ ...form, footerHoursEveningLabel: e.target.value })
                        }
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Jam Sesi 2 (Contoh: 17.00 - 22.00)
                      </label>
                      <input
                        type="text"
                        value={form.footerHoursEveningTime}
                        onChange={(e) =>
                          setForm({ ...form, footerHoursEveningTime: e.target.value })
                        }
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-neutral-100 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Label Atas Strip Pesan Footer
                        </label>
                        <input
                          type="text"
                          value={form.footerOrderSection.orderBadge}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              footerOrderSection: {
                                ...form.footerOrderSection,
                                orderBadge: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Teks Tombol CTA Footer
                        </label>
                        <input
                          type="text"
                          value={form.footerOrderSection.orderCtaLabel}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              footerOrderSection: {
                                ...form.footerOrderSection,
                                orderCtaLabel: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Judul Besar Strip Pesan Footer
                      </label>
                      <input
                        type="text"
                        value={form.footerOrderSection.orderHeading}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            footerOrderSection: {
                              ...form.footerOrderSection,
                              orderHeading: e.target.value,
                            },
                          })
                        }
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Keterangan Strip Pesan Footer
                      </label>
                      <input
                        type="text"
                        value={form.footerOrderSection.orderSubheading}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            footerOrderSection: {
                              ...form.footerOrderSection,
                              orderSubheading: e.target.value,
                            },
                          })
                        }
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Catatan Jam Operasional
                        </label>
                        <input
                          type="text"
                          value={form.footerOrderSection.hoursNote}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              footerOrderSection: {
                                ...form.footerOrderSection,
                                hoursNote: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Tagline Pojok Kanan Hak Cipta
                        </label>
                        <input
                          type="text"
                          value={form.footerOrderSection.copyrightTagline}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              footerOrderSection: {
                                ...form.footerOrderSection,
                                copyrightTagline: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TENTANG KAMI & KEUNGGULAN */}
          {activeTab === "tentang" && (
            <div className="space-y-6">
              {/* WhyUs Section */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-neutral-950">
                      Bagian Keunggulan Kami (Daftar Editorial)
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Daftar keunggulan bernomor tepat di bawah pita hero. Setiap kotak diberi keterangan sesuai posisinya di website.
                    </p>
                  </div>
                  {form.whyUsSection.features.length < 6 && (
                    <button
                      type="button"
                      onClick={addWhyUsFeature}
                      className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-medium"
                    >
                      + Tambah Keunggulan
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Badge Seksi Keunggulan
                    </label>
                    <input
                      type="text"
                      value={form.whyUsSection.badge}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          whyUsSection: {
                            ...form.whyUsSection,
                            badge: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">Teks label kecil di atas judul seksi.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Judul Seksi Keunggulan
                    </label>
                    <input
                      type="text"
                      value={form.whyUsSection.heading}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          whyUsSection: {
                            ...form.whyUsSection,
                            heading: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">Judul besar seksi keunggulan.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Subjudul Seksi Keunggulan
                    </label>
                    <input
                      type="text"
                      value={form.whyUsSection.subheading}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          whyUsSection: {
                            ...form.whyUsSection,
                            subheading: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">Paragraf pendek di bawah judul.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Catatan Kecil Rail Kiri
                    </label>
                    <input
                      type="text"
                      value={form.whyUsSection.sideNote ?? ""}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          whyUsSection: {
                            ...form.whyUsSection,
                            sideNote: e.target.value,
                          },
                        })
                      }
                      placeholder="Resep keluarga, dijaga setiap hari"
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">Teks tipis di bawah tombol kiri desktop.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Label Garis Bawah Daftar
                    </label>
                    <input
                      type="text"
                      value={form.whyUsSection.footerLabel}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          whyUsSection: {
                            ...form.whyUsSection,
                            footerLabel: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">Label centang hijau di bagian bawah daftar keunggulan.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {form.whyUsSection.features.map((feat, idx) => (
                    <div
                      key={feat.id || idx}
                      className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-neutral-900 border-b border-neutral-200 pb-2">
                        <span>Poin Keunggulan #{idx + 1}</span>
                        {form.whyUsSection.features.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeWhyUsFeature(idx)}
                            className="text-xs font-medium text-red-700 hover:underline"
                          >
                            Hapus
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Label Kecil Pojok Kanan Atas
                        </label>
                        <input
                          type="text"
                          value={feat.badge}
                          onChange={(e) => {
                            const next = form.whyUsSection.features.map((f, i) =>
                              i === idx ? { ...f, badge: e.target.value } : f
                            );
                            setForm({
                              ...form,
                              whyUsSection: { ...form.whyUsSection, features: next },
                            });
                          }}
                          placeholder="Contoh: Tekstur Juara"
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[10px] text-neutral-500 mt-0.5">
                          Pil warna krem di sebelah kanan ikon kartu.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Judul Utama Kartu
                        </label>
                        <input
                          type="text"
                          value={feat.title}
                          onChange={(e) => {
                            const next = form.whyUsSection.features.map((f, i) =>
                              i === idx ? { ...f, title: e.target.value } : f
                            );
                            setForm({
                              ...form,
                              whyUsSection: { ...form.whyUsSection, features: next },
                            });
                          }}
                          placeholder="Contoh: Daging Sayat Pipih"
                          className="block w-full rounded-lg border-neutral-300 text-xs font-semibold"
                        />
                        <p className="text-[10px] text-neutral-500 mt-0.5">
                          Judul tebal yang paling menonjol di kartu.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Subjudul / Manfaat Singkat
                        </label>
                        <input
                          type="text"
                          value={feat.benefit}
                          onChange={(e) => {
                            const next = form.whyUsSection.features.map((f, i) =>
                              i === idx ? { ...f, benefit: e.target.value } : f
                            );
                            setForm({
                              ...form,
                              whyUsSection: { ...form.whyUsSection, features: next },
                            });
                          }}
                          placeholder="Contoh: Empuk & Matang Merata"
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[10px] text-neutral-500 mt-0.5">
                          Baris cokelat tipis tepat di bawah judul kartu.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Penjelasan Detail Kartu
                        </label>
                        <textarea
                          rows={3}
                          value={feat.description}
                          onChange={(e) => {
                            const next = form.whyUsSection.features.map((f, i) =>
                              i === idx ? { ...f, description: e.target.value } : f
                            );
                            setForm({
                              ...form,
                              whyUsSection: { ...form.whyUsSection, features: next },
                            });
                          }}
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[10px] text-neutral-500 mt-0.5">
                          Paragraf penjelasan kualitas untuk pelanggan.
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* About Section */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-950">
                    Bagian Tentang Kami, Foto Dapur, Kutipan Pemilik &amp; 4 Langkah Proses
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Mengatur seluruh teks cerita tradisi Ponorogo, foto pendukung (opsional), kotak kutipan pemilik, dan 4 langkah proses pembuatan sate.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <div className="lg:col-span-5">
                    <ImageUploadField
                      label="Foto Pendukung Tentang Kami (Opsional)"
                      helperText="Jika diunggah, foto dapur / proses bakar / pemilik akan ditampilkan di atas cerita filosofi dengan rasio 16:9."
                      value={form.aboutSection.imageUrl || ""}
                      aspectRatio={16 / 9}
                      aspectLabel="16:9 • 1200×675"
                      targetWidth={1200}
                      targetHeight={675}
                      mimeType="image/jpeg"
                      clearLabel="Hapus Foto"
                      onChange={(url) =>
                        setForm({
                          ...form,
                          aboutSection: {
                            ...form.aboutSection,
                            imageUrl: url,
                          },
                        })
                      }
                      onError={(msg) => onError(msg)}
                    />
                  </div>

                  <div className="lg:col-span-7 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Badge Atas Bagian Tentang Kami
                        </label>
                        <input
                          type="text"
                          value={form.aboutSection.badge}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              aboutSection: {
                                ...form.aboutSection,
                                badge: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Judul Besar Tentang Kami
                        </label>
                        <input
                          type="text"
                          value={form.aboutSection.heading}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              aboutSection: {
                                ...form.aboutSection,
                                heading: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Subjudul Bagian Tentang Kami
                      </label>
                      <input
                        type="text"
                        value={form.aboutSection.subheading}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            aboutSection: {
                              ...form.aboutSection,
                              subheading: e.target.value,
                            },
                          })
                        }
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Teks Siluet Latar Belakang Tentang Kami
                        </label>
                        <input
                          type="text"
                          value={form.aboutSection.watermarkText ?? ""}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              aboutSection: {
                                ...form.aboutSection,
                                watermarkText: e.target.value,
                              },
                            })
                          }
                          placeholder="PONOROGO"
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">
                          Tulisan besar samar di latar belakang bagian Tentang Kami.
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Label Pil Atas Kotak Kutipan
                        </label>
                        <input
                          type="text"
                          value={form.aboutSection.quoteCategoryLabel ?? ""}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              aboutSection: {
                                ...form.aboutSection,
                                quoteCategoryLabel: e.target.value,
                              },
                            })
                          }
                          placeholder="Catatan Peracik"
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">
                          Lencana kecil di paling atas kotak gelap kanan Tentang Kami.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Label Kecil Kartu Filosofi
                        </label>
                        <input
                          type="text"
                          value={form.aboutSection.philosophyLabel}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              aboutSection: {
                                ...form.aboutSection,
                                philosophyLabel: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Judul Kartu Filosofi
                        </label>
                        <input
                          type="text"
                          value={form.aboutSection.philosophyTitle}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              aboutSection: {
                                ...form.aboutSection,
                                philosophyTitle: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Paragraf 1 Cerita Filosofi
                    </label>
                    <textarea
                      rows={3}
                      value={form.aboutSection.philosophyParagraph1}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          aboutSection: {
                            ...form.aboutSection,
                            philosophyParagraph1: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">
                      Paragraf pembuka di kartu putih Tentang Kami.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Paragraf 2 Cerita Filosofi
                    </label>
                    <textarea
                      rows={3}
                      value={form.aboutSection.philosophyParagraph2}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          aboutSection: {
                            ...form.aboutSection,
                            philosophyParagraph2: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">
                      Paragraf lanjutan yang menjelaskan teknik pembakaran/bumbu.
                    </p>
                  </div>
                </div>

                {/* Highlights in Philosophy Card */}
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-neutral-950">
                        Poin Keunggulan Kartu Filosofi (Centang Hijau)
                      </h3>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        Ditampilkan berjajar di bagian bawah kartu kiri Tentang Kami (maksimal 6 poin).
                      </p>
                    </div>
                    {form.aboutSection.highlights.length < 6 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            aboutSection: {
                              ...form.aboutSection,
                              highlights: [
                                ...form.aboutSection.highlights,
                                "Kualitas Terjamin",
                              ],
                            },
                          })
                        }
                        className="px-2.5 py-1 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-800 text-[11px] font-medium"
                      >
                        + Tambah Poin
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {form.aboutSection.highlights.map((hl, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-medium text-neutral-700">
                            Poin #{idx + 1}
                          </label>
                          {form.aboutSection.highlights.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  aboutSection: {
                                    ...form.aboutSection,
                                    highlights: form.aboutSection.highlights.filter(
                                      (_, i) => i !== idx
                                    ),
                                  },
                                })
                              }
                              className="text-[11px] text-red-700 hover:underline"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          required
                          value={hl}
                          onChange={(e) => {
                            const next = form.aboutSection.highlights.map((item, i) =>
                              i === idx ? e.target.value : item
                            );
                            setForm({
                              ...form,
                              aboutSection: {
                                ...form.aboutSection,
                                highlights: next,
                              },
                            });
                          }}
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quote Owner Block */}
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3.5">
                  <div>
                    <h3 className="text-xs font-semibold text-neutral-950">
                      Blok Kartu Kutipan / Pesan Pemilik (Kotak Gelap di Kanan Tentang Kami)
                    </h3>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      Isi kutipan singkat dari pemilik beserta nama, jabatan, dan label keaslian resep.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                        Nama Pemilik / Narasumber
                      </label>
                      <input
                        type="text"
                        value={form.aboutSection.quoteAuthor}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            aboutSection: {
                              ...form.aboutSection,
                              quoteAuthor: e.target.value,
                            },
                          })
                        }
                        placeholder="Contoh: Mas Yudi"
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                        Peran / Jabatan
                      </label>
                      <input
                        type="text"
                        value={form.aboutSection.quoteRole}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            aboutSection: {
                              ...form.aboutSection,
                              quoteRole: e.target.value,
                            },
                          })
                        }
                        placeholder="Contoh: Pemilik & Peracik Resep"
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                        Label Pojok Kanan Kutipan
                      </label>
                      <input
                        type="text"
                        value={form.aboutSection.quoteBadge}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            aboutSection: {
                              ...form.aboutSection,
                              quoteBadge: e.target.value,
                            },
                          })
                        }
                        placeholder="Contoh: Resep Asli Ponorogo"
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                      Isi Kalimat Kutipan / Pesan Pemilik
                    </label>
                    <textarea
                      rows={2}
                      value={form.aboutSection.quoteText}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          aboutSection: {
                            ...form.aboutSection,
                            quoteText: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                  </div>
                </div>

                {/* 4 Story Steps */}
                <div className="space-y-2.5">
                  <div>
                    <h3 className="text-xs font-semibold text-neutral-950">
                      4 Kartu Langkah Proses Pembuatan Sate
                    </h3>
                    <p className="text-[11px] text-neutral-500">
                      Menjelaskan tahapan kualitas bahan dari pemilihan daging hingga bumbu kacang.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {form.aboutSection.steps.map((st, idx) => (
                      <div
                        key={st.step || idx}
                        className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5"
                      >
                        <div className="text-xs font-semibold text-neutral-900 border-b border-neutral-200 pb-1.5">
                          Langkah {st.step}
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                            Judul Langkah
                          </label>
                          <input
                            type="text"
                            value={st.title}
                            onChange={(e) => {
                              const next = form.aboutSection.steps.map((s, i) =>
                                i === idx ? { ...s, title: e.target.value } : s
                              );
                              setForm({
                                ...form,
                                aboutSection: { ...form.aboutSection, steps: next },
                              });
                            }}
                            className="block w-full rounded-lg border-neutral-300 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                            Penjelasan Proses
                          </label>
                          <textarea
                            rows={3}
                            value={st.desc}
                            onChange={(e) => {
                              const next = form.aboutSection.steps.map((s, i) =>
                                i === idx ? { ...s, desc: e.target.value } : s
                              );
                              setForm({
                                ...form,
                                aboutSection: { ...form.aboutSection, steps: next },
                              });
                            }}
                            className="block w-full rounded-lg border-neutral-300 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: MENU & PAKET WEBSITE */}
          {activeTab === "menu" && (
            <div className="space-y-6">
              {/* Featured Menu Header & Showcase Image */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-neutral-950">
                      Etalase Menu &amp; Foto Sorotan di Website Pelanggan
                    </h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Ubah foto utama menu, gambar tiap varian sate, serta teks keterangan paket catering.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addMenu}
                    className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-medium"
                  >
                    + Tambah Kartu Menu
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch pt-3 border-t border-neutral-100">
                  <div className="lg:col-span-5">
                    <ImageUploadField
                      label="Foto Sorotan Utama Menu (Banner Atas Daftar Menu)"
                      helperText="Foto besar yang tampil pada kartu sorotan utama di bagian Menu halaman depan (otomatis dipotong 16:9 agar rapi)."
                      value={
                        form.menuShowcaseSection.featuredImageUrl === "/ko.jpg"
                          ? ""
                          : form.menuShowcaseSection.featuredImageUrl || ""
                      }
                      defaultPreviewUrl="/ko.jpg"
                      aspectRatio={16 / 9}
                      aspectLabel="16:9 • 1200×675"
                      targetWidth={1200}
                      targetHeight={675}
                      mimeType="image/jpeg"
                      clearLabel="Kembalikan Foto Default"
                      onChange={(url) =>
                        setForm({
                          ...form,
                          menuShowcaseSection: {
                            ...form.menuShowcaseSection,
                            featuredImageUrl: url || "/ko.jpg",
                          },
                        })
                      }
                      onError={(msg) => onError(msg)}
                    />
                  </div>

                  <div className="lg:col-span-7 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Badge Seksi Menu
                        </label>
                        <input
                          type="text"
                          value={form.menuShowcaseSection.badge}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              menuShowcaseSection: {
                                ...form.menuShowcaseSection,
                                badge: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">Label kecil di atas judul utama daftar menu.</p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Judul Seksi Menu
                        </label>
                        <input
                          type="text"
                          value={form.menuShowcaseSection.heading}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              menuShowcaseSection: {
                                ...form.menuShowcaseSection,
                                heading: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">Judul besar di atas daftar menu.</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Subjudul Seksi Menu
                      </label>
                      <textarea
                        rows={2}
                        value={form.menuShowcaseSection.subheading}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            menuShowcaseSection: {
                              ...form.menuShowcaseSection,
                              subheading: e.target.value,
                            },
                          })
                        }
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                      <p className="text-[11px] text-neutral-500 mt-1">Penjelasan singkat di bawah judul seksi menu.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Label Kecil Kartu Sorotan Gelap
                        </label>
                        <input
                          type="text"
                          value={form.menuShowcaseSection.featuredBadge}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              menuShowcaseSection: {
                                ...form.menuShowcaseSection,
                                featuredBadge: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">Teks kecil di sebelah garis emas kartu sorotan.</p>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-700 mb-1">
                          Label Stempel di Atas Foto Sorotan
                        </label>
                        <input
                          type="text"
                          value={form.menuShowcaseSection.featuredImageBadge}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              menuShowcaseSection: {
                                ...form.menuShowcaseSection,
                                featuredImageBadge: e.target.value,
                              },
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[11px] text-neutral-500 mt-1">Teks pil di pojok kiri bawah foto utama menu.</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Judul Kartu Sorotan Menu
                      </label>
                      <input
                        type="text"
                        value={form.menuShowcaseSection.featuredTitle}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            menuShowcaseSection: {
                              ...form.menuShowcaseSection,
                              featuredTitle: e.target.value,
                            },
                          })
                        }
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Deskripsi Sorotan Menu
                      </label>
                      <textarea
                        rows={2}
                        value={form.menuShowcaseSection.featuredDescription}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            menuShowcaseSection: {
                              ...form.menuShowcaseSection,
                              featuredDescription: e.target.value,
                            },
                          })
                        }
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="block text-xs font-medium text-neutral-700">
                          Poin Sorotan Kartu Gelap (Maks. 6)
                        </label>
                        {form.menuShowcaseSection.featuredTags.length < 6 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                menuShowcaseSection: {
                                  ...form.menuShowcaseSection,
                                  featuredTags: [
                                    ...form.menuShowcaseSection.featuredTags,
                                    "Pilihan Baru",
                                  ],
                                },
                              })
                            }
                            className="text-[11px] font-medium text-neutral-800 underline underline-offset-2"
                          >
                            + Tambah Tag
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {form.menuShowcaseSection.featuredTags.map((tag, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              type="text"
                              required
                              value={tag}
                              onChange={(e) => {
                                const next = form.menuShowcaseSection.featuredTags.map(
                                  (t, i) => (i === idx ? e.target.value : t)
                                );
                                setForm({
                                  ...form,
                                  menuShowcaseSection: {
                                    ...form.menuShowcaseSection,
                                    featuredTags: next,
                                  },
                                });
                              }}
                              className="block w-full rounded-lg border-neutral-300 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  menuShowcaseSection: {
                                    ...form.menuShowcaseSection,
                                    featuredTags:
                                      form.menuShowcaseSection.featuredTags.filter(
                                        (_, i) => i !== idx
                                      ),
                                  },
                                })
                              }
                              className="shrink-0 text-[11px] text-red-700 hover:underline"
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Menu Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {form.menuShowcaseSection.menus.map((menu, idx) => (
                  <div
                    key={menu.id || idx}
                    className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5">
                      <span className="text-xs font-semibold text-neutral-950">
                        Menu #{idx + 1}: {menu.title}
                      </span>
                      {form.menuShowcaseSection.menus.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMenu(idx)}
                          className="text-xs font-medium text-red-700 hover:underline"
                        >
                          Hapus
                        </button>
                      )}
                    </div>

                    <ImageUploadField
                      label={`Foto Menu #${idx + 1} (Komputer / HP)`}
                      helperText="Opsional: tampil di bagian atas kartu menu ini dengan potongan seragam (16:10) agar setiap kartu menu sejajar."
                      value={menu.imageUrl || ""}
                      aspectRatio={16 / 10}
                      aspectLabel="16:10 • 1200×750"
                      targetWidth={1200}
                      targetHeight={750}
                      mimeType="image/jpeg"
                      clearLabel="Hapus Foto Menu"
                      onChange={(url) => updateMenu(idx, { imageUrl: url })}
                      onError={(msg) => onError(msg)}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Nama Menu
                        </label>
                        <input
                          type="text"
                          value={menu.title}
                          onChange={(e) => updateMenu(idx, { title: e.target.value })}
                          placeholder="Contoh: Sate Daging Full"
                          className="block w-full rounded-lg border-neutral-300 text-xs font-semibold"
                        />
                        <p className="text-[10px] text-neutral-500 mt-0.5">Judul utama kartu menu.</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Label / Badge Kiri Atas
                        </label>
                        <input
                          type="text"
                          value={menu.badge}
                          onChange={(e) => updateMenu(idx, { badge: e.target.value })}
                          placeholder="Contoh: Best Seller"
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[10px] text-neutral-500 mt-0.5">Pil kecil penanda keunggulan menu.</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Keterangan Porsi (Kanan Atas)
                        </label>
                        <input
                          type="text"
                          value={menu.portionText}
                          onChange={(e) => updateMenu(idx, { portionText: e.target.value })}
                          placeholder="Contoh: 10 Tusuk / Porsi"
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                        <p className="text-[10px] text-neutral-500 mt-0.5">Informasi jumlah tusuk atau satuan.</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Filter Kategori Tab Website
                        </label>
                        <select
                          value={menu.category}
                          onChange={(e) =>
                            updateMenu(idx, {
                              category: e.target.value as "favorite" | "regular",
                            })
                          }
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        >
                          <option value="favorite">Paling Populer (Best Seller)</option>
                          <option value="regular">Reguler</option>
                        </select>
                        <p className="text-[10px] text-neutral-500 mt-0.5">Menentukan filter tab menu di landing page.</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                        Subjudul / Keunggulan Singkat Menu
                      </label>
                      <input
                        type="text"
                        value={menu.tagline}
                        onChange={(e) => updateMenu(idx, { tagline: e.target.value })}
                        placeholder="Contoh: 100% Daging Dada & Paha Pilihan"
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                      <p className="text-[10px] text-neutral-500 mt-0.5">Baris ringkas tepat di bawah nama menu.</p>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                        Deskripsi Lengkap Menu
                      </label>
                      <textarea
                        rows={2}
                        value={menu.description}
                        onChange={(e) => updateMenu(idx, { description: e.target.value })}
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                      <p className="text-[10px] text-neutral-500 mt-0.5">Jelaskan tekstur, cita rasa, atau isi porsi.</p>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                        Catatan Pelengkap / Harga (Kotak Info Miring)
                      </label>
                      <input
                        type="text"
                        value={menu.basePriceNote}
                        onChange={(e) => updateMenu(idx, { basePriceNote: e.target.value })}
                        placeholder="Contoh: Lengkap bumbu kacang & irisan bawang merah"
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                        Pesan Otomatis WhatsApp Menu Ini
                      </label>
                      <input
                        type="text"
                        value={menu.waText}
                        onChange={(e) => updateMenu(idx, { waText: e.target.value })}
                        placeholder="Teks WA otomatis ketika tombol Pesan diklik pelanggan"
                        className="block w-full rounded-lg border-neutral-300 text-xs"
                      />
                      <p className="text-[10px] text-neutral-500 mt-0.5">Isi chat WhatsApp otomatis saat pelanggan klik tombol pesan di kartu ini.</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Paket Besek & Catering */}
              <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-neutral-950">
                      Paket Khusus (Besek Bambu &amp; Catering)
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Judul blok catering, deskripsi singkat, serta kartu paket layanan oleh-oleh dan acara resmi beserta opsi unggah foto.
                    </p>
                  </div>
                  {form.menuShowcaseSection.cateringPackages.length < 6 && (
                    <button
                      type="button"
                      onClick={addCateringPackage}
                      className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 text-xs font-medium"
                    >
                      + Tambah Paket
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-neutral-100">
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Label Atas Blok Catering
                    </label>
                    <input
                      type="text"
                      value={form.menuShowcaseSection.cateringBadge}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          menuShowcaseSection: {
                            ...form.menuShowcaseSection,
                            cateringBadge: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Judul Blok Catering
                    </label>
                    <input
                      type="text"
                      value={form.menuShowcaseSection.cateringHeading}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          menuShowcaseSection: {
                            ...form.menuShowcaseSection,
                            cateringHeading: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Subjudul Blok Catering
                    </label>
                    <input
                      type="text"
                      value={form.menuShowcaseSection.cateringSubheading}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          menuShowcaseSection: {
                            ...form.menuShowcaseSection,
                            cateringSubheading: e.target.value,
                          },
                        })
                      }
                      className="block w-full rounded-lg border-neutral-300 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {form.menuShowcaseSection.cateringPackages.map((pkg, idx) => (
                    <div
                      key={pkg.id || idx}
                      className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-neutral-900 border-b border-neutral-200 pb-2">
                        <span>Paket #{idx + 1}</span>
                        {form.menuShowcaseSection.cateringPackages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeCateringPackage(idx)}
                            className="text-xs font-medium text-red-700 hover:underline"
                          >
                            Hapus
                          </button>
                        )}
                      </div>

                      <ImageUploadField
                        label="Foto Paket (Opsional)"
                        helperText="Tampil di atas judul paket dengan rasio 16:9."
                        value={pkg.imageUrl || ""}
                        aspectRatio={16 / 9}
                        aspectLabel="16:9 • 1000×562"
                        targetWidth={1000}
                        targetHeight={562}
                        mimeType="image/jpeg"
                        clearLabel="Hapus Foto"
                        onChange={(url) => {
                          const next = form.menuShowcaseSection.cateringPackages.map(
                            (p, i) => (i === idx ? { ...p, imageUrl: url } : p)
                          );
                          setForm({
                            ...form,
                            menuShowcaseSection: {
                              ...form.menuShowcaseSection,
                              cateringPackages: next,
                            },
                          });
                        }}
                        onError={(msg) => onError(msg)}
                      />

                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Nama Paket
                        </label>
                        <input
                          type="text"
                          value={pkg.title}
                          onChange={(e) => {
                            const next = form.menuShowcaseSection.cateringPackages.map(
                              (p, i) => (i === idx ? { ...p, title: e.target.value } : p)
                            );
                            setForm({
                              ...form,
                              menuShowcaseSection: {
                                ...form.menuShowcaseSection,
                                cateringPackages: next,
                              },
                            });
                          }}
                          className="block w-full rounded-lg border-neutral-300 text-xs font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Label Pojok Kanan Paket
                        </label>
                        <input
                          type="text"
                          value={pkg.tag}
                          onChange={(e) => {
                            const next = form.menuShowcaseSection.cateringPackages.map(
                              (p, i) => (i === idx ? { ...p, tag: e.target.value } : p)
                            );
                            setForm({
                              ...form,
                              menuShowcaseSection: {
                                ...form.menuShowcaseSection,
                                cateringPackages: next,
                              },
                            });
                          }}
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Deskripsi Isi &amp; Keunggulan Paket
                        </label>
                        <textarea
                          rows={3}
                          value={pkg.description}
                          onChange={(e) => {
                            const next = form.menuShowcaseSection.cateringPackages.map(
                              (p, i) =>
                                i === idx ? { ...p, description: e.target.value } : p
                            );
                            setForm({
                              ...form,
                              menuShowcaseSection: {
                                ...form.menuShowcaseSection,
                                cateringPackages: next,
                              },
                            });
                          }}
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                          Pesan Otomatis WhatsApp Paket Ini
                        </label>
                        <input
                          type="text"
                          value={pkg.waText}
                          onChange={(e) => {
                            const next = form.menuShowcaseSection.cateringPackages.map(
                              (p, i) => (i === idx ? { ...p, waText: e.target.value } : p)
                            );
                            setForm({
                              ...form,
                              menuShowcaseSection: {
                                ...form.menuShowcaseSection,
                                cateringPackages: next,
                              },
                            });
                          }}
                          className="block w-full rounded-lg border-neutral-300 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Global Save Footer Bar */}
          <div className="bg-white border border-neutral-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-neutral-500">
              Setiap perubahan yang disimpan langsung tampil di website pelanggan.
            </span>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              {saving ? "Menyimpan Pengaturan..." : "Simpan Pengaturan Website"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
