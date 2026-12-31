export type InventoryCategory = "tusukan" | "bumbu" | "kemasan";
export type InventoryUnit = "tusuk" | "kg" | "pcs";
export type ProductCategory = "Paket Sate" | "Satuan" | "Pelengkap";
export type StockMutationType =
  | "masuk"
  | "keluar_penjualan"
  | "produksi_dapur"
  | "rusak_basi"
  | "penyesuaian_opname";

export interface InventoryItem {
  id: number;
  kode_item: string;
  nama_item: string;
  kategori: InventoryCategory;
  satuan: InventoryUnit;
  stok_tersedia: number;
  batas_minimum: number;
  harga_modal_per_satuan: number;
  is_low_stock: boolean;
  formatted_stok: string;
  formatted_minimum: string;
  created_at?: string;
  updated_at?: string;
}

export interface InventorySummary {
  total_items: number;
  low_stock_count: number;
  total_tusukan: number;
  estimasi_nilai: number;
}

export interface StockLogItem {
  id: number;
  inventory_item_id: number;
  jenis_mutasi: StockMutationType;
  jumlah: number;
  formatted_jumlah: string;
  keterangan: string | null;
  created_at: string;
  inventory_item: InventoryItem | null;
  user: { id: number; name: string } | null;
}

export interface ProductComposition {
  id?: number;
  product_id?: number;
  inventory_item_id: number;
  jumlah_pakai: number;
  formatted_jumlah_pakai?: string;
  inventory_item?: {
    id: number;
    kode_item: string;
    nama_item: string;
    kategori: InventoryCategory;
    satuan: InventoryUnit;
    stok_tersedia: number;
    batas_minimum: number;
    harga_modal_per_satuan: number;
  } | null;
}

export interface Product {
  id: number;
  nama_produk: string;
  kategori: ProductCategory;
  harga_jual: number;
  is_active: boolean;
  is_available?: boolean;
  max_qty?: number | null;
  deskripsi?: string | null;
  compositions: ProductComposition[];
  created_at?: string;
  updated_at?: string;
}
