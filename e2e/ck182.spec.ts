// CK-182, CK-196: a note for the whole night, one thin line between the Slate's header line and the first row of cards: it
// grows only while it is typed in, and left it is one line again with the rest in its hover; per NBA day, back after a
// reload, there with the games' notes shown or hidden, in the copied picture only with them; the cards keep their size.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';
import { copySlate } from './slatecopy';

const DAY = '2026-11-18'; // 12 games
const KEY = 'ck:notes:days:v1';
const strip = (page: Page) => page.getByTestId('day-note');
const field = (page: Page) => page.getByTestId('day-note-text');
const saved = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}') as Record<string, { text: string }>, KEY);
const rect = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!;

test.beforeEach(async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
});
async function open(page: Page, date = DAY) {
  await page.goto(`${APP}?view=league&layout=slate&date=${date}`);
  await expect(page.getByTestId('slate')).toBeVisible();
}

test('typed, saved, back after a reload; another day has none; "Hide all notes" leaves it', async ({ page }) => {
  await open(page);
  await expect(strip(page)).toHaveAttribute('data-empty', '');
  await field(page).click();
  await page.keyboard.type('Big night: twelve games');
  await expect.poll(async () => (await saved(page))[DAY]?.text).toBe('Big night: twelve games');
  await page.reload();
  await expect(field(page)).toHaveText('Big night: twelve games');
  await page.getByTestId('notes-hide').click(); // the games' notes, shown
  await expect(field(page)).toHaveText('Big night: twelve games');
  await page.locator('.ck-slate-header').click();
  await page.keyboard.press('ArrowRight');
  await expect(strip(page)).toHaveAttribute('data-date', '2026-11-19');
  await expect(field(page)).toHaveText('');
});

test('the line: full width between the header line and the cards; it grows while typed in, then is one line again with the rest in its hover; the cards keep their size @size', async ({ page }) => {
  await open(page);
  await setNotes(page, true);
  await page.evaluate(() => document.fonts.ready);
  const [head, note, card] = [await rect(page, '.ck-slate-header'), await rect(page, '.ck-daynote'), await rect(page, '.ck-slate-card')];
  expect(Math.abs(note.x - head.x)).toBeLessThan(1);
  expect(Math.abs(note.width - head.width)).toBeLessThan(1);
  expect(note.y).toBeGreaterThanOrEqual(head.y + head.height);
  expect(card.y).toBeGreaterThanOrEqual(note.y + note.height);
  expect(note.height).toBeLessThanOrEqual(30);
  const hint = await strip(page).locator('.ck-daynote-grow').evaluate((e) => getComputedStyle(e, '::before').content);
  expect(hint).toBe('"Note for the night…"');
  await field(page).click();
  const heights: number[] = [];
  for (let line = 1; line <= 14; line++) {
    await page.keyboard.type(`line ${line}`);
    heights.push(Math.round((await rect(page, '.ck-daynote')).height));
    if (line < 14) await page.keyboard.press('Enter');
  }
  expect(heights[0]).toBe(Math.round(note.height));
  for (let i = 1; i < 12; i++) expect(heights[i]).toBeGreaterThan(heights[i - 1]!);
  expect(heights.slice(12)).toEqual([heights[11], heights[11]]); // then it scrolls inside
  await field(page).blur();
  expect((await rect(page, '.ck-daynote')).height).toBe(note.height);
  expect(await field(page).evaluate((e) => e.scrollTop)).toBe(0);
  await page.mouse.move(5, 5);
  await field(page).hover();
  await expect(page.getByTestId('tooltip')).toContainText('line 14');
  await field(page).click({ position: { x: 30, y: 12 } });
  await expect(page.getByTestId('tooltip')).toHaveCount(0);
  expect((await rect(page, '.ck-daynote')).height).toBe(heights[11]);
  // a text that fits has no hover
  await page.keyboard.press('Control+a');
  await page.keyboard.type('short');
  await field(page).blur();
  await page.mouse.move(5, 5);
  await field(page).hover();
  await page.waitForTimeout(300);
  await expect(page.getByTestId('tooltip')).toHaveCount(0);
  // the line only pushes the cards down; without it they have the same size and column
  const pushed = await rect(page, '.ck-slate-card');
  await page.addStyleTag({ content: '.ck-daynote { display: none !important; }' });
  const bare = await rect(page, '.ck-slate-card');
  expect([pushed.x, pushed.width, pushed.height]).toEqual([bare.x, bare.width, bare.height]);
});

test('the copied picture: taller by the note with notes shown, the same without text or with notes hidden', async ({ page }) => {
  await open(page);
  const height = async () => {
    return (await copySlate(page, 'copy-view', 'ck182-slate')).stage.height;
  };
  const hidden = await height();
  await setNotes(page, true);
  const empty = await height();
  await field(page).click();
  await page.keyboard.type('In the picture');
  await field(page).blur();
  expect(await height()).toBeGreaterThan(empty + 20);
  await setNotes(page, false);
  expect(await height()).toBe(hidden);
});

test('the Notes page: under its day, before its games; edited there; a click on the date opens that Slate', async ({ page }) => {
  await open(page);
  await page.evaluate(
    ([k]) => {
      localStorage.setItem(k!, JSON.stringify({ '2026-11-06': { text: 'Eight games, three overtimes' } }));
      localStorage.setItem('ck:notes:v1', JSON.stringify({ '0022600240': { pre: 'a game', live: '', post: '', shown: 'pre' } }));
    },
    [KEY],
  );
  await page.goto(`${APP}?view=league&layout=notes`);
  await expect(page.getByTestId('notes-count')).toHaveText('1 game and 1 night with notes');
  const day = page.getByTestId('notes-day');
  await expect(day.getByTestId('notes-night')).toHaveText('Fri, Nov 6');
  await expect(day.getByTestId('notes-line')).toHaveText('The night');
  await day.getByTestId('notes-text').click();
  await page.keyboard.type('!');
  await page.keyboard.press('Escape');
  await expect(day.getByTestId('notes-text')).toHaveText('Eight games, three overtimes!');
  expect((await saved(page))['2026-11-06']?.text).toBe('Eight games, three overtimes!');
  await day.getByTestId('notes-night').click();
  await expect(page.locator('.ck-slate')).toHaveAttribute('data-day', '2026-11-06');
});
