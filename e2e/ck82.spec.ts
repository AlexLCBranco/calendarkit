// CK-82: the selection box may start in the page's empty space, not only on the list: the window's margins beside the
// content, the space under the last row. A press on "Load more games" is never a box; a plain click in the margin
// still clears the selection. Every view with the selection: team list / calendar, league list / week, Slate, Cup schedule.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function open(page: Page, query: string) {
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}${query}`);
  await expect(page.locator('.ck-select-area [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** The ids of the games drawn as selected. */
const selected = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ck-select-area [data-game-id]')].filter((e) => getComputedStyle(e).outlineStyle === 'solid').map((e) => e.dataset.gameId!)).then((ids) => [...new Set(ids)]);

/** The on-screen games clear of a list's auto-scroll zones, top to bottom. */
const shown = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.ck-select-area [data-game-id]')]
      .filter((e) => {
        if (e.closest('.ck-team-probe, .ck-capture')) return false;
        const r = e.getBoundingClientRect();
        const c = e.closest('[data-select-scroller]')?.getBoundingClientRect();
        return r.width > 0 && r.top >= 100 && r.bottom <= innerHeight - 10 && (!c || (r.top >= c.top + 60 && r.bottom <= c.bottom - 60));
      })
      .map((e) => ({ id: e.dataset.gameId!, ...e.getBoundingClientRect().toJSON() }) as { id: string; left: number; top: number; right: number; bottom: number }),
  );

async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await page.mouse.up();
}

const count = (page: Page, n: number) => expect(page.getByTestId('selection-count')).toHaveText(`${n} game${n === 1 ? '' : 's'} selected`);

test('Team List: from 40 px left of the list into it, and from under the last row upwards @size', async ({ page }) => {
  await open(page, '?view=team&layout=list&team=BOS');
  const games = await shown(page);
  const [a, b] = [games[0]!, games[2]!];
  const x0 = a.left - 40; // at 1920 wide: in the window's margin, outside the content
  await drag(page, { x: x0, y: a.top + 3 }, { x: b.left + 200, y: b.bottom - 3 });
  expect((await selected(page)).sort()).toEqual([a.id, games[1]!.id, b.id].sort());
  await count(page, 3);

  // a plain click in the margin clears it
  await page.mouse.click(x0, a.top + 3);
  await expect(page.getByTestId('selection-bar')).toHaveCount(0);

  // under "Load more games" (below the last row), dragging up over the last two games
  const more = (await page.getByTestId('load-more').boundingBox())!;
  const rows = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-testid="team-list"] [data-game-id]')].map((e) => ({ id: e.dataset.gameId!, ...e.getBoundingClientRect().toJSON() }) as { id: string; top: number; bottom: number; left: number }),
  );
  const [last2, last] = rows.slice(-2);
  expect(more.y).toBeGreaterThan(last!.bottom);
  await drag(page, { x: more.x - 100, y: more.y + more.height + 30 }, { x: last2!.left + 300, y: last2!.top + 4 });
  expect((await selected(page)).sort()).toEqual([last2!.id, last!.id].sort());
  await count(page, 2);
});

test('a press on "Load more games" is never a box @size', async ({ page }) => {
  await open(page, '?view=team&layout=list&team=BOS');
  const more = (await page.getByTestId('load-more').boundingBox())!;
  const games = await shown(page);
  await page.mouse.move(more.x + more.width / 2, more.y + more.height / 2);
  await page.mouse.down();
  await page.mouse.move(games[0]!.left + 100, games[0]!.top + 4, { steps: 12 });
  await expect(page.getByTestId('marquee')).toBeHidden();
  await page.mouse.up();
  expect(await selected(page)).toEqual([]);
  await expect(page.getByTestId('selection-bar')).toHaveCount(0);
});

for (const [name, query] of [
  ['Team Calendar', '?view=team&layout=calendar&team=BOS&on=2026-12-01'],
  ['League List', '?view=league&layout=list&date=2026-12-14'],
  ['League Week', '?view=league&layout=week&date=2026-12-14'],
  ['Slate', '?view=league&layout=slate&date=2026-12-14'],
  ['Cup Schedule', '?view=cup&cup=schedule&cl=league&by=date'],
] as const)
  test(`${name}: a box from the window's left margin selects the games it touches @size`, async ({ page }) => {
    await open(page, query);
    const left = await page.evaluate(() => document.querySelector('.ck-root')!.getBoundingClientRect().left);
    expect(left).toBeGreaterThan(12);
    const g = (await shown(page))[0]!;
    await drag(page, { x: 6, y: (g.top + g.bottom) / 2 }, { x: g.left + 20, y: (g.top + g.bottom) / 2 + 1 });
    const ids = await selected(page);
    expect(ids).toContain(g.id);
    await count(page, ids.length);
  });
