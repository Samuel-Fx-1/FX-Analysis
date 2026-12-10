# CLAUDE.md — ProFX Analysis (FX-Analysis)

Instructions for any future agent session working in this repository. Read this before changing code.

## What this is

A React 19 + TypeScript + Vite 7 + Tailwind 4 forex/gold/indices analysis dashboard, branded **ProFX Analysis** (also referred to as SAMFX Analysis). Dark theme with gold accents and a left sidebar. Single page, ten analysis sections.

The product goal: **honest, data-driven forex analysis for any pair, for beginners through professionals, on desktop and mobile.** It must never present invented numbers as real.

## Commands

```bash
npm ci                # install exact deps
npm run dev           # http://127.0.0.1:5173, /api routes emulated by a Vite middleware
npm run verify        # typecheck + lint + test + build  ← the pre-commit gate
npm test              # Vitest
npm run lighthouse    # production build + Lighthouse report in .lighthouse/
npm run test:e2e      # Playwright widgets check (needs Chromium + network)
npm run lint          # ESLint flat config (typescript-eslint + react-hooks + jsx-a11y)
```

Never commit when `npm run verify` fails.

## Architecture map

```
api/                       Vercel serverless functions: quotes.ts, candles.ts, cot.ts
src/App.tsx                Layout, sidebar nav, symbol + watchlist state, section composition
src/components/sections/   One file per analysis section (Overview, Structure, MultiTimeframe,
                           TechnicalAnalysis, Levels, Volatility, Macro, Scenarios, Setup, Verdict)
src/components/layout/     Header, header widgets, clocks, market status bar, watchlist, symbol selector
src/components/panels/     Journal, alerts, score breakdown, methodology panel
src/components/charts/     Lightweight Charts price chart, indicator canvases, timeframe switcher
src/components/tradingview/ Reusable official-widget loader
src/components/ui.tsx      SectionCard, Badge, SubSection, InfoGrid, etc.
src/hooks/                 useMarketData, useCandles, useCot, useSymbolAnalysis
src/lib/market/            instruments, pips, format, providers (twelveData*), caches/stores, tradingview
src/lib/indicators/        series.ts (SMA/EMA/RSI/MACD/Stoch/ATR/Bollinger/Keltner),
                           analyze.ts (per-timeframe bundle), levels.ts (pivots, Fibonacci, swings)
src/lib/analysis/engine.ts The rule engine: score contributions, bias, ATR trade plan, scenarios
src/lib/                   sessions, journal, alerts, pdf
src/server/                Request handlers + api.ts router, rate limiting, redaction
src/legal/                 Privacy, terms and risk-disclaimer pages
src/data/demo/             Labelled sample candles, prices and quotes
scripts/lighthouse.mjs     Build → preview → Lighthouse runner
src/types/                 Candle, market, indicator types
```

Data flow: `useMarketData` (quotes) and `useCandles` (OHLC) → `analyzeCandles` (indicators) → `buildAnalysisReport` (bias, score, plan, scenarios) → `useSymbolAnalysis` → section components. Every section consumes the same `AnalysisReport`, so a number can only exist in one place.

## Non-negotiable rules

1. **Data honesty.** Every displayed number is either (a) computed from the candle series shown on the page, or (b) explicitly labelled `Sample` / `Demo data` with a timestamp. Never invent a price, indicator value, news item, model score or trade level.
2. **No API keys in the browser.** Keys live only in `process.env` inside `/api` and the dev middleware. Nothing is `VITE_`-prefixed. Commit only `.env.example`, with empty values.
3. **Graceful degradation.** If a provider key is missing or a request fails, fall back to demo mode with a visible banner. The app must never crash: sections are wrapped in `ErrorBoundary`, loading states use `SectionSkeleton`.
4. **TradingView.** Official free widgets only (`widgets.tradingview-widget.com` Web Components). Do **not** scrape TradingView, do not use unofficial TradingView libraries, and never hide TradingView branding/attribution. Widgets only *display* data; all calculated values come from our own indicator pipeline.
5. **Correct maths per instrument.** Pips, pip value, lot size, R:R and position size must respect pip size, contract size and quote-currency conversion (JPY pairs, XAU, indices). Any new calculation needs unit tests in the matching `*.test.ts`.
6. **Model scores, not probabilities.** Scenario model scores must always total exactly 100. They are rule-derived weights with no backtest behind them, so neither the UI nor the docs may call them probabilities. Every surface that shows a score links to the "How this is calculated" panel.
7. **No profit promises, no fake credentials.** The footer and verdict keep the educational "not financial advice" disclaimer. Never invent a professional title, credential, or "author holds positions" claim.
8. **Re-render discipline.** A ticking clock lives in its own component. Widgets are memoised and never re-initiated because unrelated state changed.
9. **Accessibility and mobile first.** Keyboard reachable controls, `aria-label`s on icon-only buttons, sufficient contrast, tap targets. `eslint-plugin-jsx-a11y` enforces part of this.
10. **Translation-ready.** Keep user-facing copy in a form that can be extracted into a strings catalogue; English first.
11. **Keep the design.** Dark `bg-primary` / gold accent palette, left sidebar, existing section order (see `NAV_ITEMS` in `App.tsx`).

## Git rules

- `origin` is `https://github.com/Samuel-Fx-1/FX-Analysis.git`.
- **One branch per phase** (e.g. `phase-1-closeout`, `phase-2-tradingview`), pushed to origin.
- After **every** finished change, not just every phase:
  1. Run `npm run verify`. Fix failures; do not commit broken code.
  2. Run `git status` and review every added, modified and deleted file.
  3. Commit everything with a conventional message: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `build:`, `chore:`.
  4. `git push` immediately.
- **Never** commit `.env`, keys, tokens, `node_modules` or build output. `node_modules` was tracked in early history and was untracked in `chore: stop tracking node_modules and tighten .gitignore` — keep it untracked.
- **Never** `git push --force`, never `git reset --hard`, never rewrite history.
- If a push fails for auth/permission reasons, stop and report the exact error.

## Provider and free-tier notes

- **Twelve Data** is the live provider (`TWELVE_DATA_API_KEY`). Free Basic plan: ~8 credits/minute, 800/day, one credit per symbol. `/api/quotes` batches symbols and is cached server-side (~55s), so a full watchlist refresh fits inside the budget.
- **API surface** is only `/api/quotes`, `/api/candles` and `/api/cot`, all through `src/server/api.ts`. Symbols/timeframes are whitelisted, each route is rate-limited per client (`API_RATE_LIMIT_PER_MINUTE`, default 60, clamped 5–300), responses carry `Cache-Control` for the CDN, and provider error messages are redacted before they reach a client. The limiter is in-memory per serverless instance; it is a cost guard, not a global quota.
- Economic calendar and the forex heat map are TradingView widgets and need no key.
- COT comes from CFTC Socrata first (`6dca-aqww`), then falls back to the weekly legacy files on `cftc.gov` when Socrata rejects the request; cached for an hour.

## Phase status (as of this file)

- **Phase 1 (refactor + fixes): done.** Sections split, typed models, one `AnalysisReport`, hardcoded-tab numbers removed, fake credentials removed, clock isolated.
- **Phase 2 (TradingView): done.** Ticker tape, mini chart, advanced chart with timeframe switcher, technical analysis, economic calendar filtered by the pair's currencies, forex heat map, symbol selector, watchlist, lazy load, retry fallback.
- **Phase 3 (real data): done.** Twelve Data provider, `/api` proxies, caching, `useMarketData`, loading/error/demo states, Lightweight Charts with real OHLC, indicators computed from candles.
- **Phase 4 (analysis engine): done.** Transparent rule contributions with reasons, ATR/swing-based plan, scenarios summing to 100.
- **Phase 5 (trader tools): done.** Position size + pip calculator, session clock with kill zones, CFTC COT, localStorage journal with win rate and R-multiples, price alerts, PDF export.
- **Phase 6 (quality and launch): done.** Tests, error boundaries, skeletons, SEO meta, Lighthouse runner, legal pages, `vercel.json`, deployment docs.
- **Phase 7 (launch hardening): done.** Shared API router with whitelists, rate limiting and CDN cache headers; provider-key redaction; COT Socrata → weekly-file fallback; scenario "probabilities" renamed to model scores with a "How this is calculated" panel; `vercel.json` and expanded env docs; Lighthouse check; privacy, terms and disclaimer pages.
- **Phase 8 (multipage): done.** Home, markets, calendar, tools, journal, alerts, learn, track record and about routes, all lazy-loaded behind a shared layout.
- **Telegram price alerts: available.** `/api/alerts` stores per-chat alerts in Upstash Redis; `/api/alerts-check` evaluates and fires one-shot Telegram messages. Needs `TELEGRAM_BOT_TOKEN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` and an external per-minute cron on Hobby plans (Vercel cron is daily only). Gracefully degrades to in-browser alerts when unset.
- **Known open items:** mobile Lighthouse performance sits at 73 (accessibility 100, best practices 96, SEO 100) because the official TradingView chunks are the largest scripting cost under 4x CPU throttling — fewer embeds or a pre-rendered shell would be needed to reach 90; the rate limiter is per instance (see above); no Content-Security-Policy because TradingView widgets require broad script/frame sources — revisit if the widget set shrinks; the CFTC weekly fallback was verified locally but still needs one check against the live Vercel deployment; demo candles are a fixed 2025-06-25 window and are always labelled as sample.

## Verification habit

Before declaring work finished: run `npm run verify`, start `npm run dev` and check the browser console, and re-read your own diff for leftover fake data, invented numbers and secrets.
