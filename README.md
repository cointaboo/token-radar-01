# token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/cointaboo/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/cointaboo/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar: every DeFi protocol in a sealed DefiLlama snapshot that has no token yet, ranked by what a launch would plausibly be worth, with a farm plan for each and a static dashboard that renders offline.

## Run it

```sh
node --experimental-strip-types main.ts --input ../input/snapshot.json --output out
```

Then open `out/dashboard/index.html`.

---

## How the ranking works

```
implied value = TVL × category multiple × growth multiplier × maturity multiplier
```

- **Category multiple** — the median market-cap-to-TVL ratio of the protocols *in this same snapshot*
  that already trade a token (≥ $1M TVL), discounted 0.6× because the subject has no token yet.
  Categories with fewer than six such peers fall back to the all-protocol median. Nine distinct
  multiples come out of this run; 103 of 200 rows use the global fallback.
- **Growth** — 7-day TVL change, clamped to [-60%, +120%], at half weight.
- **Maturity** — 0.6 → 1.0 over a protocol's first 1,095 days on DefiLlama.

Nothing is hand-tuned per protocol: the same function scores every row, and the dashboard shows the
multiplication for each one.

## Dashboard

- 200 ranked rows, sticky header, search across name / slug / category / chain
- Category and chain filters, five sort orders, watchlist-only toggle
- Click a row: TVL, implied value, 7d change, age, chains, implied/TVL, the full multiplication,
  a 6-step farm plan, and risk flags (7d drawdown, spike, young protocol)
- Keyboard: `/` focuses search, `Esc` closes the panel
- No framework, no network: reads `data.js` written by `main.ts`

## Layout

```
main.ts                  entry point — Node 22.18+, standard library only
lib/model.ts             snapshot parsing, ranking model, farm plans
vendor/makefun-board.ts  kit-provided dossier builder
dashboard/               static page (index.html, app.css, app.js)
screenshots/             board, detail view, filtered view
```

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
