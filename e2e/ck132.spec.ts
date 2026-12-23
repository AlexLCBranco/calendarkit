// CK-132: "Options" and "Key" in words in the header; the Key holds the open page's marks, on every page that has any
// and on no other; the time zone, the data's time and the version on the bottom line, orange there when the data is old.

import { expect, test, type Page } from './fixtures';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

const DAY = '2026-12-21';
async function open(page: Page, search: string) {
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(`/calendar/${search}`);
  await expect(page.getByTestId('top-bar')).toBeVisible();
  await expect(page.locator('.ck-root')).not.toContainText('Loading');
}

/** Each page with marks, and one line its key must have. */
const WITH_KEY: Record<string, [string, RegExp]> = {
  slate: [`?view=league&layout=slate&date=${DAY}`, /a game on a big day, such as Christmas/],
  spots: [`?view=league&layout=spots&date=${DAY}`, /more days of rest than the opponent/],
  'all teams list': [`?view=league&layout=list&date=${DAY}`, /a game on a big day, such as Christmas/],
  'league week': [`?view=league&layout=calendar&date=${DAY}`, /3 games in 4 days/],
  'team list': [`?view=team&layout=list&team=BOS&date=${DAY}`, /the 2nd of 5 away games in a row/],
  'team calendar': [`?view=team&layout=calendar&team=BOS&date=${DAY}`, /back-to-back, 1st night/],
  standings: ['?view=standings', /places moved in 7 days/],
  'cup groups': ['?view=cup&cup=standings', /leads its group/],
  'cup bracket': ['?view=cup&cup=bracket', /the wild card/],
  'cup schedule': ['?view=cup&cup=schedule&cl=league&by=group', /it can decide something in the Cup/],
  'cup simulator': ['?view=cup&cup=simulator', /a tie settled by/],
  'cup season': ['?view=cup&cup=history&hs=2024', /its group games/],
};
const WITHOUT_KEY = { notes: '?view=league&layout=notes', 'past season': '?view=standings&season=2016', 'cup history': '?view=cup&cup=history' };

test('Options and Key say what they are; the Key opens the key of the page that is open @size', async ({ page }) => {
  test.setTimeout(120_000);
  const pop = page.getByTestId('key-button-pop');
  for (const [name, [search, line]] of Object.entries(WITH_KEY)) {
    await open(page, search);
    await expect(page.getByTestId('options-button'), name).toHaveText('Options');
    await expect(page.getByTestId('key-button'), name).toHaveText('Key');
    // nothing in the header pushed out by the words (the season strip scrolls)
    expect(await page.getByTestId('top-bar').evaluate((e) => [...e.querySelectorAll('button, input')].filter((b) => !b.closest('.ck-season-strip') && b.getBoundingClientRect().right > document.documentElement.clientWidth).length), name).toBe(0);
    await page.getByTestId('key-button').click();
    await expect(pop, name).toContainText(line);
    const box = (await pop.boundingBox())!;
    expect(box.x, name).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, name).toBeLessThanOrEqual(page.viewportSize()!.height);
  }
});

test('a page with nothing to explain has no Key; moving between pages changes it', async ({ page }) => {
  for (const [name, search] of Object.entries(WITHOUT_KEY)) {
    await open(page, search);
    await expect(page.getByTestId('options-button'), name).toBeVisible();
    await expect(page.getByTestId('key-button'), name).toHaveCount(0);
  }
  await open(page, '?view=standings');
  await page.getByTestId('where-tabs').getByRole('button', { name: 'Slate' }).click();
  await page.getByTestId('key-button').click();
  await expect(page.getByTestId('key-button-pop')).toContainText('on US national TV');
});

test('All teams List: the Key holds the chips of the rows, drawn the same', async ({ page }) => {
  await open(page, `?view=league&layout=list&date=${DAY}`);
  const look = (scope: string) =>
    page.locator(`${scope} .ck-fx-b2b`).first().evaluate((e) => {
      const s = getComputedStyle(e);
      return [s.backgroundColor, s.color, s.borderRadius];
    });
  const row = await look('.ck-card');
  await expect(page.locator('[data-testid="key-button-pop"] .ck-fx-b2b')).toHaveCount(0); // no hidden second set
  await page.getByTestId('key-button').click();
  const pop = page.getByTestId('key-button-pop');
  expect(await look('[data-testid="key-button-pop"]')).toEqual(row);
  for (const chip of ['.ck-fx-b2b', '.ck-fx-chip', '.ck-fx-rest-after', '.ck-fx-rest-before', '.ck-series', '.ck-tv', '.ck-bigday-mark']) await expect(pop.locator(chip).first(), chip).toBeVisible();
  // beside the TV badge's line: the star
  await expect(pop.locator('.ck-key-row', { has: page.locator('.ck-bigday-mark') })).toContainText('a game on a big day, such as Christmas');
});

test('the bottom line: time zone and data time at its left, the version at its right end, over nothing @size', async ({ page }) => {
  await open(page, `?view=league&layout=list&date=${DAY}`);
  const foot = page.getByTestId('site-footer');
  await expect(foot.getByTestId('tz-note')).toHaveText('Times in your time zone (America/Sao_Paulo)');
  await expect(foot.getByTestId('data-updated')).toHaveText(/^Data updated [A-Z][a-z]{2} \d+, \d\d:\d\d$/);
  await expect(foot.getByTestId('site-version')).toHaveText(/^v\d/);
  await expect(page.getByTestId('top-bar').getByText('Data updated')).toHaveCount(0);
  const f = (await foot.boundingBox())!;
  expect(f.y + f.height).toBe(page.viewportSize()!.height);
  expect((await foot.getByTestId('tz-note').boundingBox())!.x).toBeLessThan(20);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  expect(await page.evaluate(() => document.querySelector('.ck-root')!.getBoundingClientRect().bottom)).toBeLessThanOrEqual(f.y);
});

test('old data: orange on the bottom line', async ({ page }) => {
  await page.goto('/calendar/data/schedule.json');
  const time = Date.parse((JSON.parse(await page.locator('body').innerText()) as { meta: { time: string } }).meta.time);
  await page.clock.setFixedTime(time + 40 * 3_600_000);
  await page.goto('/calendar/');
  await expect(page.getByTestId('site-footer').getByTestId('data-updated')).toHaveCSS('color', 'rgb(224, 138, 60)');
  await expect(page.getByTestId('site-footer').getByTestId('stale-banner')).toBeVisible();
});
