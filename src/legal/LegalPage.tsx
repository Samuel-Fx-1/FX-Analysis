import { useEffect } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export type LegalKind = 'privacy' | 'terms' | 'disclaimer';

interface LegalSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

interface LegalPageContent {
  title: string;
  description: string;
  intro: string;
  sections: LegalSection[];
}

const CONTACT =
  'Questions about this page can be raised at https://github.com/Samuel-Fx-1/FX-Analysis/issues.';

const PAGES: Record<LegalKind, LegalPageContent> = {
  privacy: {
    title: 'Privacy',
    description: 'What ProFX Analysis stores in your browser and what reaches the server.',
    intro:
      'ProFX Analysis is a research dashboard, not an account-based service. There is no sign-up, no advertising and no analytics script. This page explains the small amount of data the app does handle.',
    sections: [
      {
        heading: 'Stored in your browser',
        paragraphs: [
          'Your watchlist, journal entries, price alerts and interface preferences are saved in localStorage on your device. They are not uploaded to a server and are not visible to the operator. Clearing site data removes them permanently.',
        ],
      },
      {
        heading: 'Sent to the server',
        paragraphs: [
          'When the page loads or you switch instrument or timeframe, the browser requests /api/quotes, /api/candles or /api/cot with the symbol and timeframe you selected. Those requests reach the hosting platform, which also sees your IP address and standard request metadata.',
          'The IP address is used in memory to enforce a per-client rate limit. It is not written to a database, sold or used for advertising. Market responses are cached in server memory for between 55 seconds and 6 hours depending on the route; the cache contains market data, not personal data.',
        ],
      },
      {
        heading: 'Third parties',
        paragraphs: [
          'Quotes and candles come from Twelve Data. The API key stays on the server; your browser never receives it. Commitments of Traders data comes from the U.S. Commodity Futures Trading Commission public reporting service and its weekly files.',
          'Chart widgets, the ticker and the technical-rating panel are embeds served directly by TradingView. When those widgets load, TradingView can see your IP address and may set its own cookies under its privacy policy. They are loaded only for the visualisations that use them.',
        ],
      },
      {
        heading: 'Cookies and tracking',
        paragraphs: [
          'The app itself sets no cookies and includes no analytics, fingerprinting or advertising pixels. Embedded third-party widgets may set their own cookies; blocking third-party scripts in your browser prevents them.',
        ],
      },
      {
        heading: 'Your controls',
        paragraphs: [
          'You can clear the locally stored watchlist and journal at any time through your browser site-data controls. Because the server keeps no account records, there is no profile to request or delete.',
          CONTACT,
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of use',
    description: 'The conditions that apply when you use ProFX Analysis.',
    intro:
      'By using ProFX Analysis you agree to these terms. If you do not agree, stop using the site.',
    sections: [
      {
        heading: 'Educational purpose',
        paragraphs: [
          'The site is a technical-research and education tool. It does not provide investment advice, portfolio management, brokerage services or personalised recommendations, and no output should be treated as an offer or solicitation to trade.',
        ],
      },
      {
        heading: 'Your responsibility',
        paragraphs: [
          'You are solely responsible for any trading decision and for verifying every price, level and calculation against your broker before acting. Trading foreign exchange, metals and indices with leverage carries a substantial risk of loss and is not suitable for everyone.',
        ],
      },
      {
        heading: 'Data and availability',
        paragraphs: [
          'Market data may be delayed, incomplete or unavailable, and sample data is explicitly labelled as such. The service is provided as-is without warranties of accuracy, fitness for a particular purpose or uninterrupted availability. Features and data sources may change or be withdrawn without notice.',
        ],
      },
      {
        heading: 'Acceptable use',
        paragraphs: [
          'Do not attempt to bypass rate limits, scrape the API, probe for credentials, disrupt the service or use it in breach of any applicable law or of a data provider\'s terms. Access may be throttled or blocked to protect the service and its provider quota.',
        ],
      },
      {
        heading: 'Intellectual property',
        paragraphs: [
          'The site\'s original code and written analysis are provided for personal use. Third-party names, data and widgets remain the property of their owners and are subject to their terms. TradingView widgets are embedded under TradingView\'s own terms.',
        ],
      },
      {
        heading: 'Liability and changes',
        paragraphs: [
          'To the extent permitted by law, the operator is not liable for losses arising from use of the site, reliance on its output or interruptions in availability. Nothing in these terms excludes liability that cannot lawfully be excluded. These terms may be updated; the date below shows the current version.',
          CONTACT,
        ],
      },
    ],
  },
  disclaimer: {
    title: 'Risk disclaimer',
    description: 'Trading risk, data limitations and how to read the model scores.',
    intro:
      'Read this before acting on anything shown in ProFX Analysis.',
    sections: [
      {
        heading: 'Not financial advice',
        paragraphs: [
          'Nothing on this site is financial, investment, tax or legal advice. The operator is not a licensed adviser and does not know your circumstances, objectives or risk tolerance. Seek independent advice from a suitably licensed professional if you need it.',
        ],
      },
      {
        heading: 'Risk of loss',
        paragraphs: [
          'Leveraged trading can lose more than the capital you commit. Most retail accounts that trade leveraged products lose money. Never risk funds you cannot afford to lose, and test any approach on a demo account before risking real capital.',
        ],
      },
      {
        heading: 'How to read the numbers',
        bullets: [
          'The rule score is a deterministic sum of seven indicator and structure rules, clamped to −100…+100. It is not a forecast and has not been validated by a backtest on this site.',
          'Scenario model scores are rule-derived weights that sum to 100. They are not probabilities, expected frequencies or expected returns. They must not be described as chances of a scenario occurring.',
          'Confidence is the absolute rule score out of 100, not a win rate.',
          'Trade levels are derived from ATR and recent swings; they can be invalidated by gaps, slippage and news before any stop can execute.',
        ],
      },
      {
        heading: 'Data limitations',
        paragraphs: [
          'Free market-data plans can be delayed and rate-limited. When no provider key is configured the site runs on clearly labelled sample data and must not be used for real decisions. Commitments of Traders reports are published weekly and may lag the market by several days.',
        ],
      },
      {
        heading: 'No performance claims',
        paragraphs: [
          'Past results, whether shown in your own journal or described elsewhere, do not predict future outcomes. The site makes no claim of profitability and does not manage money.',
          CONTACT,
        ],
      },
    ],
  },
};

const LAST_UPDATED = '6 December 2026';

export function LegalPage({ kind }: { kind: LegalKind }) {
  const page = PAGES[kind];

  useEffect(() => {
    document.title = `${page.title} · ProFX Analysis`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', page.description);
  }, [page]);

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      <header className="border-b border-border-subtle">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <a href="/" className="flex items-center gap-2 text-sm font-bold tracking-tight">
            <ShieldCheck size={16} className="text-gold" />
            ProFX Analysis
          </a>
          <a href="/" className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-gold">
            <ArrowLeft size={13} /> Back to dashboard
          </a>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">{page.title}</h1>
          <p className="text-[11px] text-text-secondary">Last updated {LAST_UPDATED}</p>
          <p className="text-sm leading-relaxed text-text-secondary">{page.intro}</p>
        </div>

        {page.sections.map((section) => (
          <section key={section.heading} className="space-y-2 border-t border-border-subtle pt-5">
            <h2 className="text-sm font-semibold text-gold">{section.heading}</h2>
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph} className="text-xs leading-relaxed text-text-secondary">
                {paragraph}
              </p>
            ))}
            {section.bullets && (
              <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-text-secondary">
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </main>

      <footer className="border-t border-border-subtle">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-[11px] text-text-secondary">
          <span>© {new Date().getFullYear()} ProFX Analysis. For education only.</span>
          <nav aria-label="Legal" className="flex flex-wrap gap-4">
            <a className="hover:text-gold" href="/privacy">Privacy</a>
            <a className="hover:text-gold" href="/terms">Terms</a>
            <a className="hover:text-gold" href="/disclaimer">Disclaimer</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
