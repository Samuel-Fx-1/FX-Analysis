// Generate realistic candlestick data
function generateCandles(count: number, startPrice: number, trend: 'up' | 'down' | 'range', volatility: number = 0.002) {
  const candles = [];
  let price = startPrice;
  for (let i = 0; i < count; i++) {
    const trendBias = trend === 'up' ? 0.0003 : trend === 'down' ? -0.0003 : 0;
    const change = (Math.random() - 0.48 + trendBias) * volatility * price;
    const open = price;
    const close = price + change;
    const high = Math.max(open, close) + Math.random() * volatility * price * 0.5;
    const low = Math.min(open, close) - Math.random() * volatility * price * 0.5;
    candles.push({ open, close, high, low });
    price = close;
  }
  return candles;
}

export function CandlestickChart({ width = 700, height = 280, trend = 'range' as 'up' | 'down' | 'range', startPrice = 1.138, showZones = false, zones = [] as { y1: number; y2: number; color: string; label: string }[] }) {
  const candles = generateCandles(60, startPrice, trend);
  const allPrices = candles.flatMap(c => [c.high, c.low]);
  const minPrice = Math.min(...allPrices);
  const maxPrice = Math.max(...allPrices);
  const priceRange = maxPrice - minPrice || 0.005;
  const padding = priceRange * 0.1;

  const chartLeft = 10;
  const chartRight = width - 65;
  const chartTop = 15;
  const chartBottom = height - 25;
  const chartWidth = chartRight - chartLeft;
  const chartHeight = chartBottom - chartTop;

  const candleWidth = chartWidth / candles.length;
  const bodyWidth = candleWidth * 0.65;

  const scaleY = (price: number) => chartBottom - ((price - (minPrice - padding)) / (priceRange + 2 * padding)) * chartHeight;

  // MA lines
  const ma21 = candles.map((_, i) => {
    if (i < 20) return null;
    const slice = candles.slice(i - 20, i + 1);
    return slice.reduce((s, c) => s + c.close, 0) / 21;
  });
  const ma50 = candles.map((_, i) => {
    if (i < 49) return null;
    const slice = candles.slice(i - 49, i + 1);
    return slice.reduce((s, c) => s + c.close, 0) / 50;
  });

  const maPath = (data: (number | null)[]) => {
    let path = '';
    data.forEach((val, i) => {
      if (val === null) return;
      const x = chartLeft + i * candleWidth + candleWidth / 2;
      const y = scaleY(val);
      path += path === '' ? `M${x},${y}` : ` L${x},${y}`;
    });
    return path;
  };

  // Price labels
  const priceSteps = 5;
  const priceLabels = Array.from({ length: priceSteps + 1 }, (_, i) => {
    const price = minPrice - padding + (priceRange + 2 * padding) * (i / priceSteps);
    return { price: price.toFixed(4), y: scaleY(price) };
  });

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" style={{ maxHeight: height }}>
      <defs>
        <linearGradient id="gridFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e293b" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#1e293b" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {priceLabels.map((pl, i) => (
        <g key={i}>
          <line x1={chartLeft} y1={pl.y} x2={chartRight} y2={pl.y} stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3,3" />
          <text x={chartRight + 5} y={pl.y + 3} fill="#64748b" fontSize="9" fontFamily="JetBrains Mono, monospace">{pl.price}</text>
        </g>
      ))}

      {/* Zones */}
      {showZones && zones.map((zone, i) => {
        const y1 = scaleY(zone.y1);
        const y2 = scaleY(zone.y2);
        return (
          <g key={i}>
            <rect x={chartLeft} y={Math.min(y1, y2)} width={chartWidth} height={Math.abs(y2 - y1)} fill={zone.color} opacity="0.12" rx="2" />
            <line x1={chartLeft} y1={y1} x2={chartRight} y2={y1} stroke={zone.color} strokeWidth="1" strokeDasharray="4,2" opacity="0.5" />
            <line x1={chartLeft} y1={y2} x2={chartRight} y2={y2} stroke={zone.color} strokeWidth="1" strokeDasharray="4,2" opacity="0.5" />
            <text x={chartLeft + 4} y={Math.min(y1, y2) - 3} fill={zone.color} fontSize="8" fontWeight="600" opacity="0.8">{zone.label}</text>
          </g>
        );
      })}

      {/* MA lines */}
      <path d={maPath(ma21)} fill="none" stroke="#3b82f6" strokeWidth="1.2" opacity="0.6" />
      <path d={maPath(ma50)} fill="none" stroke="#f59e0b" strokeWidth="1.2" opacity="0.6" />

      {/* Candles */}
      {candles.map((c, i) => {
        const x = chartLeft + i * candleWidth + candleWidth / 2;
        const isBull = c.close >= c.open;
        const color = isBull ? '#10b981' : '#ef4444';
        const bodyTop = scaleY(Math.max(c.open, c.close));
        const bodyBot = scaleY(Math.min(c.open, c.close));
        const bodyH = Math.max(bodyBot - bodyTop, 1);
        return (
          <g key={i}>
            <line x1={x} y1={scaleY(c.high)} x2={x} y2={scaleY(c.low)} stroke={color} strokeWidth="1" />
            <rect x={x - bodyWidth / 2} y={bodyTop} width={bodyWidth} height={bodyH} fill={isBull ? color : color} rx="0.5" opacity={isBull ? 0.9 : 0.9} />
          </g>
        );
      })}

      {/* Current price line */}
      {candles.length > 0 && (
        <g>
          <line x1={chartLeft} y1={scaleY(candles[candles.length - 1].close)} x2={chartRight} y2={scaleY(candles[candles.length - 1].close)} stroke="#f59e0b" strokeWidth="1" strokeDasharray="2,2" opacity="0.7" />
          <rect x={chartRight + 1} y={scaleY(candles[candles.length - 1].close) - 8} width="58" height="16" rx="3" fill="#f59e0b" />
          <text x={chartRight + 30} y={scaleY(candles[candles.length - 1].close) + 3} fill="#000" fontSize="9" fontFamily="JetBrains Mono, monospace" fontWeight="700" textAnchor="middle">
            {candles[candles.length - 1].close.toFixed(4)}
          </text>
        </g>
      )}

      {/* MA Legend */}
      <g>
        <circle cx={chartLeft + 8} cy={chartTop + 5} r="3" fill="#3b82f6" opacity="0.8" />
        <text x={chartLeft + 15} y={chartTop + 8} fill="#3b82f6" fontSize="8" opacity="0.8">EMA 21</text>
        <circle cx={chartLeft + 60} cy={chartTop + 5} r="3" fill="#f59e0b" opacity="0.8" />
        <text x={chartLeft + 67} y={chartTop + 8} fill="#f59e0b" fontSize="8" opacity="0.8">EMA 50</text>
      </g>
    </svg>
  );
}

export function RSIGauge({ value = 42 }: { value?: number }) {
  const angle = (value / 100) * 180 - 90;
  const color = value < 30 ? '#10b981' : value > 70 ? '#ef4444' : '#f59e0b';
  const label = value < 30 ? 'OVERSOLD' : value > 70 ? 'OVERBOUGHT' : 'NEUTRAL';

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 120 75" className="w-28 h-auto">
        {/* Background arc */}
        <path d="M 15 65 A 45 45 0 0 1 105 65" fill="none" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
        {/* Colored segments */}
        <path d="M 15 65 A 45 45 0 0 1 33 30" fill="none" stroke="#10b981" strokeWidth="8" strokeLinecap="round" opacity="0.3" />
        <path d="M 33 30 A 45 45 0 0 1 87 30" fill="none" stroke="#f59e0b" strokeWidth="8" strokeLinecap="round" opacity="0.3" />
        <path d="M 87 30 A 45 45 0 0 1 105 65" fill="none" stroke="#ef4444" strokeWidth="8" strokeLinecap="round" opacity="0.3" />
        {/* Needle */}
        <line
          x1="60" y1="65"
          x2={60 + 35 * Math.cos((angle * Math.PI) / 180)}
          y2={65 + 35 * Math.sin((angle * Math.PI) / 180)}
          stroke={color} strokeWidth="2.5" strokeLinecap="round"
        />
        <circle cx="60" cy="65" r="4" fill={color} />
        {/* Value */}
        <text x="60" y="58" textAnchor="middle" fill={color} fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{value}</text>
      </svg>
      <span className="text-[10px] font-bold mt-0.5" style={{ color }}>{label}</span>
    </div>
  );
}

export function MACDChart({ width = 340, height = 120 }: { width?: number; height?: number }) {
  const points = 40;
  const macdLine: number[] = [];
  const signalLine: number[] = [];
  let macd = 0;
  let signal = 0;
  for (let i = 0; i < points; i++) {
    macd += (Math.random() - 0.52) * 0.0008;
    signal += (macd - signal) * 0.15;
    macdLine.push(macd);
    signalLine.push(signal);
  }

  const allVals = [...macdLine, ...signalLine];
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const range = maxVal - minVal || 0.001;

  const cL = 5, cR = width - 5, cT = 10, cB = height - 10;
  const cW = cR - cL, cH = cB - cT;
  const barW = cW / points;

  const sY = (v: number) => cB - ((v - minVal) / range) * cH;
  const zeroY = sY(0);

  const histogram = macdLine.map((m, i) => m - signalLine[i]);

  const linePath = (data: number[]) => {
    return data.map((v, i) => {
      const x = cL + i * barW + barW / 2;
      const y = sY(v);
      return `${i === 0 ? 'M' : 'L'}${x},${y}`;
    }).join(' ');
  };

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      <line x1={cL} y1={zeroY} x2={cR} y2={zeroY} stroke="#334155" strokeWidth="0.5" strokeDasharray="3,3" />
      {histogram.map((h, i) => {
        const x = cL + i * barW + barW * 0.15;
        const w = barW * 0.7;
        const y = h >= 0 ? sY(h) : zeroY;
        const hh = Math.abs(sY(h) - zeroY);
        return <rect key={i} x={x} y={y} width={w} height={hh} fill={h >= 0 ? '#10b981' : '#ef4444'} opacity="0.5" rx="1" />;
      })}
      <path d={linePath(macdLine)} fill="none" stroke="#3b82f6" strokeWidth="1.5" />
      <path d={linePath(signalLine)} fill="none" stroke="#f97316" strokeWidth="1.5" />
      <g>
        <circle cx={cL + 5} cy={cT + 2} r="2.5" fill="#3b82f6" />
        <text x={cL + 12} y={cT + 5} fill="#3b82f6" fontSize="7">MACD</text>
        <circle cx={cL + 45} cy={cT + 2} r="2.5" fill="#f97316" />
        <text x={cL + 52} y={cT + 5} fill="#f97316" fontSize="7">Signal</text>
      </g>
    </svg>
  );
}

export function FibonacciLevels({ width = 200, height = 200 }: { width?: number; height?: number }) {
  const levels = [
    { level: 0, label: '0.0', color: '#10b981' },
    { level: 0.236, label: '0.236', color: '#10b981' },
    { level: 0.382, label: '0.382', color: '#06b6d4' },
    { level: 0.5, label: '0.5', color: '#f59e0b' },
    { level: 0.618, label: '0.618', color: '#f59e0b' },
    { level: 0.786, label: '0.786', color: '#ef4444' },
    { level: 1.0, label: '1.0', color: '#ef4444' },
  ];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      {levels.map((l, i) => {
        const y = 15 + l.level * (height - 30);
        return (
          <g key={i}>
            <rect x={10} y={i === 0 ? y : 15 + levels[i - 1].level * (height - 30)} width={width - 60} height={y - (i === 0 ? y : 15 + levels[i - 1].level * (height - 30))} fill={l.color} opacity="0.06" />
            <line x1={10} y1={y} x2={width - 60} y2={y} stroke={l.color} strokeWidth="1" opacity="0.5" strokeDasharray={l.level === 0 || l.level === 1 ? '0' : '4,3'} />
            <text x={width - 55} y={y + 4} fill={l.color} fontSize="9" fontFamily="JetBrains Mono, monospace" fontWeight="600">{l.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function LiquidityMap({ width = 400, height = 200 }: { width?: number; height?: number }) {
  const buyLiquidity = [
    { price: 1.1250, size: 85 },
    { price: 1.1280, size: 60 },
    { price: 1.1300, size: 95 },
    { price: 1.1320, size: 40 },
    { price: 1.1340, size: 70 },
  ];
  const sellLiquidity = [
    { price: 1.1400, size: 75 },
    { price: 1.1420, size: 90 },
    { price: 1.1440, size: 55 },
    { price: 1.1460, size: 80 },
    { price: 1.1480, size: 65 },
  ];

  const allPrices = [...buyLiquidity, ...sellLiquidity].map(l => l.price);
  const minP = Math.min(...allPrices) - 0.002;
  const maxP = Math.max(...allPrices) + 0.002;
  const range = maxP - minP;

  const sY = (p: number) => 15 + ((maxP - p) / range) * (height - 30);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
      {/* Current price zone */}
      <rect x={10} y={sY(1.1390) - 5} width={width - 80} height={10} fill="#f59e0b" opacity="0.1" rx="2" />
      <line x1={10} y1={sY(1.1380)} x2={width - 80} y2={sY(1.1380)} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3,2" />
      <text x={width - 70} y={sY(1.1380) + 3} fill="#f59e0b" fontSize="8" fontWeight="600">1.1380</text>

      {/* Buy side liquidity */}
      {buyLiquidity.map((l, i) => (
        <g key={`buy-${i}`}>
          <rect x={10} y={sY(l.price) - 3} width={l.size * 2.5} height={6} fill="#10b981" opacity="0.4" rx="2" />
          <line x1={10} y1={sY(l.price)} x2={10 + l.size * 2.5} y2={sY(l.price)} stroke="#10b981" strokeWidth="1.5" />
          <text x={width - 70} y={sY(l.price) + 3} fill="#10b981" fontSize="7" fontFamily="JetBrains Mono, monospace">{l.price.toFixed(4)}</text>
        </g>
      ))}

      {/* Sell side liquidity */}
      {sellLiquidity.map((l, i) => (
        <g key={`sell-${i}`}>
          <rect x={10} y={sY(l.price) - 3} width={l.size * 2.5} height={6} fill="#ef4444" opacity="0.4" rx="2" />
          <line x1={10} y1={sY(l.price)} x2={10 + l.size * 2.5} y2={sY(l.price)} stroke="#ef4444" strokeWidth="1.5" />
          <text x={width - 70} y={sY(l.price) + 3} fill="#ef4444" fontSize="7" fontFamily="JetBrains Mono, monospace">{l.price.toFixed(4)}</text>
        </g>
      ))}

      {/* Labels */}
      <text x={15} y={height - 5} fill="#10b981" fontSize="8" fontWeight="600">BUY-SIDE LIQUIDITY ↑</text>
      <text x={15} y={12} fill="#ef4444" fontSize="8" fontWeight="600">SELL-SIDE LIQUIDITY ↓</text>
    </svg>
  );
}

export function ProbabilityBar({ scenarios }: { scenarios: { label: string; probability: number; color: string }[] }) {
  return (
    <div className="space-y-3">
      {scenarios.map((s, i) => (
        <div key={i} className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-text-secondary font-medium">{s.label}</span>
            <span className="font-bold price-font" style={{ color: s.color }}>{s.probability}%</span>
          </div>
          <div className="h-3 bg-bg-elevated rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${s.probability}%`, backgroundColor: s.color }} />
          </div>
        </div>
      ))}
    </div>
  );
}
