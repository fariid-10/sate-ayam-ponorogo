export function formatRupiah(nominal: number): string {
  const abs = Math.abs(Math.round(nominal));
  const formatted = abs.toLocaleString("id-ID");
  return nominal < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formattedStock(value: number, satuan: string): string {
  if (satuan === "kg") {
    return value.toLocaleString("id-ID", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    });
  }

  return Number.isInteger(value) || Math.abs(value % 1) < 0.0001
    ? Math.round(value).toLocaleString("id-ID")
    : value.toLocaleString("id-ID", {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
      });
}
