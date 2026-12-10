export interface BookEntry {
  slug: string;
  title: string;
  description: string;
}

export const BOOKS: BookEntry[] = [
  { slug: 'beginners-guide', title: "Beginner's guide to trading", description: 'Jeff & Nath. Introductory guide to trading concepts and market basics.' },
  { slug: 'technical-indicators', title: 'Technical analysis: technical indicators', description: 'Chapter 2.3. Trending, oscillating and volatility indicators explained.' },
  { slug: 'candlesticks', title: 'Candlestick patterns', description: 'Single, two- and three-candle formations and how to read them.' },
  { slug: 'candle-stick', title: 'Candle stick (study notes)', description: 'Additional candlestick study notes.' },
  { slug: 'chart-patterns', title: 'Chart patterns', description: 'Free chart patterns book: common formations and how to read them.' },
  { slug: 'firepips-remote-trading-system', title: 'FirePips remote trading system', description: 'FirePips remote trading system study notes.' },
  { slug: 'forex-in-urdu', title: 'Forex in Urdu', description: 'Forex study material in Urdu.' },
  { slug: 'hfa-course-outline', title: 'HFA course outline', description: 'Course outline for the HFA trading program.' },
  { slug: 'identifying-chart-patterns', title: 'Identifying chart patterns', description: 'Guide to recognising common chart patterns.' },
  { slug: 'jesse-livermore', title: 'Reminiscences of a stock operator', description: 'Jesse Livermore. Classic trading narrative.' },
  { slug: 'trading-planner', title: 'Trading planner', description: 'Trading planner study notes.' },
  { slug: 'trend-ltf-htm', title: 'Trend LTF HTM', description: 'Trend and lower-timeframe study notes.' },
  { slug: 'trendline-breakout-trading', title: 'Trendline breakout trading', description: 'Trendline breakout trading study notes.' },
  { slug: 'trendline-trading-strategy-secret-revealed', title: 'Trendline trading strategy secret revealed', description: 'Trendline trading strategy study notes.' },
];