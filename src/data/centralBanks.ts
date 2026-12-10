export interface CentralBankRate {
  bank: string;
  currency: string;
  rate: string;
  decision: string;
  url: string;
}

/**
 * A hand-checked reference snapshot. Policy rates change; the page always tells
 * the reader to confirm at the central bank rather than treating this as live.
 */
export const CENTRAL_BANK_RATES_AS_OF = '25 June 2025';

export const CENTRAL_BANK_RATES: CentralBankRate[] = [
  { bank: 'Federal Reserve', currency: 'USD', rate: '4.25 – 4.50%', decision: '18 Jun 2025', url: 'https://www.federalreserve.gov/monetarypolicy/openmarket.htm' },
  { bank: 'European Central Bank', currency: 'EUR', rate: '2.00% deposit', decision: '05 Jun 2025', url: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html' },
  { bank: 'Bank of England', currency: 'GBP', rate: '4.25%', decision: '08 May 2025', url: 'https://www.bankofengland.co.uk/monetary-policy/current-bank-rate' },
  { bank: 'Bank of Japan', currency: 'JPY', rate: '0.50%', decision: '24 Jan 2025', url: 'https://www.boj.or.jp/en/mopo/mpmdeci/mpr_2025/index.htm' },
  { bank: 'Swiss National Bank', currency: 'CHF', rate: '0.00%', decision: '19 Jun 2025', url: 'https://www.snb.ch/en/the-snb/mandates-goals/monetary-policy/policy-rate' },
  { bank: 'Reserve Bank of Australia', currency: 'AUD', rate: '3.85%', decision: '20 May 2025', url: 'https://www.rba.gov.au/statistics/cash-rate/' },
  { bank: 'Bank of Canada', currency: 'CAD', rate: '2.75%', decision: '04 Jun 2025', url: 'https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/' },
  { bank: 'Reserve Bank of New Zealand', currency: 'NZD', rate: '3.25%', decision: '28 May 2025', url: 'https://www.rbnz.govt.nz/monetary-policy/official-cash-rate-decisions' },
];
