// CK-166 on the public site: a team calendar's day number opens that day's games of every team.

import { expect, test } from '@playwright/test';

test('a team\'s month: "23" opens All teams › List on Dec 23, ← returns', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto('/calendar/?view=team&layout=calendar&team=BOS&on=2026-12-01');
  const n = page.locator('.ck-team-grid [data-day-link="2026-12-23"]');
  await expect(n).toHaveAttribute('title', 'All games on Wed, Dec 23');
  await n.click();
  await expect(page).toHaveURL(/view=league&layout=list&date=2026-12-23/);
  await expect(page.locator('[data-day="2026-12-23"]').first()).toBeInViewport();
  await page.getByTestId('page-back').click();
  await expect(page.getByTestId('team-month-head')).toContainText('December 2026');
});
