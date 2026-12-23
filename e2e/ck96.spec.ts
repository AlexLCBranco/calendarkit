// CK-96 against the built app: the Team List's date box shows the month of the row at the top ("December 2026") and
// changes only when the top row moves into another month; ‹ › go to the first game of the previous / next month; a
// day picked in the calendar is scrolled to the top and its row outlined for a moment. The League List keeps its day.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

const NOW = new Date('2026-12-16T15:00:00Z');
const title = (page: Page) => page.getByTestId('team-day-title');
const list = (page: Page) => page.getByTestId('team-list');

async function open(page: Page, search: string) {
  await page.clock.setFixedTime(NOW);
  await page.goto(`${APP}${search}`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete) && !!document.querySelector('[data-game-id]'));
}

/** Date of the row whose top is at (or just above) the list's top edge. */
const topRow = (page: Page) =>
  list(page).evaluate((el) => {
    const top = el.getBoundingClientRect().top;
    const rows = [...el.querySelectorAll<HTMLElement>('.ck-team-rows > [data-row-date]')];
    return (rows.filter((r) => r.getBoundingClientRect().top <= top + 1).at(-1)?.dataset.rowDate ?? rows[0]!.dataset.rowDate)!;
  });
/** Puts the row of this date at the list's top, the way a scroll would (then lets the title catch up). */
const scrollToRow = async (page: Page, date: string) => {
  await list(page).evaluate((el, d) => {
    const row = el.querySelector<HTMLElement>(`.ck-team-rows > [data-row-date="${d}"]`)!;
    el.scrollTop += row.getBoundingClientRect().top - el.getBoundingClientRect().top;
  }, date);
  await page.waitForTimeout(300); // the title follows at most every 120 ms and once more when the list stops
};
const rowDates = (page: Page) => list(page).evaluate((el) => [...el.querySelectorAll<HTMLElement>('.ck-team-rows > [data-row-date]')].map((r) => r.dataset.rowDate!));

test('the date box shows the month at the top: steady within December, January once scrolled there, › to February, a picked day outlined @size', async ({ page }) => {
  await open(page, '?view=team&layout=list&team=BOS');
  await expect(title(page)).toHaveText('December 2026');
  await expect(page.getByRole('button', { name: 'Previous month', exact: true })).toBeVisible();

  // scroll within December, row by row: the box stays on December 2026 while the top row changes day
  await page.getByTestId('load-more').click(); // January's rows under December's
  await expect.poll(async () => (await rowDates(page)).some((d) => d.startsWith('2027-01'))).toBe(true);
  const dates = await rowDates(page);
  const dec = dates.filter((d) => d.startsWith('2026-12'));
  const seen = new Set<string>();
  for (const d of dec.slice(-4)) {
    await scrollToRow(page, d);
    seen.add(await topRow(page));
    await expect(title(page)).toHaveText('December 2026');
  }
  expect(seen.size).toBeGreaterThan(1);

  // into January: January 2027
  const jan = dates.find((d) => d.startsWith('2027-01'))!;
  await scrollToRow(page, jan);
  expect((await topRow(page)).slice(0, 7)).toBe('2027-01');
  await expect(title(page)).toHaveText('January 2027');

  // › jumps to February's first game
  await page.getByRole('button', { name: 'Next month', exact: true }).click();
  await expect(title(page)).toHaveText('February 2027');
  const febFirst = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ck-team-rows > [data-game-id]')].map((r) => r.dataset.rowDate!).find((d) => d.startsWith('2027-02')));
  expect(febFirst).toBeTruthy();
  await expect.poll(() => topRow(page)).toBe(febFirst);

  // ‹ goes back to January's first game
  await page.getByRole('button', { name: 'Previous month', exact: true }).click();
  await expect(title(page)).toHaveText('January 2027');
  const janFirst = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ck-team-rows > [data-game-id]')].map((r) => r.dataset.rowDate!).find((d) => d.startsWith('2027-01')));
  await expect.poll(() => topRow(page)).toBe(janFirst);

  // picking a day in the calendar scrolls its row to the top and outlines it for a moment (a March game: another month)
  await page.getByTestId('date-pick').click();
  const picker = page.getByTestId('date-picker');
  for (let i = 0; i < 2; i++) await picker.getByRole('button', { name: 'Next month' }).click();
  const day = (await picker.locator('.ck-cell-game[data-date^="2027-03"]').nth(3).getAttribute('data-date'))!;
  await picker.locator(`[data-date="${day}"]`).click();
  await expect(title(page)).toHaveText('March 2027');
  await expect.poll(() => topRow(page)).toBe(await page.evaluate((d) => [...document.querySelectorAll<HTMLElement>('.ck-team-rows > [data-row-date]')].map((r) => r.dataset.rowDate!).find((x) => x >= d), day));
  const flashed = page.locator('.ck-team-rows > [data-flash]');
  await expect(flashed).toHaveCount(1);
  expect(await flashed.getAttribute('data-row-date')).toBe(await topRow(page));
  expect(await flashed.evaluate((r) => getComputedStyle(r).outlineStyle)).toBe('solid');
  await page.screenshot({ path: `test-output/ck96/${test.info().project.name}-picked.png` });
  await expect(flashed).toHaveCount(0, { timeout: 3000 }); // only for a moment

  // Today goes back to the next game, in December
  await page.getByTestId('today').click();
  await expect(title(page)).toHaveText('December 2026');
  await expect.poll(() => list(page).evaluate((el) => el.querySelector<HTMLElement>('[data-next]')!.getBoundingClientRect().top - el.getBoundingClientRect().top)).toBeLessThan(2);
});

test('the League List keeps its day box', async ({ page }) => {
  await open(page, '?view=league&layout=list&date=2026-12-17');
  await expect(page.getByTestId('day-title')).toHaveText(/^Thu, Dec 17$/);
});
