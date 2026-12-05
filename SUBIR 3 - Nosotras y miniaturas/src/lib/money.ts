export type Currency = "DOP" | "USD";

export function formatMoney(cents: number | null | undefined, currency: Currency) {
  if (cents == null) return "—";
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/** "1,250.50" → 125050. Devuelve null si está vacío. */
export function parseMoneyToCents(input: FormDataEntryValue | null): number | null {
  if (input == null) return null;
  const raw = String(input).replace(/[^\d.]/g, "");
  if (!raw) return null;
  const value = Math.round(Number.parseFloat(raw) * 100);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function centsToInput(cents: number | null | undefined) {
  return cents == null ? "" : (cents / 100).toFixed(2);
}
