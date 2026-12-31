// CK-199 on the public site: a stretch chip's corner says which game of the stretch this one is, on the Slate and in the
// team calendar's cells, where the mark stands inside the cell's line.
import { expect, test, type Page } from '@playwright/test';

const DAY = '2026-11-13'; // Memphis' 2nd game of its 7in11, New Orleans' 5th of its own
const open = async (page: Page, query: string) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(`/calendar/?${query}`);
};
const marks = (es: Element[]) => es.map((e) => getComputedStyle(e, '::after').content.replace(/"/g, ''));

test('the Slate card', async ({ page }) => {
  await open(page, `view=league&layout=slate&date=${DAY}`);
  const chips = page.locator('.ck-slate-card', { hasText: 'Grizzlies' }).locator('.ck-fx-chip');
  await expect(chips).toHaveText(['7in11', '7in11']);
  expect(await chips.evaluateAll(marks)).toEqual(['2', '5']);
});

test('the team calendar', async ({ page }) => {
  await open(page, `view=team&layout=calendar&team=MEM`);
  const chip = page.locator(`.ck-day-cell[data-date="${DAY}"]`).getByTestId('opp-tif');
  await expect(chip).toBeVisible();
  expect(await chip.evaluateAll(marks)).toEqual(['5']);
});
