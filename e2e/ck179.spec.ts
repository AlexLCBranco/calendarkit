// CK-179: where only the opponent is written, on one team's row, square or chip, a home game reads "vs NOP" and an away
// game "@ NYK"; where both teams are written it stays "A @ B".
import { expect, test, type Page } from './fixtures';
import { asOf } from './snapshot';

const NOW = '2026-12-24';
const ALONE = /^(vs|@|N) ?[A-Z]{3}$/;
const open = async (page: Page, query: string) => {
  await page.clock.setFixedTime(new Date(`${NOW}T15:00:00Z`));
  await asOf(page, NOW);
  await page.goto(`/calendar/?${query}`);
};
/** How much room each element has left around its own text, in px (the least of all), and how many there are. */
const spare = (page: Page, sel: string, box = sel) =>
  page.evaluate(
    ([sel, box]) => {
      const all = [...document.querySelectorAll<HTMLElement>(sel!)].map((e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        const b = e.closest<HTMLElement>(box!)!;
        const s = getComputedStyle(b);
        const inner = b.getBoundingClientRect().width - ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((n, k) => n + parseFloat(s[k as 'paddingLeft']), 0);
        return { text: e.textContent!.trim(), left: +(inner - r.getBoundingClientRect().width).toFixed(1) };
      });
      return { n: all.length, least: all.sort((a, b) => a.left - b.left)[0]! };
    },
    [sel, box],
  );

test('CK-179: the Grid’s home cells and its key read "vs …", and the longest cell fits @size', async ({ page }, info) => {
  if (info.project.name === 'desktop-xl') await page.setViewportSize({ width: 1900, height: 870 });
  await open(page, 'view=league&layout=grid&date=2026-12-24');
  await expect(page.locator('.ck-lgrid-table .ck-gcell-home').first()).toHaveText(/^vs [A-Z]{3}$/);
  await expect(page.getByTestId('grid-legend')).toHaveText(/^vs BOS home game · @ BOS away game/);
  const texts = await page.locator('.ck-lgrid-table .ck-gcell').allTextContents();
  expect(texts.length).toBeGreaterThan(60);
  expect(texts.filter((t) => !/^(vs|@|N) [A-Z]{3}$/.test(t))).toEqual([]);
  expect(texts.filter((t) => t.startsWith('vs ')).length).toBeGreaterThan(20);
  const s = await spare(page, '.ck-lgrid-table .ck-gcell');
  console.log(`[ck179] ${info.project.name} Grid: ${s.n} cells, longest "${s.least.text}", ${s.least.left} px to spare`);
  expect(s.least.left).toBeGreaterThan(4);
  await page.screenshot({ path: 'test-output/ck179/grid.png' });
});

test('CK-179: a 3-in-4 pop-up’s home square reads "vs …" and fits its square', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await open(page, 'view=team&team=BOS&layout=list&date=2026-12-01');
  const list = page.getByTestId('team-list');
  await expect(list.locator('.ck-card').first()).toBeVisible();
  // a team's list row still names both teams, never with "vs"
  for (const t of await list.locator('.ck-card .ck-matchup').allTextContents()) expect(t).not.toMatch(/\bvs\b/i);
  await expect(list.locator('.ck-card .ck-vsat').first()).toHaveText('@');
  // the first stretch chip on show with a home game in it
  const tip = page.getByTestId('tooltip');
  const chips = list.locator('[data-tip-days]');
  let found = false;
  for (let i = 0; i < Math.min(await chips.count(), 12) && !found; i++) {
    await chips.nth(i).hover();
    await expect(tip).toBeVisible();
    const words = (await tip.locator('.ck-tip-match').allTextContents()).map((t) => t.trim());
    for (const w of words) expect(w).toMatch(ALONE);
    found = /games in \d+ days/.test((await tip.textContent())!) && words.some((w) => w.startsWith('vs '));
    if (!found) {
      await page.mouse.move(5, 5);
      await expect(tip).toBeHidden();
    }
  }
  expect(found).toBe(true);
  const s = await spare(page, '.ck-tip-match', '.ck-tip-sq');
  console.log(`[ck179] pop-up squares: longest "${s.least.text}", ${s.least.left} px to spare`);
  expect(s.least.left).toBeGreaterThanOrEqual(1.5);
  await page.screenshot({ path: 'test-output/ck179/three-in-four.png' });
});

test('CK-179: Playoff race chips, Spots, Cup squares and the two schedules read "vs …" at home', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  const both = (texts: string[]) => {
    const t = texts.map((x) => x.trim());
    expect(t.filter((x) => !ALONE.test(x))).toEqual([]);
    expect(new Set(t.map((x) => x.replace(/ ?[A-Z]{3}$/, '')).filter((x) => x !== 'N'))).toEqual(new Set(['vs', '@']));
  };
  await open(page, 'view=standings');
  if (!(await page.getByTestId('race-next').count())) await page.getByRole('button', { name: 'Playoff race' }).click();
  await expect(page.getByTestId('race-next').first()).toBeVisible();
  both(await page.getByTestId('race-next').allTextContents());
  await page.screenshot({ path: 'test-output/ck179/race.png' });
  await page.goto(`/calendar/?view=cup&cup=standings`);
  await expect(page.getByTestId('cup-square').first()).toBeVisible();
  both(await page.locator('.ck-cup-groups .ck-cup-slot-opp').allTextContents());
  // the squares keep to their pill, beside the whole team name
  expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ck-cup-pill')].filter((p) => p.scrollWidth > p.clientWidth + 1).map((p) => p.dataset.team))).toEqual([]);
  await page.screenshot({ path: 'test-output/ck179/cup.png' });
});

test('CK-179: the two-schedules Calendar’s cells read "vs …" at home, on one line', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await open(page, 'view=league&layout=list&date=2026-12-26');
  await page.locator('[data-testid="matchup-at"]').first().click();
  await page.getByRole('tab', { name: 'Calendar' }).click();
  const lines = page.locator('.ck-lane-match');
  await expect(lines.first()).toBeVisible();
  const texts = (await lines.allTextContents()).map((t) => t.trim());
  expect(texts.filter((t) => !ALONE.test(t))).toEqual([]);
  expect(texts.some((t) => t.startsWith('vs'))).toBe(true);
  expect(await page.locator('.ck-lane-card').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent))).toEqual([]);
  await page.screenshot({ path: 'test-output/ck179/two-schedules.png' });
});
