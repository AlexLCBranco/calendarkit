// CK-153: the league week you can read. A game is one line with the two teams together around the "@", in letters about
// one and a half times CK-117's; tiredness is marked on the letters, with its key under the grid; "TV" ends the line.

import { expect, test, type Page } from './fixtures';
import { asOf } from './snapshot';

const OWNER = { width: 1900, height: 870 };

async function open(page: Page, date: string, now = '2026-12-18T15:00:00Z') {
  await page.clock.setFixedTime(new Date(now));
  await page.goto(`/calendar/?view=league&layout=calendar&date=${date}`);
  await expect(page.locator('.ck-week-view .ck-month-game').first()).toBeVisible();
}

test('CK-153: one line per game, the two teams against the "@", played or not; scores and "TV" after them @size', async ({ page }) => {
  await asOf(page, '2026-12-21'); // the week from Dec 18: three days played, then games to come
  await open(page, '2026-12-18');
  const lines = await page.locator('.ck-week-view .ck-month-game').evaluateAll((els) =>
    els.map((l) => {
      const box = (e: Element) => e.getBoundingClientRect();
      const row = box(l);
      const [a, h] = [...l.querySelectorAll('.ck-mtri-text')].map(box);
      const at = box(l.querySelector('.ck-at')!);
      const ink = document.createRange();
      ink.selectNodeContents(l.querySelector('.ck-at')!);
      const after = [...l.querySelectorAll('.ck-mscore, .ck-tv-pill, .ck-ot')].filter((e) => e.textContent).map(box);
      return {
        text: l.textContent!,
        gaps: [ink.getBoundingClientRect().left - a!.right, h!.left - ink.getBoundingClientRect().right],
        order: a!.right <= at.left + 0.5 && at.right <= h!.left + 0.5 && after.every((b) => b.left >= h!.right),
        oneRow: [a!, h!, at, ...after].every((b) => Math.abs((b.top + b.bottom) / 2 - (row.top + row.bottom) / 2) < 2.5),
        font: parseFloat(getComputedStyle(l.querySelector('.ck-mtri-text')!).fontSize),
      };
    }),
  );
  expect(lines.length).toBeGreaterThan(40);
  for (const l of lines) {
    expect(l.text).toMatch(/^[A-Z]{3}@[A-Z]{3}/);
    expect(l.order, l.text).toBe(true);
    expect(l.oneRow, l.text).toBe(true);
    // together: less than half a letter's height of air on each side of the "@"
    for (const gap of l.gaps) expect(gap, l.text).toBeLessThan(l.font / 2);
  }
  expect(lines.some((l) => /\d+–\d+/.test(l.text))).toBe(true);
  expect(lines.some((l) => l.text.endsWith('TV'))).toBe(true);
  // the tip-off time once per group of games
  for (const day of await page.locator('.ck-week-view .ck-month-day').all()) {
    const times = await day.locator('.ck-tlabel').allTextContents();
    expect(new Set(times).size).toBe(times.length);
  }
});

test('CK-153: the marks and their key: GSW on Dec 28 is filled (played on the 27th), outlined the night before; a 3-in-4 is underlined @size', async ({ page }) => {
  await open(page, '2026-12-24', '2026-12-24T15:00:00Z');
  const team = (date: string, tri: string) => page.locator(`[data-date="${date}"] .ck-mtri[data-tricode="${tri}"] .ck-mtri-text`);
  const look = (date: string, tri: string) => team(date, tri).evaluate((e) => ({ fill: getComputedStyle(e).backgroundColor, ring: getComputedStyle(e).outlineStyle, line: getComputedStyle(e).textDecorationLine }));
  expect(await look('2026-12-27', 'GSW')).toMatchObject({ fill: 'rgba(0, 0, 0, 0)', ring: 'solid' });
  expect(await look('2026-12-28', 'GSW')).toMatchObject({ fill: 'rgb(245, 224, 66)' });
  expect(await look('2026-12-25', 'DEN')).toMatchObject({ fill: 'rgba(0, 0, 0, 0)', ring: 'none', line: 'underline' });
  expect(await look('2026-12-25', 'SAS')).toMatchObject({ fill: 'rgba(0, 0, 0, 0)', ring: 'none', line: 'none' });
  await expect(page.locator('.ck-week-view .ck-fx')).toHaveCount(0);
  // the key: under the grid, inside the window, the same three marks
  const key = page.getByTestId('fatigue-legend');
  await expect(key).toHaveText(/^BOS 2nd night of a back-to-back \(played yesterday\) · BOS 1st night \(again tomorrow\) · BOS 3 games in 4 days$/);
  const grid = (await page.locator('.ck-week-grid').boundingBox())!;
  const k = (await key.boundingBox())!;
  expect(k.y).toBeGreaterThanOrEqual(grid.y + grid.height);
  expect(k.y + k.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  expect(await key.locator('.ck-fm').evaluateAll((els) => els.map((e) => [getComputedStyle(e).backgroundColor === 'rgb(245, 224, 66)', getComputedStyle(e).outlineStyle, getComputedStyle(e).textDecorationLine]))).toEqual([
    [true, 'solid', 'none'],
    [false, 'solid', 'none'],
    [false, 'none', 'underline'],
  ]);
  // the header's Key says the same
  await page.getByTestId('key-button').click();
  await expect(page.getByTestId('key-button-pop')).toContainText('2nd night of a back-to-back (played yesterday)');
});

test('CK-153: at the owner’s window the letters are 1.5 times the old 10.56 px; the 15-game day fits; the empty part of a line opens the game', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'the owner’s window');
  await page.setViewportSize(OWNER);
  await open(page, '2026-12-23', '2026-12-20T15:00:00Z');
  const r = await page.evaluate(() => {
    const day = document.querySelector('[data-date="2026-12-23"]')!;
    const games = [...day.querySelectorAll('.ck-month-game')];
    return {
      n: games.length,
      font: parseFloat(getComputedStyle(document.querySelector('.ck-mtri-text')!).fontSize),
      spare: day.getBoundingClientRect().bottom - Math.max(...games.map((g) => g.getBoundingClientRect().bottom)),
      scroll: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    };
  });
  expect(r.n).toBe(15);
  expect(r.font / 10.56).toBeGreaterThanOrEqual(1.5);
  expect(r.spare).toBeGreaterThan(0);
  expect(r.scroll).toBeLessThanOrEqual(0);
  // a game still to come: right of the teams, where nothing is written
  await context.route((u) => u.hostname !== 'localhost', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: 'game' }));
  const line = page.locator('[data-date="2026-12-29"] .ck-month-game:not(.ck-month-tv)').first();
  const href = (await line.locator('a[data-testid="game-link"]').getAttribute('href'))!;
  const b = (await line.boundingBox())!;
  const popup = context.waitForEvent('page');
  await page.mouse.click(b.x + b.width - 12, b.y + b.height / 2);
  expect(new URL((await popup).url()).pathname).toBe(new URL(href).pathname);
});
