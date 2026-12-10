export type BookCategory =
  | 'Beginner'
  | 'Candlesticks'
  | 'Chart patterns'
  | 'Indicators'
  | 'Trading systems'
  | 'Planning & psychology';

export interface BookEntry {
  slug: string;
  title: string;
  description: string;
  category: BookCategory;
}

export const BOOK_CATEGORIES: BookCategory[] = [
  'Beginner',
  'Candlesticks',
  'Chart patterns',
  'Indicators',
  'Trading systems',
  'Planning & psychology',
];

export const BOOKS: BookEntry[] = [
  { slug: 'beginners-guide', title: "Beginner's guide to trading", description: 'Jeff & Nath. Introductory guide to trading concepts and market basics.', category: 'Beginner' },
  { slug: 'technical-indicators', title: 'Technical analysis: technical indicators', description: 'Chapter 2.3. Trending, oscillating and volatility indicators explained.', category: 'Indicators' },
  { slug: 'candlesticks', title: 'Candlestick patterns', description: 'Single, two- and three-candle formations and how to read them.', category: 'Candlesticks' },
  { slug: 'candle-stick', title: 'Candle stick (study notes)', description: 'Additional candlestick study notes.', category: 'Candlesticks' },
  { slug: 'chart-patterns', title: 'Chart patterns', description: 'Free chart patterns book: common formations and how to read them.', category: 'Chart patterns' },
  { slug: 'firepips-remote-trading-system', title: 'FirePips remote trading system', description: 'FirePips remote trading system study notes.', category: 'Trading systems' },
  { slug: 'forex-in-urdu', title: 'Forex in Urdu', description: 'Forex study material in Urdu.', category: 'Beginner' },
  { slug: 'hfa-course-outline', title: 'HFA course outline', description: 'Course outline for the HFA trading program.', category: 'Beginner' },
  { slug: 'identifying-chart-patterns', title: 'Identifying chart patterns', description: 'Guide to recognising common chart patterns.', category: 'Chart patterns' },
  { slug: 'jesse-livermore', title: 'Reminiscences of a stock operator', description: 'Jesse Livermore. Classic trading narrative.', category: 'Planning & psychology' },
  { slug: 'trading-planner', title: 'Trading planner', description: 'Trading planner study notes.', category: 'Planning & psychology' },
  { slug: 'trend-ltf-htm', title: 'Trend LTF HTM', description: 'Trend and lower-timeframe study notes.', category: 'Indicators' },
  { slug: 'trendline-breakout-trading', title: 'Trendline breakout trading', description: 'Trendline breakout trading study notes.', category: 'Chart patterns' },
  { slug: 'trendline-trading-strategy-secret-revealed', title: 'Trendline trading strategy secret revealed', description: 'Trendline trading strategy study notes.', category: 'Trading systems' },
];
EOF