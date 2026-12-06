interface RSIGaugeProps {
  value?: number;
}

/** Half-circle RSI gauge; the needle and band colour follow the value. */
export function RSIGauge({ value = 42 }: RSIGaugeProps) {
  const angle = (value / 100) * 180 - 90;
  const color = value < 30 ? '#10b981' : value > 70 ? '#ef4444' : '#f59e0b';
  const label = value < 30 ? 'OVERSOLD' : value > 70 ? 'OVERBOUGHT' : 'NEUTRAL';

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 120 75" className="w-28 h-auto" role="img" aria-label={`RSI ${value}, ${label}`}>
        <path d="M 15 65 A 45 45 0 0 1 105 65" fill="none" stroke="#1e293b" strokeWidth="8" strokeLinecap="round" />
        <path d="M 15 65 A 45 45 0 0 1 33 30" fill="none" stroke="#10b981" strokeWidth="8" strokeLinecap="round" opacity="0.3" />
        <path d="M 33 30 A 45 45 0 0 1 87 30" fill="none" stroke="#f59e0b" strokeWidth="8" strokeLinecap="round" opacity="0.3" />
        <path d="M 87 30 A 45 45 0 0 1 105 65" fill="none" stroke="#ef4444" strokeWidth="8" strokeLinecap="round" opacity="0.3" />
        <line
          x1="60"
          y1="65"
          x2={60 + 35 * Math.cos((angle * Math.PI) / 180)}
          y2={65 + 35 * Math.sin((angle * Math.PI) / 180)}
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="60" cy="65" r="4" fill={color} />
        <text x="60" y="58" textAnchor="middle" fill={color} fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          {value}
        </text>
      </svg>
      <span className="text-[10px] font-bold mt-0.5" style={{ color }}>
        {label}
      </span>
    </div>
  );
}

interface MACDChartProps {
  macd: (number | null)[];
  signal: (number | null)[];
  width?: number;
  height?: number;
}

/** MACD line, signal line and histogram drawn from the computed series. */
export function MACDChart({ macd, signal, width = 340, height = 100 }: MACDChartProps) {
  const points = Math.min(macd.length, signal.length);

  if (points < 2) {
    return <p className="text-[10px] text-text-muted">Not enough candles for a MACD chart.</p>;
  }

  const macdValues = macd.slice(-points).map((value) => value ?? 0);
  const signalValues = signal.slice(-points).map((value) => value ?? 0);
  const histogram = macdValues.map((value, index) => value - signalValues[index]);

  const all = [...macdValues, ...signalValues, ...histogram];
  const minValue = Math.min(...all);
  const maxValue = Math.max(...all);
  const range = maxValue - minValue || 0.0001;

  const left = 5;
  const right = width - 5;
  const top = 10;
  const bottom = height - 10;
  const chartWidth = right - left;
  const chartHeight = bottom - top;
  const barWidth = chartWidth / points;

  const scaleY = (value: number) => bottom - ((value - minValue) / range) * chartHeight;
  const zeroY = scaleY(0);

  const linePath = (values: number[]) =>
    values
      .map((value, index) => {
        const x = left + index * barWidth + barWidth / 2;
        const y = scaleY(value);
        return `${index === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="MACD indicator chart">
      <line x1={left} y1={zeroY} x2={right} y2={zeroY} stroke="#334155" strokeWidth="0.5" strokeDasharray="3,3" />
      {histogram.map((value, index) => {
        const x = left + index * barWidth + barWidth * 0.15;
        const y = value >= 0 ? scaleY(value) : zeroY;
        const barHeight = Math.abs(scaleY(value) - zeroY);
        return (
          <rect
            key={index}
            x={x}
            y={y}
            width={barWidth * 0.7}
            height={barHeight}
            fill={value >= 0 ? '#10b981' : '#ef4444'}
            opacity="0.5"
            rx="1"
          />
        );
      })}
      <path d={linePath(macdValues)} fill="none" stroke="#3b82f6" strokeWidth="1.5" />
      <path d={linePath(signalValues)} fill="none" stroke="#f97316" strokeWidth="1.5" />
      <g>
        <circle cx={left + 5} cy={top + 2} r="2.5" fill="#3b82f6" />
        <text x={left + 12} y={top + 5} fill="#3b82f6" fontSize="7">
          MACD
        </text>
        <circle cx={left + 45} cy={top + 2} r="2.5" fill="#f97316" />
        <text x={left + 52} y={top + 5} fill="#f97316" fontSize="7">
          Signal
        </text>
      </g>
    </svg>
  );
}
