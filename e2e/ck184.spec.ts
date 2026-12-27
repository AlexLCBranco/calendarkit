// CK-184: the free places of the Slate's last row hold the night's note (then no strip) and, with two free, the "Tonight"
// card; the game cards keep their size and place, and neither box is in the copied picture.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';
import { asOf, nightGames, rawGames } from './snapshot';
import { copySlate } from './slatecopy';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'desktop sizes set here'));
test.use({ viewport: { width: 1900, height: 870 } });

const dates = [...new Set(rawGames.map((g) => g.gameDateEst.slice(0, 10)))].sort();
/** A night of `n` games without the Cup (its wider cards have fewer columns). */
const night = (n: number) => dates.find((d) => d > '2026-10-24' && nightGames(d).length === n && !nightGames(d).some((g) => g.gameSubtype || g.gameSubLabel))!;
const box = async (page: Page, sel: string, i = 0) => (await page.locator(`[data-testid="slate"] ${sel}`).nth(i).boundingBox())!;
const note = (page: Page) => page.getByTestId('day-note');

async function open(page: Page, n: number) {
  const date = night(n);
  await asOf(page, date);
  await page.clock.setFixedTime(new Date(`${date}T15:00:00Z`));
  await page.goto(`${APP}?view=league&layout=slate&date=${date}`);
  await expect(page.locator('[data-testid="slate"] .ck-slate-card')).toHaveCount(n);
  await page.evaluate(() => document.fonts.ready);
  return date;
}
/** The cards' boxes, with the two new boxes and without them. */
async function cardsSame(page: Page) {
  const boxes = () => page.locator('[data-testid="slate"] .ck-slate-card').evaluateAll((els) => els.map((e) => JSON.stringify(e.getBoundingClientRect())));
  const now = await boxes();
  const style = await page.addStyleTag({ content: '.ck-daynote-cell, .ck-tonight { display: none !important; }' });
  expect(now).toEqual(await boxes());
  await style.evaluate((e) => (e as Element).remove());
}

test('8 games: the note is in the ninth place, a card big, no strip; typed there with notes hidden, saved, the same text in the strip', async ({ page }) => {
  await open(page, 8);
  await expect(note(page)).toHaveCount(1);
  await expect(page.getByTestId('tonight')).toHaveCount(0);
  const [cell, eighth, third] = [await box(page, '.ck-daynote-cell'), await box(page, '.ck-slate-card', 7), await box(page, '.ck-slate-card', 2)];
  expect([cell.x, cell.y, cell.height].map(Math.round)).toEqual([third.x, eighth.y, eighth.height].map(Math.round));
  expect(Math.abs(cell.width - third.width)).toBeLessThan(1);
  await page.getByTestId('day-note-text').click({ position: { x: 200, y: cell.height - 12 } }); // the whole box takes a click
  for (let i = 1; i <= 9; i++) {
    await page.keyboard.type(`line ${i}`);
    if (i < 9) await page.keyboard.press('Enter');
  }
  expect((await box(page, '.ck-daynote-cell')).height).toBe(cell.height);
  expect(await page.getByTestId('day-note-text').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeGreaterThan(20);
  await cardsSame(page);
  await page.getByTestId('day-note-text').blur();
  await page.reload();
  await expect(page.getByTestId('day-note-text')).toContainText('line 9');
  // notes shown: two columns, no free place, so the strip has it
  await setNotes(page, true);
  await expect(note(page)).toHaveCount(1);
  await expect(page.locator('.ck-daynote-cell')).toHaveCount(0);
  await expect(page.getByTestId('day-note-text')).toContainText('line 9');
});

test('9 games: no free place in three columns; with notes shown the tenth place, and the strip where the cards are in one column', async ({ page }) => {
  await open(page, 9);
  await expect(note(page)).toHaveCount(0);
  await setNotes(page, true);
  await expect(page.locator('.ck-daynote-cell')).toHaveCount(1);
  const [cell, second, ninth] = [await box(page, '.ck-daynote-cell'), await box(page, '.ck-slate-card', 1), await box(page, '.ck-slate-card', 8)];
  expect([cell.x, cell.y, cell.height].map(Math.round)).toEqual([second.x, ninth.y, ninth.height].map(Math.round));
  await expect(page.getByTestId('tonight')).toHaveCount(0);
  await cardsSame(page);
  await page.setViewportSize({ width: 1100, height: 900 });
  await expect(page.locator('.ck-slate-grid')).toHaveAttribute('data-cols', '1');
  await expect(page.locator('.ck-daynote-cell')).toHaveCount(0);
  await expect(note(page)).toHaveCount(1);
});

test('10 games: the note and "Tonight", whose numbers are the night\'s; it stays inside its box; a team opens its schedule', async ({ page }) => {
  const date = await open(page, 10);
  const card = page.getByTestId('tonight');
  await expect(page.locator('.ck-daynote-cell')).toHaveCount(1);
  await expect(page.getByTestId('tonight-games')).toHaveText('10 games');
  // the same teams as the cards' own badges
  const slate = page.getByTestId('slate');
  for (const [leg, id] of [['1', 'first'], ['2', 'second']] as const) {
    const badges = await slate.locator(`.ck-slate-card .ck-fx-b2b[data-leg="${leg}"]`).count();
    await expect(card.getByTestId(`tonight-${id}`).locator('.ck-tonight-team')).toHaveCount(badges);
  }
  await expect(page.getByTestId('tonight-tv')).toHaveText(`${await slate.locator('.ck-slate-card').getByTestId('tv-badge').count()} on TV`);
  const playing = new Set(nightGames(date).flatMap((g) => [g.awayTeam.teamTricode, g.homeTeam.teamTricode]));
  const off = await card.getByTestId('tonight-off').locator('.ck-tonight-team').allTextContents();
  expect(off).toHaveLength(30 - playing.size);
  expect(off.filter((t) => playing.has(t))).toEqual([]);
  expect(await card.locator('.ck-tonight-lines').evaluate((e) => [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth])).toEqual([0, 0]);
  await cardsSame(page);
  await card.getByTestId('tonight-off').locator('.ck-tonight-team').first().click();
  await expect(page).toHaveURL(new RegExp(`view=team.*team=${off[0]}`));
});

test('every night of the season with a "Tonight" card has room for all its teams', async ({ page }) => {
  // the fullest nights: most teams on a back-to-back or off, for each count of games that leaves two places
  await page.clock.setFixedTime(new Date('2026-10-20T15:00:00Z'));
  for (const n of [1, 4, 7, 10, 13]) {
    for (const date of dates.filter((d) => nightGames(d).length === n && d > '2026-10-20').slice(0, 3)) {
      await page.goto(`${APP}?view=league&layout=slate&date=${date}`);
      await expect(page.locator('.ck-slate')).toHaveAttribute('data-day', date);
      await expect(page.getByTestId('slate').locator('.ck-slate-card').first()).toBeVisible();
      const lines = page.locator('.ck-tonight-lines');
      if (await lines.count()) expect(await lines.evaluate((e) => e.scrollHeight - e.clientHeight), date).toBe(0);
    }
  }
});

test('the copied picture has neither box', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, 10);
  const before = (await copySlate(page, 'copy-view', 'ck184-a')).stage;
  await page.getByTestId('day-note-text').click();
  await page.keyboard.type('Not in the picture while notes are hidden');
  await page.getByTestId('day-note-text').blur();
  const after = (await copySlate(page, 'copy-view', 'ck184-b')).stage;
  expect(after).toEqual(before);
});
