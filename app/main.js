// Nations in Numbers — boot and router.
// The page shell (header, navigation, footer) is static in index.html.
// This module loads the dataset after the first paint, then renders the view
// for the current hash route and wires up the controls on each page.

import { COL, META } from "./schema.js";
import { homeView, rankingsView, rankRows, countryView, compareView, trendsView, sourcesView, countryUrl, worldTrendChart } from "./views.js";
import { esc } from "./format.js";

const view = document.getElementById("view");
const navLinks = [...document.querySelectorAll("[data-route]")];

let rows = null;
let world = null;
let movers = null;
let trendsData = null;
let renderToken = 0;
let rankState = { sort: "pop", dir: "desc", region: "", query: "" };

// The ten-year series is a separate module on purpose: it loads only when
// a page needs trends, so it stays out of the first load. GDP is stored in
// trends.js in millions of dollars to keep that file small; scale it back
// here, so every reader sees current US dollars, as the World Bank reports.
async function loadTrends() {
  if (!trendsData) {
    const mod = await import("./trends.js");
    for (const code in mod.TRENDS) {
      const s = mod.TRENDS[code];
      s[1] = s[1].map((v) => (v === null ? null : v * 1e6));
    }
    trendsData = mod.TRENDS;
  }
  return trendsData;
}

// Parse "#/rankings?sort=gdp&region=..." into { path, query }.
function parseHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, qs] = raw.split("?");
  return { path: path || "", query: new URLSearchParams(qs || "") };
}

function setActiveNav(path) {
  navLinks.forEach((a) => {
    const route = a.getAttribute("data-route");
    a.classList.toggle("active", route === path || (route === "" && path === ""));
  });
}

// Live search on the home page: up to 8 matches, each a link to the country.
function wireHomeSearch() {
  const input = document.getElementById("home-search");
  const box = document.getElementById("home-search-results");
  if (!input || !box) return;
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const hits = rows
      .filter((r) => r[COL.name].toLowerCase().includes(q) || r[COL.code].toLowerCase() === q)
      .slice(0, 8);
    if (!hits.length) {
      box.innerHTML = `<p class="no-result">No country matches “${esc(input.value.trim())}”.</p>`;
    } else {
      box.innerHTML = hits
        .map((r) => `<a href="${countryUrl(r[COL.code])}">${esc(r[COL.name])}<span>${esc(r[COL.region])}</span></a>`)
        .join("");
    }
    box.hidden = false;
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      box.hidden = true;
    }
  });
}

// Rankings controls: search and region filter re-render the table body only,
// so the input keeps focus; column headers re-sort the whole table.
// trends is the lazy series, for the population sparkline column.
function wireRankings(trends) {
  const query = document.getElementById("rank-query");
  const region = document.getElementById("rank-region");
  const body = document.getElementById("rank-body");
  const count = document.getElementById("rank-count");
  if (!query || !region || !body) return;
  const refresh = () => {
    rankState.query = query.value;
    rankState.region = region.value;
    const { html, count: n } = rankRows(rows, rankState.sort, rankState.dir, rankState.region, rankState.query, trends);
    body.innerHTML = html;
    if (count) count.textContent = String(n);
  };
  query.addEventListener("input", refresh);
  region.addEventListener("change", refresh);
  document.querySelectorAll("th.sortable").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.getAttribute("data-sort");
      if (rankState.sort === key) {
        rankState.dir = rankState.dir === "desc" ? "asc" : "desc";
      } else {
        rankState.sort = key;
        rankState.dir = "desc";
      }
      render();
    });
  });
}

// Compare pickers: changing either updates the hash, which re-renders.
function wireCompare() {
  const a = document.getElementById("compare-a");
  const b = document.getElementById("compare-b");
  const swap = document.getElementById("compare-swap");
  if (!a || !b) return;
  const go = () => {
    location.hash = "#/compare?a=" + a.value + "&b=" + b.value;
  };
  a.addEventListener("change", go);
  b.addEventListener("change", go);
  if (swap) {
    swap.addEventListener("click", () => {
      const tmp = a.value;
      a.value = b.value;
      b.value = tmp;
      go();
    });
  }
}

// Trends controls: changing either updates the hash, which re-renders.
function wireTrends() {
  const country = document.getElementById("trend-country");
  const pills = document.getElementById("trend-pills");
  if (!country || !pills) return;
  const ind = () => {
    const active = pills.querySelector(".trend-pill.active");
    return active ? active.getAttribute("data-ind") : "pop";
  };
  country.addEventListener("change", () => {
    location.hash = "#/trends?country=" + country.value + "&ind=" + ind();
  });
  pills.querySelectorAll(".trend-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      location.hash = "#/trends?country=" + country.value + "&ind=" + pill.getAttribute("data-ind");
    });
  });
}

// Home world-trend pills: swap the chart in place, no re-render.
function wireHomeTrends() {
  const pills = document.getElementById("world-trend-pills");
  const wrap = document.getElementById("world-trend-wrap");
  if (!pills || !wrap || !world) return;
  pills.querySelectorAll(".trend-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      pills.querySelectorAll(".trend-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      wrap.innerHTML = worldTrendChart(world, pill.getAttribute("data-ind"));
    });
  });
}

async function render() {
  if (!rows) return;
  const token = ++renderToken;
  const { path, query } = parseHash();
  const [route, ...rest] = path.split("/");
  setActiveNav(route);
  if (route === "" || route === "home") {
    document.title = "Nations in Numbers — National statistics for every country";
    view.innerHTML = homeView(rows, world, movers);
    wireHomeSearch();
    wireHomeTrends();
  } else if (route === "rankings") {
    rankState.sort = query.get("sort") || rankState.sort;
    rankState.region = query.get("region") || "";
    document.title = "Rankings — Nations in Numbers";
    const trends = await loadTrends();
    if (token !== renderToken) return;
    view.innerHTML = rankingsView(rows, rankState, trends);
    wireRankings(trends);
  } else if (route === "country") {
    const code = (query.get("code") || rest[0] || "").toUpperCase();
    const found = rows.find((r) => r[COL.code] === code);
    document.title = (found ? found[COL.name] : "Country not found") + " — Nations in Numbers";
    const trends = await loadTrends();
    if (token !== renderToken) return;
    view.innerHTML = countryView(rows, code, trends);
  } else if (route === "trends") {
    const code = (query.get("country") || "USA").toUpperCase();
    const ind = query.get("ind") || "pop";
    document.title = "Trends, 2015–2024 — Nations in Numbers";
    const trends = await loadTrends();
    if (token !== renderToken) return;
    view.innerHTML = trendsView(rows, trends, code, ind);
    wireTrends();
  } else if (route === "compare") {
    document.title = "Compare countries — Nations in Numbers";
    const trends = await loadTrends();
    if (token !== renderToken) return;
    view.innerHTML = compareView(rows, query.get("a") || "USA", query.get("b") || "CHN", trends);
    wireCompare();
  } else if (route === "sources") {
    document.title = "Sources & methods — Nations in Numbers";
    view.innerHTML = sourcesView(rows);
  } else {
    document.title = "Nations in Numbers — National statistics for every country";
    view.innerHTML = homeView(rows, world, movers);
    wireHomeSearch();
    wireHomeTrends();
  }
  window.scrollTo(0, 0);
}

// The dataset is a separate module on purpose: it loads after the first
// paint, so the first load stays small and the page appears at once.
async function boot() {
  view.innerHTML = `<p class="loading">Loading ${META.countries} countries…</p>`;
  const mod = await import("./data.js");
  rows = mod.COUNTRIES;
  world = mod.WORLD_TRENDS;
  movers = mod.MOVERS;
  render();
  window.addEventListener("hashchange", render);
}

boot();
