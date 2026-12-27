// CK-185: the streak pop-up's rows read "POR 104 @ 107 BOS" — the scores beside the teams, the winner's side bold —
// then the day and "W +3"; tricodes, scores and "@" line up down the pop-up. The Standings cells' games read the same.
import { expect, test, type Locator } from './fixtures';
import { APP } from './app';
import { asOf } from './snapshot';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

const ROW = /^[A-Z]{3} \d+ [@N] \d+ [A-Z]{3}$/;
/** The left edge (tricode, "@") or right edge (away score) of every row's part: one value when they line up. */
const edges = (pop: Locator, sel: string, side: 'left' | 'right') => pop.locator(sel).evaluateAll((es, side) => [...new Set(es.map((e) => Math.round(e.getBoundingClientRect()[side])))], side);

test('a streak’s rows: the scores beside the teams, the columns in line @size', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T15:00:00Z'));
  await asOf(page, '2026-12-24'); // Boston's 10-game streak, Portland the last of them: the owner's case
  await page.goto(`${APP}?view=standings`);
  // Boston's cell: the owner's case
  const cell = page.locator('[data-testid="standings-table"] tr[data-team="BOS"] [data-streak]');
  const n = Number((await cell.textContent())!.slice(1));
  expect(n).toBe(10);
  await cell.hover();
  const pop = page.getByTestId('streak-popup');
  const lines = pop.getByTestId('game-line');
  await expect(lines).toHaveCount(n);
  await expect(pop.getByTestId('streak-row').first().getByTestId('game-line')).toHaveText('POR 104 @ 107 BOS');
  for (const t of await lines.allTextContents()) expect(t.trim()).toMatch(ROW);
  await expect(pop.locator('.ck-streak-res').first()).toHaveText(/^[WL] [+−]\d+$/);
  for (const [sel, side] of [['.ck-gl-away', 'left'], ['.ck-gl-as', 'right'], ['.ck-gl-at', 'left'], ['.ck-gl-hs', 'left'], ['.ck-gl-home', 'right'], ['.ck-streak-date', 'left'], ['.ck-streak-res', 'left']] as const) expect(await edges(pop, sel, side), sel).toHaveLength(1);
  // no part wider than its place
  expect(await lines.evaluateAll((ls) => ls.flatMap((l) => [...l.children].map((c, i, all) => (all[i + 1] ? all[i + 1]!.getBoundingClientRect().left - c.getBoundingClientRect().right : 0))).filter((gap) => gap < -0.5))).toEqual([]);
});
