// CK-145: a team's place in the standings ("12th E" on a league list row, "1st in the East" beside a team's name) opens
// Standings with that team's row highlighted.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'Standings is desktop only');
  await page.clock.setFixedTime(new Date('2026-12-15T15:00:00Z'));
});

const marked = (page: Page) => page.locator('[data-testid="standings-table"] tr[aria-current="true"]');
/** One row is highlighted, `team`'s, in view and unlike its neighbours. */
async function highlights(page: Page, team: string) {
  await expect(marked(page)).toHaveCount(1);
  await expect(marked(page)).toHaveAttribute('data-team', team);
  await expect(marked(page)).toBeInViewport();
  const bg = (sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(await bg(`tr[data-team="${team}"] > td`)).toBe('rgba(78, 161, 255, 0.16)');
  expect(await bg(`[data-testid="standings-table"] tbody tr:not([aria-current]) > td`)).not.toBe('rgba(78, 161, 255, 0.16)');
}

test('a click on a list row’s place opens Standings with the team highlighted; back returns, forward brings it back @size', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=list&date=2026-12-10`);
  const row = page.locator('[data-testid="league-list"] .ck-card').nth(1);
  let last = '';
  for (const i of [0, 1]) {
    const team = (await row.locator('.ck-team').nth(i).innerText()).trim();
    const place = row.getByTestId('row-pos').nth(i);
    await expect(place).toHaveText(/^\d+(st|nd|rd|th) [EW]$/);
    await place.click();
    await highlights(page, team);
    last = team;
    await expect(page).toHaveURL(new RegExp(`view=standings.*team=${team}`));
    await page.goBack();
    await expect(row).toBeVisible();
  }
  await page.goForward();
  await highlights(page, last);
  // Standings opened from the menu, after leaving it: nobody highlighted
  await page.getByRole('button', { name: 'Schedule', exact: true }).first().click();
  await page.getByRole('button', { name: 'Standings', exact: true }).first().click();
  await expect(page.getByTestId('standings')).toBeVisible();
  await expect(marked(page)).toHaveCount(0);
});

test('the place beside a team’s name does the same: its List, its Calendar', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.goto(`${APP}?view=team&layout=list&team=DET`);
  await expect(page.getByTestId('team-pos')).toHaveText(/ in the East$/);
  await page.getByTestId('team-pos').click();
  await highlights(page, 'DET');
  await page.goto(`${APP}?view=team&layout=calendar&team=LAL`);
  await page.getByTestId('tmh-place').click();
  await highlights(page, 'LAL');
});

test('its address opens the same page, and it is this season’s full tables whatever was left open @size', async ({ page }) => {
  await page.goto(`${APP}?view=standings&team=MIA`);
  await highlights(page, 'MIA');
  await page.getByTestId('race-toggle').click();
  await expect(marked(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Schedule', exact: true }).first().click();
  await page.getByRole('button', { name: 'All teams', exact: true }).first().click();
  await page.locator('[data-testid="league-list"] [data-testid="row-pos"]:not(:empty)').first().click();
  await expect(marked(page)).toHaveCount(1);
  // the row's link opens a new tab on the same address
  await page.goBack();
  const a = page.locator('[data-testid="league-list"] a[data-testid="row-pos"]').first();
  await expect(a).toHaveAttribute('href', /\?view=standings&team=[A-Z]{3}$/);
});
