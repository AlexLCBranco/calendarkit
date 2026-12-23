// CK-93: the 1-week and 2-week team calendar has the zoomed days' cells (CK-79), spread over the box: the matchup at
// the top, both team lines in the middle, the opponent / series / miles lines at the bottom. A day off says which day
// of the break it is and, when the team moves before its next game, where to and how far. GSW, 13 to 26 Dec 2026: a
// road trip (Cleveland → Memphis → Indianapolis → Toronto → Milwaukee), then home.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function open(page: Page, span: '1w' | '2w') {
  await page.clock.setFixedTime(new Date('2026-12-16T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&team=GSW&on=2026-12-14&span=${span}`);
  await expect(page.locator('.ck-team-grid[data-spread="on"] [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
/** Each cell's box and the bottom of its content's last line (and its top line's top). */
const layout = (page: Page) =>
  page.locator('.ck-team-grid .ck-day-cell').evaluateAll((cs) =>
    cs.map((c) => {
      const box = c.getBoundingClientRect();
      const parts = [...c.querySelectorAll('.ck-zoom-in *')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
      return { date: c.getAttribute('data-date')!, game: !!c.querySelector('[data-game-id]'), travel: !!c.querySelector('[data-testid="zoom-rest-travel"]'), top: box.top, height: box.height, last: Math.max(...parts.map((r) => r.bottom)), overflow: c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 };
    }),
  );
const scrollbars = (page: Page) => page.evaluate(() => ({ v: Math.max(0, document.scrollingElement!.scrollHeight - document.scrollingElement!.clientHeight), h: Math.max(0, document.scrollingElement!.scrollWidth - document.scrollingElement!.clientWidth) }));

test('1 week: the zoomed days\' cells, content down to the lower third, rest days with their place and the trip, no scrollbars @size', async ({ page }) => {
  await open(page, '1w');
  const cells = await layout(page);
  expect(cells.map((c) => c.date)).toEqual(['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']);
  for (const c of cells) {
    expect(c.overflow, c.date).toBe(false);
    // the last line of a game box (and of a day off with a trip) ends in its lower third
    if (c.game || c.travel) expect(c.last - c.top, c.date).toBeGreaterThan((2 / 3) * c.height);
  }
  // a game box: the matchup at the top, the team lines in the middle, the miles line at the bottom
  const game = page.locator('.ck-team-grid [data-date="2026-12-16"]');
  const [box, matchup, line, miles] = await Promise.all([game.boundingBox(), game.locator('.ck-matchup').boundingBox(), game.getByTestId('team-line').boundingBox(), game.getByTestId('zoom-miles').boundingBox()]);
  expect(matchup!.y - box!.y).toBeLessThan(box!.height / 4);
  const mid = line!.y + line!.height / 2 - box!.y;
  expect(mid).toBeGreaterThan(box!.height / 4);
  expect(mid).toBeLessThan((3 * box!.height) / 4);
  expect(miles!.y + miles!.height - box!.y).toBeGreaterThan((2 / 3) * box!.height);
  await expect(game.getByTestId('zoom-opp')).toHaveAttribute('data-record', /^\d+-\d+$/);
  await expect(game.getByTestId('series-chip')).toHaveText(/^G\d+\/\d+$/);
  // a day off: its place in the break, and the trip to the next game (GSW goes Memphis → Indianapolis on the 15th)
  const rest = page.locator('.ck-team-grid [data-date="2026-12-15"]');
  await expect(rest.getByTestId('zoom-rest')).toHaveText('Rest · day 1 of 1');
  await expect(rest.getByTestId('zoom-rest-travel')).toHaveText(/^→ Indianapolis · [\d,]+ mi$/);
  expect(await scrollbars(page)).toEqual({ v: 0, h: 0 });
  if (test.info().project.name === 'desktop-xl') await page.locator('.ck-team-grid').screenshot({ path: 'test-output/ck93/gsw-1w.png' });
});

test('2 weeks: the same cells on both rows, today\'s outline kept, the trip home on a day off, no scrollbars @size', async ({ page }) => {
  await open(page, '2w');
  const cells = await layout(page);
  expect(cells).toHaveLength(14);
  for (const c of cells) {
    expect(c.overflow, c.date).toBe(false);
    if (c.game || c.travel) expect(c.last - c.top, c.date).toBeGreaterThan((2 / 3) * c.height);
  }
  await expect(page.locator('.ck-team-grid .ck-cell-today')).toHaveAttribute('data-date', '2026-12-16');
  // after the road trip's last game (Milwaukee, the 20th) GSW goes home on the 21st
  await expect(page.locator('.ck-team-grid [data-date="2026-12-21"]').getByTestId('zoom-rest-travel')).toHaveText(/^→ San Francisco · [\d,]+ mi$/);
  // every game box has the opponent's record and both team lines
  const games = await page.locator('.ck-team-grid [data-game-id]').count();
  await expect(page.locator('.ck-team-grid [data-testid="zoom-opp"]')).toHaveCount(games);
  expect(await scrollbars(page)).toEqual({ v: 0, h: 0 });
  if (test.info().project.name === 'desktop-xl') await page.locator('.ck-team-grid').screenshot({ path: 'test-output/ck93/gsw-2w.png' });
});
