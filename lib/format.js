const nairaFormatter = new Intl.NumberFormat("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-NG", {
  maximumFractionDigits: 2,
});

/**
 * Convert any user input into a finite number.
 * Returns 0 for empty or unusable values so totals never become NaN.
 */
export function toNumber(value) {
  if (value === null || value === undefined || value === "") return 0;
  const cleaned = String(value).replace(/,/g, "").trim();
  if (cleaned === "") return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Format a value as Nigerian Naira, e.g. ₦1,234,567.50 */
export function formatNaira(value) {
  const amount = Number.isFinite(Number(value)) ? Number(value) : 0;
  const sign = amount < 0 ? "-" : "";
  return `${sign}₦${nairaFormatter.format(Math.abs(amount))}`;
}

/** Format a plain number using Nigerian grouping, e.g. 1,234.5 */
export function formatNumber(value) {
  const amount = Number.isFinite(Number(value)) ? Number(value) : 0;
  return numberFormatter.format(amount);
}

/** Format a percentage value that is already on a 0–100 scale. */
export function formatPercent(value, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "—";
  }
  return `${Number(value).toFixed(digits)}%`;
}

/** Format an ISO timestamp as a friendly Nigerian date and time. */
export function formatDateTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/** Format an ISO timestamp as a short date. */
export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
  }).format(date);
}

/** Round a number to kobo (2 decimal places) without floating point noise. */
export function roundMoney(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 0;
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}
