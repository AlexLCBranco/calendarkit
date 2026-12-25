// CK-166: in a team's calendar the day's number is a link to that day's games of every team (All teams › List), in the
// month, the week views and a stretch, on days off too; the rest of the cell keeps its clicks.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function open(page: Page, search: string) {
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&team=BOS&${search}`);
  await expect(page.locator('.ck-team-grid [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const cell = (page: Page, d: string) => page.locator(`.ck-team-grid .ck-day-cell[data-date="${d}"]`);
const link = (page: Page, d: string) => page.locator(`.ck-team-grid [data-day-link="${d}"]`);
/** The List of every team, with `d` as its first day in view. */
async function onList(page: Page, d: string) {
  await expect(page.locator('.ck-root')).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`view=league&layout=list&date=${d}`));
  await expect(page.locator(`[data-day="${d}"]`).first()).toBeInViewport();
}

test('month: the "23" opens the List on Dec 23; ← returns to the team\'s month', async ({ page }) => {
  await open(page, 'on=2026-12-01');
  const n = link(page, '2026-12-23');
  await expect(n).toHaveText('23');
  await expect(n).toHaveAttribute('title', 'All games on Wed, Dec 23');
  expect(await n.evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe('none');
  await n.hover();
  expect(await n.evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe('underline');
  await n.click();
  await onList(page, '2026-12-23');
  await page.getByTestId('page-back').click();
  await expect(page.getByTestId('team-month-head')).toContainText('December 2026');
  await expect(cell(page, '2026-12-23')).toBeVisible();
});

test('month: every cell has it, only as wide as the number, a dimmed day too; the rest of the cell opens nothing @size', async ({ page }) => {
  await open(page, 'on=2026-12-01');
  const cells = await page.locator('.ck-team-grid .ck-day-cell').count();
  await expect(page.locator('.ck-team-grid [data-day-link]')).toHaveCount(cells);
  const off = page.locator('.ck-team-grid .ck-day-cell:not(.ck-cell-game):not([data-outside])').first();
  const d = (await off.getAttribute('data-date'))!;
  const [c, a] = [(await off.boundingBox())!, (await link(page, d).boundingBox())!];
  expect(a.width).toBeLessThan(30);
  await page.mouse.click(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.click(a.x + a.width + 15, a.y + a.height / 2);
  await expect(page.getByTestId('team-month-head')).toContainText('December 2026');
  await link(page, d).click(); // a day off
  await onList(page, d);
  await page.getByTestId('page-back').click();
  await link(page, '2027-01-02').click(); // dimmed: the list, not January
  await onList(page, '2027-01-02');
});

test('week, 2 weeks and a stretch: a game\'s day and a strip\'s first and last day', async ({ page }) => {
  for (const [q, back] of [['span=1w&on=2026-12-21', 'span=1w'], ['span=2w&on=2026-12-21', 'span=2w'], ['zoom=2026-12-14..2026-12-27', 'zoom=']] as const) {
    await open(page, q);
    await expect(page.getByTestId('rest-strip').first()).toBeVisible();
    const card = page.locator('.ck-team-grid [data-testid="zoom-day"] [data-day-link]').last();
    const day = (await card.getAttribute('data-day-link'))!;
    await card.click();
    await onList(page, day);
    await page.getByTestId('page-back').click();
    await expect(page).toHaveURL(new RegExp(back));
    const strips = await page.getByTestId('rest-strip').evaluateAll((es) => es.map((e) => [(e as HTMLElement).dataset.dates!.split(' '), [...e.querySelectorAll<HTMLElement>('[data-day-link]')].map((a) => a.dataset.dayLink)] as const));
    for (const [dates, links] of strips) expect(links).toEqual(dates.length > 1 ? [dates[0], dates.at(-1)] : dates);
    const last = strips.at(-1)![1].at(-1)!;
    await link(page, last).last().click();
    await onList(page, last);
    await page.getByTestId('page-back').click();
    await expect(page).toHaveURL(new RegExp(back));
  }
});

test('Ctrl + click opens the List in a new tab on that day; this page stays @size', async ({ page, context }) => {
  await open(page, 'on=2026-12-01');
  const [tab] = await Promise.all([context.waitForEvent('page'), link(page, '2026-12-23').click({ modifiers: ['Control'] })]);
  await expect(tab.locator('[data-day="2026-12-23"]').first()).toBeInViewport();
  await expect(tab).toHaveURL(/view=league&layout=list/);
  await expect(page.getByTestId('team-month-head')).toContainText('December 2026');
});

test('"Pick days" still takes a click on the number as its day; a drag may start on it', async ({ page }) => {
  await open(page, 'on=2026-12-01');
  const box = async (d: string) => (await link(page, d).boundingBox())!;
  const [a, b] = [await box('2026-12-15'), (await cell(page, '2026-12-17').boundingBox())!];
  await page.mouse.move(a.x + 3, a.y + 5);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 5, b.y + b.height - 5, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByTestId('zoom-days')).toBeVisible();
  await expect(page.getByTestId('team-month-head')).toContainText('December 2026');
  await page.keyboard.press('Escape');
  await page.getByTestId('pick-days').click();
  for (const d of ['2026-12-15', '2026-12-17']) {
    const n = await box(d);
    await page.mouse.click(n.x + 3, n.y + 5);
  }
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-from', '2026-12-15');
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-to', '2026-12-17');
});
