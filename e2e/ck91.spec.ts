// CK-91: on the site's Slate with notes hidden, every card has a narrow column at its right end: the game button on
// top (stay away / one bet beside it when set), the eyes under it opening the marks menu. The card keeps its height;
// only the column's width is added, the same on every card; 3 columns at 1920, 2 at 1280. Notes shown: as before. The
// kit's Slate (the whiteboard widget) never has the column. A watch mark shows as small eyes on the team calendar's
// cells (month, 2 weeks, 1 week, zoom), the Team List's and the League List's rows; unmarked games show nothing.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
// the info-only card (layout.ts slateCardWidth) and the column with its gap (SLATE_STRIP_GAP + SLATE_MARK_COL)
const CARD = 509;
const COL = 6 + 46;
const HEIGHT = 78;

const cards = (page: Page) => page.locator('[data-testid="slate"] .ck-slate-card');
const sizes = (page: Page) => cards(page).evaluateAll((cs) => cs.map((c) => [c.getBoundingClientRect().width, c.getBoundingClientRect().height]));

test.describe('Slate, notes hidden', () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
    await page.clock.setFixedTime(NOW);
    await page.goto('/calendar/?view=league&layout=slate&date=2026-11-15');
    await expect(cards(page).first()).toBeVisible();
    await setNotes(page, false);
  });

  test('every card: the column with the game button on top and the eyes under it; the size is the reference plus the column', async ({ page }, info) => {
    const n = await cards(page).count();
    await expect(page.locator('[data-testid="slate"] [data-testid="mark-col"]')).toHaveCount(n);
    for (const [w, h] of await sizes(page)) {
      expect(w).toBe(CARD + COL);
      expect(h).toBe(HEIGHT);
    }
    // the game button moved out of the away row's "@" cell, into the column's top
    await expect(page.locator('[data-testid="slate"] .ck-slate-at [data-testid="game-menu"]')).toHaveCount(0);
    const card = cards(page).first();
    const col = card.getByTestId('mark-col');
    const [c, menu, eyes, odds] = await Promise.all([col.boundingBox(), col.getByTestId('game-menu').boundingBox(), col.getByTestId('marks-spot').boundingBox(), card.getByTestId('slate-odds').first().boundingBox()]);
    expect(c!.x).toBeGreaterThanOrEqual(odds!.x + odds!.width); // after the odds
    expect(c!.width).toBeLessThan(60);
    expect(menu!.y).toBeLessThan(eyes!.y); // the game button on top, eyes under
    expect(eyes!.height).toBeGreaterThanOrEqual(24); // the note box's size (CK-72), not a small icon
    // the columns of the page: 3 at 1920, 2 at 1280; no sideways scrollbar
    expect(await page.locator('[data-testid="slate"] .ck-slate-grid').getAttribute('data-cols')).toBe(info.project.name === 'desktop-xl' ? '3' : '2');
    expect(await page.getByTestId('slate').evaluate((s) => s.scrollWidth <= s.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test('the eyes open the marks menu; a mark sticks after a reload; stay away / one bet show on the top line', async ({ page }) => {
    const card = cards(page).nth(1);
    const id = await card.getAttribute('data-game-id');
    const before = await sizes(page);
    await card.getByTestId('marks-spot').click();
    const menu = page.getByTestId('marks-menu');
    await expect(menu).toBeVisible();
    await menu.getByTestId('mark-watched-rec').click();
    await menu.getByTestId('mark-stay-away').click();
    await menu.getByTestId('mark-one-bet').click();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    const again = page.locator(`[data-testid="slate"] .ck-slate-card[data-game-id="${id}"]`);
    await expect(again.locator('[data-testid="mark-col"] [data-mark="eyes"]')).toHaveAttribute('data-state', 'watched-rec');
    await expect(again.getByTestId('markcol-away')).toBeVisible();
    await expect(again.getByTestId('markcol-bet')).toBeVisible();
    expect(await sizes(page)).toEqual(before);
    await page.reload();
    await expect(cards(page).first()).toBeVisible();
    await setNotes(page, false);
    await expect(again.locator('[data-testid="mark-col"] [data-mark="eyes"]')).toHaveAttribute('data-state', 'watched-rec');
    await expect(again.getByTestId('markcol-away')).toBeVisible();
    // an unmarked card: faint eyes, nothing on the top line
    await expect(cards(page).nth(0).locator('[data-testid="mark-col"] .ck-mark-faint')).toHaveCount(1);
    await expect(cards(page).nth(0).locator('[data-testid^="markcol-"]')).toHaveCount(0);
    expect(await sizes(page)).toEqual(before);
  });

  test('notes shown: no column, the game button back in the "@" cell', async ({ page }) => {
    await setNotes(page, true);
    await expect(page.locator('[data-testid="mark-col"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="slate"] .ck-slate-at [data-testid="game-menu"]').first()).toBeVisible();
  });
});

test('the kit Slate (the whiteboard widget) has no column', async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only');
  await page.clock.setFixedTime(NOW);
  await page.goto(`${APP}slate.html?date=2026-11-16&notes=0`);
  await expect(page.locator('.ck-slate-card').first()).toBeVisible();
  await expect(page.locator('[data-testid="mark-col"]')).toHaveCount(0);
  expect((await page.locator('.ck-slate-card').first().boundingBox())!.width).toBe(CARD);
});

// part 2: the watch marks on the calendars and lists, read-only
const MARKED = { 'watched-live': 'Watched live', 'will-rec': 'Will watch recorded' } as const;

async function seed(page: Page, marks: Record<string, string[]>) {
  await page.addInitScript((m) => {
    const notes = Object.fromEntries(Object.entries(m).map(([id, k]) => [id, { pre: '', live: '', post: '', shown: 'pre', marks: k }]));
    localStorage.setItem('ck:notes:v1', JSON.stringify(notes));
  }, marks);
}

/** BOS's games of 2026-11 from the page's data (the first two marked). */
const bosGames = (page: Page) =>
  page.evaluate(async () => {
    const r = await fetch(new URL('data/schedule.json', document.baseURI)).then((x) => x.json());
    return (r.leagueSchedule.gameDates as { games: { gameId: string; gameDateEst: string; homeTeam: { teamTricode: string }; awayTeam: { teamTricode: string } }[] }[])
      .flatMap((d) => d.games)
      .filter((g) => /^002/.test(g.gameId) && g.gameDateEst.startsWith('2026-11-1') && (g.homeTeam.teamTricode === 'BOS' || g.awayTeam.teamTricode === 'BOS'))
      .map((g) => ({ id: g.gameId, date: g.gameDateEst.slice(0, 10) }));
  });

test('a watch mark shows on the team calendar (month, 2 weeks, 1 week, zoom), the Team List and the League List', async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the week views and zoom');
  await page.clock.setFixedTime(NOW);
  await page.goto('/calendar/?view=team&layout=calendar&team=BOS&date=2026-11-12');
  const games = await bosGames(page);
  expect(games.length).toBeGreaterThanOrEqual(3);
  const [a, b, c] = games as [{ id: string; date: string }, { id: string; date: string }, { id: string; date: string }];
  // a: watched live, b: will watch recorded, c: stay away only (not shown here)
  await seed(page, { [a.id]: ['watched-live'], [b.id]: ['will-rec', 'part-2h'], [c.id]: ['stay-away', 'one-bet'] });
  const check = async (where: string) => {
    const at = (id: string) => page.locator(`.ck-card[data-game-id="${id}"]`).first();
    await expect(at(a.id), where).toBeVisible();
    const ma = at(a.id).getByTestId('watch-mark');
    await expect(ma, where).toHaveAttribute('data-state', 'watched-live');
    await expect(ma).toHaveAttribute('data-tip', MARKED['watched-live']);
    await expect(at(b.id).getByTestId('watch-mark'), where).toHaveAttribute('data-state', 'will-rec');
    await expect(at(b.id).getByTestId('watch-mark')).toHaveAttribute('data-tip', `${MARKED['will-rec']} · 2H only`);
    await expect(at(c.id).getByTestId('watch-mark'), where).toHaveCount(0);
    // inside its card, over nothing else of it
    const over = await at(a.id).evaluate((card) => {
      const m = card.querySelector('[data-testid="watch-mark"]')!;
      const r = m.getBoundingClientRect();
      const cr = card.getBoundingClientRect();
      if (r.right > cr.right + 0.5 || r.bottom > cr.bottom + 0.5 || r.left < cr.left - 0.5 || r.top < cr.top - 0.5) return ['outside'];
      return [...card.querySelectorAll('*')]
        .filter((e) => !m.contains(e) && e.children.length === 0 && e.getClientRects().length && !e.closest('.ck-copy-hover'))
        .filter((e) => {
          const q = e.getBoundingClientRect();
          return q.width > 0 && q.left < r.right - 0.5 && q.right > r.left + 0.5 && q.top < r.bottom - 0.5 && q.bottom > r.top + 0.5;
        })
        .map((e) => e.className.toString());
    });
    expect(over, where).toEqual([]);
  };
  const heights = () => page.locator(`.ck-card[data-game-id="${a.id}"]`).first().evaluate((e) => e.getBoundingClientRect().height);
  for (const [where, q] of [
    ['month', `view=team&layout=calendar&team=BOS&on=${a.date}`],
    ['2 weeks', `view=team&layout=calendar&team=BOS&span=2w&on=${a.date}`],
    ['1 week', `view=team&layout=calendar&team=BOS&span=1w&on=${a.date}`],
    ['zoom', `view=team&layout=calendar&team=BOS&zoom=${a.date}..${c.date}`],
    ['Team List', `view=team&layout=list&team=BOS&on=${a.date}`],
    ['League List', `view=league&layout=list&date=${a.date}`],
  ] as const) {
    await page.goto(`/calendar/?${q}`);
    // the League List shows one day: b and c are on other days there
    if (where === 'League List') {
      const m = page.locator(`.ck-card[data-game-id="${a.id}"]`).first().getByTestId('watch-mark');
      await expect(m).toHaveAttribute('data-state', 'watched-live');
      // the day's unmarked games show nothing
      await expect(page.getByTestId('watch-mark')).toHaveCount(1);
      continue;
    }
    await check(where);
  }
  // no row grows: the Team List row with the mark is as tall as without it
  const marked = await heights();
  await page.evaluate(() => localStorage.removeItem('ck:notes:v1'));
  await page.addInitScript(() => localStorage.removeItem('ck:notes:v1'));
  await page.reload();
  await expect(page.locator(`.ck-card[data-game-id="${a.id}"]`).first()).toBeVisible();
  await expect(page.getByTestId('watch-mark')).toHaveCount(0);
  expect(await heights()).toBe(marked);
});
