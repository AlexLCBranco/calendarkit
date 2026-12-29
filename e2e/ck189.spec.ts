// CK-189: a finished game no longer says "Final" beside its score, on any page; overtime says "OT" there. The Slate's rail
// keeps the line (since CK-192 with the start time), so the chips under it are where an unplayed game's are. "Final" stays where it names the game.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { asOf, rawGames } from './snapshot';

const PLAYED = '2026-11-02'; // 15 games, all played

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.clock.setFixedTime(new Date('2026-12-26T15:00:00Z'));
});

/** The page's own words, without the names of a round ("Cup Final", "Finals", "Semifinal", "NBA Cup final"). */
const saysFinal = async (page: Page, root: string) => (await page.locator(root).first().innerText()).replace(/cup finals?|semi-?finals?|quarter-?finals?/gi, '').match(/\bfinal\b.*/gi) ?? [];

const VIEWS: [string, string, string][] = [
  ['Slate', `?view=league&layout=slate&date=${PLAYED}`, '[data-testid="slate"] .ck-slate-card'],
  ['league List', `?view=league&layout=list&date=${PLAYED}`, '.ck-lday .ck-card'],
  ['league Calendar', `?view=league&layout=calendar&date=${PLAYED}`, '.ck-month-game'],
  ['league Grid', `?view=league&layout=grid&date=${PLAYED}`, '.ck-lgrid'],
  ['team List', '?view=team&layout=list&team=BOS', '.ck-team-rows .ck-card'],
  ['team Calendar', '?view=team&layout=calendar&team=BOS', '.ck-day-cell .ck-card'],
];
for (const [name, query, ready] of VIEWS)
  test(`${name}: no "Final" on a played day`, async ({ page }) => {
    await page.goto(`${APP}${query}`);
    await expect(page.locator(ready).first()).toBeVisible();
    expect(await saysFinal(page, 'main, #root')).toEqual([]);
  });

test('the Cup\'s bracket: the round is the Final, the played games have no status word', async ({ page }) => {
  await page.goto(`${APP}?view=cup&cup=bracket`);
  await expect(page.getByTestId('lb-match')).toHaveCount(7);
  const said = await page.locator('span.ck-lb-final').allTextContents();
  expect(said.length).toBeGreaterThan(0);
  for (const s of said) expect(s).toMatch(/^(\d?OT)?$/);
  await expect(page.locator('.ck-lb-colhead-final .ck-lb-round')).toHaveText('Final');
});

// where the first chip under the time is, from the card's top; the same nights before and after they were played
const chips = (page: Page) => page.locator('.ck-slate-card').evaluateAll((cs) => cs.map((c) => [c.getAttribute('data-game-id'), Math.round((c.querySelector('.ck-slate-chips')!.getBoundingClientRect().top - c.getBoundingClientRect().top) * 10) / 10, Math.round(c.getBoundingClientRect().height)]));
for (const [name, url] of [['the Slate page', `${APP}?view=league&layout=slate&date=${PLAYED}`], ['the whiteboard\'s Slate', `${APP}slate.html?date=${PLAYED}&notes=0`]] as const)
  test(`${name}: the chips on the left strip are where they are before the game @size`, async ({ page }) => {
    await page.goto(url);
    await expect(page.getByTestId('slate-status')).toHaveCount(15);
    const ot = new Set(rawGames.filter((g) => /OT/.test((g as unknown as { gameStatusText: string }).gameStatusText)).map((g) => g.gameId));
    for (const c of await page.locator('.ck-slate-card').all()) await expect(c.getByTestId('slate-status')).toHaveText(ot.has((await c.getAttribute('data-game-id'))!) ? /^\d\d:\d\d \d?OT$/ : /^\d\d:\d\d$/);
    const after = await chips(page);
    await asOf(page, PLAYED);
    await page.reload();
    await expect(page.getByTestId('tipoff')).toHaveCount(15);
    expect(after).toEqual(await chips(page));
  });
