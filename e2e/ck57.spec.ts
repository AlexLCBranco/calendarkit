// CK-57: the tab title on the schedule and on the Slate carries the name as "CalendarKit" (after the page's own part,
// as every title has since v1.62.0), and so does the header.
import { expect, test } from './fixtures';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

test('schedule and Slate: the tab title and the header say "CalendarKit"', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=list&date=2026-11-15');
  await expect(page).toHaveTitle(/ — CalendarKit$/);
  await expect(page.getByTestId('app-name')).toHaveText('CalendarKit');
  await page.goto('/calendar/?view=league&layout=slate&date=2026-11-15');
  await expect(page).toHaveTitle(/^Slate · .* — CalendarKit$/);
  await expect(page.getByTestId('app-name')).toHaveText('CalendarKit');
});
