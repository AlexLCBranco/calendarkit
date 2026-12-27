// CK-181: the All teams Grid is dragged sideways: the days follow the pointer, settle on whole days on the release and
// are one step of ← and one address change. A press that hardly moves is a click; the selection box needs Shift.

import { expect, test, type Page } from './fixtures';
import { asOf, rawGames } from './snapshot';

const OWNER = { width: 1900, height: 870 };
const DAY = '2026-12-24';
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const seven = (from: string) => Array.from({ length: 7 }, (_, i) => plus(from, i));

async function open(page: Page, date = DAY) {
  await page.setViewportSize(OWNER);
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await asOf(page, DAY);
  await page.goto(`/calendar/?view=league&layout=grid&date=${date}`);
  await expect(page.locator('.ck-lgrid [data-team]')).toHaveCount(30);
}
const heads = (page: Page) => page.locator('.ck-lgrid-head [data-date]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.date));
const cell = (page: Page, tri: string, date: string) => page.locator(`.ck-lgrid [data-team="${tri}"] [data-date="${date}"]`);
const centre = async (page: Page, tri: string, date: string) => {
  const b = (await cell(page, tri, date).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const pitch = async (page: Page) => (await cell(page, 'ATL', plus(DAY, 1)).boundingBox())!.x - (await cell(page, 'ATL', DAY).boundingBox())!.x;
/** Presses at `from` and moves by dx in steps; the button stays down. */
async function pull(page: Page, from: { x: number; y: number }, dx: number) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + dx, from.y + 3, { steps: 12 });
}
const settled = (page: Page) => expect(page.locator('.ck-lgrid-moving')).toHaveCount(0);

test('CK-181: dragged right by two columns the Grid starts two days earlier, also from on top of a game; the address changes once and ← undoes it in one step', async ({ page, context }) => {
  await open(page);
  let pages = 0;
  context.on('page', () => pages++);
  const w = await pitch(page);
  const urls: string[] = [];
  page.on('framenavigated', (f) => urls.push(f.url()));
  const before = await page.evaluate(() => history.length);
  // GSW's game of Dec 28, a link
  const at = await centre(page, 'GSW', '2026-12-28');
  await pull(page, at, w * 1.3);
  // on the way: the pressed day is under the pointer, one day more at each side, the address is still the old one
  const box = (await cell(page, 'GSW', '2026-12-28').boundingBox())!;
  expect(Math.abs(box.x + box.width / 2 - (at.x + w * 1.3))).toBeLessThan(2);
  expect(await heads(page)).toEqual([plus(DAY, -2), ...seven(plus(DAY, -1)), plus(DAY, 6)]);
  await expect(page).toHaveURL(/layout=grid$/); // DAY is today: not named (CK-186)
  await expect(page.locator('[data-testid="marquee"]')).toBeHidden();
  expect(await page.locator('.ck-lgrid-table').evaluate((e) => getComputedStyle(e).cursor)).toBe('grabbing');
  await page.screenshot({ path: 'test-output/ck181/dragging.png' });
  await page.mouse.move(at.x + w * 2, at.y, { steps: 6 });
  await page.mouse.up();
  await settled(page);
  expect(await heads(page)).toEqual(seven('2026-12-22'));
  await expect(page).toHaveURL(/view=league&layout=grid&date=2026-12-22/);
  expect(await page.evaluate(() => history.length)).toBe(before + 1);
  // (the opening address may be reported late: only a changed one counts)
  expect(urls.filter((u) => u.includes('date=') && !u.includes(`date=${DAY}`))).toHaveLength(1);
  // the address opens the same days in a new tab
  const link = await context.newPage();
  await open(link, new URL(page.url()).searchParams.get('date')!);
  expect(await heads(link)).toEqual(seven('2026-12-22'));
  await link.close();
  // the last column counts the seven days on show
  const row = page.locator('.ck-lgrid [data-team="GSW"]');
  await expect(row.locator('.ck-lgrid-n')).toHaveText(String(await row.locator('.ck-gcell').count()));
  await page.screenshot({ path: 'test-output/ck181/after.png' });
  expect(pages).toBe(1); // only the new tab above: the drag opened no game
  await page.goBack();
  await expect(page).toHaveURL(/layout=grid$/); // DAY is today: not named (CK-186)
  expect(await heads(page)).toEqual(seven(DAY));
  // left: later days; from a day's head without games, whose button is dead
  const head = (await page.locator(`.ck-lgrid-head [data-date="${DAY}"] .ck-wday`).boundingBox())!;
  await expect(page.locator(`.ck-lgrid-head [data-date="${DAY}"] .ck-wday`)).toBeDisabled();
  await pull(page, { x: head.x + 60, y: head.y + head.height / 2 }, -w * 0.6);
  await page.mouse.up();
  await settled(page);
  expect(await heads(page)).toEqual(seven(plus(DAY, 1)));
  // the arrows still step a week, from any day
  await page.getByTestId('side-next').click();
  expect(await heads(page)).toEqual(seven(plus(DAY, 8)));
});

test('CK-181: a press that moves less than 5 px is a click; a drag back to where it began changes nothing; the empty parts show a hand', async ({ page, context }) => {
  await open(page);
  await context.route((u) => u.hostname !== 'localhost' && u.hostname !== '127.0.0.1', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: 'game' }));
  const game = await centre(page, 'GSW', '2026-12-28');
  const popup = context.waitForEvent('page');
  await page.mouse.move(game.x, game.y);
  await page.mouse.down();
  await page.mouse.move(game.x + 4, game.y);
  await page.mouse.up();
  const opened = await popup;
  expect(opened.url()).toBe('https://hoopsjunkie.io/games/2026-12-28/gsw-vs-phx');
  await opened.close();
  expect(await heads(page)).toEqual(seven(DAY));
  // out and back: no click, no step
  const length = await page.evaluate(() => history.length);
  await pull(page, game, 80);
  await page.mouse.move(game.x, game.y, { steps: 4 });
  await page.mouse.up();
  await settled(page);
  expect(await heads(page)).toEqual(seven(DAY));
  expect(await page.evaluate(() => history.length)).toBe(length);
  expect(context.pages()).toHaveLength(1);
  const cursor = (sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).cursor);
  expect(await cursor('.ck-lgrid-cell:empty')).toBe('grab');
  await page.locator('.ck-lgrid-head [data-date="2026-12-26"] button').click();
  await expect(page).toHaveURL(/view=league&layout=list&date=2026-12-26/);
});

test('CK-181: Shift + drag draws the selection box and the days stay; a selected back-to-back keeps its yellow; the Share menu says Shift, only here', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  const from = await centre(page, 'BKN', '2026-12-26');
  const to = await centre(page, 'CHA', '2026-12-27');
  await page.keyboard.down('Shift');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await expect(page.getByTestId('marquee')).toBeVisible();
  await page.mouse.up();
  await page.keyboard.up('Shift');
  expect(await heads(page)).toEqual(seven(DAY));
  expect(context.pages()).toHaveLength(1);
  // BKN: vs NOP, @ NYK; CHA: @ ATL, @ MIA
  await expect(page.getByTestId('selection-count')).toHaveText('4 games selected');
  const night = cell(page, 'CHA', '2026-12-27').locator('.ck-gcell');
  expect(await night.evaluate((e) => [getComputedStyle(e).outlineStyle, getComputedStyle(e).backgroundColor])).toEqual(['solid', 'rgb(245, 224, 66)']);
  await page.screenshot({ path: 'test-output/ck181/selected.png' });
  await page.getByTestId('copy-selection').click();
  await expect(page.getByTestId('copy-selection')).toHaveAttribute('data-state', 'copied', { timeout: 30_000 });
  await expect(page.getByTestId('copy-selection')).toHaveAttribute('data-captured', /^\d+x\d+@/);
  if (process.env.CK_SHOT) {
    const b64 = await page.evaluate(async () => {
      const item = (await navigator.clipboard.read()).find((i) => i.types.includes('image/png'))!;
      const b = new Uint8Array(await (await item.getType('image/png')).arrayBuffer());
      return btoa(b.reduce((s, c) => s + String.fromCharCode(c), ''));
    });
    (await import('node:fs')).writeFileSync('test-output/ck181/copied.png', Buffer.from(b64, 'base64'));
  }
  // a plain press on an empty place clears it
  await cell(page, 'ATL', DAY).click();
  await expect(page.getByTestId('selection-bar')).toHaveCount(0);
  await page.getByTestId('share-button').click();
  await expect(page.getByTestId('share-hint')).toHaveText('To share some games: Shift + drag over them');
  await page.screenshot({ path: 'test-output/ck181/share.png' });
  await page.keyboard.press('Escape');
  // the Calendar beside it keeps its box without Shift
  await page.getByRole('tablist', { name: 'Layout' }).getByRole('tab', { name: 'Calendar' }).click();
  await page.getByTestId('share-button').click();
  await expect(page.getByTestId('copy-view')).toBeVisible();
  await expect(page.getByTestId('share-hint')).toHaveCount(0);
  await page.keyboard.press('Escape');
  const line = (await page.locator('.ck-week-grid .ck-month-game').first().boundingBox())!;
  await pull(page, { x: line.x - 1, y: line.y + 4 }, 60);
  await expect(page.getByTestId('marquee')).toBeVisible();
  await page.mouse.up();
});

test('CK-181: the season’s first and last day stop the drag', async ({ page }) => {
  const dates = rawGames.filter((g) => /^00[2456]/.test(g.gameId)).map((g) => g.gameDateEst.slice(0, 10)).sort();
  const [first, last] = [dates[0]!, dates.at(-1)!];
  await open(page, plus(first, 1));
  const left = (await page.locator('.ck-lgrid-cell').first().boundingBox())!;
  await pull(page, { x: left.x + 40, y: left.y + 8 }, 1200);
  await page.mouse.up();
  await settled(page);
  expect(await heads(page)).toEqual(seven(first));
  await open(page, plus(last, -7));
  await pull(page, { x: left.x + 1300, y: left.y + 8 }, -1200);
  await page.mouse.up();
  await settled(page);
  expect((await heads(page)).at(-1)).toBe(last);
});
