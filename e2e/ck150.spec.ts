// CK-150: 1 week, 2 weeks and a zoomed stretch of a team's schedule are one view: a card per game as tall as its
// content, a narrow strip per run of days off between them. GSW, 13 to 26 Dec 2026: a road trip (Cleveland → Memphis →
// Indianapolis → Toronto → Milwaukee), then home; Christmas Eve is a day off, Christmas a game.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function open(page: Page, search: string) {
  await page.clock.setFixedTime(new Date('2026-12-16T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&team=GSW&${search}`);
  await expect(page.locator('.ck-stretch [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const card = (page: Page, d: string) => page.locator(`[data-testid="stretch-card"][data-date="${d}"]`);
const strip = (page: Page, d: string) => page.locator(`[data-testid="rest-strip"][data-dates~="${d}"]`);
/** Every row as "card day" / "strip days", in order, and whether something in it is cut short or out of its box. */
const rows = (page: Page) =>
  page.getByTestId('stretch-row').evaluateAll((rs) =>
    rs.map((r) => [...r.children].map((c) => `${(c as HTMLElement).dataset.testid === 'rest-strip' ? 'off' : 'game'} ${((c as HTMLElement).dataset.dates ?? (c as HTMLElement).dataset.date!).replaceAll('2026-12-', '')}`)),
  );
const cut = (page: Page) =>
  page.locator('.ck-stretch .ck-day-cell').evaluateAll((cs) =>
    cs.filter((c) => {
      const box = c.getBoundingClientRect();
      return [...c.querySelectorAll('.ck-zoom-in *')].some((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && !e.closest('.ck-copy-hover') && (r.right > box.right + 1 || r.bottom > box.bottom + 1);
      });
    }).map((c) => (c as HTMLElement).dataset.date),
  );
const scroll = (page: Page) => page.evaluate(() => [Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight), Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)]);

const WEEK = ['off 13', 'game 14', 'off 15', 'game 16', 'off 17', 'game 18', 'off 19'];

test('1 week: one card per game with everything the old cell had, one strip per run of days off @size', async ({ page }) => {
  await open(page, 'on=2026-12-14&span=1w');
  expect(await rows(page)).toEqual([WEEK]);
  const c = card(page, '2026-12-18');
  await expect(c.getByTestId('row-rail')).toContainText('Fri, Dec 18');
  for (const id of ['tipoff', 'series-chip', 'tv-badge']) await expect(c.getByTestId('row-rail').getByTestId(id)).toBeVisible();
  await expect(c.getByTestId('row-rail').locator('a.ck-slate-link')).toBeVisible();
  await expect(c.getByTestId('run-label')).toHaveText('Road 4/5');
  await expect(c.locator('.ck-matchup')).toContainText(/GSW.*@.*TOR/);
  await expect(c.getByTestId('opp-line')).toContainText(/TOR \d+-\d+/);
  await expect(c.getByTestId('opp-rec')).toHaveAttribute('data-record', /^\d+-\d+$/);
  await expect(c.getByTestId('team-line')).toBeVisible();
  await expect(c.getByTestId('zoom-series')).toHaveText(/^(\w{3} (leads|won) \d–\u2060\d|Series (tied|split) \d–\u2060\d|No games played yet|Only meeting)$/);
  await expect(c.getByTestId('zoom-miles')).toHaveText(/^\d+ mi since IND$/);
  // the lines in the asked order, top to bottom
  const ys = await Promise.all([c.getByTestId('run-label'), c.locator('.ck-matchup'), c.getByTestId('opp-line'), c.getByTestId('team-line'), c.getByTestId('zoom-series'), c.getByTestId('zoom-miles')].map(async (l) => (await l.boundingBox())!.y));
  expect(ys).toEqual([...ys].sort((a, b) => a - b));
  // a day off: how many, and the trip to the next game
  await expect(strip(page, '2026-12-15')).toContainText('Tue');
  await expect(strip(page, '2026-12-15').getByTestId('zoom-rest')).toHaveText('1 day off');
  await expect(strip(page, '2026-12-15').getByTestId('zoom-rest-travel')).toHaveText(/^→ Indianapolis [\d,]+ mi$/);
  // as tall as its content, not the page; the strips are narrower than the cards
  const [cb, sb, last] = await Promise.all([c.boundingBox(), strip(page, '2026-12-15').boundingBox(), c.getByTestId('zoom-miles').boundingBox()]);
  expect(cb!.y + cb!.height - (last!.y + last!.height)).toBeLessThan(40);
  expect(sb!.width).toBeLessThan(cb!.width / 2);
  expect(await cut(page)).toEqual([]);
  expect(await scroll(page)).toEqual([0, 0]);
});

test('2 weeks: a row per week; today outlined, a holiday on its strip and on its card @size', async ({ page }) => {
  await open(page, 'on=2026-12-14&span=2w');
  expect(await rows(page)).toEqual([WEEK, ['game 20', 'off 21', 'game 22', 'game 23', 'off 24', 'game 25', 'off 26']]);
  await expect(page.locator('.ck-stretch .ck-cell-today')).toHaveAttribute('data-date', '2026-12-16');
  await expect(strip(page, '2026-12-24').getByTestId('big-day')).toHaveText('Christmas Eve');
  await expect(card(page, '2026-12-25').getByTestId('row-rail').getByTestId('big-day')).toHaveText('Christmas');
  await expect(strip(page, '2026-12-21').getByTestId('zoom-rest-travel')).toHaveText(/^→ San Francisco [\d,]+ mi$/);
  expect(await cut(page)).toEqual([]);
  expect(await scroll(page)).toEqual([0, 0]);
});

test('a zoomed stretch has the same cards and strips; a run of days off is one strip, cut by a row it says its place @size', async ({ page }) => {
  await open(page, 'zoom=2026-12-20..2026-12-30');
  expect(await rows(page)).toEqual([['game 20', 'off 21', 'game 22', 'game 23', 'off 24', 'game 25'], ['off 26', 'game 27', 'game 28', 'off 29', 'game 30']]);
  await expect(card(page, '2026-12-27').getByTestId('zoom-miles')).toHaveText('Same arena since DEN');
  expect(await cut(page)).toEqual([]);
  // the All-Star break: one strip per row, each saying which days of the break it has
  await page.goto(`${APP}?view=team&layout=calendar&team=GSW&span=2w&on=2027-02-14`);
  const long = page.locator('[data-testid="rest-strip"]:has([data-testid="rest-place"])').first();
  await expect(long.getByTestId('zoom-rest')).toHaveText(/^\d+ days? off$/);
  await expect(long.getByTestId('rest-place')).toHaveText(/^days? \d+(–\d+)? of \d+$/);
  expect(await cut(page)).toEqual([]);
});

test('TV games only: the hidden games\' days say so, apart from the days off', async ({ page }) => {
  await open(page, 'on=2026-12-14&span=1w&tv=1');
  await expect(page.getByTestId('stretch-card')).toHaveCount(1);
  await expect(strip(page, '2026-12-14')).toHaveAttribute('data-kind', 'hidden');
  await expect(strip(page, '2026-12-14')).toContainText('Not on national TV');
  await expect(strip(page, '2026-12-15')).toHaveAttribute('data-kind', 'rest');
});

test('a box over a rest strip takes its days along: "Zoom on these days"', async ({ page }) => {
  await open(page, 'on=2026-12-14&span=1w');
  const [a, b] = [(await strip(page, '2026-12-13').boundingBox())!, (await card(page, '2026-12-16').boundingBox())!];
  await page.mouse.move(a.x + 5, a.y + a.height - 5);
  await page.mouse.down();
  await page.mouse.move(b.x + 40, b.y + b.height - 6, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByTestId('zoom-days')).toHaveAttribute('data-days', '4');
});
