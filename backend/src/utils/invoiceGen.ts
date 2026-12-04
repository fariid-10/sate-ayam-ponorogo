export function formatYmd(dateInput: Date | string): string {
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}/.test(dateInput)) {
    return dateInput.slice(0, 10).replace(/-/g, "");
  }
  const d = new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

export function generateInvoiceNumber(dateInput: Date | string, lastInvoice: string | null): string {
  const datePart = formatYmd(dateInput);
  const prefix = `INV-${datePart}-`;
  const nextSeq = lastInvoice ? parseInt(lastInvoice.slice(-4), 10) + 1 : 1;
  return `${prefix}${String(nextSeq).padStart(4, "0")}`;
}

export function generateQueueNumber(dateInput: Date | string, lastQueue: string | null): string {
  const datePart = formatYmd(dateInput);
  const prefix = `ANT-${datePart}-`;
  const nextSeq = lastQueue ? parseInt(lastQueue.slice(-3), 10) + 1 : 1;
  return `${prefix}${String(nextSeq).padStart(3, "0")}`;
}
