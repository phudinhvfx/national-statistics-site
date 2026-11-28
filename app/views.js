// Page renderers for Nations in Numbers.
// Each view is a function that takes the dataset and returns an HTML string.
// The dataset rows are the compact arrays from data.js; COL names the columns.

import { COL, TREND_YEARS, TREND_KEYS } from "./schema.js";
import { fmtInt, fmtCompact, fmtMoney, fmt1, fmtPct, fmtArea, fmtDensity, ordinal, esc } from "./format.js";
import { hbars, pairedBars, vsWorld, lineChart, sparkline } from "./charts.js";

// Position of each trend indicator inside a trends.js series.
const TREND_INDEX = { pop: 0, gdp: 1, gdppc: 2, life: 3 };

// Year-on-year change from a ten-year series: the latest non-null year
// against the previous non-null year. Returns null when fewer than two
// values exist (for the four places whose GDP is 2023, that is 2023 vs 2022).
export function yoyOf(values) {
  const idx = values.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0);
  if (idx.length < 2) return null;
  const to = idx[idx.length - 1];
  const from = idx[idx.length - 2];
  const a = values[from];
  const b = values[to];
  if (!a) return null;
  return { pct: (b - a) / a, fromYear: TREND_YEARS[from], toYear: TREND_YEARS[to] };
}

export function yoyText(yoy) {
  if (!yoy) return "no earlier value";
  const sign = yoy.pct >= 0 ? "+" : "";
  return `${sign}${(yoy.pct * 100).toFixed(1)}% vs ${yoy.fromYear}`;
}

// Percent change over the whole 2015-2024 span, for the movers lists.
function spanText(change, isYears) {
  if (isYears) {
    const sign = change >= 0 ? "+" : "";
    return `${sign}${change.toFixed(1)} yrs`;
  }
  const sign = change >= 0 ? "+" : "";
  return `${sign}${(change * 100).toFixed(1)}%`;
}

// Every indicator the site shows, in display order.
export const INDICATORS = [
  { key: "pop", label: "Population", short: "Population", unit: "people", format: fmtInt, chart: fmtCompact },
  { key: "gdp", label: "GDP", short: "GDP", unit: "current US$", format: fmtMoney, chart: fmtMoney },
  { key: "gdppc", label: "GDP per capita", short: "GDP / capita", unit: "current US$", format: fmtMoney, chart: fmtMoney },
  { key: "life", label: "Life expectancy", short: "Life exp.", unit: "years", format: (n) => fmt1(n) + " yrs", chart: (n) => fmt1(n) + " yrs" },
  { key: "area", label: "Land area", short: "Area", unit: "sq km", format: fmtArea, chart: (n) => fmtCompact(n) + " km²", card: (n) => fmtCompact(n) + " km²" },
  { key: "density", label: "Population density", short: "Density", unit: "people per sq km", format: (n, row) => fmtDensity(row[COL.pop], row[COL.area]), chart: (n) => fmt1(n) + "/km²" },
  { key: "urban", label: "Urban population", short: "Urban", unit: "% of population", format: fmtPct, chart: fmtPct },
  { key: "net", label: "Internet users", short: "Internet", unit: "% of population", format: fmtPct, chart: fmtPct },
];

export const REGIONS = [
  "East Asia & Pacific",
  "Europe & Central Asia",
  "Latin America & Caribbean",
  "Middle East, North Africa, Afghanistan & Pakistan",
  "North America",
  "South Asia",
  "Sub-Saharan Africa",
];

export function countryUrl(code) {
  return "#/country/" + code;
}

export function compareUrl(a, b) {
  return "#/compare?a=" + a + "&b=" + b;
}

// The value of an indicator for a row; density is derived, the rest are columns.
export function indicatorValue(row, key) {
  if (key === "density") {
    if (!row[COL.pop] || !row[COL.area]) return null;
    return row[COL.pop] / row[COL.area];
  }
  return row[COL[key]];
}

// Rank of a country (1-based, highest first) on an indicator; null when no value.
export function rankOf(rows, code, key) {
  const sorted = rows
    .filter((r) => indicatorValue(r, key) !== null)
    .sort((a, b) => indicatorValue(b, key) - indicatorValue(a, key));
  const at = sorted.findIndex((r) => r[COL.code] === code);
  return at === -1 ? null : at + 1;
}

// Median of the non-null values of an indicator.
export function medianOf(rows, key) {
  const vals = rows.map((r) => indicatorValue(r, key)).filter((v) => v !== null).sort((a, b) => a - b);
  if (!vals.length) return null;
  const mid = Math.floor(vals.length / 2);
  return vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
}

// World totals from the dataset itself: nothing here is typed in by hand.
export function worldTotals(rows) {
  const pop = rows.reduce((s, r) => s + r[COL.pop], 0);
  const gdp = rows.reduce((s, r) => s + r[COL.gdp], 0);
  const area = rows.reduce((s, r) => s + (r[COL.area] || 0), 0);
  return {
    pop,
    gdp,
    area,
    density: area ? pop / area : null,
    medianLife: medianOf(rows, "life"),
    medianGdppc: medianOf(rows, "gdppc"),
    medianUrban: medianOf(rows, "urban"),
    medianNet: medianOf(rows, "net"),
  };
}

function statCard(label, value, sub, extra) {
  return `<div class="stat-card"><div class="stat-label">${esc(label)}</div><div class="stat-value">${value}</div>${extra || ""}<div class="stat-sub">${sub || ""}</div></div>`;
}

// The small trend line and year-on-year line inside a stat card, for the
// four indicators that have a 2015-2024 series. Returns "" when the series
// has too few values to say anything.
function trendExtra(series) {
  if (!series) return "";
  const spark = sparkline(series);
  const yoy = yoyOf(series);
  if (!spark && !yoy) return "";
  return `${spark}<div class="stat-yoy">${yoy ? yoyText(yoy) : "no earlier value"}</div>`;
}

// A world trend chart (line chart plus its caption) for one indicator key.
// Exported so the home page pills can re-render it without a full reload.
export function worldTrendChart(world, key) {
  const ind = INDICATORS.find((x) => x.key === key);
  const points = TREND_YEARS.map((year, i) => ({ year, value: world[key][i] }));
  const chart = lineChart(points, { format: ind.chart });
  const first = points.find((p) => p.value !== null);
  const last = [...points].reverse().find((p) => p.value !== null);
  const change = first && last && first.value ? (last.value - first.value) / first.value : null;
  // The pandemic dip is real in GDP, GDP per capita and life expectancy
  // (2020-2021 below 2019); population kept growing, so say so only when
  // the numbers show it.
  const dipped = world[key][5] < world[key][4] && world[key][6] < world[key][4];
  const caption =
    change === null
      ? ""
      : `<p>${ind.label} ${change >= 0 ? "grew" : "fell"} from ${ind.chart(first.value)} in ${first.year} to ${ind.chart(last.value)} in ${last.year} (${spanText(change, false)}).${dipped ? " The dip in 2020–2021 is the pandemic years, visible here in the world totals." : ""}</p>`;
  return `<div class="chart-card" id="world-trend-chart">${chart}</div>${caption}`;
}

function sectionHead(title, blurb, link) {
  return `<div class="section-head"><h2>${esc(title)}</h2>${blurb ? `<p>${blurb}</p>` : ""}${link || ""}</div>`;
}

function sourceNote() {
  return `<p class="source-note">Figures: World Bank, World Development Indicators, 2024. GDP is in current US dollars; GDP for Channel Islands, Isle of Man, Greenland and San Marino is 2023. A dash means the World Bank reports no value. See <a href="#/sources">Sources &amp; methods</a>.</p>`;
}

function topList(rows, key, n, format) {
  const sorted = rows
    .filter((r) => indicatorValue(r, key) !== null)
    .sort((a, b) => indicatorValue(b, key) - indicatorValue(a, key))
    .slice(0, n);
  return `<ol class="leader-list">${sorted
    .map(
      (r) =>
        `<li><a href="${countryUrl(r[COL.code])}">${esc(r[COL.name])}</a><span>${format(indicatorValue(r, key), r)}</span></li>`
    )
    .join("")}</ol>`;
}

// ---------------------------------------------------------------- home
export function homeView(rows, world, movers) {
  const totals = worldTotals(rows);
  const topPop = [...rows].sort((a, b) => b[COL.pop] - a[COL.pop]).slice(0, 10);
  const topGdp = [...rows].sort((a, b) => b[COL.gdp] - a[COL.gdp]).slice(0, 10);
  const popChart = hbars(
    topPop.map((r) => ({
      label: r[COL.name],
      value: r[COL.pop],
      display: fmtCompact(r[COL.pop]),
      href: countryUrl(r[COL.code]),
    }))
  );
  const gdpChart = hbars(
    topGdp.map((r) => ({
      label: r[COL.name],
      value: r[COL.gdp],
      display: fmtMoney(r[COL.gdp]),
      href: countryUrl(r[COL.code]),
    }))
  );
  const regions = REGIONS.map((region) => {
    const count = rows.filter((r) => r[COL.region] === region).length;
    return `<a class="region-card" href="#/rankings?region=${encodeURIComponent(region)}"><span class="region-name">${esc(region)}</span><span class="region-count">${count} countries</span></a>`;
  }).join("");
  // Biggest movers 2015-2024: three columns, five countries each.
  const byCode = new Map(rows.map((r) => [r[COL.code], r]));
  const moverCol = (key, title, isYears, format) => {
    const items = movers[key]
      .map(([code, change, start, end]) => {
        const row = byCode.get(code);
        if (!row) return "";
        return `<li><a href="${countryUrl(code)}">${esc(row[COL.name])}</a><span>${spanText(change, isYears)} · ${format(start)} → ${format(end)}</span></li>`;
      })
      .join("");
    return `<div><h3>${esc(title)}</h3><ol class="leader-list">${items}</ol></div>`;
  };
  const trendPills = TREND_KEYS.map(
    (key) =>
      `<button type="button" class="trend-pill${key === "pop" ? " active" : ""}" data-ind="${key}">${esc(INDICATORS.find((x) => x.key === key).label)}</button>`
  ).join("");
  // One-line read of 2024, computed from the world series and the movers:
  // world population and GDP year-on-year, plus the fastest-growing
  // economy of the decade. Nothing here is typed in by hand.
  const insight = (() => {
    const py = yoyOf(world.pop);
    const gy = yoyOf(world.gdp);
    const m = movers.gdp[0];
    const mr = m && byCode.get(m[0]);
    if (!py || !gy || !mr) return "";
    const p = (y) => (y.pct >= 0 ? "+" : "") + (y.pct * 100).toFixed(1) + "%";
    return `<p class="insight">In 2024, world population grew ${p(py)} and world GDP grew ${p(gy)} on 2023 — and ${esc(mr[COL.name])}’s economy grew ${spanText(m[1], false)} since 2015, the fastest of any country this decade.</p>`;
  })();
  return `
<section class="hero">
  <p class="eyebrow">204 countries · World Bank 2024</p>
  <h1>Every country, in numbers.</h1>
  <p class="lede">Population, GDP, life expectancy and more for every country on Earth — ranked, compared and explained, with the source and year on every figure.</p>
  <div class="search-box">
    <label for="home-search">Search a country</label>
    <input id="home-search" type="search" placeholder="Type a country name, e.g. Viet Nam…" autocomplete="off">
    <div id="home-search-results" class="search-results" hidden></div>
  </div>
</section>
<section class="stat-grid">
  ${statCard("World population", fmtCompact(totals.pop), "sum of all 204 countries", trendExtra(world.pop))}
  ${statCard("World GDP", fmtMoney(totals.gdp), "current US$, 2024", trendExtra(world.gdp))}
  ${statCard("Median life expectancy", fmt1(totals.medianLife) + " years", "across 204 countries", trendExtra(world.life))}
  ${statCard("Median GDP per capita", fmtMoney(totals.medianGdppc), "current US$, 2024", trendExtra(world.gdppc))}
</section>
${insight}
<section>
  ${sectionHead("The world in ten years", "World totals, 2015–2024. Pick an indicator to see its decade.", `<a class="more-link" href="#/trends">All trends →</a>`)}
  <div class="trend-pills" id="world-trend-pills">${trendPills}</div>
  <div id="world-trend-wrap">${worldTrendChart(world, "pop")}</div>
</section>
<section>
  ${sectionHead("Biggest movers, 2015–2024", "The five fastest climbers of the decade, from the World Bank series 2015–2024.", `<a class="more-link" href="#/trends">See the trends →</a>`)}
  <div class="leaders">
    ${moverCol("pop", "Fastest-growing populations", false, fmtCompact)}
    ${moverCol("gdp", "Fastest-growing economies", false, fmtMoney)}
    ${moverCol("life", "Longest life gains", true, (n) => fmt1(n) + " yrs")}
  </div>
</section>
<section>
  ${sectionHead("Largest populations", "The ten most populous countries in 2024.", `<a class="more-link" href="#/rankings?sort=pop">Full ranking →</a>`)}
  <div class="chart-card">${popChart}</div>
</section>
<section>
  ${sectionHead("Largest economies", "The ten largest economies by GDP in current US dollars, 2024.", `<a class="more-link" href="#/rankings?sort=gdp">Full ranking →</a>`)}
  <div class="chart-card">${gdpChart}</div>
</section>
<section class="leaders">
  <div>
    <h3>Longest lives</h3>
    ${topList(rows, "life", 5, (n) => fmt1(n) + " yrs")}
  </div>
  <div>
    <h3>Richest per person</h3>
    ${topList(rows, "gdppc", 5, fmtMoney)}
  </div>
  <div>
    <h3>Most connected</h3>
    ${topList(rows, "net", 5, fmtPct)}
  </div>
</section>
<section>
  ${sectionHead("Browse by region", "Every country grouped the way the World Bank groups it.")}
  <div class="region-grid">${regions}</div>
</section>
${sourceNote()}`;
}

// ---------------------------------------------------------------- rankings
// The rankings table. trends is the lazy trends.js data (may be null when
// it failed to load): the last column is each country's population
// sparkline for 2015-2024, so the decade is visible while scanning.
export function rankRows(rows, sortKey, dir, region, query, trends) {
  let list = rows.slice();
  if (region) list = list.filter((r) => r[COL.region] === region);
  if (query) {
    const q = query.toLowerCase();
    list = list.filter((r) => r[COL.name].toLowerCase().includes(q) || r[COL.code].toLowerCase() === q);
  }
  const key = sortKey || "pop";
  list.sort((a, b) => {
    const va = indicatorValue(a, key);
    const vb = indicatorValue(b, key);
    if (va === null && vb === null) return 0;
    if (va === null) return 1;
    if (vb === null) return -1;
    return dir === "asc" ? va - vb : vb - va;
  });
  const body = list
    .map((r, i) => {
      const cells = INDICATORS.map((ind) => {
        const v = indicatorValue(r, ind.key);
        return `<td class="num">${v === null ? "—" : ind.format(v, r)}</td>`;
      }).join("");
      const series = trends && trends[r[COL.code]] ? trends[r[COL.code]][TREND_INDEX.pop] : null;
      return `<tr><td class="num">${i + 1}</td><td><a href="${countryUrl(r[COL.code])}">${esc(r[COL.name])}</a><span class="code">${r[COL.code]}</span></td>${cells}<td>${series ? sparkline(series) : ""}</td></tr>`;
    })
    .join("");
  return { html: body, count: list.length };
}

export function rankingsView(rows, state, trends) {
  const { html, count } = rankRows(rows, state.sort, state.dir, state.region, state.query, trends);
  const regionOptions = ["", ...REGIONS]
    .map((region) => `<option value="${esc(region)}" ${region === (state.region || "") ? "selected" : ""}>${region || "All regions"}</option>`)
    .join("");
  const heads = INDICATORS.map((ind) => {
    const active = state.sort === ind.key;
    const arrow = active ? (state.dir === "asc" ? " ▲" : " ▼") : "";
    return `<th data-sort="${ind.key}" class="sortable${active ? " active" : ""}" title="Sort by ${esc(ind.label)}">${esc(ind.short)}${arrow}</th>`;
  }).join("");
  return `
<section>
  <h1>Rankings</h1>
  <p class="lede">All 204 countries, ranked. Click a column to sort; filter by region or search by name.</p>
  <div class="rank-controls">
    <label>Search <input id="rank-query" type="search" placeholder="Country name…" value="${esc(state.query || "")}"></label>
    <label>Region
      <select id="rank-region">${regionOptions}</select>
    </label>
  </div>
  <p class="count-line"><span id="rank-count">${count}</span> countries shown</p>
  <div class="table-wrap">
    <table class="rank-table">
      <thead><tr><th class="num">#</th><th>Country</th>${heads}<th title="Population trend, 2015–2024">Trend ’15–’24</th></tr></thead>
      <tbody id="rank-body">${html}</tbody>
    </table>
  </div>
  ${sourceNote()}
</section>`;
}

// ---------------------------------------------------------------- country
export function countryView(rows, code, trends) {
  const row = rows.find((r) => r[COL.code] === code);
  if (!row) {
    return `<section><h1>Country not found</h1><p class="lede">There is no country with the code “${esc(code)}” in the dataset. <a href="#/rankings">Browse all 204 countries</a>.</p></section>`;
  }
  const totals = worldTotals(rows);
  const seriesFor = (key) => (trends && trends[code] ? trends[code][TREND_INDEX[key]] : null);
  const cards = INDICATORS.map((ind) => {
    const v = indicatorValue(row, ind.key);
    const rank = rankOf(rows, code, ind.key);
    const show = v === null ? "—" : (ind.card || ind.format)(v, row);
    const sub =
      rank === null
        ? ind.unit + " · no value reported"
        : ordinal(rank) + " of 204 · " + ind.unit + (ind.key === "gdp" && row[COL.gdpYear] !== 2024 ? " · " + row[COL.gdpYear] : "");
    const extra = TREND_INDEX[ind.key] !== undefined ? trendExtra(seriesFor(ind.key)) : "";
    return statCard(ind.label, show, sub, extra);
  }).join("");
  // Country against the world median, log scale for the big magnitudes.
  const vsRows = [
    { key: "pop", label: "Population", log: true },
    { key: "gdp", label: "GDP", log: true },
    { key: "gdppc", label: "GDP per capita", log: true },
    { key: "life", label: "Life expectancy", log: false },
    { key: "area", label: "Land area", log: true },
    { key: "urban", label: "Urban population", log: false },
    { key: "net", label: "Internet users", log: false },
  ].map((item) => {
    const ind = INDICATORS.find((x) => x.key === item.key);
    const v = indicatorValue(row, item.key);
    const med = medianOf(rows, item.key);
    const scale = (x) => (item.log ? Math.log10(Math.max(x, 1)) : x);
    const top = Math.max(scale(v || 0), scale(med || 0), 1);
    return {
      label: item.label,
      country: v === null ? 0 : scale(v) / top,
      median: med === null ? 0 : scale(med) / top,
      countryDisplay: v === null ? "—" : ind.chart(v, row),
      medianDisplay: med === null ? "—" : ind.chart(med, row),
    };
  });
  const chart = vsWorld(vsRows, row[COL.name]);
  // Population trend 2015-2024, when the series has enough years.
  const popSeries = seriesFor("pop");
  const popPoints = popSeries
    ? TREND_YEARS.map((year, i) => ({ year, value: popSeries[i] }))
    : [];
  const popChart =
    popPoints.filter((p) => p.value !== null).length >= 2
      ? `<h2>Population, 2015–2024</h2>
  <p>Ten years of population, from the World Bank series. Every figure carries its year; a gap means the World Bank reports no value for that year.</p>
  <div class="chart-card">${lineChart(popPoints, { format: fmtCompact })}</div>
  <p><a class="more-link" href="#/trends?country=${esc(code)}&ind=pop">See all four trends for ${esc(row[COL.name])} →</a></p>`
      : "";
  const peers = rows
    .filter((r) => r[COL.region] === row[COL.region] && r[COL.code] !== code)
    .sort((a, b) => Math.abs(a[COL.pop] - row[COL.pop]) - Math.abs(b[COL.pop] - row[COL.pop]))
    .slice(0, 8);
  const peerLinks = peers
    .map((r) => `<li><a href="${countryUrl(r[COL.code])}">${esc(r[COL.name])}</a><span>${fmtCompact(r[COL.pop])} people</span></li>`)
    .join("");
  const biggest = [...rows]
    .filter((r) => r[COL.region] === row[COL.region])
    .sort((a, b) => b[COL.pop] - a[COL.pop])[0];
  return `
<section>
  <p class="eyebrow">${esc(row[COL.region])} · ${esc(row[COL.code])}</p>
  <h1>${esc(row[COL.name])}</h1>
  <p class="lede">National statistics for ${esc(row[COL.name])} in 2024, from the World Bank.</p>
  <div class="stat-grid">${cards}</div>
  <h2>${esc(row[COL.name])} against the world median</h2>
  <p>Each bar is scaled to the larger of the two values (log scale for population, GDP and area, so a country 100 times the median still fits). The grey bar is the median country.</p>
  <div class="chart-card">${chart}</div>
  ${popChart}
  <div class="country-cols">
    <div>
      <h3>Where it ranks</h3>
      <ol class="leader-list">
        ${INDICATORS.map((ind) => {
          const rank = rankOf(rows, code, ind.key);
          return `<li><span>${esc(ind.label)}</span><span>${rank === null ? "—" : ordinal(rank) + " of 204"}</span></li>`;
        }).join("")}
      </ol>
    </div>
    <div>
      <h3>More from ${esc(row[COL.region])}</h3>
      <ol class="leader-list">${peerLinks}</ol>
      <p><a class="more-link" href="${compareUrl(code, biggest[COL.code])}">Compare with ${esc(biggest[COL.name])} →</a></p>
      <p><a class="more-link" href="${compareUrl(code, "USA")}">Compare with the United States →</a></p>
    </div>
  </div>
  ${sourceNote()}
</section>`;
}

// ---------------------------------------------------------------- compare
export function compareView(rows, aCode, bCode, trends) {
  const byCode = new Map(rows.map((r) => [r[COL.code], r]));
  const a = byCode.get(aCode) || byCode.get("USA");
  const b = byCode.get(bCode) || byCode.get("CHN");
  const options = [...rows]
    .sort((x, y) => x[COL.name].localeCompare(y[COL.name]))
    .map((r) => `<option value="${r[COL.code]}">${esc(r[COL.name])}</option>`)
    .join("");
  const pairs = INDICATORS.map((ind) => {
    const va = indicatorValue(a, ind.key);
    const vb = indicatorValue(b, ind.key);
    const top = Math.max(va || 0, vb || 0, 1);
    return {
      label: ind.label,
      a: va === null ? 0 : va / top,
      b: vb === null ? 0 : vb / top,
      aDisplay: va === null ? "—" : ind.chart(va, a),
      bDisplay: vb === null ? "—" : ind.chart(vb, b),
    };
  });
  const tableRows = INDICATORS.map((ind) => {
    const va = indicatorValue(a, ind.key);
    const vb = indicatorValue(b, ind.key);
    const aWin = va !== null && (vb === null || va > vb);
    const bWin = vb !== null && (va === null || vb > va);
    return `<tr><td>${esc(ind.label)}</td><td class="num${aWin ? " winner" : ""}">${va === null ? "—" : ind.format(va, a)}</td><td class="num${bWin ? " winner" : ""}">${vb === null ? "—" : ind.format(vb, b)}</td></tr>`;
  }).join("");
  // Population over the decade, one chart per country, from the same
  // 2015-2024 series behind the Trends page. trends may be null when the
  // lazy module failed to load: then this section is simply left out.
  const trendSection = (() => {
    if (!trends) return "";
    const chartFor = (row) => {
      const series = trends[row[COL.code]] ? trends[row[COL.code]][TREND_INDEX.pop] : null;
      if (!series) return "";
      const points = TREND_YEARS.map((year, i) => ({ year, value: series[i] }));
      return `<div class="chart-card"><h3>${esc(row[COL.name])} — population, 2015–2024</h3>${lineChart(points, { format: fmtCompact })}</div>`;
    };
    return `<h2>Population, 2015–2024</h2>
  <p>Ten years of population for both countries, from the World Bank series. For GDP, GDP per capita or life expectancy over the same decade, see the <a href="#/trends">Trends page</a>.</p>
  ${chartFor(a)}
  ${chartFor(b)}`;
  })();
  return `
<section>
  <h1>Compare countries</h1>
  <p class="lede">Pick two countries and see every indicator side by side. The bold figure wins each row.</p>
  <div class="compare-pickers">
    <label>Country A
      <select id="compare-a">${options.replace(`value="${a[COL.code]}"`, `value="${a[COL.code]}" selected`)}</select>
    </label>
    <button id="compare-swap" type="button">Swap</button>
    <label>Country B
      <select id="compare-b">${options.replace(`value="${b[COL.code]}"`, `value="${b[COL.code]}" selected`)}</select>
    </label>
  </div>
  <div class="chart-card">${pairedBars(pairs, a[COL.name], b[COL.name])}</div>
  ${trendSection}
  <div class="table-wrap">
    <table class="rank-table compare-table">
      <thead><tr><th>Indicator</th><th class="num">${esc(a[COL.name])}</th><th class="num">${esc(b[COL.name])}</th></tr></thead>
      <tbody>${tableRows}</tbody>
    </table>
  </div>
  <p><a class="more-link" href="${countryUrl(a[COL.code])}">${esc(a[COL.name])} in full →</a> &nbsp; <a class="more-link" href="${countryUrl(b[COL.code])}">${esc(b[COL.name])} in full →</a></p>
  ${sourceNote()}
</section>`;
}

// ---------------------------------------------------------------- trends
export function trendsView(rows, trends, code, indKey) {
  const byCode = new Map(rows.map((r) => [r[COL.code], r]));
  const row = byCode.get(code) || byCode.get("USA");
  const ind = INDICATORS.find((x) => x.key === indKey) || INDICATORS[0];
  const options = [...rows]
    .sort((x, y) => x[COL.name].localeCompare(y[COL.name]))
    .map((r) => `<option value="${r[COL.code]}">${esc(r[COL.name])}</option>`)
    .join("");
  const pills = TREND_KEYS.map(
    (key) =>
      `<button type="button" class="trend-pill${key === ind.key ? " active" : ""}" data-ind="${key}">${esc(INDICATORS.find((x) => x.key === key).label)}</button>`
  ).join("");
  const series = trends && trends[row[COL.code]] ? trends[row[COL.code]][TREND_INDEX[ind.key]] : null;
  let body = "";
  if (!series || series.filter((v) => v !== null).length < 2) {
    body = `<p class="no-data">The World Bank reports too few yearly values for ${esc(ind.label.toLowerCase())} in ${esc(row[COL.name])} to draw a trend.</p>`;
  } else {
    const points = TREND_YEARS.map((year, i) => ({ year, value: series[i] }));
    const tableRows = points
      .map((p, i) => {
        const prev = i > 0 ? points[i - 1].value : null;
        const change =
          p.value !== null && prev !== null && prev
            ? `${p.value >= prev ? "+" : ""}${(((p.value - prev) / prev) * 100).toFixed(1)}%`
            : "—";
        return `<tr><td class="num">${p.year}</td><td class="num">${p.value === null ? "—" : ind.format(p.value, row)}</td><td class="num">${change}</td></tr>`;
      })
      .join("");
    body = `<div class="chart-card">${lineChart(points, { format: ind.chart })}</div>
  <div class="table-wrap">
    <table class="rank-table">
      <thead><tr><th class="num">Year</th><th class="num">${esc(ind.label)}</th><th class="num">Change vs previous year</th></tr></thead>
      <tbody>${tableRows}</tbody>
    </table>
  </div>`;
  }
  return `
<section>
  <h1>Trends, 2015–2024</h1>
  <p class="lede">Ten years of ${esc(ind.label.toLowerCase())} for ${esc(row[COL.name])}, from the World Bank series. Pick another country or indicator to see its decade.</p>
  <div class="trend-controls">
    <label>Country
      <select id="trend-country">${options.replace(`value="${row[COL.code]}"`, `value="${row[COL.code]}" selected`)}</select>
    </label>
  </div>
  <div class="trend-pills" id="trend-pills">${pills}</div>
  ${body}
  <p><a class="more-link" href="${countryUrl(row[COL.code])}">${esc(row[COL.name])} in full →</a></p>
  <p class="source-note">Series: World Bank, World Development Indicators, 2015–2024. A dash means the World Bank reports no value for that year. See <a href="#/sources">Sources &amp; methods</a>.</p>
</section>`;
}

// ---------------------------------------------------------------- sources
export function sourcesView(rows) {
  const totals = worldTotals(rows);
  return `
<section class="narrow">
  <h1>Sources &amp; methods</h1>
  <p class="lede">Where every figure comes from, what it means, and what is missing.</p>
  <h2>Source</h2>
  <p>Every figure on this site comes from the World Bank's World Development Indicators, the standard public dataset for national statistics, as published in 2024. The dataset was read on 26 November 2026. Figures are shown as the World Bank reports them; nothing is estimated or modelled by this site.</p>
  <h2>Indicators</h2>
  <ul class="method-list">
    <li><strong>Population</strong> — total population, mid-year estimate, 2024.</li>
    <li><strong>GDP</strong> — gross domestic product in current US dollars, 2024 (2023 for Channel Islands, Isle of Man, Greenland and San Marino, the latest the World Bank reports).</li>
    <li><strong>GDP per capita</strong> — GDP divided by mid-year population, current US dollars, 2024.</li>
    <li><strong>Life expectancy</strong> — life expectancy at birth, years, 2024.</li>
    <li><strong>Land area</strong> — a country's total area in square kilometres, 2024.</li>
    <li><strong>Population density</strong> — population divided by land area, computed on this site from the two figures above.</li>
    <li><strong>Urban population</strong> — share of the population living in urban areas, percent, 2024.</li>
    <li><strong>Internet users</strong> — share of the population using the internet, percent, 2024.</li>
  </ul>
  <h2>Trends, 2015–2024</h2>
  <p>The Trends page, the sparklines and the year-on-year changes draw on the same World Development Indicators figures for 2015 to 2024, for population, GDP, GDP per capita and life expectancy. The series was read on 27 November 2026. A year-on-year change compares the latest year the World Bank reports with the year before it (for the four places whose GDP is 2023, that is 2023 against 2022). The world totals on the home page carry those four places' 2023 GDP and GDP per capita forward into 2024, so the trend ends where the home page totals stand; the four places are Channel Islands, Isle of Man, Greenland and San Marino. The one-line read of 2024 on the home page is computed from the same world series and the fastest-growing economy of the decade. The Rankings table carries a population sparkline for 2015–2024 beside every country, and the Compare page charts both countries' population over the same decade.</p>
  <h2>Coverage</h2>
  <p>The site covers ${rows.length} countries and territories — every place the World Bank reports population, GDP and life expectancy for. World totals on the home page are the sums of those ${rows.length} places: world population ${fmtCompact(totals.pop)} and world GDP ${fmtMoney(totals.gdp)}. A dash in a table means the World Bank reports no value for that indicator (most often internet use in small territories).</p>
  <h2>How the site works</h2>
  <p>This is a static site: every page, figure and chart is a file shipped with it, and it makes no network request at all. The dataset loads after the first paint so the page appears at once, and the ten-year series loads only when a page needs it (a country page or the Trends page), so it does not slow the first load. Rankings sort in your browser; nothing you type leaves your device.</p>
  <p><a class="more-link" href="#/">Back to the home page →</a></p>
</section>`;
}
