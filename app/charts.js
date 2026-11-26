// Inline SVG charts for Nations in Numbers.
// Every chart is plain SVG built as a string: no library, no canvas, no network.
// Colours: steel blue for ordinary bars, amber for the highlighted country.

import { esc } from "./format.js";

const BLUE = "#2f6f9f";
const AMBER = "#e8a33d";
const INK = "#1c2b36";
const MUTED = "#5b6b78";
const TRACK = "#e6ebef";

// Horizontal bars: one row per item.
// items: [{ label, value, display, href, highlight }]
// value is the number that sets the bar length; display is the printed text.
export function hbars(items, opts = {}) {
  const width = opts.width || 760;
  const rowH = opts.rowH || 34;
  const labelW = opts.labelW || 190;
  const valueW = opts.valueW || 86;
  const height = items.length * rowH + 8;
  const max = Math.max(...items.map((i) => i.value), 1);
  const barX = labelW;
  const barW = width - labelW - valueW;
  const rows = items
    .map((item, i) => {
      const y = 8 + i * rowH;
      const cy = y + rowH / 2;
      const w = Math.max(2, (item.value / max) * barW);
      const fill = item.highlight ? AMBER : BLUE;
      const label = item.href
        ? `<a href="${esc(item.href)}"><text x="0" y="${cy + 4}" class="chart-label chart-link">${esc(item.label)}</text></a>`
        : `<text x="0" y="${cy + 4}" class="chart-label">${esc(item.label)}</text>`;
      return (
        `<text x="${labelW - 34}" y="${cy + 4}" class="chart-rank">${i + 1}</text>` +
        label +
        `<rect x="${barX}" y="${y + 7}" width="${TRACK ? barW : 0}" height="16" rx="3" fill="${TRACK}" />` +
        `<rect x="${barX}" y="${y + 7}" width="${w.toFixed(1)}" height="16" rx="3" fill="${fill}" />` +
        `<text x="${barX + barW + 8}" y="${cy + 4}" class="chart-value">${esc(item.display)}</text>`
      );
    })
    .join("");
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Bar chart">${rows}</svg>`;
}

// Paired bars for comparing two countries on several indicators.
// pairs: [{ label, a, b, aDisplay, bDisplay }] where a and b are 0..1 shares
// of the larger value, already normalised by the caller.
export function pairedBars(pairs, aName, bName) {
  const width = 760;
  const rowH = 52;
  const labelW = 150;
  const barW = width - labelW - 130;
  const height = 30 + pairs.length * rowH;
  const head =
    `<text x="${labelW}" y="20" class="chart-key"><tspan fill="${BLUE}">■</tspan> ${esc(aName)}</text>` +
    `<text x="${labelW + 190}" y="20" class="chart-key"><tspan fill="${AMBER}">■</tspan> ${esc(bName)}</text>`;
  const rows = pairs
    .map((p, i) => {
      const y = 30 + i * rowH;
      const cy = y + rowH / 2;
      const wa = Math.max(2, p.a * barW);
      const wb = Math.max(2, p.b * barW);
      return (
        `<text x="0" y="${cy - 6}" class="chart-label">${esc(p.label)}</text>` +
        `<rect x="${labelW}" y="${y + 2}" width="${wa.toFixed(1)}" height="13" rx="3" fill="${BLUE}" />` +
        `<text x="${labelW + wa + 6}" y="${y + 13}" class="chart-value">${esc(p.aDisplay)}</text>` +
        `<rect x="${labelW}" y="${y + 22}" width="${wb.toFixed(1)}" height="13" rx="3" fill="${AMBER}" />` +
        `<text x="${labelW + wb + 6}" y="${y + 33}" class="chart-value">${esc(p.bDisplay)}</text>`
      );
    })
    .join("");
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Comparison chart">${head}${rows}</svg>`;
}

// Country against the world median, one diverging bar per indicator.
// rows: [{ label, country, median, countryDisplay, medianDisplay }]
// country and median are 0..1 shares of the larger of the two.
export function vsWorld(rows, countryName) {
  const width = 760;
  const rowH = 52;
  const labelW = 170;
  const barW = width - labelW - 130;
  const height = 30 + rows.length * rowH;
  const head =
    `<text x="${labelW}" y="20" class="chart-key"><tspan fill="${AMBER}">■</tspan> ${esc(countryName)}</text>` +
    `<text x="${labelW + 220}" y="20" class="chart-key"><tspan fill="${MUTED}">■</tspan> World median</text>`;
  const body = rows
    .map((r, i) => {
      const y = 30 + i * rowH;
      const wc = Math.max(2, r.country * barW);
      const wm = Math.max(2, r.median * barW);
      return (
        `<text x="0" y="${y + 14}" class="chart-label">${esc(r.label)}</text>` +
        `<rect x="${labelW}" y="${y + 2}" width="${wc.toFixed(1)}" height="13" rx="3" fill="${AMBER}" />` +
        `<text x="${labelW + wc + 6}" y="${y + 13}" class="chart-value">${esc(r.countryDisplay)}</text>` +
        `<rect x="${labelW}" y="${y + 22}" width="${wm.toFixed(1)}" height="13" rx="3" fill="${MUTED}" />` +
        `<text x="${labelW + wm + 6}" y="${y + 33}" class="chart-value">${esc(r.medianDisplay)}</text>`
      );
    })
    .join("");
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Country against the world median">${head}${body}</svg>`;
}
