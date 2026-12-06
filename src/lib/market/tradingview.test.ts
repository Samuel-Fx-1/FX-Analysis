import { describe, expect, it } from 'vitest';
import { requireInstrument } from './instruments';
import {
  advancedChartConfig,
  economicCalendarConfig,
  forexTableConfig,
  forexTableCurrencies,
  miniChartConfig,
  technicalAnalysisConfig,
  tickerTapeConfig,
  tradingViewCountries,
  tradingViewInterval,
  tradingViewSymbol,
} from './tradingview';

describe('tradingViewSymbol', () => {
  it('uses the FX exchange for currency pairs', () => {
    expect(tradingViewSymbol(requireInstrument('EUR/USD'))).toBe('FX:EURUSD');
    expect(tradingViewSymbol(requireInstrument('USD/JPY'))).toBe('FX:USDJPY');
    expect(tradingViewSymbol(requireInstrument('GBP/CHF'))).toBe('FX:GBPCHF');
  });

  it('uses the spot gold symbol for XAU/USD', () => {
    expect(tradingViewSymbol(requireInstrument('XAU/USD'))).toBe('OANDA:XAUUSD');
  });

  it('maps indices to the free TradingView index symbols', () => {
    expect(tradingViewSymbol(requireInstrument('SPX500'))).toBe('TVC:SPX');
    expect(tradingViewSymbol(requireInstrument('NAS100'))).toBe('TVC:NDX');
    expect(tradingViewSymbol(requireInstrument('US30'))).toBe('TVC:DJI');
    expect(tradingViewSymbol(requireInstrument('GER40'))).toBe('TVC:DAX');
  });
});

describe('tradingViewInterval', () => {
  it('maps app timeframes to widget intervals', () => {
    expect(tradingViewInterval('15m')).toBe('15');
    expect(tradingViewInterval('1h')).toBe('60');
    expect(tradingViewInterval('4h')).toBe('240');
    expect(tradingViewInterval('1d')).toBe('1D');
    expect(tradingViewInterval('1w')).toBe('1W');
  });
});

describe('tradingViewCountries', () => {
  it('filters the calendar to both currencies of a pair', () => {
    expect(tradingViewCountries(requireInstrument('EUR/USD')).sort()).toEqual(['eu', 'us']);
    expect(tradingViewCountries(requireInstrument('GBP/JPY')).sort()).toEqual(['gb', 'jp']);
  });

  it('uses the quote currency for gold and the index country for indices', () => {
    expect(tradingViewCountries(requireInstrument('XAU/USD'))).toEqual(['us']);
    expect(tradingViewCountries(requireInstrument('SPX500'))).toEqual(['us']);
    expect(tradingViewCountries(requireInstrument('GER40'))).toEqual(['de', 'eu']);
  });
});

describe('forexTableCurrencies', () => {
  it('always includes the selected pair in a seven-currency set', () => {
    const currencies = forexTableCurrencies(requireInstrument('EUR/GBP'));
    expect(currencies).toHaveLength(7);
    expect(currencies).toContain('EUR');
    expect(currencies).toContain('GBP');
  });

  it('uses the seven majors for indices', () => {
    expect(forexTableCurrencies(requireInstrument('SPX500'))).toEqual([
      'EUR',
      'USD',
      'JPY',
      'GBP',
      'CHF',
      'AUD',
      'CAD',
    ]);
  });
});

describe('widget configs', () => {
  it('builds a dark advanced chart config with the selected symbol', () => {
    const config = advancedChartConfig('FX:EURUSD', '240');
    expect(config.symbol).toBe('FX:EURUSD');
    expect(config.interval).toBe('240');
    expect(config.theme).toBe('dark');
    expect(config.chartType).toBe('candles');
    expect(config.allowSymbolChange).toBe(false);
  });

  it('passes the symbol to the mini chart and technical analysis widgets', () => {
    expect(miniChartConfig('FX:GBPUSD').symbol).toBe('FX:GBPUSD');
    expect(technicalAnalysisConfig('TVC:SPX').symbol).toBe('TVC:SPX');
    expect(technicalAnalysisConfig('TVC:SPX').theme).toBe('dark');
  });

  it('passes every watchlist symbol to the ticker tape', () => {
    const symbols = ['FX:EURUSD', 'FX:GBPUSD', 'OANDA:XAUUSD'];
    expect(tickerTapeConfig(symbols).symbols).toEqual(symbols);
    expect(tickerTapeConfig(symbols).theme).toBe('dark');
  });

  it('filters the calendar and forex table for the selected pair', () => {
    const instrument = requireInstrument('EUR/USD');
    expect(economicCalendarConfig(instrument).countries).toEqual(['eu', 'us']);
    expect(forexTableConfig(instrument).currencies).toContain('EUR');
    expect(forexTableConfig(instrument).displayedValue).toBe('dailyChange');
    expect(forexTableConfig(instrument).heatmap).toBe(true);
  });
});
