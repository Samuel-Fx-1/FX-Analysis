import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Gauge, ShieldCheck } from 'lucide-react';
import { useWorkspace } from '../../routes/workspace';
import { pairSlug } from '../../lib/market/pairs';

const TOOLS = [
  {
    to: '/tools/position-size',
    title: 'Position size',
    text: 'Turn a balance, risk percentage and stop distance into lots.',
    icon: Calculator,
  },
  {
    to: '/tools/pip-calculator',
    title: 'Pip calculator',
    text: 'Pip value per lot and the P/L of an entry-to-exit move.',
    icon: Gauge,
  },
  {
    to: '/tools/prop-firm',
    title: 'Prop-firm buffer',
    text: 'Check profit target, maximum loss and daily-loss arithmetic.',
    icon: ShieldCheck,
  },
];

export default function ToolsPage() {
  const { lastPair } = useWorkspace();

  useEffect(() => {
    document.title = 'Tools · ProFX Analysis';
  }, []);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Tools</p>
        <h1 className="text-2xl font-bold text-text-primary">Plan the arithmetic before the trade</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          These calculators use the same instrument metadata and live quote set as the analysis. They do the arithmetic;
          they do not recommend a trade size.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {TOOLS.map(({ to, title, text, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group rounded-2xl border border-border-subtle bg-bg-card/60 p-5 transition-colors hover:border-gold/40 hover:bg-bg-card"
          >
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-gold/10 text-gold">
              <Icon size={17} />
            </div>
            <h2 className="text-sm font-bold text-text-primary group-hover:text-gold">{title}</h2>
            <p className="mt-1.5 text-[11px] leading-relaxed text-text-secondary">{text}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-semibold text-gold">
              Open <ArrowRight size={11} />
            </span>
          </Link>
        ))}
      </div>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/40 p-4 sm:p-5">
        <h2 className="text-sm font-bold text-text-primary">Need the levels first?</h2>
        <p className="mt-1 text-[11px] text-text-secondary">
          Open the current setup for your selected pair, then paste its stop distance into the position-size calculator.
        </p>
        <Link
          to={`/analysis/${pairSlug(lastPair)}/setup`}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-gold px-3 py-1.5 text-[11px] font-bold text-black hover:bg-amber-400"
        >
          Open {lastPair} setup <ArrowRight size={12} />
        </Link>
      </section>

      <p className="text-[10px] leading-relaxed text-text-muted">
        Contract sizes are configuration assumptions, not broker-verified values. Gold is 100 oz per lot and indices are
        one contract per lot in this app; confirm your own broker's specification.
      </p>
    </div>
  );
}
