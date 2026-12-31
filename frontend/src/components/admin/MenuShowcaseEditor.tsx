"use client";

import { useState, type ReactNode } from "react";
import { buildWhatsAppUrl } from "@/lib/cmsDefaults";
import { orderService } from "@/services/orderService";
import type {
  CateringPackageItem,
  MenuShowcaseCardItem,
  MenuShowcaseSectionContent,
} from "@/types/tenant";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { useAdminShell } from "@/components/admin/AdminShellContext";

interface MenuShowcaseEditorProps {
  section: MenuShowcaseSectionContent;
  whatsappNo: string;
  onChange: (next: MenuShowcaseSectionContent) => void;
  onError: (msg: string) => void;
}

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

interface SectionCardProps {
  id: string;
  step: number;
  title: string;
  description: string;
  where?: string;
  actions?: ReactNode;
  children: ReactNode;
}

function SectionCard({
  id,
  step,
  title,
  description,
  where,
  actions,
  children,
}: SectionCardProps) {
  return (
    <section
      id={id}
      className="scroll-mt-24 bg-white border border-neutral-200 rounded-xl"
    >
      <div className="px-6 py-4 border-b border-neutral-100 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-6 h-6 rounded-full bg-neutral-900 text-white text-[11px] font-semibold grid place-items-center shrink-0 mt-0.5">
            {step}
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-neutral-950">{title}</h2>
            <p className="text-xs text-neutral-500 mt-0.5">{description}</p>
            {where && (
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Tampil di website: {where}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>
      <div className="p-6 space-y-5">{children}</div>
    </section>
  );
}

interface FieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

function Field({ label, hint, children, className }: FieldProps) {
  return (
    <div className={className}>
      <label className="block text-xs font-medium text-neutral-700 mb-1.5">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-neutral-500">{hint}</p>}
    </div>
  );
}

interface OrderButtonsProps {
  onUp: () => void;
  onDown: () => void;
  disableUp: boolean;
  disableDown: boolean;
}

function OrderButtons({
  onUp,
  onDown,
  disableUp,
  disableDown,
}: OrderButtonsProps) {
  return (
    <div className="inline-flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={onUp}
        disabled={disableUp}
        aria-label="Pindah ke atas"
        title="Pindah ke atas"
        className="w-7 h-7 rounded-md border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-40 text-xs text-neutral-700 transition-colors"
      >
        &uarr;
      </button>
      <button
        type="button"
        onClick={onDown}
        disabled={disableDown}
        aria-label="Pindah ke bawah"
        title="Pindah ke bawah"
        className="w-7 h-7 rounded-md border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-40 text-xs text-neutral-700 transition-colors"
      >
        &darr;
      </button>
    </div>
  );
}

function WaTestLink({ whatsappNo, text }: { whatsappNo: string; text: string }) {
  return (
    <a
      href={buildWhatsAppUrl(whatsappNo, text)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline"
    >
      Tes pesan di WhatsApp &#8599;
    </a>
  );
}

export default function MenuShowcaseEditor({
  section,
  whatsappNo,
  onChange,
  onError,
}: MenuShowcaseEditorProps) {
  const { requestDelete, showSuccess } = useAdminShell();
  const [openMenuKeys, setOpenMenuKeys] = useState<string[]>([]);
  const [syncingProducts, setSyncingProducts] = useState(false);

  const patch = (p: Partial<MenuShowcaseSectionContent>) => {
    onChange({ ...section, ...p });
  };

  const syncFromActiveProducts = async () => {
    setSyncingProducts(true);
    try {
      const res = await orderService.getActiveProducts();
      const existingTitles = new Set(
        section.menus.map((m) => m.title.trim().toLowerCase())
      );
      const additions: MenuShowcaseCardItem[] = [];
      for (const p of res.products) {
        if (existingTitles.has(p.nama_produk.trim().toLowerCase())) continue;
        additions.push({
          id: `menu-prod-${p.id}`,
          title: p.nama_produk,
          badge: p.kategori,
          category: "regular",
          portionText: p.kategori,
          tagline: `Rp ${p.harga_jual.toLocaleString("id-ID")}`,
          description:
            p.deskripsi?.trim() ||
            `Menu aktif dari katalog kasir (${p.kategori}) — Rp ${p.harga_jual.toLocaleString("id-ID")}.`,
          basePriceNote: `Harga kasir: Rp ${p.harga_jual.toLocaleString("id-ID")}`,
          waText: `Halo Mas Yudi, saya mau pesan ${p.nama_produk}.`,
          imageUrl: "",
        });
      }
      if (additions.length === 0) {
        showSuccess("Semua produk aktif sudah ada di Daftar Kartu Menu.");
        return;
      }
      patch({ menus: [...section.menus, ...additions] });
      setOpenMenuKeys((prev) => [
        ...prev,
        ...additions.map((a) => a.id).filter((id) => !prev.includes(id)),
      ]);
      showSuccess(
        `${additions.length} menu aktif berhasil ditarik ke daftar. Klik Simpan Pengaturan Website untuk menerbitkan.`
      );
    } catch {
      onError("Gagal mengambil daftar produk aktif dari server.");
    } finally {
      setSyncingProducts(false);
    }
  };

  const getMenuKey = (menu: MenuShowcaseCardItem, idx: number) =>
    menu.id || `menu-idx-${idx}`;

  const toggleMenu = (key: string) => {
    setOpenMenuKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const allMenuKeys = section.menus.map(getMenuKey);
  const allMenusOpen =
    allMenuKeys.length > 0 &&
    allMenuKeys.every((key) => openMenuKeys.includes(key));

  const toggleAllMenus = () => {
    setOpenMenuKeys(allMenusOpen ? [] : allMenuKeys);
  };

  const updateMenu = (idx: number, p: Partial<MenuShowcaseCardItem>) => {
    patch({
      menus: section.menus.map((m, i) => (i === idx ? { ...m, ...p } : m)),
    });
  };

  const addMenu = () => {
    const newId = `menu-${Date.now()}`;
    const nextItem: MenuShowcaseCardItem = {
      id: newId,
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
    patch({ menus: [...section.menus, nextItem] });
    setOpenMenuKeys((prev) => (prev.includes(newId) ? prev : [...prev, newId]));
  };

  const removeMenu = (idx: number) => {
    if (section.menus.length <= 1) return;
    const target = section.menus[idx];
    const title = target?.title?.trim() || `Menu #${idx + 1}`;
    requestDelete({
      message: `Hapus kartu menu "${title}"? Perubahan tersimpan setelah klik Simpan.`,
      onConfirm: () => {
        patch({ menus: section.menus.filter((_, i) => i !== idx) });
      },
    });
  };

  const moveMenu = (idx: number, dir: -1 | 1) => {
    patch({ menus: moveItem(section.menus, idx, idx + dir) });
  };

  const updatePackage = (idx: number, p: Partial<CateringPackageItem>) => {
    patch({
      cateringPackages: section.cateringPackages.map((pkg, i) =>
        i === idx ? { ...pkg, ...p } : pkg
      ),
    });
  };

  const addPackage = () => {
    if (section.cateringPackages.length >= 6) return;
    const nextPkg: CateringPackageItem = {
      id: `paket-${Date.now()}`,
      title: "Paket Acara Baru",
      tag: "Pesanan Khusus",
      description:
        "Deskripsi ringkas isi paket, kemasan, dan keunggulan untuk acara.",
      waText: "Halo Mas Yudi, saya mau menanyakan detail Paket Acara Baru.",
      imageUrl: "",
    };
    patch({ cateringPackages: [...section.cateringPackages, nextPkg] });
  };

  const removePackage = (idx: number) => {
    if (section.cateringPackages.length <= 1) return;
    const target = section.cateringPackages[idx];
    const title = target?.title?.trim() || `Paket #${idx + 1}`;
    requestDelete({
      message: `Hapus paket "${title}"? Perubahan tersimpan setelah klik Simpan.`,
      onConfirm: () => {
        patch({
          cateringPackages: section.cateringPackages.filter((_, i) => i !== idx),
        });
      },
    });
  };

  const movePackage = (idx: number, dir: -1 | 1) => {
    patch({
      cateringPackages: moveItem(section.cateringPackages, idx, idx + dir),
    });
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const bestSellerCount = section.menus.filter(
    (m) => m.category === "favorite"
  ).length;

  const jumpLinks = [
    { id: "cms-menu-heading", label: "Judul Seksi" },
    { id: "cms-menu-featured", label: "Kartu Unggulan" },
    { id: "cms-menu-list", label: "Daftar Menu" },
    { id: "cms-menu-catering", label: "Paket & Catering" },
  ];

  return (
    <div className="space-y-6">
      {/* 0. Summary Bar */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-md bg-neutral-100 text-xs font-medium text-neutral-800 tabular-nums">
              Kartu menu: {section.menus.length}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-neutral-100 text-xs font-medium text-neutral-800 tabular-nums">
              Best Seller: {bestSellerCount}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-neutral-100 text-xs font-medium text-neutral-800 tabular-nums">
              Paket: {section.cateringPackages.length}/6
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {jumpLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="px-2.5 py-1 rounded-md border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-medium text-neutral-700 transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {bestSellerCount === 0 && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-2">
            Belum ada menu bertanda Best Seller &mdash; tab &ldquo;Paling
            Populer&rdquo; di website akan kosong. Tandai minimal satu menu.
          </div>
        )}
      </div>

      {/* 1. Judul Seksi Menu */}
      <SectionCard
        id="cms-menu-heading"
        step={1}
        title="Judul Seksi Menu"
        description="Teks pembuka yang memperkenalkan daftar menu sate kepada pengunjung."
        where="Beranda › bagian Menu, paling atas"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="Label kecil (badge)"
            hint="Contoh: Daftar Menu Pilihan"
          >
            <input
              type="text"
              value={section.badge}
              onChange={(e) => patch({ badge: e.target.value })}
              className="block w-full rounded-lg"
            />
          </Field>

          <Field label="Judul besar">
            <input
              type="text"
              value={section.heading}
              onChange={(e) => patch({ heading: e.target.value })}
              className="block w-full rounded-lg"
            />
          </Field>
        </div>

        <Field label="Kalimat pembuka">
          <textarea
            rows={2}
            value={section.subheading}
            onChange={(e) => patch({ subheading: e.target.value })}
            className="block w-full rounded-lg"
          />
        </Field>
      </SectionCard>

      {/* 2. Kartu Unggulan (Sorotan) */}
      <SectionCard
        id="cms-menu-featured"
        step={2}
        title="Kartu Unggulan (Sorotan)"
        description="Banner utama untuk menonjolkan ciri khas rasa sate dan bumbu kacang."
        where="Kartu gelap besar di atas daftar menu"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <ImageUploadField
              label="Foto unggulan"
              helperText="Dipotong otomatis 16:9 supaya rapi di website."
              value={
                section.featuredImageUrl === "/ko.jpg"
                  ? ""
                  : section.featuredImageUrl || ""
              }
              defaultPreviewUrl="/ko.jpg"
              aspectRatio={16 / 9}
              aspectLabel="16:9 • 1200×675"
              targetWidth={1200}
              targetHeight={675}
              mimeType="image/jpeg"
              clearLabel="Kembalikan Foto Default"
              onChange={(url) =>
                patch({ featuredImageUrl: url || "/ko.jpg" })
              }
              onError={(m) => onError(m)}
            />
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Label di atas judul"
                hint="Teks kecil bergaris emas, mis. Cita Rasa Otentik"
              >
                <input
                  type="text"
                  value={section.featuredBadge}
                  onChange={(e) => patch({ featuredBadge: e.target.value })}
                  className="block w-full rounded-lg"
                />
              </Field>

              <Field
                label="Stempel pada foto"
                hint="Pil kecil di pojok kiri bawah foto"
              >
                <input
                  type="text"
                  value={section.featuredImageBadge}
                  onChange={(e) =>
                    patch({ featuredImageBadge: e.target.value })
                  }
                  className="block w-full rounded-lg"
                />
              </Field>
            </div>

            <Field label="Judul kartu">
              <input
                type="text"
                value={section.featuredTitle}
                onChange={(e) => patch({ featuredTitle: e.target.value })}
                className="block w-full rounded-lg"
              />
            </Field>

            <Field label="Deskripsi">
              <textarea
                rows={3}
                value={section.featuredDescription}
                onChange={(e) =>
                  patch({ featuredDescription: e.target.value })
                }
                className="block w-full rounded-lg"
              />
            </Field>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-neutral-700">
                  Poin keunggulan
                </span>
                <span className="text-[11px] font-medium text-neutral-500 tabular-nums">
                  {section.featuredTags.length}/6
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {section.featuredTags.map((tag, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      required
                      value={tag}
                      onChange={(e) => {
                        const nextTags = section.featuredTags.map((t, i) =>
                          i === idx ? e.target.value : t
                        );
                        patch({ featuredTags: nextTags });
                      }}
                      className="block w-full rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patch({
                          featuredTags: section.featuredTags.filter(
                            (_, i) => i !== idx
                          ),
                        })
                      }
                      aria-label="Hapus poin"
                      title="Hapus poin"
                      className="w-8 h-8 shrink-0 rounded-md border border-neutral-200 text-neutral-500 hover:text-red-700 hover:border-red-200 transition-colors"
                    >
                      &times;
                    </button>
                  </div>
                ))}

                {section.featuredTags.length < 6 && (
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        featuredTags: [
                          ...section.featuredTags,
                          "Pilihan Baru",
                        ],
                      })
                    }
                    className="h-9 rounded-lg border border-dashed border-neutral-300 text-xs text-neutral-600 hover:bg-neutral-50 transition-colors"
                  >
                    + Tambah poin
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* 3. Daftar Kartu Menu */}
      <SectionCard
        id="cms-menu-list"
        step={3}
        title="Daftar Kartu Menu"
        description="Atur foto, kategori Best Seller, dan pesan WhatsApp tiap varian menu. Urutan di sini sama dengan urutan tampil di website."
        where="Kartu menu dengan tombol Pesan via WhatsApp"
        actions={
          <>
            {section.menus.length > 0 && (
              <button
                type="button"
                onClick={toggleAllMenus}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100 transition-colors"
              >
                {allMenusOpen ? "Tutup semua" : "Buka semua"}
              </button>
            )}
            <button
              type="button"
              disabled={syncingProducts}
              onClick={syncFromActiveProducts}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 disabled:opacity-50 text-neutral-800 text-xs font-medium transition-colors cursor-pointer"
            >
              {syncingProducts ? "Menarik..." : "Tarik dari Menu Aktif"}
            </button>
            <button
              type="button"
              onClick={addMenu}
              className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              + Tambah Menu
            </button>
          </>
        }
      >
        <div className="space-y-3">
          {section.menus.map((menu, idx) => {
            const key = getMenuKey(menu, idx);
            const isOpen = openMenuKeys.includes(key);
            const isFavorite = menu.category === "favorite";

            return (
              <div
                key={key}
                className={`rounded-xl border overflow-hidden transition-colors ${
                  isOpen ? "border-neutral-900" : "border-neutral-200"
                }`}
              >
                {/* Summary Row */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-3 bg-white">
                  <span className="text-xs text-neutral-400 tabular-nums w-6 shrink-0">
                    #{idx + 1}
                  </span>

                  {menu.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={menu.imageUrl}
                      alt={menu.title || `Menu #${idx + 1}`}
                      className="w-16 h-10 rounded-md object-cover bg-neutral-100 border border-neutral-200 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-10 rounded-md bg-neutral-100 border border-neutral-200 shrink-0 flex items-center justify-center text-[10px] text-neutral-400 text-center leading-tight px-1">
                      Tanpa foto
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-neutral-950 truncate">
                      {menu.title || "Menu tanpa nama"}
                    </div>
                    <div className="text-[11px] text-neutral-500 truncate">
                      {menu.portionText || "—"} &middot; {menu.tagline || "—"}
                    </div>
                  </div>

                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full border text-[11px] font-medium ${
                      isFavorite
                        ? "bg-amber-50 text-amber-800 border-amber-200"
                        : "bg-neutral-100 text-neutral-600 border-neutral-200"
                    }`}
                  >
                    {isFavorite ? "Best Seller" : "Reguler"}
                  </span>

                  <OrderButtons
                    onUp={() => moveMenu(idx, -1)}
                    onDown={() => moveMenu(idx, 1)}
                    disableUp={idx === 0}
                    disableDown={idx === section.menus.length - 1}
                  />

                  {section.menus.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMenu(idx)}
                      className="text-xs font-medium text-red-700 hover:underline shrink-0"
                    >
                      Hapus
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleMenu(key)}
                    aria-expanded={isOpen}
                    className="px-2.5 py-1 rounded-md border border-neutral-200 bg-white hover:bg-neutral-50 text-xs font-medium text-neutral-700 shrink-0 transition-colors"
                  >
                    {isOpen ? "Tutup ▴" : "Ubah ▾"}
                  </button>
                </div>

                {/* Expanded Editor */}
                {isOpen && (
                  <div className="border-t border-neutral-100 bg-neutral-50/40 p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-5">
                      <ImageUploadField
                        label="Foto menu"
                        helperText="Opsional. Dipotong 16:10 agar semua kartu sejajar."
                        value={menu.imageUrl || ""}
                        aspectRatio={16 / 10}
                        aspectLabel="16:10 • 1200×750"
                        targetWidth={1200}
                        targetHeight={750}
                        mimeType="image/jpeg"
                        clearLabel="Hapus Foto Menu"
                        onChange={(url) => updateMenu(idx, { imageUrl: url })}
                        onError={(m) => onError(m)}
                      />
                    </div>

                    <div className="lg:col-span-7 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="Nama menu">
                          <input
                            type="text"
                            value={menu.title}
                            onChange={(e) =>
                              updateMenu(idx, { title: e.target.value })
                            }
                            placeholder="Contoh: Sate Daging Full"
                            className="block w-full rounded-lg font-semibold"
                          />
                        </Field>

                        <Field
                          label="Porsi"
                          hint="Pojok kanan atas kartu"
                        >
                          <input
                            type="text"
                            value={menu.portionText}
                            onChange={(e) =>
                              updateMenu(idx, { portionText: e.target.value })
                            }
                            placeholder="10 Tusuk / Porsi"
                            className="block w-full rounded-lg"
                          />
                        </Field>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="Label pojok kiri">
                          <input
                            type="text"
                            value={menu.badge}
                            onChange={(e) =>
                              updateMenu(idx, { badge: e.target.value })
                            }
                            placeholder="Best Seller"
                            className="block w-full rounded-lg"
                          />
                        </Field>

                        <Field
                          label="Kategori di website"
                          hint="Best Seller muncul di tab Paling Populer"
                        >
                          <div className="inline-flex rounded-lg border border-neutral-300 p-0.5 bg-white">
                            <button
                              type="button"
                              aria-pressed={isFavorite}
                              onClick={() =>
                                updateMenu(idx, { category: "favorite" })
                              }
                              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                                isFavorite
                                  ? "bg-neutral-900 text-white"
                                  : "text-neutral-600 hover:text-neutral-950"
                              }`}
                            >
                              Best Seller
                            </button>
                            <button
                              type="button"
                              aria-pressed={!isFavorite}
                              onClick={() =>
                                updateMenu(idx, { category: "regular" })
                              }
                              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                                !isFavorite
                                  ? "bg-neutral-900 text-white"
                                  : "text-neutral-600 hover:text-neutral-950"
                              }`}
                            >
                              Reguler
                            </button>
                          </div>
                        </Field>
                      </div>

                      <Field
                        label="Keunggulan singkat"
                        hint="Satu baris di bawah nama menu"
                      >
                        <input
                          type="text"
                          value={menu.tagline}
                          onChange={(e) =>
                            updateMenu(idx, { tagline: e.target.value })
                          }
                          className="block w-full rounded-lg"
                        />
                      </Field>

                      <Field label="Deskripsi">
                        <textarea
                          rows={3}
                          value={menu.description}
                          onChange={(e) =>
                            updateMenu(idx, { description: e.target.value })
                          }
                          className="block w-full rounded-lg"
                        />
                      </Field>

                      <Field label="Catatan pelengkap">
                        <input
                          type="text"
                          value={menu.basePriceNote}
                          onChange={(e) =>
                            updateMenu(idx, { basePriceNote: e.target.value })
                          }
                          placeholder="Lengkap bumbu kacang & irisan bawang merah"
                          className="block w-full rounded-lg"
                        />
                      </Field>

                      <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3 space-y-2">
                        <Field
                          label="Pesan otomatis WhatsApp"
                          hint="Terkirim saat pelanggan klik Pesan di kartu ini"
                        >
                          <textarea
                            rows={2}
                            value={menu.waText}
                            onChange={(e) =>
                              updateMenu(idx, { waText: e.target.value })
                            }
                            className="block w-full rounded-lg"
                          />
                        </Field>
                        <WaTestLink
                          whatsappNo={whatsappNo}
                          text={menu.waText}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* 4. Paket Besek & Catering */}
      <SectionCard
        id="cms-menu-catering"
        step={4}
        title="Paket Besek & Catering"
        description="Tampilkan pilihan paket oleh-oleh besek dan pesanan acara besar untuk menaikkan nilai transaksi."
        where="Blok paket di bawah daftar menu"
        actions={
          section.cateringPackages.length < 6 ? (
            <button
              type="button"
              onClick={addPackage}
              className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-medium transition-colors"
            >
              + Tambah Paket
            </button>
          ) : undefined
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Label kecil">
            <input
              type="text"
              value={section.cateringBadge}
              onChange={(e) => patch({ cateringBadge: e.target.value })}
              className="block w-full rounded-lg"
            />
          </Field>

          <Field label="Judul blok">
            <input
              type="text"
              value={section.cateringHeading}
              onChange={(e) => patch({ cateringHeading: e.target.value })}
              className="block w-full rounded-lg"
            />
          </Field>

          <Field label="Kalimat pembuka">
            <input
              type="text"
              value={section.cateringSubheading}
              onChange={(e) => patch({ cateringSubheading: e.target.value })}
              className="block w-full rounded-lg"
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {section.cateringPackages.map((pkg, idx) => (
            <div
              key={pkg.id || idx}
              className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3 flex flex-col"
            >
              <div className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-2.5">
                <span className="text-xs font-semibold text-neutral-900">
                  Paket #{idx + 1}
                </span>
                <div className="flex items-center gap-2">
                  <OrderButtons
                    onUp={() => movePackage(idx, -1)}
                    onDown={() => movePackage(idx, 1)}
                    disableUp={idx === 0}
                    disableDown={idx === section.cateringPackages.length - 1}
                  />
                  {section.cateringPackages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePackage(idx)}
                      className="text-xs font-medium text-red-700 hover:underline"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>

              <ImageUploadField
                label="Foto paket (opsional)"
                helperText="Rasio 16:9."
                value={pkg.imageUrl || ""}
                aspectRatio={16 / 9}
                aspectLabel="16:9 • 1000×562"
                targetWidth={1000}
                targetHeight={562}
                mimeType="image/jpeg"
                clearLabel="Hapus Foto"
                onChange={(url) => updatePackage(idx, { imageUrl: url })}
                onError={(m) => onError(m)}
              />

              <Field label="Nama paket">
                <input
                  type="text"
                  value={pkg.title}
                  onChange={(e) =>
                    updatePackage(idx, { title: e.target.value })
                  }
                  className="block w-full rounded-lg font-semibold"
                />
              </Field>

              <Field label="Label pojok kanan">
                <input
                  type="text"
                  value={pkg.tag}
                  onChange={(e) => updatePackage(idx, { tag: e.target.value })}
                  className="block w-full rounded-lg"
                />
              </Field>

              <Field label="Isi & keunggulan paket">
                <textarea
                  rows={3}
                  value={pkg.description}
                  onChange={(e) =>
                    updatePackage(idx, { description: e.target.value })
                  }
                  className="block w-full rounded-lg"
                />
              </Field>

              <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-3 space-y-2 mt-auto">
                <Field
                  label="Pesan otomatis WhatsApp"
                  hint="Terkirim saat pelanggan klik Pesan di paket ini"
                >
                  <textarea
                    rows={2}
                    value={pkg.waText}
                    onChange={(e) =>
                      updatePackage(idx, { waText: e.target.value })
                    }
                    className="block w-full rounded-lg"
                  />
                </Field>
                <WaTestLink whatsappNo={whatsappNo} text={pkg.waText} />
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
