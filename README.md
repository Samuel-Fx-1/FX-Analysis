# ProFX Analysis

Symbol-aware, rule-based technical research for FX majors and crosses, gold and indices. Pick an instrument and every section — bias, structure, multi-timeframe alignment, levels, volatility, macro/calendar, scenarios, trade plan, journal — recomputes from that instrument's own candles.

Every number is either computed from the candles shown on the page or explicitly labelled **Sample data**. This is educational research, **not financial advice**.

## Features

- **19 instruments**: 7 FX majors, 7 crosses, XAU/USD and four indices, with correct pip size and contract size per instrument (0.0001 FX, 0.01 JPY pairs, 0.1 gold, 1 index point).
- **Watchlist** stored in `localStorage` (`profx.watchlist.v1`), with live quotes for the selected pair plus the watchlist (up to 8 symbols).
- **Transparent rule engine** (`src/lib/analysis/engine.ts`): seven weighted rules totalling 100 points (4H trend 20, daily trend 20, EMA stack 15, RSI 15, MACD 10, Stochastic 5, swing structure 15). Every contribution lists its points, maximum and a plain-language reason; the bias is bullish at ≥ +20, bearish at ≤ −20.
- **Trade plan** from ATR(14) and the nearest swing: entry zone, protective stop, 1.5R/2.5R targets, stop and target distances in pips/points, plus three scenarios whose rule-derived **model scores** total 100.
- **Calculators**: pip value per lot with USD conversion, risk-based position size rounded down to 0.01 lots, R multiples.
- **Official TradingView widgets** (Web Components, no scraping and no unofficial libraries): Ticker Tape and Mini Chart in the header, Advanced Chart with a timeframe switcher, Technical Analysis rating, an Economic Calendar filtered to the selected pair's currencies, and a Forex heat map / cross-rates table. Widgets lazy-load when they scroll into view, update in place when the symbol changes, and show a friendly fallback if TradingView is blocked.
- **Economic calendar** filtered to the selected pair's currencies through the official TradingView widget; **session clock** with live open/closed state and kill zones (handles daylight saving via `Intl`).
- **CFTC COT** positioning for instruments with a matching report (EUR, GBP, JPY, CHF, CAD, AUD, NZD, gold, S&P 500).
- **Journal** (`localStorage`) with R multiples, win rate, total/average/best/worst R and expectancy.
- **Price alerts** evaluated against the latest price, and **PDF export** built with jsPDF from computed values only.
- **Launch hardening**: a shared API router with symbol/timeframe whitelists, per-client rate limits, CDN cache headers and provider-key redaction; COT falls back from CFTC Socrata to the weekly `cftc.gov` files; privacy, terms and risk-disclaimer pages; `vercel.json` and a Lighthouse runner.
- **Loading skeletons per section**, per-section error boundaries, keyboard-accessible controls and a mobile-first layout.

## TradingView widgets

All market widgets are the **official free TradingView Web Components** loaded from `widgets.tradingview-widget.com`. No TradingView data is scraped and no unofficial TradingView library is used.

| Widget | Element | Where | Symbol filter |
| --- | --- | --- | --- |
| Ticker Tape | `tv-ticker-tape` | Header | Selected pair plus the watchlist |
| Mini Chart | `tv-mini-chart` | Header | Selected pair |
| Advanced Chart | `tv-advanced-chart` | Multi-Timeframe | Selected pair, interval follows the timeframe switcher |
| Technical Analysis | `tv-technical-analysis` | Technical Analysis | Selected pair |
| Economic Calendar | `tv-economic-calendar` | Macro | `countries` derived from the pair's currencies |
| Forex Table / heat map | `tv-forex-table` | Macro | `currencies` derived from the pair |

Symbol formats follow TradingView's `{EXCHANGE}:{NAME}` convention: `FX:EURUSD` for forex, `OANDA:XAUUSD` for spot gold and `TVC:SPX`, `TVC:NDX`, `TVC:DJI`, `TVC:DAX` for the indices. Widgets are lazy-loaded with an `IntersectionObserver`, updated through attributes so changing the symbol does not reload them, and removed on unmount. If TradingView is blocked (ad blocker, offline network or firewall), a friendly fallback with a retry button is shown. TradingView's own branding and attribution are never hidden.

The header clock lives in its own memoized component, so the widgets are not re-rendered every second.

## Stack

React 19, TypeScript, Vite 7, Tailwind CSS 4, `lightweight-charts` 5, jsPDF, Vitest. Serverless `/api` routes run as Vercel functions in production and are emulated by a Vite middleware plugin in development, so API keys never reach the browser.

## Getting started

```bash
npm install
cp .env.example .env   # optional: add keys
npm run dev            # http://127.0.0.1:5173
```

Without keys the app runs in **Demo Mode**: a visible "sample data" banner appears, and every figure is computed from a deterministic demo series dated 25 June 2025.

### Environment variables

| Variable | Used by | Required |
| --- | --- | --- |
| `TWELVE_DATA_API_KEY` | `/api/quotes`, `/api/candles` | No — falls back to demo candles |
| `API_RATE_LIMIT_PER_MINUTE` | all `/api` routes | No — default 60, clamped 5–300 |

Only server-side names exist; nothing is prefixed with `VITE_`. Never commit `.env`. See `.env.example` for the exact names and comments.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server with `/api` middleware |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (TypeScript, React hooks, accessibility) |
| `npm run lint:fix` | ESLint with autofix |
| `npm test` | Vitest run (unit tests) |
| `npm run test:watch` | Vitest watch mode |
| `npm run verify` | typecheck + lint + test + build, the pre-commit gate |
| `npm run test:e2e` | Playwright checks for the TradingView widgets against the dev server |
| `npm run lighthouse` | Production build, then Lighthouse against `vite preview`; writes `.lighthouse/report.json` |

ESLint runs on the flat config in `eslint.config.js` and includes the React hooks rules and `eslint-plugin-jsx-a11y`, so accessibility problems fail the same gate as type errors. `npm test` includes the TradingView symbol, interval, country-filter and config mappings.

## How the numbers are produced

- **Indicators** (`src/lib/indicators/`): SMA/EMA, RSI(14), MACD(12,26,9), Stochastic(14,3,3), ATR(14), Bollinger(20,2), rolling pivots and Fibonacci swings — all computed in the browser from the candle series rendered in the same section.
- **Pip value** (`src/lib/market/pips.ts`): `pipSize × contractSize × USD conversion of the quote currency`. Examples: EUR/USD $10 per lot, USD/JPY ≈ $6.39 per lot at 156.50, XAU/USD $10 per lot. Index contracts use one point per contract.
- **Position size**: `risk amount = balance × risk%`, `lots = risk amount ÷ (stop × pip value)`, floored to the 0.01 lot step.
- **Journal R multiple**: `(exit − entry) ÷ (entry − stop)` for longs, sign-flipped for shorts; open trades are excluded from the statistics.
- **Scenario model scores**: `continuation = clamp(45 + 0.25 × score, 30, 75)`, `counter = clamp(20 + 0.10 × |score|, 10, 35)`, and `range = 100 − continuation − counter`. The directional pair is capped at 95 so range keeps at least 5 points. These are rule weights, **not probabilities**: there is no backtest behind them, and the "How this is calculated" panel in the Scenarios section says so.

## API protection and caching

Every browser request goes through `src/server/api.ts`, which is shared by the Vite dev middleware and the three Vercel functions.

- **Whitelists.** `/api/quotes` accepts only instruments defined in `src/lib/market/instruments.ts` (at most 8 per call); `/api/candles` accepts only the supported timeframes. Anything else returns a 400 with a stable error code, before a provider is called.
- **Rate limiting.** A fixed 60-second window is tracked per client and per route. `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset` are returned on every response; a blocked client gets `429` with `Retry-After`. Raise or lower the budget with `API_RATE_LIMIT_PER_MINUTE` (5–300).
- **Cache headers.** Quotes are CDN-cached for 55 seconds (`stale-while-revalidate=30`), candles for 60 seconds (`swr=120`) and COT for one hour (`swr=600`). Errors and 429 responses are `no-store`, so a transient failure is never cached.
- **No key leakage.** The Twelve Data key stays in server memory. Provider error text is passed through `redactSecrets`, which removes the key and any `apikey`/`api_key`/`token`/`key` query value before the client sees it; a unit test asserts this.
- **Scope.** The limiter and the market cache live in the memory of one serverless instance. They cap runaway usage per instance but are not a global quota or a substitute for provider-side limits.

## Provider limits and terms

Checked December 2026. Limits change, so read the source pages before relying on them.

| Provider | Free limits | Licence | What we do about it |
| --- | --- | --- | --- |
| [Twelve Data](https://twelvedata.com/pricing) | Basic: 8 API credits/minute, 800/day, 3 markets level. One credit per symbol request. | Basic is **personal or internal use only** and **not licensed for commercial use**. Showing the data to the public (customers, visitors of a deployed site) needs a business plan. Redistribution needs a separate agreement. Attribution with a dofollow link to twelvedata.com is required wherever the data is shown publicly. | At most 8 symbols per quote cycle (one credit each), candles cached server-side per pair and timeframe, the whole `/api` surface rate-limited, and the key stays on the server. The dashboard requests at most ~9 credits per page load, so a free key covers roughly 90 refreshes a day. **A public deployment with live prices needs a business plan.** |
| [CFTC](https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm) | Public US government data, no key, published weekly (Tuesday positions, Friday release). | Public domain in the United States; cite CFTC as the source. | One request per instrument per hour, cached server-side. The UI names CFTC and the report date. |
| [TradingView](https://www.tradingview.com/policies/) | Free official widgets, no key, no API quota. | Attribution must stay exactly as designed; you may not remove the branding, and you may not pull the numbers out of the widget for your own calculations. Data can be real-time, delayed or end of day depending on the market. | Only official Web Components are used, branding is never hidden, and every calculated number comes from our own indicator pipeline instead of the widget. |

Practical notes:

- The rate limiter and the provider budget are separate. The limiter caps one client per instance; the provider cap (8 credits/minute on Basic) is shared by every instance of the deployment. With a single instance and normal use the two agree; with several instances, reduce `API_RATE_LIMIT_PER_MINUTE` or move the cache to a shared store.
- Demo Mode uses no provider at all: `npm run dev` without `TWELVE_DATA_API_KEY` is a free, licence-safe way to demo the app.
- TradingView widget values may differ from the app's rule score. The widget is display only; it is never an input to the score.

## Tests

`npm test` covers pip value and USD conversion (FX, JPY, gold, EUR-quoted indices), position sizing and rounding, risk/reward and pips between, the rule score bounds and bias thresholds, plan invariants, scenario model scores summing to 100 across the whole score range, pip distances agreeing with the printed plan prices for FX, JPY and gold, indicator maths, journal statistics/expectancy and timezone-aware session states. The server suites cover the rate limiter, route whitelists/status codes, rate-limit headers, key redaction, weekly COT parsing and the Socrata → weekly-file fallback. `npm run verify` chains typecheck, lint, tests and build.

## Browser checks (Playwright)

`npm run test:e2e` starts the dev server and drives headless Chromium. Run `npx playwright install chromium` once first. The suite needs a network route to `widgets.tradingview-widget.com`.

| Check | What it proves |
| --- | --- |
| Header | `tv-ticker-tape` and `tv-mini-chart` mount at a real height with the selected symbol |
| Sections | Advanced Chart, Technical Analysis, Economic Calendar and Forex Table mount, keep their `symbol`/`countries`/`currencies` attributes, and fetch the official embed document |
| Timeframe switcher | `interval` changes `240` → `60` → `1D` while the same element instance survives (no reload, no re-mount) |
| Symbol selector | EUR/USD → USD/JPY → XAU/USD → GER40 updates the chart, mini chart, ticker and the calendar filter (`de,eu` for GER40) |
| Fallback | Blocking the widget host shows "could not load", "Try again" and "Open on TradingView", and a retry recovers |
| Console | No uncaught page errors while the widgets mount |

The widgets render into a closed shadow root, so the checks use the element, its height, the wrapper's `aria-busy` state and the official embed request instead of internal DOM. Screenshots are written to `%TEMP%/profx-tv-shots` (or `$TMPDIR/profx-tv-shots`), never into the repository. Playwright is not part of `npm run verify` because it needs a browser and the network.

## Data sources

- **Prices and candles**: [Twelve Data](https://twelvedata.com) via `/api/quotes` and `/api/candles`. The app never exceeds 8 quote symbols per cycle and refreshes every 60 seconds; candles are cached server-side.
- **COT**: [CFTC Public Reporting](https://publicreporting.cftc.gov) legacy futures-only dataset `6dca-aqww` no key required, filtered on the exact contract market name. If Socrata is unavailable, `/api/cot` falls back to the weekly legacy files on [cftc.gov](https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm) (`deacmesf.htm` for CME, `deacmxsf.htm` for COMEX). The response reports which source served it as `cftc-socrata` or `cftc-weekly`.
- **Calendar and forex heat map**: official [TradingView widgets](https://www.tradingview.com/widget-docs/) Web Components. No TradingView data is scraped and no unofficial library is used; the widgets carry TradingView's own attribution.

Each section shows the series timestamp it used; live rows are marked **LIVE**, sample rows **SAMPLE**/**DEMO DATA**.

## Deploying to Vercel

1. Import the repository at <https://vercel.com/new>. `vercel.json` pins the framework (**Vite**), build command, `dist` output, trailing-slash behaviour, security headers and long-lived caching for `/assets/*`.
2. Add environment variables for **Production and Preview** in **Project → Settings → Environment Variables**:
   - `TWELVE_DATA_API_KEY` — required for live prices; without it the UI shows the demo banner.
   - `API_RATE_LIMIT_PER_MINUTE` — optional, default 60, clamped 5–300.
3. Deploy. Vercel serves `dist/` and builds each file in `api/` as a serverless function (`/api/quotes`, `/api/candles`, `/api/cot`). TradingView widgets load directly from `widgets.tradingview-widget.com` in the browser and need no key.
4. Run the post-deploy checks:
   - `/api/quotes?symbols=EUR/USD` returns `mode: "live"` with your key, or a clean `not_configured` JSON response without it.
   - `/api/cot?symbol=EUR/USD` and `/api/cot?symbol=XAU/USD` return 200. Read `source`: `cftc-socrata` is the primary path, `cftc-weekly` proves the fallback works from Vercel's network.
       - Deep-link a client route, for example `/analysis/eurusd/technical` and `/privacy`, and hard-refresh: both must render, not 404.
   - `curl -I` an `/assets/*` file and confirm `Cache-Control: public, max-age=31536000, immutable`; confirm no response contains the provider key.
   - Run `npm run lighthouse` locally against the same commit and compare with the scores below.

`vercel.json` uses one catch-all rewrite, `/((?!api/).*)` → `/index.html`, so every client route (`/analysis/eurusd/technical`, `/markets`, `/tools/...`, `/learn`, `/privacy`…) survives a hard refresh. The negative lookahead keeps `/api/*` out of the rewrite, and Vercel serves real files from `dist/` (including `/assets/*`) before any rewrite runs. If you deploy under a subpath, set `base` in `vite.config.ts`; API calls use relative `/api/...` URLs.

### COT after deploy

CFTC Socrata is the primary source. Some networks get a `403` from it; that is exactly why `/api/cot` falls back to the weekly files. A deployed 200 with `"source":"cftc-weekly"` is a pass. A 502 means both paths failed; the error message names each leg without exposing internals. Weekly files are updated on Friday afternoons (US Eastern), so the newest report can legitimately be several days old.

### Preview vs production

The same build is used for both. Preview deployments read the same environment variable names, so a missing Preview key intentionally forces Demo Mode.

## Lighthouse

`npm run lighthouse` runs the production build, starts `vite preview` on port 4173, measures the page with headless Chrome and writes `.lighthouse/report.json` (git-ignored). Local run on the production build, mobile emulation with simulated throttling and no provider key:

| Category | Score |
| --- | --- |
| Performance | 73 |
| Accessibility | 100 |
| Best practices | 96 |
| SEO | 100 |

| Metric | Value |
| --- | --- |
| First contentful paint | 0.8 s |
| Largest contentful paint | 2.5 s |
| Total blocking time | 1.19 s |
| Speed index | 2.9 s |
| Cumulative layout shift | 0.00 |

Re-run against the deployed production URL (`https://fx-analysis-omega.vercel.app`) with the live key, mobile emulation with simulated throttling (median of three runs, 10 December 2026):

| Category | Score |
| --- | --- |
| Performance | 61 |
| Accessibility | 100 |
| Best practices | 100 |
| SEO | 100 |

| Metric | Value |
| --- | --- |
| First contentful paint | 1.4 s |
| Largest contentful paint | 2.8 s |
| Total blocking time | 1.22 s |
| Speed index | 14.2 s |
| Cumulative layout shift | 0.00 |

What the launch pass changed:

- The Google Fonts stylesheet is preloaded and applied without blocking the first paint (it used to block ~1.4 s).
- The TradingView scripts are injected after the `load` event and an idle window instead of during first paint, which moved LCP from 5.0 s to 2.5 s.
- The four home-page score cards now mount one per idle window instead of computing four indicator sets in a single task, which cut total blocking time by more than half.
- `--color-text-muted` was lifted to `#8b9db5` (7:1 on the card background) because the old value failed WCAG AA at 10px, which took accessibility from 96 to 100.

What still limits performance: the official TradingView chunks are the largest single scripting cost under 4× CPU throttling, and a client-rendered dashboard has no server paint. Reaching 90 on throttled mobile would mean shipping fewer embeds or pre-rendering the shell. Best practices reaches 100 on the deployed URL because `/api/*` is served there; it stays at 96 in the local preview because `vite preview` has no serverless functions and the browser logs 404s before the UI falls back to demo data. Performance varies between 47 and 64 across runs because the page keeps fetching and rendering TradingView widgets and live data under 4x CPU throttling; the speed index stays high for the same reason.

Lighthouse is a local gate, not part of `npm run verify` (it needs Chrome). Treat a regression of more than a few points as a blocker for launch changes.

## Project structure

```
api/                     Vercel functions (quotes, candles, cot)
vercel.json              Framework, legal rewrites, security and cache headers
scripts/lighthouse.mjs   build → preview → Lighthouse runner
src/lib/market/          instruments, pips, sessions, candles, store, providers
src/lib/indicators/      indicator series + analysis pipeline
src/lib/analysis/        rule engine, scoring, plan and scenarios
src/lib/                 journal, alerts, PDF export
src/server/              shared API router, rate limiting, redaction, handlers
src/legal/               privacy, terms and risk-disclaimer pages
src/components/sections/ the ten dashboard sections
src/components/panels/   score breakdown, methodology, calendar, alerts, journal
src/components/layout/   header, clock, TradingView ticker/mini chart, symbol selector, watchlist, session clock
src/components/tradingview/  reusable official Web Component loader with lazy loading and fallback
```

## Telegram price alerts (optional)

Alerts can be delivered by Telegram even when the browser tab is closed. Setup:

1. Create a bot with @BotFather and copy its token into `TELEGRAM_BOT_TOKEN` (server-side only).
2. Create a free Upstash Redis database and copy its REST URL and token into `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. On the Alerts page, enter your Telegram chat ID (from @userinfobot), click "Send test message", then register alerts.
4. Add a free external cron (for example cron-job.org) that calls `GET https://<your-deploy>/api/alerts-check` every minute. Vercel Hobby plans only allow one cron per day, so the per-minute trigger must come from outside Vercel. Set `CRON_SECRET` and pass it as `Authorization: Bearer <secret>` to protect the endpoint.

When these variables are unset, the app keeps alerts in the browser only and the endpoint returns `not_configured`.

## Known limitations

- The repository has no Vercel token or account credentials, so deployment must be performed by the account owner following the steps above.
- The live Twelve Data path needs the owner's key. Without it the app runs in Demo Mode; the weekly COT fallback has been exercised against the real CFTC files locally.
- The rate limiter and market cache are per serverless instance. They bound usage but are not a global quota shared across Vercel's instances.
- The CFTC weekly fallback must be confirmed once from the live deployment; see "COT after deploy".
- There is no Content-Security-Policy yet. TradingView widgets need broad script and frame sources, so a meaningful policy requires testing against the full widget set.
- Contract sizes (100,000 FX units, 100 oz gold, one index point) are configurable defaults — confirm them with your broker.
- The Twelve Data Basic key is licensed for personal or internal use. Serving live prices to the public needs a business plan; see "Provider limits and terms".
- The COT and calendar views are informational and are not inputs to the technical rule score.

## Disclaimer

Educational use only. The analysis is generated by deterministic rules from public market data; it is not financial advice and does not account for your objectives, risk tolerance or account. Sample values are labelled, and scenario model scores are weights rather than probabilities. Never risk more than you can afford to lose.

The full [privacy](/privacy), [terms](/terms) and [risk disclaimer](/disclaimer) pages are part of the app.
