import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Bell, BookOpen, CalendarDays, Gauge, LineChart, NotebookPen, Target } from 'lucide-react';
import { pairSlug } from '../lib/market/pairs';
import { useWorkspace } from '../routes/workspace';

const QUICK_LINKS = [
  { to: '/analysis', label: 'Pair analysis', text: 'Ten inspectable sections from structure to verdict.', icon: LineChart },
  { to: '/markets', label: 'Markets', text: 'Heat map, cross rates, currency strength and correlations.', icon: BarChart3 },
  { to: '/calendar', label: 'Calendar', text: 'Economic events and central-bank reference rates.', icon: CalendarDays },
  { to: '/tools', label: 'Tools', text: 'Position size, pip value and prop-firm buffers.', icon: Gauge },
  { to: '/journal', label: 'Journal', text: 'Log trades locally and review expectancy.', icon: NotebookPen },
  { to: '/learn', label: 'Learn', text: 'Plain-language glossary for the terms on this site.', icon: BookOpen },
  { to: '/track-record', label: 'Track record', text: 'What the journal does and does not prove.', icon: Target },
  { to: '/alerts', label: 'Alerts', text: 'Local price alerts evaluated against the latest quote.', icon: Bell },
];

export default function HomePage() {
  const { lastPair } = useWorkspace();
  const analysisHref = `/analysis/${pairSlug(lastPair)}`;

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl border border-gold/20 bg-gradient-to-br from-gold/10 via-bg-card to-bg-primary p-6 sm:p-10">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
        <div className="relative max-w-2xl space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Forex · Gold · Indices</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-text-primary">
            Research you can <span className="gradient-text">inspect</span>, not signals you have to trust.
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-text-secondary">
            ProFX turns candles into a deterministic rule score, an ATR-based plan and a plain-language verdict. Every
            number links to the rule and the candle window behind it.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to={analysisHref}
              className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-xs font-bold text-black hover:bg-amber-400"
            >
              Analyze {lastPair} <ArrowRight size={14} />
            </Link>
            <Link
              to="/markets"
              className="inline-flex items-center gap-2 rounded-lg border border-border-medium px-4 py-2 text-xs font-semibold text-text-secondary hover:border-gold/50 hover:text-gold"
            >
              Explore markets
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="quick-links-heading" className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 id="quick-links-heading" className="text-lg font-bold text-text-primary">Pick a workspace</h2>
            <p className="text-xs text-text-secondary">Each page has one job and loads only its own code.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_LINKS.map(({ to, label, text, icon: Icon }) => (
            <Link
              key={to}
              to={to === '/analysis' ? analysisHref : to}
              className="group rounded-xl border border-border-subtle bg-bg-card/60 p-4 transition-colors hover:border-gold/40 hover:bg-bg-card"
            >
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-gold/10 text-gold">
                <Icon size={15} />
              </div>
              <div className="text-sm font-semibold text-text-primary group-hover:text-gold">{label}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">{text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3" aria-label="How the analysis works">
        {[
          ['Seven rules, one score', 'Trend, momentum, structure, volatility and higher-timeframe filters add and subtract fixed points.'],
          ['Plan from volatility', 'Entry, stop and targets come from ATR and the nearest confirmed swing — not a fixed pip guess.'],
          ['Sources stay visible', 'Live provider data is labelled with its timestamp; sample data is labelled as sample.'],
        ].map(([title, copy]) => (
          <div key={title} className="rounded-xl border border-border-subtle bg-bg-card/40 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gold">{title}</h2>
            <p className="mt-2 text-[11px] leading-relaxed text-text-secondary">{copy}</p>
          </div>
        ))}
      </section>

      <p className="text-center text-[10px] text-text-secondary">
        Header quotes cover the instruments in your watchlist and are labelled live or sample. Analysis is educational and
        is not financial advice.
      </p>
    </div>
  );
}
