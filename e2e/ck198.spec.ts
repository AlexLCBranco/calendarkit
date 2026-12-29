// CK-198: a click on a game's square in the Standings opens the row team's month with that game ringed for about three
// seconds; back returns to the Standings at the same scroll.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { asOf } from './snapshot';

const DAY = '2026-12-29';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'Standings is desktop only');
  await asOf(page, DAY);
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
});
const squares = (page: Page, tri: string) => page.locator(`tr[data-team="${tri}"] [data-testid="st-square"]`);
const ringed = (page: Page) => page.locator('.ck-day-cell[data-flash]');
const top = (page: Page) => page.getByTestId('standings').evaluate((e) => [e.scrollTop, document.documentElement.scrollTop]);

test('a past and a coming square: the team’s month with that game ringed and in view; back: the Standings where they were @size', async ({ page }) => {
  // a low window: the table scrolls
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 520 });
  await page.goto(`${APP}?view=standings`);
  await expect(squares(page, 'SAS')).toHaveCount(8);
  for (const [tri, n, played] of [['WAS', 0, true], ['WAS', 7, false], ['SAC', 7, false]] as const) {
    const square = squares(page, tri).nth(n);
    await square.scrollIntoViewIfNeeded();
    const before = await top(page);
    expect(before[0]! + before[1]!).toBeGreaterThan(0);
    const id = (await square.getAttribute('data-game-id'))!;
    await square.click();
    await expect(page).toHaveURL(new RegExp(`view=team.*team=${tri}`));
    await expect(page.getByTestId('team-month-head')).toBeVisible();
    await expect(ringed(page)).toHaveCount(1);
    await expect(ringed(page).locator(`[data-game-id="${id}"]`).first()).toBeVisible();
    await expect(ringed(page)).toBeInViewport({ ratio: 0.99 });
    expect(await ringed(page).evaluate((e, d) => (e as HTMLElement).dataset.date! < d, DAY)).toBe(played);
    await expect(ringed(page)).not.toHaveAttribute('data-outside', /./);
    await page.waitForTimeout(1500);
    await expect(ringed(page)).toHaveCount(1);
    await expect(ringed(page)).toHaveCount(0, { timeout: 3000 });
    await page.goBack();
    await expect(squares(page, tri)).toHaveCount(8);
    await expect.poll(() => top(page)).toEqual(before);
  }
});

test('from the 2-week view with TV games only on: still the month, the game shown', async ({ page }) => {
  await page.goto(`${APP}?view=team&layout=calendar&team=BOS&span=2w&tv=1`);
  await expect(page.getByTestId('week-view')).toBeVisible();
  await page.getByRole('button', { name: 'Standings' }).or(page.getByRole('tab', { name: 'Standings' })).first().click();
  const all = squares(page, 'WAS');
  await expect(all).toHaveCount(8);
  const id = (await all.nth(4).getAttribute('data-game-id'))!;
  await all.nth(4).click();
  await expect(page.getByTestId('team-month-head')).toBeVisible();
  await expect(ringed(page).locator(`[data-game-id="${id}"]`).first()).toBeVisible();
});
