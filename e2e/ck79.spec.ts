// CK-79: zoom on any stretch of a team's schedule. In BOS's December, a marquee from Thu 10 Dec to Sat 19 Dec touches
// days 10–12 and 17–19: the stretch is the 10 days from the 10th to the 19th. "Zoom on these days" shows them as two
// rows of five big cells that fill the page; a game cell adds the opponent's record and the season-series game. More
// than 14 days: the button is greyed. The stretch has its own address (a reload keeps it), ← / → move it a day, "Back
// to month" returns to December, and "Copy as image" copies all ten cells.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { copyViewButton } from './shareMenu';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function december(page: Page) {
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&team=BOS&on=2026-12-01`);
  await expect(page.locator('.ck-team-grid[data-scale] [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const cellBox = async (page: Page, d: string) => (await page.locator(`.ck-team-grid [data-date="${d}"]`).boundingBox())!;

/** A real mouse drag from the bottom-left corner of one day cell (clear of the hover copy button) to another's bottom-right. */
async function dragDays(page: Page, from: string, to: string) {
  const [a, b] = [await cellBox(page, from), await cellBox(page, to)];
  await page.mouse.move(a.x + 5, a.y + a.height - 5);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 6, b.y + b.height - 6, { steps: 12 });
  await page.mouse.up();
}

async function zoomTen(page: Page) {
  await december(page);
  const box = await cellBox(page, '2026-12-16');
  const monthCell = box.width * box.height;
  await dragDays(page, '2026-12-10', '2026-12-19');
  const button = page.getByTestId('zoom-days');
  await expect(button).toBeEnabled();
  await expect(button).toHaveAttribute('data-days', '10');
  await button.click();
  await expect(page.getByTestId('zoom-view')).toBeVisible();
  await expect(page.locator('.ck-zoom-grid[data-scale]')).toBeVisible();
  return monthCell;
}

test('10 days of BOS: two rows of 5 big cells, no page scroll, each game with the opponent record and series game @size', async ({ page }) => {
  const monthCell = await zoomTen(page);
  const view = page.getByTestId('zoom-view');
  await expect(view).toHaveAttribute('data-from', '2026-12-10');
  await expect(view).toHaveAttribute('data-to', '2026-12-19');
  await expect(page.locator('.ck-zoom-grid')).toHaveAttribute('data-rows', '5+5');
  const cells = page.getByTestId('zoom-cell');
  await expect(cells).toHaveCount(10);
  await expect(cells.first().getByTestId('zoom-day')).toHaveText('Thu, Dec 10');
  // the rows: 5 cells on each, in date order
  const tops = await cells.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops.slice(0, 5)).size).toBe(1);
  expect(new Set(tops.slice(5)).size).toBe(1);
  expect(tops[5]!).toBeGreaterThan(tops[0]!);
  // nothing scrolls, every cell inside the window
  const fit = await page.evaluate(() => ({ page: document.documentElement.scrollHeight, inner: window.innerHeight, bottom: Math.max(...[...document.querySelectorAll('[data-testid="zoom-cell"]')].map((e) => e.getBoundingClientRect().bottom)) }));
  expect(fit.page).toBeLessThanOrEqual(fit.inner);
  expect(fit.bottom).toBeLessThanOrEqual(fit.inner);
  // twice as big as a month cell (by area: five columns can only be 7/5 as wide as seven)
  const big = (await cells.first().boundingBox())!;
  expect(big.width * big.height).toBeGreaterThanOrEqual(2 * monthCell);
  // the header: team, range, days, games (as many games as cells with a game)
  const games = await page.locator('[data-testid="zoom-cell"] [data-game-id]').count();
  expect(games).toBeGreaterThan(0);
  await expect(page.getByTestId('zoom-title')).toHaveText(`BOS · Dec 10 – 19 · 10 days · ${games} game${games === 1 ? '' : 's'}`);
  // a regular-season game cell: the opponent's record and which meeting of the season series it is
  const regular = cells.filter({ has: page.getByTestId('zoom-series') }).first();
  await expect(regular.getByTestId('zoom-opp')).toHaveAttribute('data-record', /^\d+-\d+$/);
  await expect(regular.getByTestId('zoom-series')).toHaveAttribute('data-series', /^\d+\/\d+$/);
  await expect(regular.getByTestId('series-chip')).toHaveText(/^G\d+\/\d+$/);
  // a day off says so, with its place in the break
  const rest = cells.filter({ has: page.getByTestId('zoom-rest') }).first();
  await expect(rest.getByTestId('zoom-rest')).toHaveText(/^Rest · day \d+ of \d+$/);
  // the text grew from the month's
  expect(Number(await page.locator('.ck-zoom-grid').getAttribute('data-scale'))).toBeGreaterThan(1);
});

test('more than 14 days: the button is greyed and says so', async ({ page }) => {
  await december(page);
  await dragDays(page, '2026-12-06', '2026-12-20'); // Sundays 6, 13, 20: 15 days
  const button = page.getByTestId('zoom-days');
  await expect(button).toBeDisabled();
  await expect(button).toHaveText('14 days at most');
  await expect(button).toHaveAttribute('data-days', '15');
  // 14 days is fine
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('zoom-days')).toHaveCount(0);
  await dragDays(page, '2026-12-06', '2026-12-19');
  await expect(page.getByTestId('zoom-days')).toBeEnabled();
  await expect(page.getByTestId('zoom-days')).toHaveAttribute('data-days', '14');
});

test('own address: a reload keeps the stretch, ← / → move it a day, back / forward and "Back to month" work', async ({ page }) => {
  await zoomTen(page);
  await expect(page).toHaveURL(/zoom=2026-12-10\.\.2026-12-19/);
  await page.reload();
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-from', '2026-12-10');
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-to', '2026-12-19');
  // ← / →: the same 10 days, a day later / earlier
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-from', '2026-12-11');
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-to', '2026-12-20');
  await expect(page.getByTestId('zoom-cell')).toHaveCount(10);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-from', '2026-12-09');
  await expect(page).toHaveURL(/zoom=2026-12-09\.\.2026-12-18/);
  // the browser's back: the month the stretch was cut from
  await page.goBack();
  await expect(page.getByTestId('zoom-view')).toHaveCount(0);
  await expect(page.locator('.ck-team-grid [data-date="2026-12-16"]:not(.ck-cell-outside)')).toBeVisible();
  await page.goForward();
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-from', '2026-12-09');
  // "Back to month": December again
  await page.getByTestId('zoom-back').click();
  await expect(page.getByTestId('zoom-view')).toHaveCount(0);
  await expect(page.getByTestId('team-month-head')).toContainText('December 2026');
  await expect(page).not.toHaveURL(/zoom=/);
});

test('"Copy as image" copies all ten cells', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await zoomTen(page);
  // the off-screen copy is removed once copied: count its cells while it is there
  await page.evaluate(() => {
    const w = window as unknown as { __zoomCells: number };
    w.__zoomCells = 0;
    new MutationObserver(() => {
      const n = document.querySelectorAll('.ck-capture [data-testid="zoom-cell"]').length;
      if (n > w.__zoomCells) w.__zoomCells = n;
    }).observe(document.body, { childList: true, subtree: true });
  });
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await (await copyViewButton(page)).click();
  await expect.poll(() => page.evaluate(async () => (await navigator.clipboard.read()).flatMap((i) => i.types)), { timeout: 15_000 }).toContain('image/png');
  expect(await page.evaluate(() => (window as unknown as { __zoomCells: number }).__zoomCells)).toBe(10);
});
