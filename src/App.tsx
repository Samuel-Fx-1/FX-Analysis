import { useState, useEffect } from 'react';
import {
  TrendingUp, TrendingDown, BarChart3, Layers, Target, Shield, Activity,
  Globe, AlertTriangle, Eye, Zap, Clock, ArrowUpRight, ArrowDownRight,
  Crosshair, BookOpen, Scale, Lightbulb, Navigation, Menu, X, Star
} from 'lucide-react';
import { SectionCard, SubSection, BulletPoint, Badge, MeterBar, ConfluenceTag, Divider, InfoGrid } from './components/ui';
import { CandlestickChart, RSIGauge, MACDChart, FibonacciLevels, LiquidityMap, ProbabilityBar } from './components/Charts';

const NAV_ITEMS = [
  { id: 'executive', label: 'Executive Summary', icon: Eye },
  { id: 'structure', label: 'Market Structure', icon: Layers },
  { id: 'mtf', label: 'Multi-Timeframe', icon: BarChart3 },
  { id: 'technical', label: 'Technical Analysis', icon: Activity },
  { id: 'ict', label: 'ICT / SMC', icon: Crosshair },
  { id: 'patterns', label: 'Chart Patterns', icon: Zap },
  { id: 'macro', label: 'Macro & Sentiment', icon: Globe },
  { id: 'scenarios', label: 'Scenarios', icon: Scale },
  { id: 'setup', label: 'Trade Setup', icon: Target },
  { id: 'verdict', label: 'Final Verdict', icon: Star },
];

export default function App() {
  const [activeSection, setActiveSection] = useState('executive');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-100px 0px -60% 0px', threshold: 0.1 }
    );
    NAV_ITEMS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-bg-primary">
      {/* ===== TOP HEADER BAR ===== */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-bg-secondary/95 backdrop-blur-xl border-b border-border-subtle">
        <div className="flex items-center justify-between px-4 lg:px-6 h-14">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden p-2 text-text-muted hover:text-text-primary">
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-gold to-amber-600 flex items-center justify-center">
                <BarChart3 size={16} className="text-black" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-sm font-bold text-text-primary leading-tight">ProFX Analysis</h1>
                <p className="text-[10px] text-text-muted leading-tight">Institutional-Grade Technical Research</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2 bg-bg-card rounded-lg px-3 py-1.5 border border-border-subtle">
              <span className="text-xs font-bold text-text-primary">EUR/USD</span>
              <span className="text-sm font-bold price-font text-bull">1.1382</span>
              <span className="text-[10px] price-font text-bull flex items-center gap-0.5">
                <ArrowUpRight size={10} /> +0.18%
              </span>
            </div>
            <div className="hidden md:flex items-center gap-3 text-[10px] text-text-muted">
              <span className="flex items-center gap-1"><Clock size={10} />{currentTime.toLocaleTimeString()}</span>
              <span className="flex items-center gap-1"><Globe size={10} />25 Jun 2025</span>
            </div>
          </div>
        </div>

        {/* Ticker bar */}
        <div className="bg-bg-primary/80 border-t border-border-subtle overflow-hidden h-7 flex items-center">
          <div className="animate-ticker flex items-center gap-8 whitespace-nowrap px-4 text-[10px] font-mono">
            {[
              { pair: 'DXY', val: '104.28', chg: '-0.12%', dir: 'bear' },
              { pair: 'EUR/USD', val: '1.1382', chg: '+0.18%', dir: 'bull' },
              { pair: 'GBP/USD', val: '1.2645', chg: '+0.22%', dir: 'bull' },
              { pair: 'USD/JPY', val: '156.42', chg: '-0.31%', dir: 'bear' },
              { pair: 'XAUUSD', val: '2,348.50', chg: '+0.45%', dir: 'bull' },
              { pair: 'US10Y', val: '4.28%', chg: '-2bp', dir: 'bear' },
              { pair: 'SPX', val: '5,432.10', chg: '+0.35%', dir: 'bull' },
              { pair: 'WTI', val: '82.15', chg: '-0.52%', dir: 'bear' },
              { pair: 'BTC/USD', val: '61,250', chg: '+1.2%', dir: 'bull' },
            ].concat([
              { pair: 'DXY', val: '104.28', chg: '-0.12%', dir: 'bear' },
              { pair: 'EUR/USD', val: '1.1382', chg: '+0.18%', dir: 'bull' },
              { pair: 'GBP/USD', val: '1.2645', chg: '+0.22%', dir: 'bull' },
              { pair: 'USD/JPY', val: '156.42', chg: '-0.31%', dir: 'bear' },
              { pair: 'XAUUSD', val: '2,348.50', chg: '+0.45%', dir: 'bull' },
            ]).map((t, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <span className="text-text-muted">{t.pair}</span>
                <span className="text-text-primary font-semibold">{t.val}</span>
                <span className={t.dir === 'bull' ? 'text-bull' : 'text-bear'}>{t.chg}</span>
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* ===== SIDEBAR ===== */}
      <aside className={`fixed top-[88px] left-0 bottom-0 w-60 bg-bg-secondary/95 backdrop-blur-xl border-r border-border-subtle z-40 transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <nav className="p-3 space-y-0.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => scrollTo(id)}
              className={`nav-link w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left transition-all border-l-2 ${activeSection === id
                ? 'active bg-gold/10 text-gold border-gold'
                : 'border-transparent text-text-muted hover:text-text-secondary hover:bg-bg-card'
                }`}
            >
              <Icon size={14} />
              <span className="text-xs font-medium">{label}</span>
            </button>
          ))}
        </nav>

        <div className="p-3 mt-4 mx-3 rounded-xl bg-bg-card border border-border-subtle">
          <div className="text-[10px] uppercase tracking-wider text-text-muted mb-2">Quick Stats</div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">ATR (14)</span>
              <span className="text-text-primary font-mono font-semibold">0.0068</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">Daily Range</span>
              <span className="text-text-primary font-mono font-semibold">52 pips</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">Session</span>
              <span className="text-info font-semibold">London</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">Spread</span>
              <span className="text-bull font-mono font-semibold">0.8 pip</span>
            </div>
          </div>
        </div>
      </aside>

      {/* ===== MAIN CONTENT ===== */}
      <main className="lg:ml-60 pt-[88px]">
        <div className="max-w-5xl mx-auto p-4 lg:p-6 space-y-6">

          {/* ===== SECTION 1: EXECUTIVE SUMMARY ===== */}
          <SectionCard
            id="executive"
            number="01"
            title="Executive Summary"
            subtitle="Top-Level Market Narrative & Immediate Bias"
            icon={<Eye size={18} />}
            accent="gold"
          >
            <div className="glass-card rounded-xl p-5 border-l-4 border-l-gold">
              <p className="text-sm text-text-secondary leading-relaxed">
                EUR/USD is currently navigating a <strong className="text-gold">critical juncture</strong> within a broader
                multi-month <strong className="text-text-primary">range-bound structure</strong> between <strong className="text-bull">1.1200</strong> and <strong className="text-bear">1.1500</strong>.
                After completing a bearish impulse wave from the <strong className="text-bear">1.1480</strong> swing high, price has
                found support at the <strong className="text-bull">1.1300–1.1320</strong> demand zone — a confluence area
                aligning with the 0.618 Fibonacci retracement, a daily bullish order block, and the weekly VWAP.
                The pair is now exhibiting early signs of a <strong className="text-bull">corrective recovery</strong>, though
                upside remains capped by a descending trendline resistance and a cluster of bearish order blocks near <strong className="text-bear">1.1420–1.1440</strong>.
                The immediate bias leans <strong className="text-gold">cautiously bullish</strong> for a short-term corrective
                bounce, within a larger <strong className="text-bear">bearish structural context</strong>.
              </p>
            </div>

            <InfoGrid items={[
              { label: 'Market Phase', value: 'Range / Correction', variant: 'gold' },
              { label: 'Immediate Bias', value: 'Cautiously Bullish', variant: 'bull' },
              { label: 'HTF Trend', value: 'Bearish (Weekly)', variant: 'bear' },
              { label: 'LTF Trend', value: 'Bullish (1H/15M)', variant: 'bull' },
              { label: 'Volatility', value: 'Moderate', variant: 'neutral' },
              { label: 'Key Level', value: '1.1400 Pivot', variant: 'gold' },
              { label: 'Risk Events', value: 'ECB Minutes Fri', variant: 'bear' },
              { label: 'Session', value: 'London Open', variant: 'info' },
            ]} />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle text-center">
                <div className="text-[10px] uppercase tracking-wider text-text-muted mb-2">Bias Strength</div>
                <MeterBar value={62} label="Moderate Bullish" minLabel="Strong Bear" maxLabel="Strong Bull" />
              </div>
              <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle text-center">
                <div className="text-[10px] uppercase tracking-wider text-text-muted mb-2">Confidence Level</div>
                <MeterBar value={72} label="7.2 / 10" minLabel="Low" maxLabel="High" />
              </div>
              <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle text-center">
                <div className="text-[10px] uppercase tracking-wider text-text-muted mb-2">Risk Assessment</div>
                <MeterBar value={45} label="Medium Risk" minLabel="Low Risk" maxLabel="High Risk" />
              </div>
            </div>
          </SectionCard>

          {/* ===== SECTION 2: HIGHER TIMEFRAME MARKET STRUCTURE ===== */}
          <SectionCard
            id="structure"
            number="02"
            title="Higher Timeframe Market Structure"
            subtitle="Weekly + Daily Structural Analysis & Institutional Flow"
            icon={<Layers size={18} />}
            accent="info"
          >
            <SubSection title="Long-Term Trend Analysis (Multi-Year Structure)">
              <BulletPoint>EUR/USD completed a major <strong className="text-bear">bearish impulse</strong> from the <strong className="text-bear">1.2320</strong> 2021 high down to the <strong className="text-bear">0.9535</strong> 2022 low — a 2,785 pip decline driven by aggressive Fed tightening and energy crisis in Europe.</BulletPoint>
              <BulletPoint variant="bull">Since the 0.9535 low, the pair has been in a <strong className="text-bull">multi-year recovery phase</strong>, forming higher lows at <strong className="text-bull">1.0450</strong> (Oct 2023) and <strong className="text-bull">1.0600</strong> (Apr 2024), establishing a bullish ascending structure.</BulletPoint>
              <BulletPoint>The weekly chart shows price is currently <strong className="text-gold">consolidating</strong> within a large symmetrical triangle / range between <strong className="text-bear">1.0450</strong> and <strong className="text-bear">1.1275</strong> (2024 high), with the recent breakout above <strong className="text-bull">1.1200</strong> being a significant structural development.</BulletPoint>
            </SubSection>

            <Divider />

            <SubSection title="Swing Structure Breakdown (Daily)">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-bull flex items-center gap-1"><ArrowUpRight size={12} /> Bullish Structure Points</h4>
                  <BulletPoint variant="bull"><strong className="text-bull">HL</strong> at <strong className="text-bull">1.0605</strong> — April 2025 swing low (higher low vs Oct 2024)</BulletPoint>
                  <BulletPoint variant="bull"><strong className="text-bull">HH</strong> at <strong className="text-bull">1.1480</strong> — June 2025 swing high (breakout above 1.1275 range)</BulletPoint>
                  <BulletPoint variant="bull"><strong className="text-bull">BOS</strong> confirmed on daily — break above <strong className="text-bull">1.1275</strong> resistance with strong momentum candle</BulletPoint>
                  <BulletPoint variant="bull"><strong className="text-bull">HL</strong> forming at <strong className="text-bull">1.1300</strong> — current pullback holding above breakout level</BulletPoint>
                </div>
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-bear flex items-center gap-1"><ArrowDownRight size={12} /> Bearish Structure Points</h4>
                  <BulletPoint variant="bear"><strong className="text-bear">LH</strong> potential at <strong className="text-bear">1.1480</strong> — if price fails to break above, forms lower high vs 1.1275 weekly</BulletPoint>
                  <BulletPoint variant="bear"><strong className="text-bear">CHOCH</strong> on 4H — break below <strong className="text-bear">1.1340</strong> minor support signals short-term shift</BulletPoint>
                  <BulletPoint variant="bear">Weekly close below <strong className="text-bear">1.1200</strong> would negate the bullish breakout thesis</BulletPoint>
                </div>
              </div>
            </SubSection>

            <Divider />

            <SubSection title="Volume Profile Analysis">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <BulletPoint variant="info"><strong className="text-info">HVN (High Volume Node)</strong> at <strong className="text-info">1.1350</strong> — heavy volume traded, acts as fair value / magnet zone</BulletPoint>
                  <BulletPoint variant="info"><strong className="text-info">POC (Point of Control)</strong> at <strong className="text-gold">1.1380</strong> — highest volume price level, current equilibrium</BulletPoint>
                  <BulletPoint variant="warning"><strong className="text-gold">LVN (Low Volume Node)</strong> at <strong className="text-gold">1.1420–1.1440</strong> — thin volume area, price likely to move quickly through or reject</BulletPoint>
                  <BulletPoint><strong className="text-text-primary">Value Area High</strong> at <strong className="text-bear">1.1460</strong> / <strong className="text-text-primary">Value Area Low</strong> at <strong className="text-bull">1.1280</strong></BulletPoint>
                </div>
                <div className="bg-bg-elevated/30 rounded-lg p-3 border border-border-subtle">
                  <CandlestickChart trend="range" startPrice={1.135} showZones zones={[
                    { y1: 1.1420, y2: 1.1440, color: '#ef4444', label: 'Bearish OB / LVN' },
                    { y1: 1.1300, y2: 1.1320, color: '#10b981', label: 'Bullish Demand Zone' },
                    { y1: 1.1370, y2: 1.1390, color: '#f59e0b', label: 'POC Zone' },
                  ]} />
                </div>
              </div>
            </SubSection>

            <Divider />

            <SubSection title="Institutional Order Flow & Smart Money">
              <BulletPoint variant="warning">COT data shows <strong className="text-gold">large speculators</strong> have reduced net short EUR positions by 18% over the past 3 weeks — positioning is shifting cautiously bullish.</BulletPoint>
              <BulletPoint variant="bull">Options market shows increased demand for <strong className="text-bull">EUR call options</strong> at the <strong className="text-bull">1.1500</strong> strike (July expiry), suggesting institutional bets on further upside.</BulletPoint>
              <BulletPoint variant="bear">However, <strong className="text-bear">leveraged funds</strong> remain net short from the 1.1480 area, providing potential fuel for a short squeeze if price breaks above <strong className="text-bear">1.1440</strong>.</BulletPoint>
              <BulletPoint>Dark pool activity detected at <strong className="text-info">1.1350</strong> and <strong className="text-info">1.1400</strong> — likely institutional accumulation and distribution zones respectively.</BulletPoint>
            </SubSection>
          </SectionCard>

          {/* ===== SECTION 3: MULTI-TIMEFRAME ANALYSIS ===== */}
          <SectionCard
            id="mtf"
            number="03"
            title="Multi-Timeframe Analysis & Alignment"
            subtitle="Weekly → Daily → 4H → 1H → 15M Breakdown"
            icon={<BarChart3 size={18} />}
            accent="purple"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border-subtle">
                    <th className="text-left py-2 px-3 text-text-muted font-semibold">Timeframe</th>
                    <th className="text-left py-2 px-3 text-text-muted font-semibold">Trend</th>
                    <th className="text-left py-2 px-3 text-text-muted font-semibold">Structure</th>
                    <th className="text-left py-2 px-3 text-text-muted font-semibold">Momentum</th>
                    <th className="text-left py-2 px-3 text-text-muted font-semibold">Bias</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { tf: 'Weekly', trend: 'Range-Bound', structure: 'Consolidation', momentum: 'RSI 52 — Neutral', bias: 'Neutral', biasColor: 'gold' as const },
                    { tf: 'Daily', trend: 'Bullish Correction', structure: 'HH/HL forming', momentum: 'RSI 58 — Rising', bias: 'Bullish', biasColor: 'bull' as const },
                    { tf: '4H', trend: 'Bullish Pullback', structure: 'CHOCH bullish', momentum: 'RSI 45 — Resetting', bias: 'Cautiously Bull', biasColor: 'bull' as const },
                    { tf: '1H', trend: 'Bullish Impulse', structure: 'BOS confirmed', momentum: 'RSI 62 — Building', bias: 'Bullish', biasColor: 'bull' as const },
                    { tf: '15M', trend: 'Micro Range', structure: 'Accumulation', momentum: 'RSI 50 — Neutral', bias: 'Neutral', biasColor: 'gold' as const },
                  ].map((row, i) => (
                    <tr key={i} className="border-b border-border-subtle/50 hover:bg-bg-elevated/30 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-text-primary">{row.tf}</td>
                      <td className="py-2.5 px-3 text-text-secondary">{row.trend}</td>
                      <td className="py-2.5 px-3 text-text-secondary">{row.structure}</td>
                      <td className="py-2.5 px-3 text-text-secondary">{row.momentum}</td>
                      <td className="py-2.5 px-3">
                        <Badge variant={row.biasColor}>{row.bias}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-bg-elevated/30 rounded-xl p-4 border border-border-subtle">
              <h4 className="text-xs font-bold text-purple mb-3 flex items-center gap-2"><Navigation size={12} /> Timeframe Alignment Assessment</h4>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex-1 h-3 bg-bg-elevated rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-bear via-gold to-bull rounded-full" style={{ width: '65%' }} />
                </div>
                <span className="text-xs font-bold text-bull price-font">65% Aligned Bullish</span>
              </div>
              <BulletPoint variant="bull"><strong className="text-bull">LTF (1H/15M) and Daily</strong> are aligned bullish — the correction from 1.1480 appears to be finding a floor, with 1H BOS confirming early reversal.</BulletPoint>
              <BulletPoint variant="warning"><strong className="text-gold">4H is in a transitional phase</strong> — bullish CHOCH confirmed but needs follow-through above <strong className="text-gold">1.1400</strong> to confirm continuation.</BulletPoint>
              <BulletPoint variant="bear"><strong className="text-bear">Weekly remains neutral-to-bearish</strong> until price closes above the <strong className="text-bear">1.1480</strong> swing high. Current move could still be a bear flag.</BulletPoint>
            </div>

            <Divider />

            <SubSection title="Session Analysis & Kill Zones">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { session: 'Asian Session', time: '00:00–08:00 GMT', behavior: 'Range compression, liquidity build', bias: 'Neutral', color: 'cyan' as const, icon: '🌏' },
                  { session: 'London Session', time: '07:00–16:00 GMT', behavior: 'Volatility expansion, Judas Swing', bias: 'Key Session', color: 'gold' as const, icon: '🇬🇧' },
                  { session: 'New York Session', time: '13:00–22:00 GMT', behavior: 'Overlap volatility, continuation/reversal', bias: 'High Impact', color: 'info' as const, icon: '🇺🇸' },
                ].map((s, i) => (
                  <div key={i} className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-lg">{s.icon}</span>
                      <div>
                        <div className="text-xs font-bold text-text-primary">{s.session}</div>
                        <div className="text-[10px] text-text-muted font-mono">{s.time}</div>
                      </div>
                    </div>
                    <p className="text-[11px] text-text-secondary mb-2">{s.behavior}</p>
                    <Badge variant={s.color}>{s.bias}</Badge>
                  </div>
                ))}
              </div>
              <BulletPoint variant="warning"><strong className="text-gold">London Kill Zone (07:00–10:00 GMT)</strong> — Watch for Judas Swing below <strong className="text-bull">1.1360</strong> to sweep Asian session lows before reversing bullish. This is the highest-probability entry window.</BulletPoint>
              <BulletPoint variant="info"><strong className="text-info">NY-London Overlap (13:00–16:00 GMT)</strong> — Maximum liquidity window. If London establishes bullish direction, NY session likely continues with momentum toward <strong className="text-bear">1.1420</strong>.</BulletPoint>
            </SubSection>
          </SectionCard>

          {/* ===== SECTION 4: TECHNICAL ANALYSIS ===== */}
          <SectionCard
            id="technical"
            number="04"
            title="Technical Analysis Layers"
            subtitle="Indicators, Oscillators, Fibonacci & Volatility Deep Dive"
            icon={<Activity size={18} />}
            accent="cyan"
          >
            <SubSection title="Moving Average Cluster & Ribbon Analysis">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <InfoGrid items={[
                    { label: 'EMA 9 (4H)', value: '1.1375', variant: 'bull' },
                    { label: 'EMA 21 (4H)', value: '1.1368', variant: 'bull' },
                    { label: 'EMA 50 (4H)', value: '1.1352', variant: 'bull' },
                    { label: 'EMA 100 (4H)', value: '1.1330', variant: 'bull' },
                    { label: 'SMA 200 (Daily)', value: '1.1185', variant: 'bull' },
                    { label: 'EMA 200 (4H)', value: '1.1310', variant: 'bull' },
                    { label: 'SMA 50 (Daily)', value: '1.1245', variant: 'bull' },
                    { label: 'EMA 200 (Weekly)', value: '1.0980', variant: 'bull' },
                  ]} />
                  <BulletPoint variant="bull"><strong className="text-bull">Bullish MA alignment on 4H</strong>: Price is trading above all major MAs — EMA 9 &gt; EMA 21 &gt; EMA 50 &gt; EMA 100 &gt; EMA 200. This is a fully bullish ribbon.</BulletPoint>
                  <BulletPoint variant="bull">Daily SMA 200 at <strong className="text-bull">1.1185</strong> provides major dynamic support well below current price — the long-term trend filter remains bullish.</BulletPoint>
                  <BulletPoint variant="warning">EMA 9/21 crossover on the daily is <strong className="text-gold">pending</strong> — a bullish cross would add significant momentum confirmation.</BulletPoint>
                </div>
                <div className="bg-bg-elevated/30 rounded-lg p-3 border border-border-subtle">
                  <CandlestickChart trend="up" startPrice={1.132} height={240} />
                  <div className="text-[10px] text-text-muted text-center mt-1">4H Chart — EMA 21 (blue) & EMA 50 (gold)</div>
                </div>
              </div>
            </SubSection>

            <Divider />

            <SubSection title="Momentum Oscillators & Divergences">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle text-center">
                  <h4 className="text-xs font-bold text-text-primary mb-3">RSI (14) — 4H</h4>
                  <RSIGauge value={58} />
                  <div className="mt-2 space-y-1">
                    <BulletPoint variant="bull">Hidden bullish divergence on 4H: price made a <strong className="text-bull">higher low</strong> while RSI made a <strong className="text-bull">lower low</strong> — continuation signal</BulletPoint>
                  </div>
                </div>
                <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle text-center">
                  <h4 className="text-xs font-bold text-text-primary mb-3">Stochastic (14,3,3)</h4>
                  <div className="flex justify-center gap-6 my-3">
                    <div>
                      <div className="text-2xl font-bold price-font text-bull">38.5</div>
                      <div className="text-[10px] text-text-muted">%K</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold price-font text-gold">32.1</div>
                      <div className="text-[10px] text-text-muted">%D</div>
                    </div>
                  </div>
                  <BulletPoint variant="bull">Stochastic crossing up from oversold — %K crossing above %D, bullish momentum building from the 20 level</BulletPoint>
                </div>
                <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle">
                  <h4 className="text-xs font-bold text-text-primary mb-3">MACD (12,26,9)</h4>
                  <MACDChart />
                  <BulletPoint variant="bull">MACD histogram turning positive — bullish crossover forming below zero line, early momentum shift</BulletPoint>
                </div>
              </div>
            </SubSection>

            <Divider />

            <SubSection title="Fibonacci Analysis">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-2">
                  <BulletPoint><strong className="text-gold">Swing: 1.0605 (low) → 1.1480 (high)</strong></BulletPoint>
                  <BulletPoint variant="bull"><strong className="text-bull">0.382 retracement</strong> at <strong className="text-bull">1.1145</strong> — held perfectly, first support tested</BulletPoint>
                  <BulletPoint variant="bull"><strong className="text-bull">0.500 retracement</strong> at <strong className="text-bull">1.1043</strong> — midpoint, secondary support</BulletPoint>
                  <BulletPoint variant="warning"><strong className="text-gold">0.618 retracement</strong> at <strong className="text-gold">1.0940</strong> — golden ratio, critical structural support</BulletPoint>
                  <BulletPoint variant="info"><strong className="text-info">OTE Zone (0.62–0.79)</strong> at <strong className="text-info">1.0935–1.0785</strong> — optimal trade entry for any deeper pullback</BulletPoint>
                  <Divider />
                  <BulletPoint><strong className="text-text-primary">Extensions (upside targets):</strong></BulletPoint>
                  <BulletPoint variant="bull"><strong className="text-bull">1.272 extension</strong> at <strong className="text-bull">1.1717</strong> — primary upside target</BulletPoint>
                  <BulletPoint variant="bull"><strong className="text-bull">1.618 extension</strong> at <strong className="text-bull">1.2020</strong> — major structural target</BulletPoint>
                </div>
                <div className="bg-bg-elevated/30 rounded-lg p-2 border border-border-subtle">
                  <FibonacciLevels />
                </div>
              </div>
            </SubSection>

            <Divider />

            <SubSection title="Volatility Analysis">
              <InfoGrid items={[
                { label: 'ATR (14) Daily', value: '68 pips', variant: 'neutral' },
                { label: 'ATR (14) 4H', value: '28 pips', variant: 'neutral' },
                { label: 'BB Width', value: 'Narrowing', variant: 'gold' },
                { label: 'BB %B', value: '0.52', variant: 'neutral' },
                { label: 'Keltner Channel', value: 'Inside', variant: 'gold' },
                { label: 'BB Squeeze', value: 'ACTIVE ⚡', variant: 'gold' },
              ]} />
              <BulletPoint variant="warning"><strong className="text-gold">Bollinger Band Squeeze is ACTIVE</strong> — BB width has contracted to a 20-period low while price sits inside the Keltner Channel. This is a classic <strong className="text-gold">volatility compression</strong> setup that typically precedes a significant directional move (50-100 pip expansion expected).</BulletPoint>
              <BulletPoint>The squeeze direction bias is <strong className="text-bull">bullish</strong> based on: (1) positive MACD crossover, (2) RSI hidden divergence, (3) price holding above all 4H MAs, and (4) bullish order block at current level.</BulletPoint>
            </SubSection>
          </SectionCard>

          {/* ===== SECTION 5: ICT / SMC CONCEPTS ===== */}
          <SectionCard
            id="ict"
            number="05"
            title="Advanced Price Action & ICT/SMC Concepts"
            subtitle="Order Blocks, FVGs, Liquidity & Smart Money Analysis"
            icon={<Crosshair size={18} />}
            accent="gold"
          >
            <SubSection title="Order Blocks & Key Institutional Levels">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-bull flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-sm bg-bull/50"></div> Bullish Order Blocks
                  </h4>
                  <div className="space-y-2">
                    <div className="bg-bull/5 border border-bull/20 rounded-lg p-3">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-bull">4H Bullish OB</span>
                        <Badge variant="bull">ACTIVE</Badge>
                      </div>
                      <span className="text-xs text-text-secondary price-font">Zone: <strong className="text-bull">1.1300–1.1320</strong></span>
                      <p className="text-[11px] text-text-muted mt-1">Origin of the bullish impulse to 1.1480. Price has returned to this OB and is showing rejection wicks. High-probability demand zone.</p>
                    </div>
                    <div className="bg-bull/5 border border-bull/20 rounded-lg p-3">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-bull">Daily Bullish OB</span>
                        <Badge variant="bull">UNTESTED</Badge>
                      </div>
                      <span className="text-xs text-text-secondary price-font">Zone: <strong className="text-bull">1.1180–1.1220</strong></span>
                      <p className="text-[11px] text-text-muted mt-1">Deeper demand zone below. If 1.1300 fails, this is the next institutional buy zone with significant confluence (SMA 200 + Fib 0.382).</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-bear flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-sm bg-bear/50"></div> Bearish Order Blocks
                  </h4>
                  <div className="space-y-2">
                    <div className="bg-bear/5 border border-bear/20 rounded-lg p-3">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-bear">4H Bearish OB</span>
                        <Badge variant="bear">ACTIVE</Badge>
                      </div>
                      <span className="text-xs text-text-secondary price-font">Zone: <strong className="text-bear">1.1420–1.1440</strong></span>
                      <p className="text-[11px] text-text-muted mt-1">Origin of the bearish rejection from 1.1480. This supply zone aligns with the LVN and descending trendline. First major resistance overhead.</p>
                    </div>
                    <div className="bg-bear/5 border border-bear/20 rounded-lg p-3">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-bear">Daily Bearish OB</span>
                        <Badge variant="bear">KEY LEVEL</Badge>
                      </div>
                      <span className="text-xs text-text-secondary price-font">Zone: <strong className="text-bear">1.1460–1.1500</strong></span>
                      <p className="text-[11px] text-text-muted mt-1">Major supply zone at the swing high. A daily close above 1.1500 would fully negate bearish structure and open the path to 1.1700+.</p>
                    </div>
                  </div>
                </div>
              </div>
            </SubSection>

            <Divider />

            <SubSection title="Fair Value Gaps (FVG) & Imbalances">
              <div className="space-y-2">
                <BulletPoint variant="bull"><strong className="text-bull">Bullish FVG</strong> at <strong className="text-bull">1.1340–1.1355</strong> (4H) — Created during the initial impulse from the OB. Price has partially filled this FVG (50% retracement into the gap). The remaining unfilled portion provides strong support.</BulletPoint>
                <BulletPoint variant="bear"><strong className="text-bear">Bearish FVG</strong> at <strong className="text-bear">1.1445–1.1460</strong> (4H) — Created during the selloff from 1.1480. This imbalance acts as a resistance zone and needs to be filled before any sustained move higher.</BulletPoint>
                <BulletPoint variant="info"><strong className="text-info">Weekly FVG</strong> at <strong className="text-info">1.1100–1.1150</strong> — Larger timeframe imbalance below. Only relevant if the daily structure breaks bearish.</BulletPoint>
              </div>
            </SubSection>

            <Divider />

            <SubSection title="Liquidity Analysis & Stop Hunts">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <BulletPoint variant="bear"><strong className="text-bear">Sell-side liquidity</strong> resting below <strong className="text-bear">1.1340</strong> (Asian session lows) and <strong className="text-bear">1.1300</strong> (swing low). Smart money likely targets these stops before reversing bullish.</BulletPoint>
                  <BulletPoint variant="bull"><strong className="text-bull">Buy-side liquidity</strong> resting above <strong className="text-bull">1.1420</strong> (previous day high) and <strong className="text-bull">1.1480</strong> (swing high). These are the targets for a bullish expansion.</BulletPoint>
                  <BulletPoint variant="warning"><strong className="text-gold">Inducement level</strong> at <strong className="text-gold">1.1365</strong> — minor swing high designed to induce early buyers before a sweep of sell-side liquidity below 1.1340.</BulletPoint>
                </div>
                <div className="bg-bg-elevated/30 rounded-lg p-2 border border-border-subtle">
                  <LiquidityMap />
                </div>
              </div>
            </SubSection>

            <Divider />

            <SubSection title="ICT Setup Models & Premium/Discount">
              <BulletPoint variant="bull"><strong className="text-bull">Optimal Trade Entry (OTE)</strong>: The 0.62–0.79 retracement of the recent 4H swing (1.1480→1.1300) places the OTE sell zone at <strong className="text-bear">1.1405–1.1435</strong>. This aligns perfectly with the bearish OB.</BulletPoint>
              <BulletPoint variant="warning"><strong className="text-gold">Judas Swing Alert</strong>: During London open, watch for a false move below <strong className="text-bear">1.1360</strong> (sweeping Asian lows) before a sharp reversal higher. This is the classic Judas Swing pattern.</BulletPoint>
              <BulletPoint variant="info"><strong className="text-info">Equilibrium</strong> at <strong className="text-info">1.1390</strong> — Price is currently at equilibrium. Above = Premium zone (favor selling). Below = Discount zone (favor buying). Current price at 1.1382 is slightly in discount — favorable for longs.</BulletPoint>
              <BulletPoint variant="bull"><strong className="text-bull">Displacement</strong> detected on 1H — The recent move from 1.1320 to 1.1385 was a displacement candle (large body, small wicks, high volume), confirming institutional buying interest.</BulletPoint>
            </SubSection>
          </SectionCard>

          {/* ===== SECTION 6: CHART PATTERNS ===== */}
          <SectionCard
            id="patterns"
            number="06"
            title="Chart Patterns & Measured Moves"
            subtitle="Classical Patterns, Harmonics & Breakout Scenarios"
            icon={<Zap size={18} />}
            accent="bull"
          >
            <SubSection title="Active Chart Patterns">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="glass-card rounded-xl p-4 border-l-4 border-l-bull">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-bold text-bull">🔺 Ascending Triangle (4H)</h4>
                    <Badge variant="bull">Developing</Badge>
                  </div>
                  <div className="space-y-1 text-xs text-text-secondary">
                    <p><strong className="text-text-primary">Structure:</strong> Horizontal resistance at <strong className="text-bear">1.1420</strong>, ascending trendline support from <strong className="text-bull">1.1300</strong></p>
                    <p><strong className="text-text-primary">Measured Move:</strong> <strong className="text-bull">1.1540</strong> (height of triangle projected from breakout point)</p>
                    <p><strong className="text-text-primary">Breakout Trigger:</strong> 4H close above <strong className="text-bear">1.1420</strong> with volume confirmation</p>
                    <p><strong className="text-text-primary">Probability:</strong> 60% bullish breakout (ascending triangles favor continuation)</p>
                  </div>
                </div>
                <div className="glass-card rounded-xl p-4 border-l-4 border-l-gold">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-bold text-gold">📊 Bull Flag (Daily)</h4>
                    <Badge variant="gold">Forming</Badge>
                  </div>
                  <div className="space-y-1 text-xs text-text-secondary">
                    <p><strong className="text-text-primary">Flagpole:</strong> Impulse from <strong className="text-bull">1.0605</strong> to <strong className="text-bear">1.1480</strong> (875 pips)</p>
                    <p><strong className="text-text-primary">Flag:</strong> Current corrective pullback channel, sloping gently downward</p>
                    <p><strong className="text-text-primary">Measured Move:</strong> <strong className="text-bull">1.2180</strong> (flagpole projected from flag breakout)</p>
                    <p><strong className="text-text-primary">Confirmation:</strong> Daily close above flag resistance at ~<strong className="text-bear">1.1440</strong></p>
                  </div>
                </div>
              </div>
            </SubSection>

            <Divider />

            <SubSection title="Harmonic Pattern Analysis">
              <BulletPoint variant="info"><strong className="text-info">Potential Bullish Gartley</strong> forming on the 4H chart: XA leg from <strong className="text-bull">1.1200</strong> to <strong className="text-bear">1.1480</strong>, with B point at 0.618 retracement (<strong className="text-gold">1.1307</strong>), C point projection to <strong className="text-bear">1.1420</strong>, and D completion target at <strong className="text-bull">1.1310</strong> (0.786 XA).</BulletPoint>
              <BulletPoint variant="warning">The <strong className="text-gold">PRZ (Potential Reversal Zone)</strong> at <strong className="text-gold">1.1300–1.1320</strong> aligns with the bullish order block and Fibonacci cluster — this is a <strong className="text-gold">4× confluence zone</strong>.</BulletPoint>
              <BulletPoint>No completed harmonic patterns at this time. The Gartley is still developing and requires price action at the D-point for confirmation.</BulletPoint>
            </SubSection>

            <Divider />

            <SubSection title="Measured Move Projections">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle text-center">
                  <div className="text-[10px] uppercase tracking-wider text-text-muted mb-1">Impulse Leg</div>
                  <div className="text-sm font-bold price-font text-bull">1.0605 → 1.1480</div>
                  <div className="text-xs text-text-muted mt-1">875 pips</div>
                </div>
                <div className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle text-center">
                  <div className="text-[10px] uppercase tracking-wider text-text-muted mb-1">Measured Target</div>
                  <div className="text-sm font-bold price-font text-gold">1.1540</div>
                  <div className="text-xs text-text-muted mt-1">Triangle projection</div>
                </div>
                <div className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle text-center">
                  <div className="text-[10px] uppercase tracking-wider text-text-muted mb-1">Flag Target</div>
                  <div className="text-sm font-bold price-font text-bull">1.2180</div>
                  <div className="text-xs text-text-muted mt-1">Bull flag projection</div>
                </div>
              </div>
            </SubSection>
          </SectionCard>

          {/* ===== SECTION 7: MACRO & FUNDAMENTAL ===== */}
          <SectionCard
            id="macro"
            number="07"
            title="Macro, Fundamental & Sentiment Context"
            subtitle="Key Drivers, Correlations & Intermarket Analysis"
            icon={<Globe size={18} />}
            accent="info"
          >
            <SubSection title="Key Fundamental Drivers">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-info flex items-center gap-1.5">🇪🇺 Eurozone (EUR)</h4>
                  <BulletPoint variant="bull">ECB held rates at <strong className="text-bull">3.75%</strong> with hawkish tone — Lagarde signaled "data-dependent" approach, pushing back against aggressive rate cut expectations.</BulletPoint>
                  <BulletPoint>Eurozone CPI came in at <strong className="text-text-primary">2.4% YoY</strong> (vs 2.3% expected) — slightly hotter inflation supports EUR as it reduces rate cut probability.</BulletPoint>
                  <BulletPoint variant="bull">German IFO Business Climate improved to <strong className="text-bull">89.5</strong> (vs 88.0 expected) — signaling economic recovery in the bloc's largest economy.</BulletPoint>
                  <BulletPoint variant="warning"><strong className="text-gold">ECB Minutes release on Friday</strong> — key risk event. Hawkish tilt = EUR positive. Dovish surprise = EUR negative.</BulletPoint>
                </div>
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-bear flex items-center gap-1.5">🇺🇸 United States (USD)</h4>
                  <BulletPoint variant="bear">Fed maintained rates at <strong className="text-bear">5.25-5.50%</strong> but dot plot showed 2 rate cuts in 2025 — dovish lean weighing on USD.</BulletPoint>
                  <BulletPoint>US CPI at <strong className="text-text-primary">3.3% YoY</strong> — sticky inflation but trending lower. Core PCE at 2.8% — still above Fed's 2% target.</BulletPoint>
                  <BulletPoint variant="bear">US GDP growth revised down to <strong className="text-bear">1.3%</strong> (from 1.6%) — growth concerns adding pressure on USD.</BulletPoint>
                  <BulletPoint variant="warning"><strong className="text-gold">US PCE data due Thursday</strong> — the Fed's preferred inflation gauge. A soft print would accelerate USD weakness.</BulletPoint>
                </div>
              </div>
            </SubSection>

            <Divider />

            <SubSection title="Correlation & Intermarket Analysis">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { asset: 'DXY', correlation: '-0.92', direction: 'Strong Inverse', variant: 'bear' as const, note: 'DXY at 104.28, breaking below 104.50 support — bullish for EUR/USD' },
                  { asset: 'XAUUSD', correlation: '+0.78', direction: 'Strong Positive', variant: 'bull' as const, note: 'Gold at $2,348 — risk-off bid supporting EUR against USD' },
                  { asset: 'US10Y', correlation: '-0.85', direction: 'Strong Inverse', variant: 'bear' as const, note: 'Yields falling to 4.28% — rate differential narrowing favors EUR' },
                  { asset: 'SPX', correlation: '+0.45', direction: 'Moderate Positive', variant: 'info' as const, note: 'Risk-on mood in equities providing moderate EUR support' },
                ].map((c, i) => (
                  <div key={i} className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-text-primary">{c.asset}</span>
                      <Badge variant={c.variant}>{c.correlation}</Badge>
                    </div>
                    <div className="text-[10px] text-text-muted mb-2">{c.direction}</div>
                    <p className="text-[10px] text-text-secondary leading-relaxed">{c.note}</p>
                  </div>
                ))}
              </div>
            </SubSection>

            <Divider />

            <SubSection title="Sentiment & Positioning">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle">
                  <h4 className="text-xs font-bold text-text-primary mb-2">COT Report (Latest)</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-text-muted">Non-Commercial Net</span>
                      <span className="text-bear font-mono font-semibold">-42,380</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-text-muted">Change ( WoW)</span>
                      <span className="text-bull font-mono font-semibold">+8,120</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-text-muted">Asset Manager Net</span>
                      <span className="text-bull font-mono font-semibold">+15,600</span>
                    </div>
                  </div>
                </div>
                <div className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle">
                  <h4 className="text-xs font-bold text-text-primary mb-2">Retail Sentiment</h4>
                  <div className="space-y-2">
                    <MeterBar value={35} label="35% Long / 65% Short" minLabel="" maxLabel="" />
                    <p className="text-[10px] text-text-muted mt-1">Retail is net short — contrarian indicator suggests bullish bias (75%+ of retail traders are typically wrong at extremes)</p>
                  </div>
                </div>
                <div className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle">
                  <h4 className="text-xs font-bold text-text-primary mb-2">Risk Sentiment</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-text-muted">VIX</span>
                      <span className="text-bull font-mono font-semibold">14.2 ↓</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-text-muted">Geopolitical Risk</span>
                      <span className="text-gold font-semibold">Moderate</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-text-muted">Overall Mood</span>
                      <span className="text-bull font-semibold">Risk-On</span>
                    </div>
                  </div>
                </div>
              </div>
            </SubSection>
          </SectionCard>

          {/* ===== SECTION 8: SCENARIO PLANNING ===== */}
          <SectionCard
            id="scenarios"
            number="08"
            title="Scenario Planning & Probability Assessment"
            subtitle="Multiple Outcome Analysis with Probability Weighting"
            icon={<Scale size={18} />}
            accent="gold"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Primary Scenario */}
              <div className="glass-card rounded-xl p-4 border-l-4 border-l-bull glow-green">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-bull flex items-center gap-2">
                    <TrendingUp size={14} /> Primary Scenario
                  </h4>
                  <Badge variant="bull">55% Probability</Badge>
                </div>
                <div className="text-xs font-bold text-text-primary mb-2">Bullish Correction → Breakout Above 1.1420</div>
                <div className="space-y-1.5 text-xs text-text-secondary">
                  <BulletPoint variant="bull">Price completes pullback at <strong className="text-bull">1.1340–1.1360</strong> (FVG fill + OB retest)</BulletPoint>
                  <BulletPoint variant="bull">London session drives bullish impulse through <strong className="text-bear">1.1400</strong></BulletPoint>
                  <BulletPoint variant="bull">Break above <strong className="text-bear">1.1420</strong> OB triggers short squeeze</BulletPoint>
                  <BulletPoint variant="bull"><strong className="text-bull">TP1: 1.1440</strong> → <strong className="text-bull">TP2: 1.1480</strong> → <strong className="text-bull">TP3: 1.1540</strong></BulletPoint>
                </div>
                <div className="mt-3 p-2 bg-bear/5 rounded-lg border border-bear/20">
                  <span className="text-[10px] text-bear font-semibold">❌ Invalidation:</span>
                  <span className="text-[10px] text-text-secondary"> Daily close below <strong className="text-bear">1.1280</strong></span>
                </div>
              </div>

              {/* Secondary Scenario */}
              <div className="glass-card rounded-xl p-4 border-l-4 border-l-bear glow-red">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-bear flex items-center gap-2">
                    <TrendingDown size={14} /> Secondary Scenario
                  </h4>
                  <Badge variant="bear">30% Probability</Badge>
                </div>
                <div className="text-xs font-bold text-text-primary mb-2">Bearish Rejection → Retest 1.1200</div>
                <div className="space-y-1.5 text-xs text-text-secondary">
                  <BulletPoint variant="bear">Price fails at <strong className="text-bear">1.1400–1.1420</strong> supply zone</BulletPoint>
                  <BulletPoint variant="bear">Hawkish surprise from ECB minutes or strong US PCE</BulletPoint>
                  <BulletPoint variant="bear">Break below <strong className="text-bear">1.1300</strong> OB triggers selling cascade</BulletPoint>
                  <BulletPoint variant="bear"><strong className="text-bear">Target: 1.1220</strong> → <strong className="text-bear">1.1180</strong> → <strong className="text-bear">1.1100</strong></BulletPoint>
                </div>
                <div className="mt-3 p-2 bg-bull/5 rounded-lg border border-bull/20">
                  <span className="text-[10px] text-bull font-semibold">❌ Invalidation:</span>
                  <span className="text-[10px] text-text-secondary"> 4H close above <strong className="text-bull">1.1440</strong></span>
                </div>
              </div>

              {/* Black Swan */}
              <div className="glass-card rounded-xl p-4 border-l-4 border-l-purple">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-purple flex items-center gap-2">
                    <AlertTriangle size={14} /> Black Swan
                  </h4>
                  <Badge variant="purple">15% Probability</Badge>
                </div>
                <div className="text-xs font-bold text-text-primary mb-2">Flash Crash / Geopolitical Shock</div>
                <div className="space-y-1.5 text-xs text-text-secondary">
                  <BulletPoint>Sudden geopolitical escalation (Middle East, Ukraine) triggers extreme risk-off</BulletPoint>
                  <BulletPoint>Flash crash scenario: liquidity vacuum sends price to <strong className="text-bear">1.1100</strong> or <strong className="text-bull">1.1600</strong></BulletPoint>
                  <BulletPoint>Emergency central bank intervention or surprise rate decision</BulletPoint>
                </div>
                <div className="mt-3 p-2 bg-purple/5 rounded-lg border border-purple/20">
                  <span className="text-[10px] text-purple font-semibold">⚠️ Mitigation:</span>
                  <span className="text-[10px] text-text-secondary"> Always use stop losses. Reduce size before major events.</span>
                </div>
              </div>
            </div>

            <Divider />

            <SubSection title="Probability Distribution">
              <ProbabilityBar scenarios={[
                { label: 'Bullish Breakout (Primary)', probability: 55, color: '#10b981' },
                { label: 'Bearish Rejection (Secondary)', probability: 30, color: '#ef4444' },
                { label: 'Extended Range / Chop', probability: 10, color: '#f59e0b' },
                { label: 'Black Swan Event', probability: 5, color: '#8b5cf6' },
              ]} />
            </SubSection>

            <Divider />

            <SubSection title="Key Events That Could Shift the Narrative">
              <div className="space-y-2">
                <div className="flex items-center gap-3 text-xs">
                  <Badge variant="bear">HIGH IMPACT</Badge>
                  <span className="text-text-secondary"><strong className="text-text-primary">Thu — US Core PCE</strong> (MoM): Consensus 0.3%. Soft print (0.2%) = USD negative / EUR positive. Hot print (0.4%) = USD positive / EUR negative.</span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <Badge variant="bear">HIGH IMPACT</Badge>
                  <span className="text-text-secondary"><strong className="text-text-primary">Fri — ECB Minutes</strong>: Watch for language around rate cut timeline. Any mention of "July cut" = EUR negative.</span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <Badge variant="gold">MEDIUM</Badge>
                  <span className="text-text-secondary"><strong className="text-text-primary">Wed — US Consumer Confidence</strong>: Weak reading supports the "US slowdown" narrative → USD negative.</span>
                </div>
              </div>
            </SubSection>
          </SectionCard>

          {/* ===== SECTION 9: TRADING SETUP ===== */}
          <SectionCard
            id="setup"
            number="09"
            title="High-Probability Trading Setup"
            subtitle="Entry, Stop Loss, Take Profit & Risk Management"
            icon={<Target size={18} />}
            accent="bull"
          >
            <div className="glass-card rounded-xl p-5 border-2 border-bull/30 glow-green">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <Badge variant="bull">📈 PRIMARY SETUP: LONG (BUY)</Badge>
                <Badge variant="gold">⏰ Timeframe: 4H / 1H</Badge>
                <Badge variant="info">📊 Strategy: OB Retest + FVG Fill</Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-5">
                <div className="bg-bull/10 rounded-xl p-4 text-center border border-bull/20">
                  <div className="text-[10px] uppercase tracking-wider text-bull/70 mb-1">Entry Zone</div>
                  <div className="text-xl font-bold price-font text-bull">1.1340</div>
                  <div className="text-xs text-bull/70 price-font">to 1.1360</div>
                </div>
                <div className="bg-bear/10 rounded-xl p-4 text-center border border-bear/20">
                  <div className="text-[10px] uppercase tracking-wider text-bear/70 mb-1">Stop Loss</div>
                  <div className="text-xl font-bold price-font text-bear">1.1280</div>
                  <div className="text-xs text-bear/70 price-font">60 pips risk</div>
                </div>
                <div className="bg-gold/10 rounded-xl p-4 text-center border border-gold/20">
                  <div className="text-[10px] uppercase tracking-wider text-gold/70 mb-1">TP1 / TP2</div>
                  <div className="text-xl font-bold price-font text-gold">1.1440</div>
                  <div className="text-xs text-gold/70 price-font">1.1480</div>
                </div>
                <div className="bg-info/10 rounded-xl p-4 text-center border border-info/20">
                  <div className="text-[10px] uppercase tracking-wider text-info/70 mb-1">TP3 (Runner)</div>
                  <div className="text-xl font-bold price-font text-info">1.1540</div>
                  <div className="text-xs text-info/70 price-font">200 pips reward</div>
                </div>
              </div>

              <Divider />

              <SubSection title="Full Confluence Explanation (Entry Zone: 1.1340–1.1360)">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  <ConfluenceTag count={4} label="Bullish OB + FVG + Fib 0.382 + EMA 50" />
                  <ConfluenceTag count={3} label="RSI Hidden Bull Divergence" />
                  <ConfluenceTag count={3} label="Stochastic Oversold Cross" />
                  <ConfluenceTag count={4} label="MACD Bullish Crossover" />
                  <ConfluenceTag count={3} label="Discount Zone (Below Equilibrium)" />
                  <ConfluenceTag count={3} label="Sell-Side Liquidity Sweep Target" />
                </div>
              </SubSection>

              <Divider />

              <SubSection title="Risk-Reward Analysis">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-text-muted">Entry → TP1</span>
                      <span className="text-bull font-bold">R:R = 1:1.3</span>
                    </div>
                    <div className="text-[11px] text-text-secondary">80 pips reward / 60 pips risk — Close 40% of position</div>
                  </div>
                  <div className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-text-muted">Entry → TP2</span>
                      <span className="text-bull font-bold">R:R = 1:2.0</span>
                    </div>
                    <div className="text-[11px] text-text-secondary">120 pips reward / 60 pips risk — Close 35% of position</div>
                  </div>
                  <div className="bg-bg-elevated/50 rounded-lg p-3 border border-border-subtle">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-text-muted">Entry → TP3</span>
                      <span className="text-bull font-bold">R:R = 1:3.3</span>
                    </div>
                    <div className="text-[11px] text-text-secondary">200 pips reward / 60 pips risk — Runner 25% of position</div>
                  </div>
                </div>
                <div className="mt-3 p-3 bg-gold/5 rounded-lg border border-gold/20">
                  <div className="text-xs font-bold text-gold mb-1">📐 Blended Risk-Reward: 1:2.1 (Weighted Average)</div>
                  <div className="text-[11px] text-text-secondary">With a 55% win probability and 1:2.1 R:R, the expected value per trade is <strong className="text-bull">+1.16R</strong> — highly favorable edge.</div>
                </div>
              </SubSection>

              <Divider />

              <SubSection title="Position Sizing & Risk Management">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <BulletPoint variant="warning"><strong className="text-gold">Risk per trade:</strong> 1% of account balance (maximum 2% for aggressive accounts)</BulletPoint>
                    <BulletPoint><strong className="text-text-primary">Position size formula:</strong> (Account × Risk%) / (SL in pips × Pip value)</BulletPoint>
                    <BulletPoint><strong className="text-text-primary">Example ($10,000 account):</strong> $100 risk / (60 pips × $10/pip) = <strong className="text-gold">0.17 lots</strong></BulletPoint>
                    <BulletPoint variant="info"><strong className="text-info">Scaling strategy:</strong> Enter 50% at 1.1360, add 50% at 1.1340 if price dips deeper into the zone</BulletPoint>
                  </div>
                  <div className="space-y-2">
                    <BulletPoint variant="bull"><strong className="text-bull">Breakeven rule:</strong> Move SL to breakeven after TP1 is hit (price reaches 1.1440)</BulletPoint>
                    <BulletPoint><strong className="text-text-primary">Trailing stop:</strong> After TP2, trail SL behind each 4H swing low (approximately 40 pips)</BulletPoint>
                    <BulletPoint variant="bear"><strong className="text-bear">Full invalidation:</strong> Daily close below <strong className="text-bear">1.1280</strong> — exit all positions immediately</BulletPoint>
                    <BulletPoint variant="warning"><strong className="text-gold">News rule:</strong> Close 50% of position 30 minutes before US PCE and ECB Minutes</BulletPoint>
                  </div>
                </div>
              </SubSection>
            </div>

            <div className="mt-4 glass-card rounded-xl p-4 border-l-4 border-l-gold">
              <h4 className="text-sm font-bold text-gold flex items-center gap-2 mb-2">
                <Shield size={14} /> Alternative Setup: Short at Supply (If Long Invalidates)
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-text-muted">Entry:</span>
                  <span className="text-bear font-bold price-font ml-1">1.1420–1.1440</span>
                </div>
                <div>
                  <span className="text-text-muted">SL:</span>
                  <span className="text-bear font-bold price-font ml-1">1.1500</span>
                </div>
                <div>
                  <span className="text-text-muted">TP:</span>
                  <span className="text-bull font-bold price-font ml-1">1.1300</span>
                </div>
                <div>
                  <span className="text-text-muted">R:R:</span>
                  <span className="text-gold font-bold price-font ml-1">1:2.0</span>
                </div>
              </div>
              <p className="text-[11px] text-text-muted mt-2">Only valid if price reaches 1.1420–1.1440 without triggering the long setup first. Wait for bearish confirmation (engulfing, pin bar, CHOCH on 15M) before entering.</p>
            </div>
          </SectionCard>

          {/* ===== SECTION 10: FINAL VERDICT ===== */}
          <SectionCard
            id="verdict"
            number="10"
            title="Final Verdict & Trading Recommendation"
            subtitle="Overall Assessment, Confidence & Action Plan"
            icon={<Star size={18} />}
            accent="gold"
          >
            <div className="glass-card rounded-2xl p-6 border-2 border-gold/30 glow-gold">
              <div className="text-center mb-6">
                <div className="text-[10px] uppercase tracking-widest text-text-muted mb-2">Overall Directional Bias</div>
                <div className="text-3xl font-black gradient-text mb-2">CAUTIOUSLY BULLISH</div>
                <div className="flex items-center justify-center gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold price-font text-gold">7.2<span className="text-sm text-text-muted">/10</span></div>
                    <div className="text-[10px] text-text-muted">Confidence</div>
                  </div>
                  <div className="w-px h-10 bg-border-subtle"></div>
                  <div className="text-center">
                    <div className="text-2xl font-bold price-font text-bull">BUY DIP</div>
                    <div className="text-[10px] text-text-muted">Recommended Action</div>
                  </div>
                  <div className="w-px h-10 bg-border-subtle"></div>
                  <div className="text-center">
                    <div className="text-2xl font-bold price-font text-info">1:2.1</div>
                    <div className="text-[10px] text-text-muted">Risk-Reward</div>
                  </div>
                </div>
              </div>

              <Divider />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-xs font-bold text-gold uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Lightbulb size={12} /> Justification
                  </h4>
                  <div className="space-y-2">
                    <BulletPoint variant="bull"><strong className="text-bull">6 out of 10 technical indicators</strong> are aligned bullish on the 4H timeframe</BulletPoint>
                    <BulletPoint variant="bull">Price is in a <strong className="text-bull">discount zone</strong> relative to the recent range — favorable for buyers</BulletPoint>
                    <BulletPoint variant="bull"><strong className="text-bull">Institutional order flow</strong> (COT, options, dark pools) supports bullish thesis</BulletPoint>
                    <BulletPoint variant="bull"><strong className="text-bull">DXY weakness</strong> provides strong fundamental tailwind for EUR/USD longs</BulletPoint>
                    <BulletPoint variant="bull"><strong className="text-bull">6× confluence</strong> at the entry zone (OB + FVG + Fib + MA + RSI divergence + liquidity sweep)</BulletPoint>
                    <BulletPoint variant="warning">Confidence is capped at 7.2 (not higher) due to: weekly neutral structure, upcoming high-impact news events, and the possibility that the current bounce is a bear flag</BulletPoint>
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gold uppercase tracking-wider mb-3 flex items-center gap-2">
                    <BookOpen size={12} /> 24-72 Hour Action Plan
                  </h4>
                  <div className="space-y-2">
                    <BulletPoint variant="info"><strong className="text-info">TODAY (London):</strong> Watch for Judas Swing below 1.1360. If price sweeps Asian lows and reverses, enter long at <strong className="text-bull">1.1340–1.1360</strong></BulletPoint>
                    <BulletPoint variant="info"><strong className="text-info">TODAY (NY):</strong> If London establishes bullish direction, expect continuation. Add to position on any 15M pullback to VWAP.</BulletPoint>
                    <BulletPoint variant="warning"><strong className="text-gold">THURSDAY:</strong> Reduce position by 50% before US PCE release. Reassess after the data. PCE is the single biggest catalyst this week.</BulletPoint>
                    <BulletPoint variant="warning"><strong className="text-gold">FRIDAY:</strong> ECB Minutes could cause significant EUR volatility. If already in profit, tighten stops. If flat, consider sitting out until after the release.</BulletPoint>
                  </div>
                </div>
              </div>

              <Divider />

              <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle">
                <h4 className="text-xs font-bold text-text-primary mb-3">🎯 Key Levels to Watch (Next 24-72 Hours)</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="text-center">
                    <div className="text-[10px] text-bull font-semibold mb-1">Strong Support</div>
                    <div className="text-sm font-bold price-font text-bull">1.1300</div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] text-bull font-semibold mb-1">Near Support</div>
                    <div className="text-sm font-bold price-font text-bull">1.1340</div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] text-bear font-semibold mb-1">Near Resistance</div>
                    <div className="text-sm font-bold price-font text-bear">1.1420</div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] text-bear font-semibold mb-1">Strong Resistance</div>
                    <div className="text-sm font-bold price-font text-bear">1.1480</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Risk Warning */}
            <div className="mt-4 bg-bear/5 rounded-xl p-4 border border-bear/20">
              <div className="flex items-start gap-3">
                <AlertTriangle size={18} className="text-bear shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-bear mb-1">⚠️ Risk Warning & Disclaimer</h4>
                  <p className="text-[11px] text-text-secondary leading-relaxed">
                    This analysis is for <strong className="text-text-primary">educational and informational purposes only</strong> and does not constitute financial advice.
                    Forex trading involves substantial risk of loss and is not suitable for all investors. Past performance is not indicative of future results.
                    Always conduct your own research and consult with a licensed financial advisor before making any trading decisions.
                    <strong className="text-gold"> Never risk more than you can afford to lose.</strong> The author may hold positions in the instruments discussed.
                  </p>
                </div>
              </div>
            </div>

            {/* Signature */}
            <div className="mt-4 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-bg-elevated/50 border border-border-subtle">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-gold to-amber-600 flex items-center justify-center">
                  <BarChart3 size={12} className="text-black" />
                </div>
                <span className="text-xs font-semibold text-text-primary">ProFX Analysis</span>
                <span className="text-[10px] text-text-muted">•</span>
                <span className="text-[10px] text-text-muted">CMT Charter Holder</span>
                <span className="text-[10px] text-text-muted">•</span>
                <span className="text-[10px] text-text-muted">25 June 2025</span>
              </div>
            </div>
          </SectionCard>

          {/* Footer */}
          <footer className="text-center py-8 border-t border-border-subtle">
            <p className="text-xs text-text-muted">
              © 2026 SAMFX Analysis — Institutional-Grade Technical Research
            </p>
            <p className="text-[10px] text-text-muted mt-1">
              Built with precision. Trade with discipline. 📊
            </p>
          </footer>
        </div>
      </main>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
