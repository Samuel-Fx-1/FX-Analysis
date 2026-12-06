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
src/components/panels/     Journal, alerts, score breakdown
src/components/charts/     Lightweight Charts price chart, indicator canvases, timeframe switcher
src/components/tradingview/ Reusable official-widget loader
src/components/ui.tsx      SectionCard, Badge, SubSection, InfoGrid, etc.
src/hooks/                 useMarketData, useCandles, useCot, useSymbolAnalysis
src/lib/market/            instruments, pips, format, providers (twelveData*), caches/stores, tradingview
src/lib/indicators/        series.ts (SMA/EMA/RSI/MACD/Stoch/ATR/Bollinger/Keltner),
                           analyze.ts (per-timeframe bundle), levels.ts (pivots, Fibonacci, swings)
src/lib/analysis/engine.ts The rule engine: score contributions, bias, ATR trade plan, scenarios
src/lib/                   sessions, journal, alerts, pdf
src/server/                Request handlers shared by /api and the dev middleware
src/data/demo/             Labelled sample candles, prices and quotes
src/types/                 Candle, market, indicator types
```

Data flow: `useMarketData` (quotes) and `useCandles` (OHLC) → `analyzeCandles` (indicators) → `buildAnalysisReport` (bias, score, plan, scenarios) → `useSymbolAnalysis` → section components. Every section consumes the same `AnalysisReport`, so a number can only exist in one place.

## Non-negotiable rules

1. **Data honesty.** Every displayed number is either (a) computed from the candle series shown on the page, or (b) explicitly labelled `Sample` / `Demo data` with a timestamp. Never invent a price, indicator value, news item, probability or trade level.
2. **No API keys in the browser.** Keys live only in `process.env` inside `/api` and the dev middleware. Nothing is `VITE_`-prefixed. Commit only `.env.example`, with empty values.
3. **Graceful degradation.** If a provider key is missing or a request fails, fall back to demo mode with a visible banner. The app must never crash: sections are wrapped in `ErrorBoundary`, loading states use `SectionSkeleton`.
4. **TradingView.** Official free widgets only (`widgets.tradingview-widget.com` Web Components). Do **not** scrape TradingView, do not use unofficial TradingView libraries, and never hide TradingView branding/attribution. Widgets only *display* data; all calculated values come from our own indicator pipeline.
5. **Correct maths per instrument.** Pips, pip value, lot size, R:R and position size must respect pip size, contract size and quote-currency conversion (JPY pairs, XAU, indices). Any new calculation needs unit tests in the matching `*.test.ts`.
6. **Probabilities.** Scenario probabilities must always total exactly 100.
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
- Economic calendar and the forex heat map are TradingView widgets and need no key.
- COT comes from the official CFTC source through `/api/cot`, cached.

## Phase status (as of this file)

- **Phase 1 (refactor + fixes): done.** Sections split, typed models, one `AnalysisReport`, hardcoded-tab numbers removed, fake credentials removed, clock isolated.
- **Phase 2 (TradingView): done.** Ticker tape, mini chart, advanced chart with timeframe switcher, technical analysis, economic calendar filtered by the pair's currencies, forex heat map, symbol selector, watchlist, lazy load, retry fallback.
- **Phase 3 (real data): done.** Twelve Data provider, `/api` proxies, caching, `useMarketData`, loading/error/demo states, Lightweight Charts with real OHLC, indicators computed from candles.
- **Phase 4 (analysis engine): done.** Transparent rule contributions with reasons, ATR/swing-based plan, scenarios summing to 100.
- **Phase 5 (trader tools): done.** Position size + pip calculator, session clock with kill zones, CFTC COT, localStorage journal with win rate and R-multiples, price alerts, PDF export.
- **Phase 6 (quality and launch): partial.** Tests, error boundaries, skeletons, SEO meta and README exist; ESLint added in Phase 1 closeout; Vercel deployment and a deployment checklist are still open.
- **Known open items:** `vite-plugin-singlefile` inlines everything into one ~1.3 MB HTML file, which blocks route-level code splitting (`React.lazy`) — decide before optimising load; no `vercel.json` yet; demo candles are a fixed 2025-06-25 window and are always labelled as sample.

## Verification habit

Before declaring work finished: run `npm run verify`, start `npm run dev` and check the browser console, and re-read your own diff for leftover fake data, invented numbers and secrets.
