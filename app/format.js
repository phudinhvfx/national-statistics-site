// Number formatting for Nations in Numbers.
// Written by hand on purpose: every formatter is deterministic, with no
// dependence on the runtime locale, so the same figures always print the same.

const GROUP = /(\d)(?=(\d{3})+(?!\d))/g;

// 1,234,567 — plain integer with thousands separators.
export function fmtInt(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const s = String(Math.round(n));
  const neg = s.startsWith("-");
  const digits = neg ? s.slice(1) : s;
  return (neg ? "-" : "") + digits.replace(GROUP, "$1,");
}

// 1.45B, 340.0M, 9646 — compact with one decimal, except small values raw.
export function fmtCompact(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const abs = Math.abs(n);
  if (abs >= 1e12) return trim1(n / 1e12) + "T";
  if (abs >= 1e9) return trim1(n / 1e9) + "B";
  if (abs >= 1e6) return trim1(n / 1e6) + "M";
  if (abs >= 1e3) return trim1(n / 1e3) + "K";
  return String(Math.round(n));
}

function trim1(x) {
  const r = Math.round(x * 10) / 10;
  return String(r).endsWith(".0") ? String(Math.round(r)) : r.toFixed(1);
}

// $29.30T, $4,717 — money in current US dollars.
export function fmtMoney(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return "$" + fmtCompact(n);
}

// 72.2, 35.4 — one decimal, or an em dash when missing.
export function fmt1(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return (Math.round(n * 10) / 10).toFixed(1);
}

// 82.0% — a percent with one decimal.
export function fmtPct(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return fmt1(n) + "%";
}

// 3,287,263 km² — land area.
export function fmtArea(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return fmtInt(n) + " km²";
}

// 45.2 — people per square kilometre, one decimal.
export function fmtDensity(pop, area) {
  if (!pop || !area) return "—";
  return fmt1(pop / area);
}

// 1st, 2nd, 3rd, 4th — ordinal rank.
export function ordinal(n) {
  if (n === null || n === undefined) return "—";
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return n + "th";
  if (n % 10 === 1) return n + "st";
  if (n % 10 === 2) return n + "nd";
  if (n % 10 === 3) return n + "rd";
  return n + "th";
}

// Escape text for HTML so country names can never break the page.
export function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
