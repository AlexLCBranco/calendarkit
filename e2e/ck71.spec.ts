// CK-71: the name "CalendarKit" in the header is a link to the start page (every team's List, today) from every page,
// with no underline on hover; it is a new page, so ← comes back.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only');
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
});

const onStart = async (page: Page) => {
  await expect(page).toHaveURL(/[?&]view=league&layout=list&date=2026-11-15$/);
  await expect(page.getByTestId('top-bar')).toHaveAttribute('data-destination', 'schedule');
};

for (const [from, url, back] of [
  ['Standings', `${APP}?view=standings`, /view=standings/],
  ['a team calendar', `${APP}?view=team&team=BOS&layout=calendar`, /view=team&layout=calendar&team=BOS/],
] as const) {
  test(`from ${from}: the name opens the start page, ← goes back`, async ({ page }) => {
    await page.goto(url);
    const name = page.getByTestId('app-name');
    await expect(name).toHaveText('CalendarKit');
    await expect(name).toHaveAttribute('href', /\/calendar\/?$/);
    await name.hover();
    expect(await name.evaluate((e) => [getComputedStyle(e).textDecorationLine, getComputedStyle(e).cursor])).toEqual(['none', 'pointer']);
    await name.click();
    await onStart(page);
    await page.getByTestId('page-back').click();
    await expect(page).toHaveURL(back);
  });
}
