import { useMemo } from 'react';
import { DEFAULT_QUOTE_SYMBOLS, findInstrument } from '../../lib/market/instruments';
import {
  miniChartConfig,
  tickerTapeConfig,
  tradingViewSymbol,
} from '../../lib/market/tradingview';
import type { Instrument } from '../../types/market';
import { TradingViewWidget } from '../tradingview/TradingViewWidget';

interface TickerTapeProps {
  /** App symbols, already deduplicated and starting with the selected pair. */
  symbols: string[];
}

/** Official TradingView Ticker Tape, replacing the third-party ticker strip. */
export const TickerTape = function TickerTape({ symbols }: TickerTapeProps) {
  const config = useMemo(() => {
    const known = symbols.filter((symbol) => findInstrument(symbol));
    const safeSymbols = known.length > 0 ? known : DEFAULT_QUOTE_SYMBOLS;
    return tickerTapeConfig(safeSymbols.map((symbol) => tradingViewSymbol(findInstrument(symbol)!)));
  }, [symbols]);

  return <TradingViewWidget widgetType="ticker-tape" config={config} label="Market ticker" height={36} />;
};

/** Compact official Mini Chart showing the selected pair's current price. */
export const HeaderMiniChart = function HeaderMiniChart({ instrument }: { instrument: Instrument }) {
  const config = useMemo(() => miniChartConfig(tradingViewSymbol(instrument)), [instrument]);

  return (
    <div className="hidden lg:block w-72">
      <TradingViewWidget
        widgetType="mini-chart"
        config={config}
        label={`${instrument.label} mini chart`}
        height={56}
      />
    </div>
  );
};
