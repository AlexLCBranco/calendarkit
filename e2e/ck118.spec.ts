// CK-118: Dec 24 carries a "Christmas Eve" label wherever days are labelled; the header's count stays on Christmas.

import { expect, test } from './fixtures';

const WHY = 'Christmas Eve: the NBA plays no games tonight, everybody is at home';

test('CK-118: the empty Thu 24 column of the Dec 18–24 week says "Christmas Eve"; the header counts to Christmas @size', async ({ page }, info) => {
  await page.clock.setFixedTime(new Date('2026-12-18T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=calendar&date=2026-12-18');
  const cell = page.locator('.ck-week-view [data-date="2026-12-24"]');
  await expect(cell).toHaveAttribute('data-count', '0');
  const label = cell.getByTestId('big-day');
  await expect(label).toHaveText('Christmas Eve · in 6 days');
  // the whole label is readable in the column (a 1280 window cuts it with "…", as any long label there)
  if (info.project.name === 'desktop-xl') expect(await label.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  await expect(page.locator('.ck-next-bigday')).toHaveText('Christmas in 7 days');
  await label.hover();
  await expect(page.getByTestId('tooltip')).toContainText(WHY);
  await page.mouse.move(2, 2);
  await page.screenshot({ path: `test-output/ck118/week-${info.project.name}.png` });

  // a click opens that day's Slate, labelled too
  await label.click();
  await expect(page.getByTestId('no-games')).toContainText('No games on Thursday, December 24');
  await expect(page.getByTestId('no-games').getByTestId('big-day')).toHaveText('Christmas Eve');
  await page.screenshot({ path: `test-output/ck118/slate-${info.project.name}.png` });

  // the League List on that day
  await page.goto('/calendar/?view=league&layout=list&date=2026-12-24');
  await expect(page.getByTestId('no-games').getByTestId('big-day')).toHaveText('Christmas Eve');

  // the team calendar's Dec 24
  await page.goto('/calendar/?view=team&layout=calendar&team=BOS&date=2026-12-18');
  await expect(page.locator('.ck-team-grid [data-date="2026-12-24"]').getByTestId('big-day')).toHaveText('Christmas Eve');
});
