// CK-185 on the public site: the streak pop-up's rows with the scores beside the teams, one row per game, no picture.
import { expect, test } from '@playwright/test';
import { asOf } from '../snapshot';

test('a streak’s rows: "POR 104 @ 107 BOS", then the day and the result, in line', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.clock.setFixedTime(new Date('2026-12-24T15:00:00Z'));
  await asOf(page, '2026-12-24'); // Boston's 10-game streak, Portland the last of them: the owner's case
  await page.goto('/calendar/?view=standings');
  const cell = page.locator('[data-testid="standings-table"] tr[data-team="BOS"] [data-streak]');
  const n = Number((await cell.textContent())!.slice(1));
  expect(n).toBe(10);
  await cell.hover();
  const pop = page.getByTestId('streak-popup');
  await expect(pop.getByTestId('game-line')).toHaveCount(n);
  await expect(pop.getByTestId('streak-row').first().getByTestId('game-line')).toHaveText('POR 104 @ 107 BOS');
  await expect(pop.locator('img')).toHaveCount(0);
  const lefts = (sel: string) => pop.locator(sel).evaluateAll((es) => [...new Set(es.map((e) => Math.round(e.getBoundingClientRect().left)))]);
  for (const sel of ['.ck-gl', '.ck-gl-at', '.ck-streak-date', '.ck-streak-res']) expect(await lefts(sel), sel).toHaveLength(1);
  // a row per game, none beside another
  expect(new Set(await pop.locator('.ck-gl').evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().top)))).size).toBe(n);
});
