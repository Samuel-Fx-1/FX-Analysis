import { ReactNode } from 'react';

export function Badge({ children, variant = 'neutral' }: { children: ReactNode; variant?: 'bull' | 'bear' | 'neutral' | 'gold' | 'info' | 'purple' | 'cyan' }) {
  const styles = {
    bull: 'bg-bull/15 text-bull border-bull/30',
    bear: 'bg-bear/15 text-bear border-bear/30',
    neutral: 'bg-text-muted/15 text-text-secondary border-border-medium',
    gold: 'bg-gold/15 text-gold border-gold/30',
    info: 'bg-info/15 text-info border-info/30',
    purple: 'bg-purple/15 text-purple border-purple/30',
    cyan: 'bg-cyan/15 text-cyan border-cyan/30',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border ${styles[variant]}`}>
      {children}
    </span>
  );
}

export function SectionCard({ id, number, title, subtitle, icon, children, accent = 'gold' }: {
  id: string; number: string; title: string; subtitle?: string; icon: ReactNode; children: ReactNode; accent?: 'gold' | 'bull' | 'bear' | 'info' | 'purple' | 'cyan';
}) {
  const accentColors = {
    gold: 'from-gold/20 to-transparent border-gold/20',
    bull: 'from-bull/20 to-transparent border-bull/20',
    bear: 'from-bear/20 to-transparent border-bear/20',
    info: 'from-info/20 to-transparent border-info/20',
    purple: 'from-purple/20 to-transparent border-purple/20',
    cyan: 'from-cyan/20 to-transparent border-cyan/20',
  };
  const iconBg = {
    gold: 'bg-gold/15 text-gold',
    bull: 'bg-bull/15 text-bull',
    bear: 'bg-bear/15 text-bear',
    info: 'bg-info/15 text-info',
    purple: 'bg-purple/15 text-purple',
    cyan: 'bg-cyan/15 text-cyan',
  };

  return (
    <section id={id} className="section-anchor animate-fade-in-up">
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className={`bg-gradient-to-r ${accentColors[accent]} border-b border-border-subtle px-6 py-4`}>
          <div className="flex items-center gap-3">
            <div className={`flex items-center justify-center w-10 h-10 rounded-xl ${iconBg[accent]}`}>
              {icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-text-muted">{number}</span>
                <h2 className="text-lg font-bold text-text-primary">{title}</h2>
              </div>
              {subtitle && <p className="text-sm text-text-secondary mt-0.5">{subtitle}</p>}
            </div>
          </div>
        </div>
        <div className="p-6 space-y-5">
          {children}
        </div>
      </div>
    </section>
  );
}

export function SubSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gold uppercase tracking-wider mb-3 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-gold"></span>
        {title}
      </h3>
      <div className="space-y-2 pl-3.5">{children}</div>
    </div>
  );
}

export function BulletPoint({ children, variant = 'default' }: { children: ReactNode; variant?: 'default' | 'bull' | 'bear' | 'warning' | 'info' }) {
  const dots = {
    default: 'bg-text-muted',
    bull: 'bg-bull',
    bear: 'bg-bear',
    warning: 'bg-gold',
    info: 'bg-info',
  };
  return (
    <div className="flex items-start gap-2.5 text-sm text-text-secondary leading-relaxed">
      <span className={`w-1.5 h-1.5 rounded-full ${dots[variant]} mt-2 shrink-0`}></span>
      <span>{children}</span>
    </div>
  );
}

export function PriceLevel({ price, label, variant = 'neutral' }: { price: string; label: string; variant?: 'bull' | 'bear' | 'neutral' | 'gold' }) {
  const colors = {
    bull: 'text-bull border-bull/30 bg-bull/5',
    bear: 'text-bear border-bear/30 bg-bear/5',
    neutral: 'text-text-primary border-border-medium bg-bg-elevated/50',
    gold: 'text-gold border-gold/30 bg-gold/5',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-xs font-mono font-semibold ${colors[variant]}`}>
      <span className="text-text-muted font-normal">{label}</span> {price}
    </span>
  );
}

export function MeterBar({ value, label, maxLabel = '', minLabel = '' }: { value: number; label: string; maxLabel?: string; minLabel?: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-text-muted">{minLabel}</span>
        <span className="font-semibold text-text-primary">{label}</span>
        <span className="text-text-muted">{maxLabel}</span>
      </div>
      <div className="h-2 bg-bg-elevated rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-1000"
          style={{
            width: `${value}%`,
            background: value < 35 ? 'linear-gradient(90deg, #ef4444, #f87171)' :
              value < 65 ? 'linear-gradient(90deg, #f59e0b, #fbbf24)' :
                'linear-gradient(90deg, #10b981, #34d399)',
          }}
        />
      </div>
    </div>
  );
}

export function ConfluenceTag({ count, label }: { count: number; label: string }) {
  const isStrong = count >= 3;
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${isStrong ? 'border-gold/30 bg-gold/5' : 'border-border-subtle bg-bg-elevated/30'}`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${isStrong ? 'bg-gold/20 text-gold' : 'bg-text-muted/20 text-text-muted'}`}>
        {count}×
      </div>
      <span className={`text-xs font-medium ${isStrong ? 'text-gold' : 'text-text-secondary'}`}>{label}</span>
      {isStrong && <span className="text-[10px] bg-gold/20 text-gold px-1.5 py-0.5 rounded font-bold">STRONG</span>}
    </div>
  );
}

export function Divider() {
  return <div className="border-t border-border-subtle my-4"></div>;
}

export function InfoGrid({ items }: { items: { label: string; value: string; variant?: 'bull' | 'bear' | 'neutral' | 'gold' | 'info' }[] }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
      {items.map((item, i) => {
        const valColor = item.variant === 'bull' ? 'text-bull' : item.variant === 'bear' ? 'text-bear' : item.variant === 'gold' ? 'text-gold' : item.variant === 'info' ? 'text-info' : 'text-text-primary';
        return (
          <div key={i} className="bg-bg-elevated/50 rounded-lg px-3 py-2.5 border border-border-subtle">
            <div className="text-[10px] uppercase tracking-wider text-text-muted mb-1">{item.label}</div>
            <div className={`text-sm font-semibold price-font ${valColor}`}>{item.value}</div>
          </div>
        );
      })}
    </div>
  );
}
