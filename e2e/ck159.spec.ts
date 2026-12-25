// CK-159: every Cup sub-tab has the same plain "NBA Cup · …" title (words, size, place), and on the Bracket a round's
// heading, its games and its prize line are one block: nothing floats far from its heading, the loser stays readable.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'fixed window size: one desktop project'));

const TITLES: [string, string][] = [
  ['cup=standings', 'NBA Cup · Group play'],
  ['cup=bracket', 'NBA Cup · Knockout bracket'],
  ['cup=schedule', 'NBA Cup · Schedule'],
  ['cup=schedule&by=date', 'NBA Cup · Schedule'],
  ['cup=simulator', 'NBA Cup · Simulator'],
  ['cup=history', 'NBA Cup · History'],
  ['cup=history&hs=2024', 'NBA Cup · History'],
];

const open = async (page: Page, q: string) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.goto(`${APP}?view=cup&${q}`);
  await expect(page.getByRole('tablist', { name: 'Cup view' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

test('every Cup sub-tab: one title, "NBA Cup · …", the same size and at the left', async ({ page }) => {
  for (const [q, title] of TITLES) {
    await open(page, q);
    await expect(page.locator('.ck-cup-title'), q).toHaveText([title]);
    const t = await page.locator('.ck-cup-title').evaluate((e) => {
      const c = getComputedStyle(e);
      const b = e.getBoundingClientRect();
      const zoom = (e as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1;
      return { px: Math.round(parseFloat(c.fontSize) * zoom * 10) / 10, weight: c.fontWeight, caps: c.textTransform, x: b.x, y: b.y };
    });
    expect([t.px, t.weight, t.caps], q).toEqual([18, '700', 'none']);
    expect(t.x, q).toBeLessThan(45);
    expect(t.y, q).toBeLessThan(125);
  }
});

test('Bracket: the games right under their round heading, the prize line right under its own round', async ({ page }) => {
  await open(page, 'cup=bracket');
  await expect(page.getByTestId('lb-match')).toHaveCount(7);
  const cols = await page.locator('.ck-lb-col').evaluateAll((els) =>
    els.map((c) => {
      const box = (e: Element) => e.getBoundingClientRect();
      const head = box(c.querySelector('.ck-lb-colhead')!);
      const games = [...c.querySelectorAll('[data-testid="lb-match"]')].map(box);
      const prize = box(c.querySelector('[data-testid="cup-prize"]')!);
      const col = box(c);
      return { toFirst: games[0]!.top - head.bottom, toPrize: prize.top - games.at(-1)!.bottom, inside: prize.left >= col.left - 1 && prize.right <= col.right + 1 && prize.bottom <= col.bottom + 1 };
    }),
  );
  expect(cols).toHaveLength(5);
  for (const [i, c] of cols.entries()) {
    expect(c.toFirst, `round ${i}: heading to first game`).toBeGreaterThanOrEqual(0);
    expect(c.toFirst, `round ${i}: heading to first game`).toBeLessThan(16);
    expect(c.toPrize, `round ${i}: last game to prize line`).toBeGreaterThanOrEqual(0);
    expect(c.toPrize, `round ${i}: last game to prize line`).toBeLessThan(16);
    expect(c.inside, `round ${i}: the prize line inside its column`).toBe(true);
  }
});

test('Bracket: the losing team is dimmed but readable', async ({ page }) => {
  await open(page, 'cup=bracket');
  await expect(page.getByTestId('lb-match')).toHaveCount(7);
  const lost = page.locator('.ck-lb-lost');
  test.skip(!(await lost.count()), 'no knockout game is over in the snapshot');
  const o = await lost.evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).opacity)));
  expect(Math.min(...o)).toBeGreaterThanOrEqual(0.7);
  expect(Math.max(...o)).toBeLessThan(1);
});
