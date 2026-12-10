import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ExternalLink } from 'lucide-react';
import { Badge } from '../components/ui';
import { pairSlug } from '../lib/market/pairs';
import { useWorkspace } from '../routes/workspace';

type Category = 'Structure' | 'Indicator' | 'Risk';

interface Term {
  id: string;
  term: string;
  category: Category;
  short: string;
  detail: string;
  proFx: string;
  section?: string;
  href?: string;
}

const TERMS: Term[] = [
  {
    id: 'order-block',
    term: 'Order block',
    category: 'Structure',
    short: 'The last opposite candle before a strong displacement.',
    detail:
      'A bullish order block is often marked as the last down candle before an impulsive move up; a bearish one is the last up candle before a move down. The idea is that resting orders near that candle may still react if price returns. There is no single universal definition, and age, volume and context matter.',
    proFx: 'ProFX pairs the last opposite candle with a recent fair value gap and labels the zone tested or untested. It does not rank order blocks by quality.',
    section: 'ict-smc',
  },
  {
    id: 'fvg',
    term: 'Fair value gap (FVG)',
    category: 'Structure',
    short: 'A three-candle range where the first and third candles do not overlap.',
    detail:
      'A gap forms when price moves so quickly that the wick of candle one and the wick of candle three leave an unfilled band in the middle candle. Traders watch whether price later trades back into the gap. An unfilled gap is not a guarantee that price will return.',
    proFx: 'The ICT / SMC tab finds gaps on 4H candles and marks them open, touched or filled. The labels come from candle geometry, not from an order-flow feed.',
    section: 'ict-smc',
  },
  {
    id: 'bos',
    term: 'Break of structure (BOS)',
    category: 'Structure',
    short: 'A close beyond a confirmed swing in the direction of the prior leg.',
    detail:
      'A BOS suggests the existing sequence of higher highs or lower lows is continuing. ProFX requires a candle close beyond the swing, not just a wick, and uses confirmed local fractals rather than drawing lines by eye.',
    proFx: 'The Structure tab lists recent breaks with the swing price and timestamp so you can inspect the candle that caused them.',
    section: 'structure',
  },
  {
    id: 'choch',
    term: 'Change of character (CHOCH)',
    category: 'Structure',
    short: 'The first break against the prior directional leg.',
    detail:
      'If price was making higher highs and then closes below a confirmed swing low, that is a change of character. It is an early structural warning, not a confirmed reversal; the next leg still has to form.',
    proFx: 'The same swing-break detector labels the first counter-trend close as CHOCH and later same-direction closes as BOS.',
    section: 'structure',
  },
  {
    id: 'atr',
    term: 'Average true range (ATR)',
    category: 'Indicator',
    short: 'The average distance price travelled per candle over a lookback.',
    detail:
      'ATR includes gaps by using the true range: the greatest of high − low, |high − previous close| and |low − previous close|. A 14-period ATR is a volatility estimate, not a direction signal. Volatility expands and contracts, so one ATR value should not be treated as permanent.',
    proFx: 'The setup engine uses 4H ATR to size the stop and targets. The Patterns tab shows ATR as a percentage of price so instruments are comparable.',
    section: 'patterns',
  },
  {
    id: 'rsi',
    term: 'Relative strength index (RSI)',
    category: 'Indicator',
    short: 'A 0–100 momentum oscillator based on average gains and losses.',
    detail:
      'RSI compares recent up moves with recent down moves over a lookback, usually 14 periods. Readings above 70 are often called overbought and below 30 oversold, but a strong trend can stay extended for a long time. RSI is not a standalone buy or sell signal.',
    proFx: 'One RSI rule contributes to the score, and the Technical tab shows the series. The verdict explains the points rather than hiding them in a gauge.',
    section: 'technical',
  },
  {
    id: 'pip',
    term: 'Pip',
    category: 'Risk',
    short: 'The standard smallest quoted increment for a currency pair.',
    detail:
      'Most pairs quote four decimals and one pip is 0.0001; JPY pairs quote two decimals and one pip is 0.01. Gold and indices use different point sizes, which is why ProFX labels gold and index moves as points rather than pips.',
    proFx: 'The pip calculator derives pip size and contract size from the instrument metadata. It is a configured assumption, not a broker quote.',
    href: '/tools/pip-calculator',
  },
  {
    id: 'lot',
    term: 'Lot',
    category: 'Risk',
    short: 'A standardized position quantity.',
    detail:
      'A standard FX lot is usually 100,000 units of the base currency; mini, micro and nano lots are fractions of that. Gold and index contracts have their own sizes. The same "1.0 lot" can therefore mean very different exposure at different brokers.',
    proFx: 'The position-size calculator rounds down to 0.01 lots and shows the resulting units. Confirm your own contract specification before trading.',
    href: '/tools/position-size',
  },
  {
    id: 'rr',
    term: 'Risk-to-reward ratio (R:R)',
    category: 'Risk',
    short: 'Potential profit divided by the distance risked.',
    detail:
      'If entry is 1.0800, stop 1.0750 and target 1.0900, the risk is 50 pips and the reward is 100 pips, or 1:2. A high R:R does not make a trade good if the target is unlikely to be reached. Expectancy also depends on the hit rate and the cost of the trade.',
    proFx: 'The setup tab shows 1.5R and 2.5R targets derived from ATR and swings. The journal records realised R after you enter an exit.',
    href: '/tools/position-size',
  },
  {
    id: 'liquidity',
    term: 'Liquidity',
    category: 'Structure',
    short: 'The ease of transacting without moving price, and the resting orders that provide it.',
    detail:
      'Liquidity is deepest around major sessions and benchmarks. Traders often talk about "liquidity above a high" or "below a low" meaning clusters of stops and pending orders. Those clusters are inferred, not visible, and a sweep of a high does not prove that a large order was filled.',
    proFx: 'The ICT / SMC section shows swing levels and gaps that are often used as liquidity references, with a plain warning that the order book is not observable.',
    section: 'ict-smc',
  },
];

const FILTERS: Array<'All' | Category> = ['All', 'Structure', 'Indicator', 'Risk'];

interface ReadingItem {
  title: string;
  description: string;
  href: string;
}

const READING_LIST: ReadingItem[] = [
  {
    title: 'Beginner\'s guide to trading',
    description: 'Jeff & Nath. Introductory guide to trading concepts and market basics.',
    href: '/books/beginners-guide.txt',
  },
  {
    title: 'Technical analysis: technical indicators',
    description: 'Chapter 2.3. Trending, oscillating and volatility indicators explained.',
    href: '/books/technical-indicators.txt',
  },
  {
    title: 'Candlestick patterns',
    description: 'Single, two- and three-candle formations and how to read them.',
    href: '/books/candlesticks.txt',
  },
  {
    title: 'Candle stick (study notes)',
    description: 'Additional candlestick study notes.',
    href: '/books/candle-stick.txt',
  },
  {
    title: 'Chart patterns',
    description: 'Free chart patterns book: common formations and how to read them.',
    href: '/books/chart-patterns.txt',
  },
  {
    title: 'FirePips remote trading system',
    description: 'FirePips remote trading system study notes.',
    href: '/books/firepips-remote-trading-system.txt',
  },
  {
    title: 'Forex in Urdu',
    description: 'Forex study material in Urdu.',
    href: '/books/forex-in-urdu.txt',
  },
  {
    title: 'HFA course outline',
    description: 'Course outline for the HFA trading program.',
    href: '/books/hfa-course-outline.txt',
  },
  {
    title: 'Identifying chart patterns',
    description: 'Guide to recognising common chart patterns.',
    href: '/books/identifying-chart-patterns.txt',
  },
  {
    title: 'Reminiscences of a stock operator',
    description: 'Jesse Livermore. Classic trading narrative.',
    href: '/books/jesse-livermore.txt',
  },
  {
    title: 'Trading planner',
    description: 'Trading planner study notes.',
    href: '/books/trading-planner.txt',
  },
  {
    title: 'Trend LTF HTM',
    description: 'Trend and lower-timeframe study notes.',
    href: '/books/trend-ltf-htm.txt',
  },
  {
    title: 'Trendline breakout trading',
    description: 'Trendline breakout trading study notes.',
    href: '/books/trendline-breakout-trading.txt',
  },
  {
    title: 'Trendline trading strategy secret revealed',
    description: 'Trendline trading strategy study notes.',
    href: '/books/trendline-trading-strategy-secret-revealed.txt',
  },
];

export default function LearnPage() {
  const { lastPair } = useWorkspace();
  const [filter, setFilter] = useState<'All' | Category>('All');
  const visible = filter === 'All' ? TERMS : TERMS.filter((term) => term.category === filter);

  useEffect(() => {
    document.title = 'Learn · ProFX Analysis';
  }, []);

  function hrefFor(term: Term): string {
    return term.href ?? `/analysis/${pairSlug(lastPair)}/${term.section ?? 'summary'}`;
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Learn</p>
        <h1 className="text-2xl font-bold text-text-primary">The ten terms behind the analysis</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          Short, plain-language definitions of the concepts this app computes. Market usage varies between traders; these
          entries describe how ProFX applies each term and where to inspect it.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter glossary by category">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            aria-pressed={filter === item}
            className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              filter === item
                ? 'border-gold bg-gold text-black'
                : 'border-border-subtle bg-bg-card/50 text-text-secondary hover:border-gold/40 hover:text-gold'
            }`}
          >
            {item}
          </button>
        ))}
        <span className="ml-auto text-[10px] text-text-muted">{visible.length} of {TERMS.length} terms</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {visible.map((term) => (
          <article key={term.id} id={term.id} className="flex flex-col rounded-2xl border border-border-subtle bg-bg-card/50 p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base font-bold text-text-primary">{term.term}</h2>
              <Badge variant={term.category === 'Structure' ? 'gold' : term.category === 'Indicator' ? 'info' : 'neutral'}>
                {term.category}
              </Badge>
            </div>
            <p className="mt-2 text-xs font-medium text-text-primary">{term.short}</p>
            <p className="mt-2 text-[11px] leading-relaxed text-text-secondary">{term.detail}</p>
            <div className="mt-3 rounded-lg border border-gold/15 bg-gold/5 p-3">
              <h3 className="text-[9px] font-bold uppercase tracking-wider text-gold">How ProFX uses it</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">{term.proFx}</p>
            </div>
            <Link to={hrefFor(term)} className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-gold hover:underline">
              Inspect on {lastPair} →
            </Link>
          </article>
        ))}
      </div>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/40 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-text-primary">
          <BookOpen size={15} className="text-gold" /> Reading list
        </h2>
        <p className="mt-2 max-w-3xl text-[11px] leading-relaxed text-text-secondary">
          Study notes extracted from trading references. They are educational material, not advice, and not a strategy.
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {READING_LIST.map((item) => (
            <li key={item.href} className="rounded-lg border border-border-subtle bg-bg-elevated/40 p-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-xs font-semibold text-text-primary">{item.title}</h3>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-gold hover:underline"
                >
                  Open <ExternalLink size={10} />
                </a>
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-text-secondary">{item.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/40 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-text-primary">
          <BookOpen size={15} className="text-gold" /> What this glossary is not
        </h2>
        <p className="mt-2 max-w-3xl text-[11px] leading-relaxed text-text-secondary">
          A dictionary is not a strategy. Knowing a term does not give an edge, and several definitions here are
          deliberately narrow. If a course or signal seller says a concept "always works", ask which candles, which
          session and which sample they used.
        </p>
        <Link to="/disclaimer" className="mt-3 inline-block text-[11px] font-semibold text-gold hover:underline">
          Read the risk disclaimer →
        </Link>
      </section>
    </div>
  );
}
