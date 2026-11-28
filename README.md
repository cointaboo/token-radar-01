# Token Radar

Pre-token DeFi protocols, ranked by what a token launch would plausibly be worth.

Built for **make.fun / token-radar-01**.

## What it does

1. Reads a sealed DefiLlama snapshot (`input/snapshot.json`).
2. Takes every protocol with no token (no CoinGecko id, no symbol, no market cap).
3. Prices each one: `implied = TVL × category multiple × growth × maturity`.
   - **Category multiple** is the median market-cap-to-TVL ratio of the protocols *in the same
     snapshot* that already trade a token (≥ $1M TVL), discounted 0.6× because this one has no token yet.
     Categories with fewer than 6 such peers fall back to the all-protocol median.
   - **Growth** is the 7-day TVL change, clamped to [-60%, +120%], at half weight.
   - **Maturity** scales from 0.6 to 1.0 over the protocol's first 1,095 days on DefiLlama.
4. Writes `board.json` (≥100 ranked rows), a static dashboard, and a dossier for the judge.

## Layout

```
main.ts                 entry point, Node 22.18+, standard library only
lib/model.ts            snapshot parsing, ranking model, farm plans
vendor/makefun-board.ts kit-provided dossier builder
dashboard/              static page (no framework, no network)
screenshots/            board, detail view, filtered view
```

## Run

```bash
node --experimental-strip-types main.ts --input ../input/snapshot.json --output out
```

Then open `out/dashboard/index.html`.

## Dashboard

- 200 ranked rows, sticky header, search across name / slug / category / chain
- Category and chain filters, five sort orders, watchlist-only toggle
- Click any row: TVL, implied value, 7d change, age, chains, implied/TVL,
  the full multiplication that produced the number, and a 6-step farm plan
- Keyboard: `/` focuses search, `Esc` closes the detail panel

## License

MIT. See `LICENSE`.
