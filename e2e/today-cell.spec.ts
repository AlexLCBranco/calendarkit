// Today in the Team Calendar, desktop widths: in Month, 1 week and 2 weeks today's cell has the
// today look (CK-74: 2px outline + filled day number) and no other cell has it; it moves at 06:00 (CK-75) with
// the page open (the clock's one timer) and after the tab comes back. The league week view had it already.

import { expect, test, type Page } from './fixtures';

const TODAY = 'rgb(124, 192, 255)'; // --ck-today

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

const highlighted = (page: Page) =>
  page.locator('.ck-team-grid .ck-day-cell').evaluateAll((cells) =>
    cells
      .filter((c) => getComputedStyle(c).outlineColor === 'rgb(124, 192, 255)' && getComputedStyle(c).outlineStyle === 'solid' && getComputedStyle(c.querySelector('.ck-daynum')!).backgroundColor === 'rgb(124, 192, 255)')
      .map((c) => (c as HTMLElement).dataset.date),
  );

test('Month, 1 week, 2 weeks: only today\'s cell, outlined', async ({ page }) => {
  // 15:00 UTC = 12:00 in São Paulo (the projects' zone)
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
  await page.goto('/calendar/?view=team&layout=calendar&team=LAL');
  await expect(page.locator('.ck-team-grid[data-scale]')).toBeVisible();
  expect(await highlighted(page)).toEqual(['2026-11-15']);
  expect(await page.locator('.ck-cell-today').evaluate((c) => getComputedStyle(c).outlineColor)).toBe(TODAY);
  for (const span of ['1 week', '2 weeks']) {
    await page.getByRole('tab', { name: span }).click();
    await expect(page.getByTestId('week-view')).toHaveAttribute('data-span', span === '1 week' ? '1w' : '2w');
    expect(await highlighted(page), span).toEqual(['2026-11-15']);
  }
  // another week: none
  await page.getByLabel('Next 2 weeks').click();
  expect(await highlighted(page)).toEqual([]);
});

test('moves at 06:00 with the page open, in Month and 1 week', async ({ page }) => {
  // 05:58 on Sunday Nov 15 in São Paulo (08:58 UTC): still Saturday night
  await page.clock.install({ time: new Date('2026-11-15T08:58:00Z') });
  await page.goto('/calendar/?view=team&layout=calendar&team=LAL');
  await expect(page.locator('.ck-team-grid[data-scale]')).toBeVisible();
  expect(await highlighted(page)).toEqual(['2026-11-14']);
  await page.clock.runFor('03:00'); // the day's timer fires at 06:00
  await expect.poll(() => highlighted(page)).toEqual(['2026-11-15']);
  await page.getByRole('tab', { name: '1 week' }).click();
  expect(await highlighted(page)).toEqual(['2026-11-15']);
});
