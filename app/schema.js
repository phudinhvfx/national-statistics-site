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

// Column positions in each row of data.js, so views never guess.
export const COL = {
  code: 0, name: 1, region: 2, pop: 3, gdp: 4, gdppc: 5,
  life: 6, area: 7, urban: 8, net: 9, gdpYear: 10,
};
