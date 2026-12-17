// CK-109 against the built app: on Spots, the stretch / road trip / homestand pop-up shows each game in its square,
// the same as the twin pop-up on the team's calendar (the cells carried no game ids, so the strip had no matchups).
import { expect, test, type Locator, type Page } from './fixtures';
import { APP } from './app';

const DAY = '2026-12-16';
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'desktop widths');
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
});

const openSpots = async (page: Page) => {
  await page.goto(`${APP}?view=league&layout=spots&date=${DAY}`);
  await expect(page.getByTestId('spots-table')).toBeVisible();
};
/** Hover `el`, wait for its strip; each square: [date, kind, the square's text]. */
const strip = async (page: Page, el: Locator) => {
  await page.mouse.move(5, 5);
  await expect(page.getByTestId('tooltip')).toHaveCount(0);
  await el.scrollIntoViewIfNeeded();
  await el.hover();
  const tip = page.getByTestId('tooltip');
  await expect(tip.getByTestId('tip-days')).toBeVisible();
  return tip.locator('.ck-tip-day').evaluateAll((days) => days.map((d) => [d.getAttribute('data-date'), d.getAttribute('data-kind'), d.querySelector('.ck-tip-sq')!.textContent!.trim()]));
};

test('the homestand pop-up on Spots: the same squares as on the team’s calendar, every game day filled, linked', async ({ page, context }) => {
  await openSpots(page);
  const home = page.locator('.ck-spots-run .ck-spot-home').first();
  const team = await home.evaluate((e) => e.closest('tr')!.getAttribute('data-team'));
  const spots = await strip(page, home);
  // no game-day square is empty; rest days stay empty
  expect(spots.length).toBeGreaterThanOrEqual(2);
  for (const [, kind, text] of spots) {
    if (kind === 'rest') expect(text).toBe('');
    else expect(text).toMatch(/^(vs|@|N) [A-Z]{3}/);
  }
  // a click on a square has the game's link (hoopsjunkie)
  const squares = page.getByTestId('tooltip').locator('a[data-testid="tip-game"]');
  expect(await squares.count()).toBe(spots.filter(([, k]) => k !== 'rest').length);
  await squares.first().hover();
  await expect(page.getByTestId('tooltip')).toBeVisible();
  await context.route('https://hoopsjunkie.io/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
  const [tab] = await Promise.all([context.waitForEvent('page'), squares.first().click()]);
  expect(tab.url()).toMatch(/^https:\/\/hoopsjunkie\.io\/games\/2026-\d\d-\d\d\/[a-z]{3}-vs-[a-z]{3}$/);
  await tab.close();

  // the twin: that team's calendar, the homestand label of tonight's game
  await page.goto(`${APP}?view=team&layout=calendar&team=${team}&date=${DAY}`);
  const label = page.locator(`[data-testid="run-label"][data-run="home"][data-tip-days*="${DAY}:t"]`).first();
  expect(await strip(page, label)).toEqual(spots);
});

test('every pop-up with a day strip on Spots shows its games (B2B, stretch, road trip, homestand)', async ({ page }) => {
  await openSpots(page);
  const els = page.locator('[data-testid="spots-table"] [data-tip-days]');
  const n = await els.count();
  expect(n).toBeGreaterThan(5);
  for (let i = 0; i < n; i++) {
    const el = els.nth(i);
    for (const [date, kind, text] of await strip(page, el)) if (kind !== 'rest') expect(text, `${await el.getAttribute('data-tip')} ${date}`).toMatch(/^(vs|@|N) [A-Z]{3}/);
  }
});
