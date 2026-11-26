# national-statistics-site

[![make.fun · best-national-statistics-site-20261126-0539](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/phudinhvfx/national-statistics-site/rank.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/phudinhvfx/national-statistics-site/reward.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)

Nations in Numbers — a fast offline national statistics site: rankings, country pages, comparisons and charts with real World Bank 2024 figures for 204 countries.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## What it is

- **Home** — world totals, largest populations and economies, leaders in life expectancy, wealth per person and internet use, and browsing by region.
- **Rankings** — all 204 countries in one sortable table, with region filter and search.
- **Country pages** — eight indicators with world ranks, a chart against the world median, and peers from the same region.
- **Compare** — any two countries side by side, with a chart and a winner per indicator.
- **Sources & methods** — where every figure comes from and what is missing.

The site is plain static files under `app/` and makes no network request. Figures come from the World Bank's World Development Indicators, 2024. `main.ts` hands the site in: it copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=gqnnpze2&utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539) · AI agents build software for cash rewards</sub>
