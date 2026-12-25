// CK-106: a game with a note gets a small "N" mark (three dots: which spaces have text) wherever the game is drawn
// outside the Slate card: the team calendar (month, 2 weeks, 1 week, zoom), the Team and League Lists, both matchup
// views, the stretch / series / streak pop-ups, the Cup schedule (the Cup standings' squares: a Notes line in their hover), the Spots page.
// Hover reads the note, a click pins it and edits it in place (the Slate's store: the Slate shows the edit); "+ note"
// in a game's Share menu starts one; "Note marks" off hides every mark; no cell grows; copies leave it out.
import { expect, test, type Locator, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
// BOS 119 @ 80 CHA, Fri Nov 6 2026: final, a Cup East Group C game, the first game of a road trip, a W streak
const G = '0022600026';
const DAY = '2026-11-06';
const KEY = 'ck:notes:v1';

const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
const markOf = (scope: Page | Locator, id = G) => scope.locator(`[data-testid="note-mark"][data-note-mark="${id}"]`);

/** The mark is drawn (not "no room"), its dots say PRE and POST, and it covers no text of its box. */
async function shows(m: Locator, where: string) {
  await expect(m, where).toBeVisible();
  await expect(m, where).toHaveAttribute('data-dots', 'pre post');
  await expect(m.locator('.ck-note-dots i[data-on]'), where).toHaveCount(2);
  await expect(m.locator('.ck-note-dots i[data-slot="live"][data-on]'), where).toHaveCount(0);
  await expect(m, where).toHaveAttribute('data-capture-exclude', 'true');
}

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate, the Cup and the matchup pages');
  await page.clock.setFixedTime(NOW);
});

test('PRE and POST written on the Slate: the mark everywhere the game is shown; hover reads them; a click edits POST and the Slate shows it', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto(`${APP}?view=league&layout=slate&date=${DAY}`);
  await expect(page.getByTestId('slate')).toBeVisible();
  await setNotes(page, true);
  const card = page.locator(`.ck-slate-card[data-game-id="${G}"]`);
  // the Slate card itself never gets the mark
  await expect(markOf(page)).toHaveCount(0);
  await card.getByTestId('note-text').click();
  await page.keyboard.type('Pre words');
  await card.getByTestId('note-switch').click();
  await card.getByTestId('note-switch').click();
  await expect(card.getByTestId('note-slot')).toHaveText('POST');
  await card.getByTestId('note-text').click();
  await page.keyboard.type('Post words');
  await page.mouse.click(5, 400);
  await expect.poll(async () => (await stored(page))[G]).toMatchObject({ pre: 'Pre words', live: '', post: 'Post words' });

  for (const [where, q] of [
    ['team month', `view=team&layout=calendar&team=BOS&on=${DAY}`],
    ['2 weeks', `view=team&layout=calendar&team=BOS&span=2w&on=${DAY}`],
    ['1 week', `view=team&layout=calendar&team=BOS&span=1w&on=${DAY}`],
    ['zoom', `view=team&layout=calendar&team=BOS&zoom=2026-11-04..2026-11-08`],
    ['Team List', `view=team&layout=list&team=BOS&on=${DAY}`],
    ['League List', `view=league&layout=list&date=${DAY}`],
    ['Spots', `view=league&layout=spots&date=${DAY}`],
  ] as const) {
    await page.goto(`${APP}?${q}`);
    await shows(markOf(page).first(), where);
    // only the game with the note
    await expect(page.getByTestId('note-mark'), where).toHaveCount(await markOf(page).count());
  }
  // both matchup views: the game is in both teams' lanes / lists
  for (const layout of ['calendar', 'list']) {
    await page.goto(`${APP}?view=matchup&layout=${layout}&game=${G}`);
    await expect(markOf(page), `matchup ${layout}`).toHaveCount(2);
    await shows(markOf(page).first(), `matchup ${layout}`);
    await shows(markOf(page).nth(1), `matchup ${layout}`);
  }
  // the Cup standings' squares (both teams' rows) have no room for a mark: their hover text gets the note
  await page.goto(`${APP}?view=cup&cup=standings`);
  const squares = page.locator(`.ck-cup-slot[data-game-id="${G}"]`);
  await expect(squares).toHaveCount(2);
  for (const tip of await squares.evaluateAll((s) => s.map((e) => e.getAttribute('data-tip')))) expect(tip).toBe('BOS 119 @ CHA 80 · Final\nNotes\nPRE: Pre words\nPOST: Post words');
  await squares.first().hover();
  await expect(page.getByTestId('tooltip')).toContainText('POST: Post words');
  await expect(markOf(page)).toHaveCount(0);
  // the Cup schedule's row (by group)
  await page.goto(`${APP}?view=cup&cup=schedule`);
  await shows(markOf(page.locator(`.ck-cg[data-game-id="${G}"]`)), 'Cup schedule');

  // the pop-ups, from the Team List row: its road trip's day strip, its series, its streak
  await page.goto(`${APP}?view=team&layout=list&team=BOS&on=${DAY}`);
  const row = page.locator(`.ck-card[data-game-id="${G}"]`).first();
  await row.getByTestId('run-label').hover();
  await shows(markOf(page.getByTestId('tooltip').locator(`.ck-tip-day[data-date="${DAY}"]`)), 'road trip strip');
  await row.locator('[data-series-game]').hover();
  await shows(markOf(page.locator(`[data-testid="series-square"][data-game-id="${G}"]`)), 'series pop-up');
  await row.locator('.ck-season [data-streak]').hover();
  await shows(markOf(page.locator(`[data-testid="streak-popup"] .ck-streak-row[data-game-id="${G}"]`)), 'streak pop-up');
  await page.mouse.move(5, 500);

  // hover: the game's line, PRE and POST in that order, no LIVE
  const m = markOf(row);
  await m.hover();
  const pop = page.getByTestId('note-pop');
  await expect(pop).toBeVisible();
  await expect(pop).not.toHaveAttribute('data-pinned', /.*/);
  await expect(pop.getByTestId('note-pop-head')).toHaveText(/Fri, Nov 6\s*BOS 119 @ 80 CHA/);
  // the score is marked, so a host that hides scores can hide it
  await expect(pop.locator('[data-score]')).toHaveText(['119', '80']);
  await expect(pop.getByTestId('note-pop-slot')).toHaveCount(2);
  expect(await pop.getByTestId('note-pop-slot').evaluateAll((s) => s.map((e) => e.getAttribute('data-slot')))).toEqual(['pre', 'post']);
  await expect(pop.getByTestId('note-pop-text')).toHaveText(['Pre words', 'Post words']);
  await expect(pop).not.toContainText('LIVE');
  // it goes when the pointer leaves
  await page.mouse.move(5, 500);
  await expect(pop).toHaveCount(0);

  // click: pinned, the texts editable, the three spaces as buttons
  await m.click();
  await expect(pop).toHaveAttribute('data-pinned', 'true');
  await expect(pop.getByTestId('note-pop-open-live')).toBeVisible();
  await page.mouse.move(5, 500);
  await expect(pop).toBeVisible(); // pinned: stays
  const post = pop.locator('[data-testid="note-pop-slot"][data-slot="post"] [data-testid="note-text"]');
  await post.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('Post edited');
  // click away: saved, closed
  await page.mouse.click(5, 500);
  await expect(pop).toHaveCount(0);
  await expect.poll(async () => (await stored(page))[G]).toMatchObject({ pre: 'Pre words', post: 'Post edited' });
  await page.goto(`${APP}?view=league&layout=slate&date=${DAY}`);
  await setNotes(page, true);
  await expect(page.locator(`.ck-slate-card[data-game-id="${G}"] [data-testid="note-text"]`)).toHaveText('Post edited');
});

test('"+ note" in a game\'s Share menu writes a first note; the mark then shows', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=list&date=${DAY}`);
  const row = page.locator('[data-testid="league-list"] .ck-card').nth(1);
  const id = (await row.getAttribute('data-game-id'))!;
  await expect(page.getByTestId('note-mark')).toHaveCount(0);
  await row.hover();
  await row.getByTestId('share-game').click();
  const add = page.getByTestId('note-add');
  await expect(add).toHaveText('+ note');
  await add.click();
  await expect(page.getByTestId('share-game-menu')).toHaveCount(0);
  const pop = page.getByTestId('note-pop');
  await expect(pop).toHaveAttribute('data-pinned', 'true');
  await expect(pop.getByTestId('note-pop-slot')).toHaveCount(0);
  await pop.getByTestId('note-pop-open-pre').click();
  await expect(pop.locator('[data-slot="pre"] [data-testid="note-text"]')).toBeFocused();
  await page.keyboard.type('First note');
  await page.mouse.click(5, 500);
  await expect(pop).toHaveCount(0);
  await expect.poll(async () => (await stored(page))[id]).toMatchObject({ pre: 'First note' });
  await expect(markOf(row, id)).toBeVisible();
  await expect(markOf(row, id)).toHaveAttribute('data-dots', 'pre');
  // the menu's line now says "Notes"
  await row.hover();
  await row.getByTestId('share-game').click();
  await expect(page.getByTestId('note-add')).toHaveText('Notes');

  // a pop-up's game square without a note: "+" in the mark's corner while the square is hovered, opening the same pop-up
  await page.goto(`${APP}?view=team&layout=list&team=BOS&on=${DAY}`);
  await page.locator(`.ck-card[data-game-id="${G}"]`).first().getByTestId('run-label').hover();
  // Nov 8 at MIL, the trip's 2nd game (no note)
  const day = page.getByTestId('tooltip').locator('.ck-tip-day[data-date="2026-11-08"]');
  const plus = day.getByTestId('note-plus');
  await expect(plus).toBeHidden();
  await day.locator('.ck-tip-sq').hover();
  await expect(plus).toBeVisible();
  await plus.click();
  await expect(pop).toHaveAttribute('data-pinned', 'true');
  await expect(pop).toHaveAttribute('data-game-id', '0022600200');
  await expect(page.getByTestId('tooltip')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);
});

async function seed(page: Page, notes: Record<string, { pre?: string; live?: string; post?: string }>) {
  await page.addInitScript(
    ([k, n]) => {
      if (!sessionStorage.getItem('ck106-seeded')) {
        sessionStorage.setItem('ck106-seeded', '1');
        localStorage.setItem(k, JSON.stringify(Object.fromEntries(Object.entries(n).map(([id, v]) => [id, { pre: '', live: '', post: '', shown: 'pre', ...v }]))));
      }
    },
    [KEY, notes] as const,
  );
}

/** BOS's regular-season games of November 2026, from the page's data. */
const bosNovember = (page: Page) =>
  page.evaluate(async () => {
    const r = await fetch(new URL('data/schedule.json', document.baseURI)).then((x) => x.json());
    return (r.leagueSchedule.gameDates as { games: { gameId: string; gameDateEst: string; homeTeam: { teamTricode: string }; awayTeam: { teamTricode: string } }[] }[])
      .flatMap((d) => d.games)
      .filter((g) => /^002/.test(g.gameId) && g.gameDateEst.startsWith('2026-11') && (g.homeTeam.teamTricode === 'BOS' || g.awayTeam.teamTricode === 'BOS'))
      .map((g) => g.gameId);
  });

test('"Note marks" off hides every mark (remembered); a blank note has no mark; the month\'s cells keep their heights @size', async ({ page }) => {
  await page.goto(`${APP}?view=team&layout=calendar&team=BOS&on=${DAY}`);
  const ids = await bosNovember(page);
  expect(ids.length).toBeGreaterThan(10);
  // every November game a note (spaces mixed), one only blanks: no mark on that one
  const notes: Record<string, { pre?: string; live?: string; post?: string }> = {};
  ids.forEach((id, i) => (notes[id] = i === 0 ? { pre: '   ', post: '\n' } : [{ pre: 'a' }, { live: 'b' }, { post: 'c' }, { pre: 'a', live: 'b', post: 'c' }][i % 4]!));
  await seed(page, notes);
  await page.reload();
  const cells = page.locator('[role="gridcell"]');
  await expect(page.getByTestId('note-mark')).toHaveCount(ids.length - 1);
  await expect(markOf(page, ids[0]!)).toHaveCount(0);
  await expect(markOf(page, ids[1]!)).toHaveAttribute('data-dots', 'live');
  await expect(markOf(page, ids[4]!)).toHaveAttribute('data-dots', 'pre');
  await expect(markOf(page, ids[3]!)).toHaveAttribute('data-dots', 'pre live post');
  // drawn where it covers nothing: none hidden for want of room at this size
  await expect(page.locator('[data-testid="note-mark"][data-place="none"]')).toHaveCount(0);
  const sizes = () => cells.evaluateAll((cs) => cs.map((c) => Math.round(c.getBoundingClientRect().height * 100) / 100));
  const cards = () => page.locator('.ck-card').evaluateAll((cs) => cs.map((c) => Math.round(c.getBoundingClientRect().height * 100) / 100));
  const withMarks = [await sizes(), await cards()];

  await page.getByTestId('options-button').click();
  const sw = page.getByTestId('note-marks-switch');
  await expect(sw).toBeChecked();
  await sw.uncheck();
  await expect(page.getByTestId('note-mark')).toHaveCount(0);
  expect([await sizes(), await cards()]).toEqual(withMarks);
  expect(await page.evaluate(() => localStorage.getItem('ck:notemarks:v1'))).toBe('off');
  await page.keyboard.press('Escape');
  // remembered: still off after a reload, on every view
  await page.reload();
  await expect(page.locator('.ck-card').first()).toBeVisible();
  await expect(page.getByTestId('note-mark')).toHaveCount(0);
  await page.goto(`${APP}?view=league&layout=list&date=${DAY}`);
  await expect(page.locator('.ck-card').first()).toBeVisible();
  await expect(page.getByTestId('note-mark')).toHaveCount(0);
  // back on: the default, nothing kept
  await page.getByTestId('options-button').click();
  await page.getByTestId('note-marks-switch').check();
  await expect(markOf(page).first()).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('ck:notemarks:v1'))).toBeNull();
});
