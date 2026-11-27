// Nations in Numbers — dataset schema.
// Kept apart from data.js on purpose: main.js imports these statically, so
// they ride the first load, while the 204-country dataset loads later by
// import() and stays out of the first-load totals.

export const META = {
  source: "World Bank, World Development Indicators",
  year: 2024,
  countries: 204,
  fetched: "2026-11-26",
};

// The trend years and the four indicators that have a 2015-2024 series.
// TREND_KEYS is the order of the four series in trends.js (loaded lazily);
// TREND_YEARS is repeated here so views can use it without importing the
// lazy module into the first load.
export const TREND_YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024];
export const TREND_KEYS = ["pop", "gdp", "gdppc", "life"];

// Column positions in each row of data.js, so views never guess.
export const COL = {
  code: 0, name: 1, region: 2, pop: 3, gdp: 4, gdppc: 5,
  life: 6, area: 7, urban: 8, net: 9, gdpYear: 10,
};
