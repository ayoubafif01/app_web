const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export function formatPrice(amount: number | null | undefined, currency = "EUR") {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "—";
  if (currency === "EUR") return euro.format(amount);
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount);
}

/** Accepte "49", "49,90", "49.90", "49,90 €". Renvoie null si invalide. */
export function parsePriceInput(raw: string): number | null {
  const cleaned = raw.replace(/[€\s ]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0 || value > 100000) return null;
  return Math.round(value * 100) / 100;
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "jamais";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Paris",
  }).format(new Date(iso));
}
