// CK-163: Cup › History's Summary: a card per past Cup on top (a click opens that year), then West beside East with a
// chip per year, at the left of the page, everything on screen. The Cups come from the stored data, not from this file.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'fixed window size: one desktop project'));

type Side = { tricode: string; score: number };
const seasons = (JSON.parse(readFileSync('src/data/cupHistory.json', 'utf8')) as { seasons: { year: number; knockout: { round: string; home: Side; away: Side }[] }[] }).seasons;
const cups = [...seasons].reverse().map((s) => {
  const f = s.knockout.find((k) => k.round === 'final')!;
  return { year: String(s.year), f, champ: f.home.score > f.away.score ? f.home.tricode : f.away.tricode };
});

const open = async (page: Page, w = 1900, h = 870) => {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${APP}?view=cup&cup=history`);
  await expect(page.getByTestId('hist-summary')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

test('one card per past Cup, newest first: its champion and the Final', async ({ page }) => {
  await open(page);
  const cards = page.getByTestId('hist-cup');
  await expect(cards).toHaveCount(cups.length);
  for (const [i, c] of cups.entries()) {
    await expect(cards.nth(i)).toHaveAttribute('data-year', c.year);
    await expect(cards.nth(i)).toHaveAttribute('data-team', c.champ);
    await expect(cards.nth(i)).toContainText(c.year);
    await expect(cards.nth(i)).toContainText(`${c.f.away.tricode} ${c.f.away.score} N ${c.f.home.tricode} ${c.f.home.score}`);
  }
});

test('a click on a card opens that year; back returns to the Summary', async ({ page }) => {
  await open(page);
  for (const c of cups) {
    await page.locator(`[data-testid="hist-cup"][data-year="${c.year}"]`).click();
    await expect(page.getByTestId('hist-season')).toHaveAttribute('data-year', c.year);
    await expect.poll(() => new URL(page.url()).searchParams.get('hs')).toBe(c.year);
    await page.goBack();
    await expect(page.getByTestId('hist-cup')).toHaveCount(cups.length);
  }
});

for (const [w, h] of [[1900, 870], [1536, 730]] as const)
  test(`${w} × ${h}: West beside East at the left, bigger words on one line, a chip per year, no scroll`, async ({ page }) => {
    await open(page, w, h);
    await expect(page.locator('[data-testid="hist-summary"] tr[data-team]')).toHaveCount(30);
    await expect(page.getByTestId('hist-chip')).toHaveCount(30 * cups.length);
    for (const c of cups) await expect(page.locator(`tr[data-team="${c.champ}"] [data-testid="hist-chip"][data-year="${c.year}"]`)).toHaveText('W');
    const r = await page.evaluate(() => {
      const [west, east] = [...document.querySelectorAll('[data-testid="hist-summary"] table')].map((t) => t.getBoundingClientRect()) as [DOMRect, DOMRect];
      const title = document.querySelector('.ck-cup-title')!.getBoundingClientRect();
      const cards = [...document.querySelectorAll('[data-testid="hist-cup"]')].map((c) => c.getBoundingClientRect());
      const d = document.documentElement;
      const foot = document.querySelector('[data-testid="site-footer"]')!.getBoundingClientRect().top;
      return {
        atLeft: Math.abs(west.left - title.left) < 2 && Math.abs(cards[0]!.left - title.left) < 2,
        beside: west.top === east.top && east.left > west.right && east.left - west.right < 100,
        cardsOneRow: new Set(cards.map((c) => c.top)).size === 1 && cards.every((c) => c.bottom < west.top),
        px: Math.min(...[...document.querySelectorAll('[data-testid="hist-summary"] td')].map((e) => parseFloat(getComputedStyle(e).fontSize))) >= 14,
        // nothing is a second line, in a card or in a row
        wraps: [...document.querySelectorAll<HTMLElement>('.ck-hist-cup-words > span')].filter((e) => e.offsetHeight > parseFloat(getComputedStyle(e).fontSize) * 1.7).length,
        below: Math.max(west.bottom, east.bottom) > foot,
        scrolls: d.scrollHeight > innerHeight || d.scrollWidth > innerWidth,
      };
    });
    expect(r).toEqual({ atLeft: true, beside: true, cardsOneRow: true, px: true, wraps: 0, below: false, scrolls: false });
  });
