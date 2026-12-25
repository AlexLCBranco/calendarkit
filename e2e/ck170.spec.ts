// CK-170: hovering a team's name or logo on a Slate card shows that team's seven games around this one, this one framed in
// the middle; the pop-up stays inside the window, off the other team's row, and its games can be clicked.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { asOf, nightGames, rawGames } from './snapshot';

const DAY = '2026-12-14';
const night = nightGames(DAY);

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths');
  await asOf(page, DAY);
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(`${APP}?view=league&layout=slate`);
  await expect(page.locator('.ck-slate-card')).toHaveCount(night.length);
  await page.evaluate(() => document.fonts.ready);
});

const pop = (page: Page) => page.getByTestId('around-popup');
const row = (page: Page, id: string, side: 'away' | 'home') => page.locator(`.ck-slate-card[data-game-id="${id}"] .ck-slate-row[data-side="${side}"]`);

test('every name on the night: its seven games, this one framed in the middle, inside the window and off the other team @size', async ({ page }) => {
  const view = page.viewportSize()!;
  for (const g of night)
    for (const side of ['away', 'home'] as const) {
      const team = side === 'away' ? g.awayTeam : g.homeTeam;
      const theirs = rawGames.filter((x) => /^00[26]/.test(x.gameId) && [x.awayTeam.teamId, x.homeTeam.teamId].includes(team.teamId)).sort((a, b) => a.gameDateTimeUTC.localeCompare(b.gameDateTimeUTC));
      const at = theirs.findIndex((x) => x.gameId === g.gameId);
      const name = row(page, g.gameId, side).locator('.ck-slate-name');
      await name.scrollIntoViewIfNeeded();
      await page.mouse.move(2, 2);
      await name.hover();
      const cells = pop(page).getByTestId('around-game');
      await expect(cells).toHaveCount(7);
      expect(await cells.evaluateAll((c) => c.map((e) => e.getAttribute('data-game-id')))).toEqual(theirs.slice(at - 3, at + 4).map((x) => x.gameId));
      await expect(cells.nth(3)).toHaveAttribute('data-current', 'true');
      await expect(pop(page).locator('[data-current]')).toHaveCount(1);
      const box = (await pop(page).boundingBox())!;
      expect(box.x, team.teamTricode!).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(view.width);
      expect(box.y + box.height).toBeLessThanOrEqual(view.height);
      // no word of a game wider than its box
      expect(await cells.evaluateAll((c) => c.filter((e) => [...e.querySelectorAll('span')].some((s) => s.getBoundingClientRect().right > e.getBoundingClientRect().right || s.getBoundingClientRect().left < e.getBoundingClientRect().left)).length), team.teamTricode!).toBe(0);
    }
});

test('the frame, the way into the pop-up, a chip under the pointer, a game\'s page, the name\'s own click @size', async ({ page, context }) => {
  const g = night[1]!;
  const name = row(page, g.gameId, 'home').locator('.ck-slate-name');
  // from the logo: the same place as from the name
  await row(page, g.gameId, 'home').locator('.ck-logo-backing').hover();
  await expect(pop(page)).toBeVisible();
  const first = await pop(page).boundingBox();
  await name.hover();
  expect(await pop(page).boundingBox()).toEqual(first);
  // the home team's pop-up is under its row, so the away team stays in sight
  const away = (await row(page, g.gameId, 'away').boundingBox())!;
  expect(first!.y).toBeGreaterThanOrEqual(away.y + away.height);
  const cells = pop(page).getByTestId('around-game');
  const border = (i: number) => cells.nth(i).evaluate((e) => getComputedStyle(e).borderTopColor);
  expect(await border(3)).not.toBe(await border(2));
  const n = (await name.boundingBox())!;
  await page.mouse.move(n.x + n.width / 2, n.y + n.height - 1);
  await page.mouse.move(n.x + n.width / 2, first!.y + 12, { steps: 3 });
  // over the chips it stays: they have no tooltip of their own that would close it
  for (const c of await cells.locator('[data-testid="fatigue"]:not(.ck-fx-empty)').all()) await c.hover();
  await page.waitForTimeout(300);
  await expect(pop(page)).toBeVisible();
  await context.route('https://hoopsjunkie.io/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
  const [tab] = await Promise.all([context.waitForEvent('page'), cells.nth(2).locator('a').click()]);
  expect(tab.url()).toContain('https://hoopsjunkie.io/games/');
  await tab.close();
  await page.mouse.move(2, 2);
  await expect(pop(page)).toHaveCount(0);
  await name.click();
  await expect(page).toHaveURL(new RegExp(`team=${g.homeTeam.teamTricode}`));
  await expect(pop(page)).toHaveCount(0);
});
