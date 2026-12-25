// CK-107: the Notes page (the Slate section's third page): every game with a note, newest first, by month; the team,
// space and search filters each narrow it; a text edited here is the Slate's; the page never scrolls sideways at
// 1366 px; no notes: a line pointing to the Slate; the CK-106 pop-up's "All my notes" opens it; nothing to copy as a picture.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
const KEY = 'ck:notes:v1';
// three games, two months, two teams (BOS, LAL)
const OCT = '0022600102'; // LAC @ LAL, Fri Oct 23 2026
const NOV6 = '0022600026'; // BOS @ CHA, Fri Nov 6 2026 (final 119-80)
const NOV15 = '0022600240'; // DAL @ BOS, Sun Nov 15 2026
const NOTES = {
  [OCT]: { pre: '', live: 'Lakers run in the third', post: '', shown: 'live' },
  [NOV6]: { pre: 'Watch the zebra press', live: '', post: 'Won by 39', shown: 'pre' },
  [NOV15]: { pre: '', live: '', post: 'Easy home win', shown: 'post' },
};

const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
const games = (page: Page) => page.getByTestId('notes-game').evaluateAll((els) => els.map((e) => e.getAttribute('data-game-id')));

/** The Notes page with `notes` stored (written once, then the page reloaded so the store reads them). */
async function openNotes(page: Page, notes: object = NOTES) {
  await page.goto(`${APP}?view=league&layout=notes`);
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify(notes)] as const);
  await page.reload();
  await expect(page.getByTestId('notes-page')).toBeVisible();
}

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate section');
  await page.clock.setFixedTime(NOW);
});

test('lists the games newest first by month; team, space and search each narrow it; teams are team links @size', async ({ page }) => {
  await openNotes(page);
  await expect(page).toHaveTitle('Notes — CalendarKit');
  // the Slate section's third page
  await expect(page.getByRole('tablist', { name: 'Slate page' }).getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('notes-count')).toHaveText('3 games with notes');
  expect(await games(page)).toEqual([NOV15, NOV6, OCT]);
  const groups = page.getByTestId('notes-group');
  await expect(groups.locator('h2')).toHaveText(['November 2026', 'October 2026']);
  await expect(groups.nth(0).getByTestId('notes-game')).toHaveCount(2);
  // the game's line and its filled spaces, whole
  const nov6 = page.locator(`[data-testid="notes-game"][data-game-id="${NOV6}"]`);
  await expect(nov6.getByTestId('notes-night')).toHaveText('Fri, Nov 6');
  await expect(nov6.getByTestId('notes-line')).toHaveText(/BOS\s*119 @ 80\s*CHA/);
  await expect(nov6.locator('[data-score]')).toHaveText(['119', '80']);
  expect(await nov6.getByTestId('notes-slot').evaluateAll((s) => s.map((e) => e.getAttribute('data-slot')))).toEqual(['pre', 'post']);
  await expect(nov6.getByTestId('notes-text')).toHaveText(['Watch the zebra press', 'Won by 39']);
  await expect(nov6.locator('a[data-team-link]')).toHaveCount(4); // two logos, two names
  for (const img of await nov6.locator('.ck-logo-backing img').all()) expect((await img.boundingBox())?.width).toBeGreaterThanOrEqual(16);

  // team (home and away games)
  await page.getByTestId('notes-filters').getByTestId('team-picker').click();
  await page.getByTestId('team-picker-list').getByText('Boston Celtics').click();
  expect(await games(page)).toEqual([NOV15, NOV6]);
  await expect(page.getByTestId('notes-count')).toHaveText('2 of 3 games with notes');
  await page.getByTestId('notes-filters').getByTestId('all-teams').click();
  expect(await games(page)).toEqual([NOV15, NOV6, OCT]);

  // month
  await page.getByTestId('notes-month').selectOption('2026-10');
  expect(await games(page)).toEqual([OCT]);
  await page.getByTestId('notes-month').selectOption('');

  // space: only the games with text there, only that space shown
  await page.getByRole('tablist', { name: 'Space' }).getByRole('tab', { name: 'POST' }).click();
  expect(await games(page)).toEqual([NOV15, NOV6]);
  await expect(nov6.getByTestId('notes-slot')).toHaveCount(1);
  await page.getByRole('tablist', { name: 'Space' }).getByRole('tab', { name: 'LIVE' }).click();
  expect(await games(page)).toEqual([OCT]);
  await page.getByRole('tablist', { name: 'Space' }).getByRole('tab', { name: 'All' }).click();

  // search: the games with the word, the word marked
  await page.getByTestId('notes-search').fill('ZEBRA');
  expect(await games(page)).toEqual([NOV6]);
  await expect(page.getByTestId('notes-hit')).toHaveText(['zebra']);
  await page.getByTestId('notes-search').fill('');
  expect(await games(page)).toEqual([NOV15, NOV6, OCT]);
  await expect(page.getByTestId('notes-hit')).toHaveCount(0);

  // a team name opens that team's schedule
  await nov6.locator('a[data-team-link]', { hasText: 'CHA' }).click();
  await expect(page).toHaveURL(/view=team.*team=CHA/);
});

test('a text edited here is saved (click away) and is the Slate’s; the game line opens its night with the card in view @size', async ({ page }) => {
  await openNotes(page);
  const nov6 = page.locator(`[data-testid="notes-game"][data-game-id="${NOV6}"]`);
  await nov6.locator('[data-testid="notes-slot"][data-slot="pre"] [data-testid="notes-text"]').click();
  const field = nov6.locator('[data-testid="notes-slot"][data-slot="pre"] [data-testid="note-text"]');
  await expect(field).toBeFocused();
  await page.keyboard.type(' early');
  // click away: saved, the text shown again
  await page.getByTestId('notes-count').click();
  await expect(field).toHaveCount(0);
  await expect.poll(async () => (await stored(page))[NOV6]?.pre).toBe('Watch the zebra press early');
  await expect(nov6.locator('[data-testid="notes-slot"][data-slot="pre"]')).toContainText('Watch the zebra press early');

  // the date opens that day's Slate, the game's card lit and in view
  await nov6.getByTestId('notes-night').click();
  await expect(page).toHaveURL(/layout=slate/);
  await expect(page.getByTestId('day-title')).toContainText('Nov 6');
  const card = page.locator(`.ck-slate-card[data-game-id="${NOV6}"]`);
  await expect(card).toBeInViewport();
  await expect(card).toHaveClass(/ck-slate-focus/);
  await setNotes(page, true);
  await expect(card.getByTestId('note-text')).toHaveText('Watch the zebra press early');
  // back: the Notes page again
  await page.goBack();
  await expect(page.getByTestId('notes-page')).toBeVisible();
});

test('never scrolls sideways at 1366 px; the page scrolls, no inner scroll box; no picture to copy', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const long = 'A long note line that goes on and on '.repeat(30) + 'Averyveryveryveryveryveryveryveryveryveryveryveryveryveryveryveryveryverylongword'.repeat(4);
  const many: Record<string, object> = { ...NOTES, [NOV6]: { pre: long, live: long, post: long, shown: 'pre' } };
  await openNotes(page, many);
  const sizes = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: document.documentElement.clientWidth, docH: document.documentElement.scrollHeight, winH: window.innerHeight }));
  expect(sizes.doc).toBeLessThanOrEqual(sizes.win);
  expect(sizes.docH).toBeGreaterThan(sizes.winH); // long enough to scroll: the page does
  const scrollers = await page.getByTestId('notes-page').evaluate((root) =>
    [root, ...root.querySelectorAll('*')].filter((e) => {
      const s = getComputedStyle(e);
      return /(auto|scroll)/.test(s.overflowY + s.overflowX) && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1);
    }).length,
  );
  expect(scrollers).toBe(0);
  // Share: the link only, no picture
  await page.getByTestId('share-button').click();
  await expect(page.getByTestId('share-link')).toBeVisible();
  await expect(page.getByTestId('copy-view')).toHaveCount(0);
});

test('no notes: one line pointing to the Slate, which its link opens', async ({ page }) => {
  await openNotes(page, {});
  await expect(page.getByTestId('notes-empty')).toContainText('Notes are written on the Slate');
  await expect(page.getByTestId('notes-filters')).toHaveCount(0);
  await page.getByTestId('notes-to-slate').click();
  await expect(page).toHaveURL(/layout=slate/);
  await expect(page.getByTestId('slate')).toBeVisible();
});

test('"All my notes" at the foot of a note pop-up opens the page', async ({ page }) => {
  await openNotes(page);
  await page.goto(`${APP}?view=team&layout=list&team=BOS&on=2026-11-06`);
  const mark = page.locator(`[data-testid="note-mark"][data-note-mark="${NOV6}"]`).first();
  await mark.click();
  const pop = page.getByTestId('note-pop');
  await expect(pop).toBeVisible();
  await pop.getByTestId('note-pop-all').click();
  await expect(page).toHaveURL(/view=league&layout=notes/);
  await expect(page.getByTestId('notes-count')).toHaveText('3 games with notes');
  await expect(pop).toBeHidden();
});
