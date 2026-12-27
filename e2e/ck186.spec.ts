// CK-186: an address saved while looking at today opens on today the day after too; Share's link keeps the day; the tab's
// title says "Today". Playwright's plain `test`, not ./fixtures (whose init script hands a URL's date to the app).
import { expect, test, type Browser, type Page } from '@playwright/test';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once, at 1920 px'));

const at = (day: string) => new Date(`${day}T15:00:00Z`); // São Paulo: noon
async function ready(page: Page) {
  await expect(page.getByTestId('top-bar')).toBeVisible();
  await page.waitForFunction(() => !!document.querySelector('[data-game-id], [data-grid-game]'));
}
const date = (page: Page) => new URL(page.url()).searchParams.get('date');
/** The address opened as a bookmark is: a browser of its own, on another day. */
async function openOn(browser: Browser, day: string, url: string) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, timezoneId: 'America/Sao_Paulo' });
  await context.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  const page = await context.newPage();
  await page.clock.setFixedTime(at(day));
  await page.goto(url);
  await ready(page);
  return { page, close: () => context.close() };
}

test('saved on Dec 26, opened on Dec 27: the next day’s games (landing page, Slate, seven days, Grid)', async ({ page, browser }) => {
  await page.clock.setFixedTime(at('2026-12-26'));
  for (const [path, part, title] of [['', 'day-title', /27$/], ['?view=league&layout=slate', 'day-title', /27$/], ['?view=league&layout=calendar', 'period-title', /^Dec 27/], ['?view=league&layout=grid', 'period-title', /^Dec 27/]] as const) {
    await page.goto(`/calendar/${path}`);
    await ready(page);
    await expect(page).toHaveTitle(/ · Today — CalendarKit$/);
    expect(date(page), path).toBeNull();
    const next = await openOn(browser, '2026-12-27', page.url());
    await expect(next.page.getByTestId(part)).toHaveText(title);
    await expect(next.page).toHaveTitle(/ · Today — CalendarKit$/);
    expect(date(next.page), path).toBeNull();
    await next.close();
  }
});

test('another day keeps its date, also after ← →; a reload keeps the page; a team’s month', async ({ page }) => {
  await page.clock.setFixedTime(at('2026-12-26'));
  await page.goto('/calendar/');
  await ready(page);
  await page.getByLabel('Next day').click();
  await expect(page).toHaveTitle('League · Dec 27 — CalendarKit');
  expect(date(page)).toBe('2026-12-27');
  await page.reload();
  await ready(page);
  await expect(page).toHaveTitle('League · Dec 27 — CalendarKit');
  await page.getByTestId('today').click();
  await expect(page).toHaveTitle('League · Today — CalendarKit');
  expect(date(page)).toBeNull();
  await page.reload();
  await ready(page);
  await expect(page.getByTestId('day-title')).toHaveText(/26$/);
  await page.goBack();
  await expect(page).toHaveTitle('League · Dec 27 — CalendarKit');
  expect(date(page)).toBe('2026-12-27');
  await page.goForward();
  await expect(page).toHaveTitle('League · Today — CalendarKit');
  expect(date(page)).toBeNull();
  await page.goto('/calendar/?view=team&layout=calendar&team=BOS');
  await ready(page);
  await expect(page).toHaveTitle('BOS schedule · Today — CalendarKit');
  expect(date(page)).toBeNull();
  await page.getByTestId('side-next').click();
  await expect(page).toHaveTitle('BOS schedule · Jan 2027 — CalendarKit');
  expect(date(page)).toBe('2027-01-01');
});

test('left open past 06:00: tomorrow’s page becomes today’s, and ← to yesterday’s "today" names its day', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-27T08:58:00Z') }); // 05:58 in São Paulo: still Dec 26
  await page.goto('/calendar/?view=league&layout=slate');
  await ready(page);
  await expect(page).toHaveTitle('Slate · Today — CalendarKit');
  await page.getByTestId('where-tabs').getByRole('button', { name: 'Schedule', exact: true }).click();
  await page.getByLabel('Next day').click();
  await expect(page).toHaveTitle('League · Dec 27 — CalendarKit');
  await page.clock.runFor('03:00');
  await expect(page).toHaveTitle('League · Today — CalendarKit');
  expect(date(page)).toBeNull();
  await page.goBack();
  await expect(page).toHaveTitle('Slate · Dec 26 — CalendarKit');
  expect(date(page)).toBe('2026-12-26');
});

test('Share’s link made today still opens that day tomorrow', async ({ page, browser, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.setFixedTime(at('2026-12-26'));
  await page.goto('/calendar/?view=league&layout=slate');
  await ready(page);
  await page.getByTestId('share-button').click();
  const line = page.getByTestId('share-link');
  await line.click();
  await expect(line).toHaveText('Copied ✓');
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(url).searchParams.get('on')).toBe('2026-12-26');
  const next = await openOn(browser, '2026-12-27', url);
  await expect(next.page.getByTestId('day-title')).toHaveText(/26$/);
  await expect(next.page).toHaveTitle('Slate · Dec 26 — CalendarKit');
  expect(date(next.page)).toBe('2026-12-26');
  await next.close();
});
