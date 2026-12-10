import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

/**
 * Behavioural checks for the official TradingView Web Components.
 *
 * The widgets render inside a closed shadow root, so a DOM assertion cannot see
 * their markup. Readiness is proved by the element staying in the document at a
 * real height, the wrapper leaving `aria-busy`, and the official
 * `tradingview-widget.com/embed-widget/...` document being fetched.
 *
 * Screenshots go to the system temp folder, never into the repository.
 */
const SHOTS = join(tmpdir(), 'profx-tv-shots');

function trackEmbeds(page: Page): string[] {
  const seen: string[] = [];
  page.on('response', (response) => {
    if (response.status() === 200 && /tradingview-widget\.com\/embed-widget\//.test(response.url())) {
      seen.push(response.url());
    }
  });
  return seen;
}

async function waitForWidget(page: Page, tag: string): Promise<void> {
  const element = page.locator(tag).first();
  await expect(element).toBeAttached({ timeout: 30_000 });
  await expect
    .poll(async () => element.evaluate((node) => node.getBoundingClientRect().height), { timeout: 30_000 })
    .toBeGreaterThan(24);
  const wrapper = page.locator('.tv-widget').filter({ has: element }).first();
  await expect(wrapper).toHaveAttribute('aria-busy', 'false', { timeout: 30_000 });
  await expect(wrapper.getByText(/could not load/i)).toHaveCount(0);
}

test.describe('TradingView widgets', () => {
  test('header ticker tape and mini chart render', async ({ page }) => {
    const embeds = trackEmbeds(page);
    await page.goto('/analysis/eurusd/timeframes');

    await waitForWidget(page, 'tv-ticker-tape');
    await expect(page.locator('tv-ticker-tape')).toHaveAttribute('symbols', /FX:EURUSD/);
    await page.screenshot({ path: join(SHOTS, '01-header.png'), clip: { x: 0, y: 0, width: 1440, height: 170 } });

    if (await page.locator('tv-mini-chart').count()) {
      await waitForWidget(page, 'tv-mini-chart');
      await expect(page.locator('tv-mini-chart')).toHaveAttribute('symbol', 'FX:EURUSD');
    }

    await expect.poll(() => embeds.length, { timeout: 30_000 }).toBeGreaterThan(0);
  });

  test('multi-timeframe chart, technical rating, calendar and heat map render', async ({ page }) => {
    const embeds = trackEmbeds(page);

    await page.goto('/analysis/eurusd/timeframes');
    await waitForWidget(page, 'tv-advanced-chart');
    await expect(page.locator('tv-advanced-chart')).toHaveAttribute('symbol', 'FX:EURUSD');
    await expect(page.locator('tv-advanced-chart')).toHaveAttribute('interval', '240');
    await page.waitForTimeout(4_000);
    await page.locator('tv-advanced-chart').first().screenshot({ path: join(SHOTS, '02-advanced-chart.png') });

    await page.goto('/analysis/eurusd/technical');
    await waitForWidget(page, 'tv-technical-analysis');
    await expect(page.locator('tv-technical-analysis')).toHaveAttribute('symbol', 'FX:EURUSD');
    await page.waitForTimeout(4_000);
    await page.locator('tv-technical-analysis').first().screenshot({ path: join(SHOTS, '03-technical-analysis.png') });

    await page.goto('/analysis/eurusd/macro');
    await waitForWidget(page, 'tv-economic-calendar');
    await expect(page.locator('tv-economic-calendar')).toHaveAttribute('countries', 'eu,us');
    await page.waitForTimeout(5_000);
    await page.locator('tv-economic-calendar').first().screenshot({ path: join(SHOTS, '04-economic-calendar.png') });

    await waitForWidget(page, 'tv-forex-table');
    await expect(page.locator('tv-forex-table')).toHaveAttribute('currencies', 'EUR,USD,JPY,GBP,CHF,AUD,CAD');
    await page.waitForTimeout(5_000);
    await page.locator('tv-forex-table').first().screenshot({ path: join(SHOTS, '05-forex-table.png') });

    await expect.poll(() => embeds.length, { timeout: 30_000 }).toBeGreaterThan(1);
  });

  test('the timeframe switcher changes the chart interval without a reload', async ({ page }) => {
    await page.goto('/analysis/eurusd/timeframes');
    await waitForWidget(page, 'tv-advanced-chart');

    // Mark the element to prove it is not re-created when the interval changes.
    await page.locator('tv-advanced-chart').first().evaluate((node) => {
      (node as Element & { __touched?: boolean }).__touched = true;
    });

    const switcher = page.getByRole('group', { name: 'Chart timeframe' });
    await switcher.getByRole('button', { name: '1H' }).click();
    await expect(page.locator('tv-advanced-chart')).toHaveAttribute('interval', '60');

    await switcher.getByRole('button', { name: 'D' }).click();
    await expect(page.locator('tv-advanced-chart')).toHaveAttribute('interval', '1D');

    const survived = await page
      .locator('tv-advanced-chart')
      .first()
      .evaluate((node) => (node as Element & { __touched?: boolean }).__touched === true);
    expect(survived).toBe(true);
    expect(page.url()).toContain('/analysis/eurusd/timeframes');
  });

  test('the symbol selector updates every widget', async ({ page }) => {
    await page.goto('/analysis/eurusd/timeframes');
    await waitForWidget(page, 'tv-advanced-chart');

    const targets = [
      { symbol: 'USD/JPY', slug: 'usdjpy', chart: 'FX:USDJPY', tab: 'Timeframes' },
      { symbol: 'XAU/USD', slug: 'xauusd', chart: 'OANDA:XAUUSD', tab: 'Timeframes' },
      { symbol: 'GER40', slug: 'ger40', chart: 'TVC:DAX', tab: 'Macro' },
    ];

    for (const target of targets) {
      await page.selectOption('#header-symbol-selector', target.symbol);
      await expect(page).toHaveURL(new RegExp(`/analysis/${target.slug}`));
      await expect(page.locator('tv-mini-chart')).toHaveAttribute('symbol', target.chart, { timeout: 30_000 });
      await expect(page.locator('tv-ticker-tape')).toHaveAttribute(
        'symbols',
        new RegExp(target.chart.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      );

      await page.getByRole('link', { name: target.tab, exact: true }).first().click();
      if (target.tab === 'Timeframes') {
        await waitForWidget(page, 'tv-advanced-chart');
        await expect(page.locator('tv-advanced-chart')).toHaveAttribute('symbol', target.chart);
      } else {
        await waitForWidget(page, 'tv-economic-calendar');
      }
    }

    // GER40 filters the calendar to Germany and the euro area.
    await expect(page.locator('tv-economic-calendar')).toHaveAttribute('countries', 'de,eu');
    await page.waitForTimeout(4_000);
    await page.screenshot({ path: join(SHOTS, '06-ger40-macro.png'), fullPage: true });
  });

  test('a blocked TradingView shows the friendly fallback and retries', async ({ page }) => {
    const blocked = '**://widgets.tradingview-widget.com/**';
    await page.route(blocked, (route) => route.abort());
    await page.goto('/analysis/eurusd/timeframes');

    await expect(page.getByText('could not load').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: /Try again/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Open on TradingView/ }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Open on TradingView/ }).first()).toHaveAttribute(
      'href',
      /tradingview\.com\/chart\/\?symbol=FX%3AEURUSD/,
    );
    await page.screenshot({ path: join(SHOTS, '07-blocked-fallback.png') });

    await page.unroute(blocked);
    const chartRegion = page.getByRole('region', { name: /advanced chart \(TradingView widget\)/ });
    await chartRegion.getByRole('button', { name: /Try again/ }).click();
    await expect(chartRegion.getByText(/could not load/i)).toHaveCount(0, { timeout: 30_000 });
    await expect(chartRegion).toHaveAttribute('aria-busy', 'false', { timeout: 30_000 });
    await waitForWidget(page, 'tv-advanced-chart');
  });

  test('no uncaught app errors while the widgets mount', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/analysis/eurusd/timeframes');
    await waitForWidget(page, 'tv-advanced-chart');
    await page.waitForTimeout(2_000);
    expect(errors).toEqual([]);
  });
});
