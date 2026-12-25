// CK-161: Cup › Schedule, one team: the Team List's row (rail, matchup in fixed columns), in a list at the left of the page.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'fixed window size: one desktop project');
  await page.setViewportSize({ width: 1900, height: 870 });
});

const open = async (page: Page, team: string) => {
  await page.goto(`${APP}?view=cup&cup=schedule&cl=team&ct=${team}`);
  await expect(page.getByTestId('cup-team').locator('.ck-card').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

test('a team’s Cup games: rail with "Sun, Dec 20" over the time, the matchup as "away @ home"', async ({ page }) => {
  await open(page, 'BOS');
  const rows = await page.getByTestId('cup-team').locator('.ck-card').evaluateAll((els) =>
    els.map((c) => ({
      date: c.querySelector('[data-testid="row-rail"] .ck-date')?.textContent,
      time: c.querySelector('[data-testid="row-rail"] .ck-time')?.textContent,
      match: c.querySelector('.ck-matchup .ck-teams')!.textContent!.replace(/\d+|OT/g, ' ').replace(/\s+/g, ' ').trim(), // without the scores
    })),
  );
  expect(rows.length).toBeGreaterThanOrEqual(4);
  for (const r of rows) {
    expect(r.date).toMatch(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat), [A-Z][a-z]{2} \d{1,2}$/);
    expect(r.time).toMatch(/\d/);
    expect(r.match).toMatch(/^(BOS [@N] [A-Z]{3}|[A-Z]{3} [@N] BOS)$/);
  }
});

test('the list is at the left, its title, headings and rows on one edge; the rows are the Team List’s', async ({ page }) => {
  const shape = (page: Page, root: string) =>
    page.locator(`${root} .ck-card`).first().evaluate((c) => {
      const r = c.getBoundingClientRect();
      const at = (s: string) => Math.round(c.querySelector(s)!.getBoundingClientRect().left - r.left);
      return { width: Math.round(r.width), height: Math.round(r.height), match: at('.ck-matchup') };
    });
  await page.goto(`${APP}?view=team&layout=list&team=BOS&on=2026-12-05`);
  await expect(page.locator('.ck-team-rows > .ck-card').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const list = await shape(page, '[data-testid="team-list"]');
  await open(page, 'BOS');
  expect(await shape(page, '[data-testid="cup-team"]')).toEqual(list);
  const lefts = await page.getByTestId('cup-team').evaluate((s) => [...s.querySelectorAll('.ck-cup-title, .ck-cup-sec-head, .ck-card, .ck-cup-none')].map((e) => Math.round(e.getBoundingClientRect().left)));
  expect(new Set(lefts).size, lefts.join(' ')).toBe(1);
  expect(lefts[0]).toBeLessThan(45);
});

test('the page’s Key explains the star', async ({ page }) => {
  await open(page, 'BOS');
  await page.getByTestId('key-button').click();
  const row = page.locator('.ck-key-row', { has: page.locator('.ck-bigday-mark') });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('a game on a big day');
});
