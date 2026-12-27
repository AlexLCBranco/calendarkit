// CK-59: the League Calendar shows the seven days from the day on show (today when the page opens), not Sunday–Saturday.
// Clock: Friday, Dec 11, 2026 15:00 UTC (noon in São Paulo, the tests' zone). The arrows move 7 days, Today comes back,
// a day picked in the date picker becomes the first column, a reload keeps it, and back / forward walk the pages the app
// records (an arrow step is not a page; Today and a picked day are — CalendarView's `jump`).

import { test as plain } from '@playwright/test';
import { expect, test, type Page } from './fixtures';

const NOW = new Date('2026-12-11T15:00:00Z'); // a Friday: a Sunday start would show Dec 6–12

const days = (page: Page) => page.locator('.ck-week-grid [role=gridcell]');
const title = (page: Page) => page.getByTestId('period-title');

async function ready(page: Page) {
  await expect(page.getByRole('region', { name: 'League week' })).toBeVisible();
}
/** The seven columns, first to last, are `first` and the six days after it. */
async function expectWeek(page: Page, first: string, heading: string) {
  const want = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(`${first}T12:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));
  await expect(days(page).first()).toHaveAttribute('data-date', first);
  await expect(title(page)).toHaveText(heading);
  expect(await days(page).evaluateAll((cells) => cells.map((c) => c.getAttribute('data-date')))).toEqual(want);
}
async function pick(page: Page, day: RegExp) {
  await page.getByTestId('date-pick').click();
  const popup = page.getByTestId('week-picker');
  await expect(popup).toBeVisible();
  await popup.getByLabel(day).click();
  await expect(popup).toBeHidden();
}

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'the week view is shown at desktop widths only'));
plain.beforeEach(({}, info) => plain.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'the week view is shown at desktop widths only'));

test('CK-59: the league calendar starts today; arrows ±7 days, Today, the date picker, reload, back / forward', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/calendar/?view=league&layout=calendar');
  await ready(page);
  // today is the first column, with the today highlight; the tab title says Today (CK-186), another week's names the range without the year (pageTitle.ts range())
  await expectWeek(page, '2026-12-11', 'Dec 11 – 17, 2026');
  await expect(days(page).first()).toHaveClass(/ck-cell-today/);
  await expect(page.locator('.ck-cell-today')).toHaveCount(1);
  await expect(page).toHaveTitle('League · Today — CalendarKit');
  await expect(page.getByTestId('today')).toBeDisabled();

  // Next week: 7 days on
  await page.getByLabel('Next week').click();
  await expectWeek(page, '2026-12-18', 'Dec 18 – 24, 2026');
  await expect(page.locator('.ck-cell-today')).toHaveCount(0);
  await expect(page.getByTestId('today')).toBeEnabled();
  // Previous twice: 7 days before today
  await page.getByLabel('Previous week').click();
  await expectWeek(page, '2026-12-11', 'Dec 11 – 17, 2026');
  await page.getByLabel('Previous week').click();
  await expectWeek(page, '2026-12-04', 'Dec 4 – 10, 2026');
  await expect(page).toHaveTitle('League · Dec 4 – 10 — CalendarKit');
  // Today: back to today in the first column
  await page.getByTestId('today').click();
  await expectWeek(page, '2026-12-11', 'Dec 11 – 17, 2026');
  await expect(days(page).first()).toHaveClass(/ck-cell-today/);
  await expect(page.getByTestId('today')).toBeDisabled();

  // the date picker: the day picked is the first column (a Wednesday, not its Sunday)
  await pick(page, /^December 23: /);
  await expectWeek(page, '2026-12-23', 'Dec 23 – 29, 2026');
  await expect(page).toHaveTitle('League · Dec 23 – 29 — CalendarKit');
  expect(new URL(page.url()).searchParams.get('date')).toBe('2026-12-23');

  // a reload keeps Dec 23 first
  await page.reload();
  await ready(page);
  await expectWeek(page, '2026-12-23', 'Dec 23 – 29, 2026');

  // back / forward: Today and the picked day were pages; the arrow steps replaced the first page's week (it was left
  // at Dec 4)
  await page.goBack();
  await expectWeek(page, '2026-12-11', 'Dec 11 – 17, 2026');
  await page.goBack();
  await expectWeek(page, '2026-12-04', 'Dec 4 – 10, 2026');
  await page.goForward();
  await expectWeek(page, '2026-12-11', 'Dec 11 – 17, 2026');
  await page.goForward();
  await expectWeek(page, '2026-12-23', 'Dec 23 – 29, 2026');
});

// Without ./fixtures' hook (which hands the URL's date= to the app), as a person's browser does: the reload keeps the
// picked first day from the tab's history entry, not from the address
plain('CK-59: a reload keeps the picked day as the first column (no test hook)', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/calendar/?view=league&layout=calendar');
  await ready(page);
  await expectWeek(page, '2026-12-11', 'Dec 11 – 17, 2026');
  await pick(page, /^December 23: /);
  await expectWeek(page, '2026-12-23', 'Dec 23 – 29, 2026');
  await page.reload();
  await ready(page);
  await expectWeek(page, '2026-12-23', 'Dec 23 – 29, 2026');
});
