// CK-167: a right-click anywhere on the site opens the clicked thing's own short menu (a game, a team, a day, a run tag,
// a note, the page), at the pointer, and the browser's menu stays away; every line does what a left click does somewhere.
import { expect, test, type Locator, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';
import { asOf } from './snapshot';

// BOS 119 @ 80 CHA, Fri Nov 6 2026: final, a Cup group game, the first game of a road trip
const OVER = '0022600026';
const KEY = 'ck:notes:v1';

test.beforeEach(async ({ page, context }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await asOf(page, '2026-12-14');
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  // whether the browser's own menu would have opened on the last right-click
  await page.addInitScript(() => window.addEventListener('contextmenu', (e) => void ((window as unknown as { browserMenu: boolean }).browserMenu = !e.defaultPrevented)));
});

const menu = (page: Page) => page.getByTestId('right-click-menu');
const line = (page: Page, id: string) => menu(page).getByTestId(`rc-${id}`);
const browserMenu = (page: Page) => page.evaluate(() => (window as unknown as { browserMenu?: boolean }).browserMenu);
// (Windows hands line ends back as \r\n)
const clip = async (page: Page) => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n');
const stored = (page: Page, id = OVER) => page.evaluate(([k, g]) => JSON.parse(localStorage.getItem(k!) ?? '{}')[g!], [KEY, id]);

async function open(page: Page, search: string) {
  await page.goto(`${APP}?${search}`);
  await expect(page.locator('.ck-root')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
/** Right-clicks `el` (at `at` in it): the thing's menu opens, never the browser's. */
async function rightClick(page: Page, el: Locator, kind: string, at?: { x: number; y: number }) {
  await el.click({ button: 'right', position: at });
  await expect(menu(page)).toHaveAttribute('data-kind', kind);
  expect(await browserMenu(page)).toBe(false);
}
const lines = (page: Page) => menu(page).locator('[role="menuitem"]').allInnerTexts();
/** A copy line: "Copied ✓", then the menu goes; the clipboard holds a picture. */
async function copiesPicture(page: Page, id: string) {
  await page.evaluate(() => navigator.clipboard.writeText('before'));
  await line(page, id).click();
  await expect(line(page, id)).toHaveText('Copied ✓', { timeout: 20_000 });
  expect(await page.evaluate(async () => (await navigator.clipboard.read())[0]!.types)).toContain('image/png');
  await expect(menu(page)).toHaveCount(0);
}
const GAME = ['Open in Hoops Junkie ↗', 'NBA.com ↗', 'Both teams’ schedules', 'Copy as image', 'Copy the game as text', 'Add a note'];
const PLAYED = [GAME[0]!, 'Hoop Rotations ↗', ...GAME.slice(1)];

test('a Slate card: its menu opens at the pointer, inside the window, with the game\'s lines @size', async ({ page }) => {
  await open(page, 'view=league&layout=slate&date=2026-12-16');
  const card = page.locator('.ck-slate-card').first();
  const b = (await card.boundingBox())!;
  const [x, y] = [Math.round(b.x + b.width * 0.55), Math.round(b.y + b.height - 8)];
  await page.mouse.click(x, y, { button: 'right' });
  await expect(menu(page)).toHaveAttribute('data-kind', 'game');
  expect(await browserMenu(page)).toBe(false);
  const m = (await menu(page).boundingBox())!;
  expect(Math.abs(m.x - x)).toBeLessThanOrEqual(1);
  expect(Math.abs(m.y - y)).toBeLessThanOrEqual(1);
  // no Hoop Rotations before the tip-off
  expect(await lines(page)).toEqual(GAME);
  // in the window's far corner it opens to the other side of the pointer
  const view = page.viewportSize()!;
  await page.mouse.click(view.width - 5, view.height - 30, { button: 'right' });
  const c = (await menu(page).boundingBox())!;
  expect(c.x + c.width).toBeLessThanOrEqual(view.width);
  expect(c.y + c.height).toBeLessThanOrEqual(view.height);
  await expect(menu(page)).toHaveCount(1);
});

test('a game: its links, both teams\' schedules, picture and text', async ({ page }) => {
  await open(page, 'view=league&layout=slate&date=2026-11-06');
  const card = page.locator(`.ck-slate-card[data-game-id="${OVER}"]`);
  const at = { x: 300, y: 5 };
  await rightClick(page, card, 'game', at);
  expect(await lines(page)).toEqual(PLAYED);
  await expect(line(page, 'page')).toHaveAttribute('href', (await card.locator('a[href*="hoopsjunkie"]').first().getAttribute('href'))!);
  await expect(line(page, 'rotations')).toHaveAttribute('href', new RegExp(`game=${OVER}`));
  await expect(line(page, 'nba')).toHaveAttribute('href', `https://www.nba.com/game/bos-vs-cha-${OVER}`);
  for (const id of ['page', 'rotations', 'nba']) await expect(line(page, id)).toHaveAttribute('target', '_blank');
  await copiesPicture(page, 'copy-image');
  await rightClick(page, card, 'game', at);
  await line(page, 'copy-text').click();
  await expect(line(page, 'copy-text')).toHaveText('Copied ✓');
  expect(await clip(page)).toBe('Boston Celtics 119 @ Charlotte Hornets 80 · Fri, Nov 6, 2026 · Final');
  await expect(menu(page)).toHaveCount(0);
  await rightClick(page, card, 'game', at);
  await line(page, 'both').click();
  await expect(page).toHaveURL(new RegExp(`view=matchup.*game=${OVER}`));
  await expect(menu(page)).toHaveCount(0);
});

test('a game: the watch marks and the note', async ({ page }) => {
  await open(page, 'view=league&layout=slate&date=2026-11-06');
  const card = page.locator(`.ck-slate-card[data-game-id="${OVER}"]`);
  const at = { x: 300, y: 5 };
  await rightClick(page, card, 'game', at);
  const mark = (id: string) => menu(page).getByTestId(`rc-mark-${id}`);
  await mark('later').click();
  await expect(mark('later')).toHaveAttribute('aria-checked', 'true');
  await mark('stay-away').click();
  expect((await stored(page)).marks).toEqual(['will-rec', 'stay-away']);
  await mark('seen').click(); // the way it was planned: recorded
  expect((await stored(page)).marks).toEqual(['watched-rec', 'stay-away']);
  await expect(mark('later')).toHaveAttribute('aria-checked', 'false');
  await expect(card.locator('[data-state="watched-rec"]').first()).toBeVisible(); // the card shows it at once
  await mark('live').click();
  await mark('live').click(); // again: off
  expect((await stored(page)).marks).toEqual(['stay-away']);
  await line(page, 'note').click();
  await expect(page.getByTestId('note-pop')).toHaveAttribute('data-pinned', 'true');
  await expect(page.getByTestId('note-pop')).toHaveAttribute('data-game-id', OVER);
  await expect(menu(page)).toHaveCount(0);
});

test('a game everywhere: list row, calendar cells, grid, Standings and Cup squares, Cup rows, the map', async ({ page }) => {
  test.setTimeout(120_000);
  const places: [string, string][] = [
    ['view=league&layout=list&date=2026-12-16', '[data-testid="league-list"] .ck-card .ck-vsat'],
    ['view=league&layout=calendar&date=2026-12-14', '.ck-month-game [data-matchup]'],
    ['view=league&layout=grid&date=2026-12-14', '[data-grid-game]'],
    ['view=team&layout=calendar&team=BOS&on=2026-12-01', '.ck-day-cell[data-date="2026-12-16"] .ck-time'],
    ['view=team&layout=list&team=BOS&on=2026-12-14', '[data-testid="team-list"] .ck-card .ck-time'],
    ['view=standings', '.ck-sq'],
    ['view=cup&cup=standings', '.ck-cup-slot'],
    ['view=cup&cup=schedule&by=date', '.ck-cg'],
    ['view=cup&cup=bracket', '[data-testid="lb-match"] [data-testid="lb-venue"]'],
    ['view=league&layout=spots&date=2026-12-16', '.ck-spots-game .ck-time, .ck-spots-game td'],
  ];
  for (const [url, sel] of places) {
    await open(page, url);
    const el = page.locator(sel).first();
    await expect(el, url).toBeVisible();
    await rightClick(page, el, 'game');
    const got = await lines(page);
    expect(got, url).toEqual(got.includes('Hoop Rotations ↗') ? PLAYED : GAME);
  }
  // a square's picture, and a calendar cell's: with its day
  await open(page, 'view=standings');
  await rightClick(page, page.locator('.ck-sq').first(), 'game');
  await copiesPicture(page, 'copy-image');
  await open(page, 'view=league&layout=list&date=2026-12-16');
  const dot = page.locator('.ck-map-dot[data-map-game]').first();
  const b = (await dot.boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { button: 'right' });
  await expect(menu(page)).toHaveAttribute('data-kind', 'game');
  await expect(line(page, 'copy-image')).toHaveCount(0); // no row to picture on the map
});

test('a team: a name, a standings row, the month\'s heading; its Calendar, List, Standings, a new tab', async ({ page, context }) => {
  await open(page, 'view=standings');
  const row = page.locator('.ck-st-row[data-team="BOS"]').first();
  const TEAM = ['Open its Calendar', 'Open its List', 'Standings on this team', 'Open in a new tab'];
  await rightClick(page, row.locator('[data-team-link]').first(), 'team');
  await expect(menu(page).getByTestId('rc-title')).toHaveText('Boston Celtics');
  expect(await lines(page)).toEqual(TEAM);
  await line(page, 'calendar').click();
  await expect(page).toHaveURL(/view=team&layout=calendar&team=BOS/);
  // on its own Calendar the way there is left out
  await rightClick(page, page.getByTestId('tmh-team'), 'team');
  expect(await lines(page)).toEqual(TEAM.slice(1));
  await line(page, 'list').click();
  await expect(page).toHaveURL(/view=team&layout=list&team=BOS/);
  await open(page, 'view=league&layout=slate&date=2026-12-16');
  await rightClick(page, page.locator('.ck-slate-name', { hasText: 'Celtics' }), 'team');
  const [tab] = await Promise.all([context.waitForEvent('page'), line(page, 'new-tab').click()]);
  await expect(tab).toHaveURL(/view=team&layout=calendar&team=BOS/);
  await tab.close();
  await expect(menu(page)).toHaveCount(0);
  await rightClick(page, page.locator('.ck-slate-name', { hasText: 'Celtics' }), 'team');
  await line(page, 'standings').click();
  await expect(page.locator('.ck-st-row[data-team="BOS"][aria-current="true"]').first()).toBeVisible();
  // the row itself, between its links and squares
  await rightClick(page, page.locator('.ck-st-row[data-team="NYK"]').first().locator('td').nth(4), 'team');
  await expect(menu(page).getByTestId('rc-title')).toHaveText('New York Knicks');
});

test('a day: a calendar\'s number, a list\'s date, a holiday label, the header\'s date; its List, Slate and picture', async ({ page }) => {
  await open(page, 'view=team&layout=calendar&team=BOS&on=2026-12-01');
  const DAY = ['All games that day (List)', 'Slate of that day', 'Copy the day as image'];
  await rightClick(page, page.locator('[data-day-link="2026-12-16"]'), 'day');
  expect(await lines(page)).toEqual(DAY);
  await copiesPicture(page, 'day-image');
  await rightClick(page, page.locator('.ck-day-cell[data-date="2026-12-22"]'), 'day'); // a day off: nothing to picture
  expect(await lines(page)).toEqual(DAY.slice(0, 2));
  await rightClick(page, page.getByTestId('big-day').filter({ hasText: /^Christmas$/ }), 'day');
  await line(page, 'day-slate').click();
  await expect(page).toHaveURL(/view=league&layout=slate&date=2026-12-25/);
  // on that Slate, its date: the List, and the view as the day's picture
  await rightClick(page, page.getByTestId('day-title'), 'day');
  expect(await lines(page)).toEqual([DAY[0], DAY[2]]);
  await line(page, 'day-list').click();
  await expect(page).toHaveURL(/view=league&layout=list&date=2026-12-25/);
  await rightClick(page, page.locator('.ck-lday-head').first(), 'day');
  expect(await lines(page)).toEqual(DAY.slice(1));
  await open(page, 'view=team&layout=list&team=BOS&on=2026-12-14');
  await rightClick(page, page.locator('[data-testid="team-list"] .ck-card .ck-date').first(), 'day');
  await expect(line(page, 'day-list')).toBeVisible();
});

test('a run tag: the run as a stretch, and its route map @size', async ({ page }) => {
  await open(page, 'view=team&layout=calendar&team=BOS&on=2026-12-01');
  const tag = page.locator('.ck-run-label[data-run="road"]').first();
  await rightClick(page, tag, 'run');
  await expect(menu(page).getByTestId('rc-title')).toHaveText('Celtics road trip · 6 games');
  expect(await lines(page)).toEqual(['Open the run as a stretch', 'Show it on the map']);
  await line(page, 'run-stretch').click();
  const stretch = page.getByTestId('zoom-view');
  await expect(stretch).toHaveAttribute('data-from', '2026-12-30');
  const to = (await stretch.getAttribute('data-to'))!;
  // the same as a left click's
  await page.getByTestId('page-back').click();
  await tag.click();
  await expect(stretch).toHaveAttribute('data-to', to);
  // on the stretch itself: only the map
  await rightClick(page, stretch.locator('.ck-run-label').first(), 'run');
  expect(await lines(page)).toEqual(['Show it on the map']);
  // from the Team List too
  await open(page, 'view=team&layout=list&team=BOS&on=2026-12-28');
  await rightClick(page, page.locator('[data-testid="team-list"] .ck-run-label[data-run="road"]').first(), 'run');
  await line(page, 'run-map').click();
  await expect(stretch).toHaveAttribute('data-from', '2026-12-30');
  await expect(page.getByTestId('stretch-map')).toHaveAttribute('data-shown', '');
  await expect(page.getByTestId('stretch-map')).toBeInViewport({ ratio: 1 });
});

test('a note: edit, copy, delete (asked twice), on the Slate, the Notes page and by its mark; the watch marks stay', async ({ page }) => {
  await page.addInitScript(([k, g]) => {
    if (!sessionStorage.getItem('set')) localStorage.setItem(k!, JSON.stringify({ [g!]: { pre: 'Pre words', live: '', post: 'Post words', shown: 'pre', marks: ['will-live'] } }));
    sessionStorage.setItem('set', '1');
  }, [KEY, OVER]);
  await open(page, 'view=league&layout=notes');
  const NOTE = ['Edit', 'Copy text', 'Delete'];
  const slot = (s: string) => page.locator(`[data-testid="notes-slot"][data-slot="${s}"]`);
  await rightClick(page, slot('post'), 'note');
  expect(await lines(page)).toEqual(NOTE);
  await line(page, 'note-copy').click();
  await expect(line(page, 'note-copy')).toHaveText('Copied ✓');
  expect(await clip(page)).toBe('Post words');
  await expect(menu(page)).toHaveCount(0);
  await rightClick(page, slot('post'), 'note');
  await line(page, 'note-edit').click();
  await expect(slot('post').getByTestId('note-text')).toBeFocused();
  // while it is being typed in, a right-click is the browser's (paste, spelling)
  await slot('post').getByTestId('note-text').click({ button: 'right' });
  expect(await browserMenu(page)).toBe(true);
  await expect(menu(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  // the mark: the whole note
  await open(page, 'view=team&layout=list&team=BOS&on=2026-11-06');
  await rightClick(page, page.locator(`[data-testid="note-mark"][data-note-mark="${OVER}"]`).first(), 'note');
  await line(page, 'note-copy').click();
  await expect.poll(() => clip(page)).toBe('PRE: Pre words\nPOST: Post words');
  await expect(menu(page)).toHaveCount(0);
  await rightClick(page, page.locator(`[data-testid="note-mark"][data-note-mark="${OVER}"]`).first(), 'note');
  await line(page, 'note-edit').click();
  await expect(page.getByTestId('note-pop')).toHaveAttribute('data-pinned', 'true');
  await page.keyboard.press('Escape');
  // the Slate's box: the space on show; the first click on Delete deletes nothing
  await open(page, 'view=league&layout=slate&date=2026-11-06');
  await setNotes(page, true);
  const box = page.locator(`.ck-slate-card[data-game-id="${OVER}"] [data-testid="note"]`);
  await rightClick(page, box, 'note');
  await line(page, 'note-delete').click();
  await expect(line(page, 'note-delete')).toHaveText('Click again to delete');
  expect((await stored(page)).pre).toBe('Pre words');
  await line(page, 'note-delete').click();
  await expect(menu(page)).toHaveCount(0);
  await expect(box.getByTestId('note-text')).toHaveText('');
  expect(await stored(page)).toMatchObject({ pre: '', post: 'Post words', marks: ['will-live'] });
  // the box is empty now: the game's menu
  await box.click({ button: 'right' });
  await expect(line(page, 'note')).toHaveText('Edit the note');
});

test('the empty page and its margins: Back, Forward, Today, this view as a picture', async ({ page }) => {
  await open(page, 'view=league&layout=slate&date=2026-12-16');
  const blank = async () => {
    const v = page.viewportSize()!;
    await page.mouse.click(v.width - 4, v.height - 60, { button: 'right' });
    await expect(menu(page)).toHaveAttribute('data-kind', 'page');
    expect(await browserMenu(page)).toBe(false);
  };
  await blank();
  expect(await lines(page)).toEqual(['Today', 'Copy this view as image']);
  await copiesPicture(page, 'copy-view');
  await blank();
  await line(page, 'today').click();
  await expect(page).toHaveURL(/date=2026-12-14|layout=slate(?!.*date=2026-12-16)/);
  await blank();
  expect(await lines(page)).toEqual(['Back', 'Copy this view as image']); // on today: no Today
  await line(page, 'back').click();
  await expect(page.getByTestId('day-title')).toHaveText('Wed, Dec 16');
  await blank();
  await line(page, 'forward').click();
  await expect(page.getByTestId('day-title')).toHaveText('Mon, Dec 14');
  // a page without a Today button: today's games; the Notes page is never a picture
  await open(page, 'view=league&layout=notes');
  await blank();
  expect(await lines(page)).toEqual(['Today’s games']);
  await line(page, 'today').click();
  await expect(page).toHaveURL(/view=league&layout=list/);
});

test('it closes on a click away, Escape, a scroll and a page change; one at a time; Shift + right-click is the browser\'s', async ({ page }) => {
  await open(page, 'view=league&layout=list&date=2026-12-16');
  const at = page.locator('[data-testid="league-list"] .ck-card .ck-vsat');
  const open1 = () => rightClick(page, at.first(), 'game');
  await open1();
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  await open1();
  await page.mouse.click(page.viewportSize()!.width - 4, page.viewportSize()!.height - 60);
  await expect(menu(page)).toHaveCount(0);
  await open1();
  await rightClick(page, at.nth(7), 'game'); // another one, clear of the open menu: the first goes
  await expect(menu(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await open1();
  await page.keyboard.press('ArrowDown'); // the menu's own keys
  await expect(line(page, 'page')).toBeFocused();
  await page.keyboard.press('End');
  await expect(line(page, 'note')).toBeFocused();
  await expect(page.getByTestId('day-title')).toHaveText('Wed, Dec 16');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Next day' }).first().click();
  await expect(page.getByTestId('day-title')).toHaveText('Thu, Dec 17');
  await page.getByTestId('where-standings').click();
  await expect(page.locator('.ck-sq').first()).toBeVisible();
  await rightClick(page, page.locator('.ck-sq').first(), 'game');
  await page.goBack(); // the browser's own Back
  await expect(menu(page)).toHaveCount(0);
  // a scroll, on a list longer than the window
  await open(page, 'view=team&layout=list&team=BOS&on=2026-12-14');
  await rightClick(page, page.locator('[data-testid="team-list"] .ck-card .ck-time').nth(2), 'game');
  await page.mouse.wheel(0, 400);
  await expect(menu(page)).toHaveCount(0);
  await page.locator('[data-testid="team-list"] .ck-card .ck-time').nth(8).click({ button: 'right', modifiers: ['Shift'] });
  expect(await browserMenu(page)).toBe(true);
  await expect(menu(page)).toHaveCount(0);
  // a field: the browser's (paste)
  await page.keyboard.press('Control+k');
  const field = page.locator('input:focus');
  await field.click({ button: 'right' });
  expect(await browserMenu(page)).toBe(true);
});

test('its code is gone after a new version: the page reloads itself once, and the next right-click opens the menu', async ({ page }) => {
  let gone = true;
  await page.route(/RightClickMenu.*\.js/, (r) => (gone ? r.fulfill({ status: 404, body: '' }) : r.continue()));
  await open(page, 'view=league&layout=slate&date=2026-12-16');
  const reloaded = page.waitForEvent('load');
  await page.locator('.ck-slate-card').first().click({ button: 'right' });
  await reloaded;
  gone = false;
  await expect(page.locator('.ck-slate-card').first()).toBeVisible();
  await rightClick(page, page.locator('.ck-slate-card').first(), 'game', { x: 300, y: 5 });
});
