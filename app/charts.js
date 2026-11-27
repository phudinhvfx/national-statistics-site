// Inline SVG charts for Nations in Numbers.
// Every chart is plain SVG built as a string: no library, no canvas, no network.
// Colours: steel blue for ordinary bars, amber for the highlighted country.

import { esc } from "./format.js";

const BLUE = "#2f6f9f";
const AMBER = "#e8a33d";
const INK = "#1c2b36";
const MUTED = "#5b6b78";
const TRACK = "#e6ebef";

// Line chart: one series over years, as an SVG polyline with axes.
// points: [{ year, value }] where value may be null (a gap breaks the line).
// opts: width, height, color, format (a function that prints a value).
export function lineChart(points, opts = {}) {
  const width = opts.width || 760;
  const height = opts.height || 300;
  const color = opts.color || BLUE;
  const format = opts.format || ((v) => String(v));
  const padL = 64, padR = 76, padT = 16, padB = 30;
  const vals = points.map((p) => p.value).filter((v) => v !== null);
  if (vals.length < 2) {
    return `<p class="no-data">Not enough yearly values to draw a trend — the World Bank reports too few years for this series.</p>`;
  }
  let min = Math.min(...vals);
  let max = Math.max(...vals);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.08;
  min -= pad;
  max += pad;
  const n = points.length;
  const x = (i) => padL + (i / (n - 1)) * (width - padL - padR);
  const y = (v) => padT + (1 - (v - min) / (max - min)) * (height - padT - padB);
  // Four horizontal gridlines with value labels.
  let grid = "";
  for (let g = 0; g <= 3; g++) {
    const v = min + ((max - min) * g) / 3;
    const gy = y(v);
    grid += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${width - padR}" y2="${gy.toFixed(1)}" stroke="${TRACK}" stroke-width="1" />` +
      `<text x="${padL - 8}" y="${(gy + 4).toFixed(1)}" class="axis-label" text-anchor="end">${esc(format(v))}</text>`;
  }
  // Year labels on the x axis.
  const years = points
    .map((p, i) => `<text x="${x(i).toFixed(1)}" y="${height - 8}" class="axis-label" text-anchor="middle">${p.year}</text>`)
    .join("");
  // The line itself, broken wherever a year has no value.
  let d = "";
  let open = false;
  points.forEach((p, i) => {
    if (p.value === null) { open = false; return; }
    d += (open ? " L" : "M") + x(i).toFixed(1) + "," + y(p.value).toFixed(1);
    open = true;
  });
  const dots = points
    .filter((p) => p.value !== null)
    .map((p, i) => {
      const idx = points.indexOf(p);
      return `<circle cx="${x(idx).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="3.4" fill="${color}" />`;
    })
    .join("");
  const first = points.find((p) => p.value !== null);
  const last = [...points].reverse().find((p) => p.value !== null);
  const firstLabel = `<text x="${(x(points.indexOf(first)) + 8).toFixed(1)}" y="${(y(first.value) - 8).toFixed(1)}" class="chart-value">${esc(format(first.value))}</text>`;
  const lastLabel = `<text x="${(x(points.indexOf(last)) - 8).toFixed(1)}" y="${(y(last.value) - 8).toFixed(1)}" class="chart-value" text-anchor="end">${esc(format(last.value))}</text>`;
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Line chart, ${points[0].year} to ${points[points.length - 1].year}">${grid}${years}<path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />${dots}${firstLabel}${lastLabel}</svg>`;
}

// Tiny sparkline: a series of values (may contain nulls) as one small SVG.
// Bridges over gaps; returns "" when fewer than two values exist.
export function sparkline(values, opts = {}) {
  const width = opts.width || 120;
  const height = opts.height || 32;
  const pts = values.map((v, i) => [i, v]).filter(([, v]) => v !== null);
  if (pts.length < 2) return "";
  const vs = pts.map(([, v]) => v);
  let min = Math.min(...vs);
  let max = Math.max(...vs);
  if (min === max) { min -= 1; max += 1; }
  const n = values.length;
  const x = (i) => (i / (n - 1)) * (width - 4) + 2;
  const y = (v) => 3 + (1 - (v - min) / (max - min)) * (height - 6);
  const d = pts.map(([i, v], k) => (k ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1)).join(" ");
  const last = pts[pts.length - 1];
  return `<svg class="sparkline" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Trend 2015 to 2024"><path d="${d}" fill="none" stroke="${BLUE}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" /><circle cx="${x(last[0]).toFixed(1)}" cy="${y(last[1]).toFixed(1)}" r="2.6" fill="${AMBER}" /></svg>`;
}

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
