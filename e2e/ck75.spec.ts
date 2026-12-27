// CK-75: "today" turns over at 06:00 local, not at midnight. At 00:20 on 13 Dec (the owner's case, CLE – GSW of the
// 12th still on), the 12th is today: today's cell in a team's calendar, the day a fresh visit opens on, the Slate's day.
import { expect, test } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

test('00:20: yesterday is today; at 06:00 the day turns', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-13T03:20:00Z')); // 00:20 in São Paulo (the projects' zone)
  await page.goto(`${APP}?view=team&layout=calendar&team=CLE`);
  await expect(page.locator('.ck-team-grid .ck-cell-today')).toHaveAttribute('data-date', '2026-12-12');
  await page.goto(`${APP}?view=league&layout=list`);
  await expect(page.getByTestId('day-title')).toHaveText('Sat, Dec 12');
  await page.goto(`${APP}?view=league&layout=slate`);
  await expect(page).toHaveTitle('Slate · Today — CalendarKit');
  await expect(page.getByTestId('day-title')).toHaveText('Sat, Dec 12');
  await expect(page).not.toHaveURL(/date=/); // today is not named (CK-186)
  await page.clock.setFixedTime(new Date('2026-12-13T09:00:00Z')); // 06:00
  await page.goto(`${APP}?view=team&layout=calendar&team=CLE`);
  await expect(page.locator('.ck-team-grid .ck-cell-today')).toHaveAttribute('data-date', '2026-12-13');
});
