// CK-131: the public site's back-to-back badge, "B2B 1/2" outlined and "B2B 2/2" filled, on every page that marks the
// nights, with nothing cut off or running into its neighbour. (The private site's dot badge: e2e/ck131.spec.ts.)

import { expect, test, type Page } from '@playwright/test';

const DAY = '2026-11-15';
async function open(page: Page, url: string) {
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(`/calendar/${url}`);
  await expect(page.getByTestId('top-bar')).toBeVisible();
  await expect(page.locator('.ck-root')).not.toContainText('Loading');
}
const clear = /rgba\(0, 0, 0, 0\)|transparent/;

test.use({ viewport: { width: 1900, height: 870 } });

/** Both badges are there and drawn right; none is cut off, wider than its box, or over the next mark. Read again while
 *  the list is still being redrawn: a badge replaced in the middle of the reading has no colour (red on GitHub, 2026-12-22). */
const check = (page: Page, badge: string) => expect(() => read(page, badge)).toPass({ timeout: 10_000 });
async function read(page: Page, badge: string) {
  const all = page.locator(badge);
  await expect(all.first()).toBeVisible();
  const seen = await all.evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      const next = e.nextElementSibling?.getBoundingClientRect();
      const cell = e.closest('.ck-cell, .ck-slate-card, .ck-fx')!.getBoundingClientRect();
      return { text: e.textContent!, bg: getComputedStyle(e).backgroundColor, over: e.scrollWidth - e.clientWidth, hitsNext: !!next && next.width > 0 && Math.abs(next.top - r.top) < 6 && next.left < r.right - 0.5 && next.right > r.left + 0.5, outside: r.left < cell.left - 0.5 || r.right > cell.right + 0.5 };
    }),
  );
  for (const n of ['1/2', '2/2']) {
    const mine = seen.filter((s) => s.text.startsWith(`B2B ${n}`));
    expect(mine.length, `${n} badges`).toBeGreaterThan(0);
    for (const s of mine) (n === '1/2' ? expect(s.bg) : expect(s.bg).not).toMatch(clear);
  }
  expect(seen.filter((s) => !/^B2B [12]\/2/.test(s.text) || s.over > 0 || s.hitsNext || s.outside)).toEqual([]);
}

const FX = '[data-testid="fatigue"] .ck-fx-b2b';
const LABELS = '.ck-cell .ck-b2b-label, .ck-cell [data-testid="opp-b2b"]';
const PAGES: Record<string, [string, string]> = {
  slate: [`?view=league&layout=slate&date=${DAY}`, FX],
  list: [`?view=league&layout=list&date=${DAY}`, FX],
  teamList: [`?view=team&layout=list&team=BOS&on=${DAY}`, FX],
  month: [`?view=team&layout=calendar&team=BOS&on=${DAY}`, LABELS],
  twoWeeks: [`?view=team&layout=calendar&team=BOS&span=2w&on=${DAY}`, LABELS],
};
for (const [name, [url, badge]] of Object.entries(PAGES))
  test(`${name}: "B2B 1/2" outlined, "B2B 2/2" filled, nothing cut off`, async ({ page }) => {
    await open(page, url);
    await page.waitForLoadState('networkidle');
    if (process.env.SHOTS) await page.screenshot({ path: `test-output/ck131-${name}.png` });
    await check(page, badge);
    if (name === 'slate') expect(await page.locator('.ck-slate-side .ck-spot-chip').evaluateAll((els) => els.filter((e) => e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent))).toEqual([]);
    // a smaller laptop window
    await page.setViewportSize({ width: 1366, height: 768 });
    await check(page, badge);
    if (process.env.SHOTS) await page.screenshot({ path: `test-output/ck131-${name}-1366.png` });
  });

test('the Key explains the new badges', async ({ page }) => {
  await open(page, `?view=league&layout=list&date=${DAY}`);
  await page.getByTestId('key-button').click();
  await expect(page.getByTestId('key-button-pop').locator('.ck-fx-b2b')).toHaveText(['B2B 1/2', 'B2B 2/2']);
  if (process.env.SHOTS) await page.screenshot({ path: 'test-output/ck131-key.png' });
});
