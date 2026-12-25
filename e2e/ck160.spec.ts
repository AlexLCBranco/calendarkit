// CK-160: the Cup's schedule. The score is right of the teams, and close to them, By group and By date alike; By date shows
// every night down to the Final at the owner's size with no scrolling; the key on the page explains the "H" and the bold team.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'fixed window size: one desktop project'));

const open = async (page: Page, by: 'group' | 'date') => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.goto(`${APP}?view=cup&cup=schedule&by=${by}`);
  await expect(page.getByTestId('cup-league')).toHaveAttribute('data-by', by);
  await expect(page.locator('.ck-cg')).toHaveCount(67);
  await page.evaluate(() => document.fonts.ready);
};

for (const by of ['group', 'date'] as const) {
  test(`By ${by}: the score right of the teams and close to them, "↗" and the group tag close too`, async ({ page }) => {
    await open(page, by);
    const rows = await page.locator('.ck-cg').evaluateAll((els) =>
      els.map((r) => {
        const box = (s: string) => r.querySelector(s)?.getBoundingClientRect();
        const match = box('.ck-cg-match')!;
        // the score's own letters: its cell can be wider than they are
        const letters = document.createRange();
        letters.selectNodeContents(r.querySelector('[data-testid="cup-result"]')!);
        const score = letters.getBoundingClientRect();
        const last = box('.ck-cg-pill') ?? score;
        return { row: r.textContent, toScore: score.left - match.right, toLink: (box('.ck-cg-link a')?.left ?? last.right) - last.right };
      }),
    );
    for (const r of rows) {
      expect(r.toScore, `${r.row}: teams to score`).toBeGreaterThanOrEqual(0);
      expect(r.toScore, `${r.row}: teams to score`).toBeLessThan(30); // a knockout row's "H" is in the teams' column
      expect(r.toLink, `${r.row}: to the ↗`).toBeGreaterThanOrEqual(0);
      expect(r.toLink, `${r.row}: to the ↗`).toBeLessThan(60); // room for "OT" in the score's column
    }
  });

  test(`By ${by}: the key has the "H" and the bold team`, async ({ page }) => {
    await open(page, by);
    const key = page.getByTestId('cup-row-key');
    await expect(key).toBeVisible();
    await expect(key.getByTestId('venue-host')).toHaveText('H');
    await expect(key).toContainText('plays at home · bold team won');
    expect(await key.locator('b').evaluate((e) => Number(getComputedStyle(e).fontWeight))).toBeGreaterThanOrEqual(600);
  });
}

test('By date at 1900 × 870: every night down to the Final on screen, no scrolling, the key too', async ({ page }) => {
  await open(page, 'date');
  const r = await page.evaluate(() => {
    const footer = document.querySelector('[data-testid="tz-note"]')!.getBoundingClientRect().top;
    const low = (s: string) => Math.max(...[...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect().bottom));
    return { scroll: document.documentElement.scrollHeight - innerHeight, final: low('[data-testid="cup-night"]:last-child .ck-cg'), nights: low('[data-testid="cup-night"]'), key: low('[data-testid="cup-row-key"]'), footer };
  });
  expect(r.scroll).toBeLessThanOrEqual(0);
  expect(Math.max(r.final, r.nights, r.key)).toBeLessThanOrEqual(r.footer);
});
