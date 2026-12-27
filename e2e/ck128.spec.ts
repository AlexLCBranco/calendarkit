// CK-128: a link to an earlier day (a copied address with `date=`) opens that day on a fresh load, on the league List,
// Calendar and Slate, and keeps the address; a visit with no `date=` still opens on today. Playwright's plain `test`,
// not ./fixtures (whose init script hands a URL's date to the app), so the page sees what a person's browser does.
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once, at 1920 px'));

const NOW = new Date('2026-12-20T15:00:00Z'); // Sunday, December 20 (São Paulo: noon)
async function ready(page: Page) {
  await expect(page.getByTestId('top-bar')).toBeVisible();
  await page.waitForFunction(() => !!document.querySelector('[data-game-id]'));
}
const date = (page: Page) => new URL(page.url()).searchParams.get('date');

test('a fresh load of a link to a past day shows that day and keeps the address (List, Slate, Calendar)', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  for (const layout of ['list', 'slate'] as const) {
    await page.goto(`/calendar/?view=league&layout=${layout}&date=2026-12-19`);
    await ready(page);
    await expect(page.getByTestId('day-title')).toHaveText(/Dec(ember)? 19/);
    await expect(page.locator('[data-game-id]').first()).toBeVisible();
    expect(date(page)).toBe('2026-12-19');
    expect(new URL(page.url()).searchParams.get('layout')).toBe(layout);
  }
  await page.goto('/calendar/?view=league&layout=calendar&date=2026-12-12');
  await ready(page);
  await expect(page.getByTestId('period-title')).toHaveText(/^Dec 12 – 18, 2026/);
  expect(date(page)).toBe('2026-12-12');
});

test('no date in the link: today', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/calendar/?view=league&layout=list');
  await ready(page);
  await expect(page.getByTestId('day-title')).toHaveText(/Dec(ember)? 20/);
  expect(date(page)).toBeNull(); // CK-186: today is not named
});
