/** Display formatting for Takaful UK figures. All money is GBP, en-GB. */

const gbpWhole = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});

const gbpPence = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const gbpCompact = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  notation: "compact",
  maximumFractionDigits: 1,
});

const integer = new Intl.NumberFormat("en-GB");

/** £13,900 — or £38.50 when the amount has pence. Pass `pence: true` to always show pence. */
export function formatGBP(amount: number, opts?: { pence?: boolean }) {
  const hasPence = Math.round(amount * 100) % 100 !== 0;
  return opts?.pence || hasPence ? gbpPence.format(amount) : gbpWhole.format(amount);
}

/** £482K, for chart axes only. Values and tooltips use formatGBP. */
export function formatGBPCompact(amount: number) {
  return gbpCompact.format(amount);
}

export function formatCount(value: number) {
  return integer.format(value);
}

/** 97.1% — `value` is a ratio (0.971) unless `isPercent` is set. */
export function formatPercent(value: number, opts?: { digits?: number; isPercent?: boolean }) {
  const pct = opts?.isPercent ? value : value * 100;
  return `${pct.toFixed(opts?.digits ?? 1)}%`;
}

/** 5.2× */
export function formatMultiple(value: number, digits = 1) {
  return `${value.toFixed(digits)}×`;
}

/** "+4.1%" / "−2.5%" with a true minus sign. */
export function formatSignedPercent(value: number, digits = 1) {
  let sign = "";
  if (value > 0) sign = "+";
  if (value < 0) sign = "−";
  return `${sign}${Math.abs(value).toFixed(digits)}%`;
}

/**
 * "21 Jul 2026, 14:05" for ISO timestamps; seeded demo dates (already human-readable) pass through unchanged.
 */
export function formatDateTime(value: string | undefined) {
  if (!value) return "";
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Sort key for mixed ISO and "20 Jul 2026, 11:42" dates. Unparseable values sort last. */
export function dateSortKey(value: string | undefined) {
  if (!value) return 0;
  const parsed = Date.parse(value.replace(",", ""));
  return Number.isNaN(parsed) ? 0 : parsed;
}
