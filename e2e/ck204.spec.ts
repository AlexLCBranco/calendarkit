// CK-204: a team's plane or house on the Slate and in the League List says which game of its road trip or homestand this
// is ("3/5"); its pop-up has a square for each game of it.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { rawGames, type RawGame } from './snapshot';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

/** A played game that is `team`'s 3rd of exactly 5 away games in a row (no neutral court, no long break near it). */
function third(): { g: RawGame; tri: string } {
  const season = rawGames.filter((g) => g.gameId.startsWith('0022') && g.homeTeam.teamTricode && g.awayTeam.teamTricode).sort((a, b) => a.gameDateTimeUTC.localeCompare(b.gameDateTimeUTC));
  for (const tri of new Set(season.map((g) => g.homeTeam.teamTricode!))) {
    const own = season.filter((g) => g.homeTeam.teamTricode === tri || g.awayTeam.teamTricode === tri);
    for (let i = 1; i + 5 < own.length; i++) {
      const away = own.slice(i - 1, i + 6).map((g) => g.awayTeam.teamTricode === tri);
      if (away.join() === 'false,true,true,true,true,true,false' && own[i + 4]!.gameStatus === 3) return { g: own[i + 2]!, tri };
    }
  }
  throw new Error('no road trip of 5 played yet');
}
const { g, tri } = third();
const DAY = g.gameDateEst.slice(0, 10);
const open = async (page: Page, query: string) => {
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(`${APP}?${query}&date=${DAY}`);
};

for (const [name, query, row] of [
  ['a Slate card', 'view=league&layout=slate', `.ck-slate-card[data-game-id="${g.gameId}"]`],
  ['a League List row', 'view=league&layout=list', `.ck-league-list .ck-card[data-game-id="${g.gameId}"]`],
] as const)
  test(`${name} of a team on game 3 of 5 reads "3/5", and its pop-up has the five games`, async ({ page }) => {
    await open(page, query);
    const mark = page.locator(`${row} [data-testid="trip"][data-trip="road"]`);
    await expect(mark).toHaveText('3/5');
    await mark.hover();
    const tip = page.getByTestId('tooltip');
    await expect(tip).toContainText(`${tri} · road trip, game 3 of 5`);
    await expect(tip.getByTestId('tip-day')).toHaveCount(5);
    await expect(tip.locator('[data-kind="tonight"]')).toHaveCount(1);
    expect(await tip.getByTestId('tip-day').evaluateAll((es) => es.findIndex((e) => (e as HTMLElement).dataset.kind === 'tonight'))).toBe(2);
    // played: its result and its page
    await expect(tip.locator('a[data-testid="tip-game"][data-result]')).toHaveCount(5);
    // a road trip's map belongs to the Team Calendar's label, not here
    await expect(tip.getByTestId('tip-under')).toHaveCount(0);
  });

test('the count adds no height and no width to a card @size', async ({ page }) => {
  await open(page, 'view=league&layout=slate');
  await expect(page.getByTestId('trip').first()).toBeVisible();
  const size = () => page.locator('.ck-slate-row').evaluateAll((es) => es.map((e) => [e.clientHeight, e.scrollWidth, ...[...e.children].map((c) => Math.round(c.getBoundingClientRect().left))].join()));
  const before = await size();
  await page.addStyleTag({ content: '.ck-fx-count { display: none !important }' });
  expect(await size()).toEqual(before);
});
