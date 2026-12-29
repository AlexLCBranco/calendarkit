// CK-119: the Slate card's game button is a small down arrow in a thin box (it was "⋯"), "❄" in the same box on a cold
// game. The box is wider than the cell it sits in, so: it covers nothing of its card, no card grows, and a count a host
// puts before the arrow (gauntlet GT-76) widens it to the left without moving anything.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
const DATE = '2026-11-16';
// the info-only card, as before the change
const CARD = { w: 509, h: 78 };
// CK-139: the Slate page's cards fill their columns; no button may change their size (checked without the buttons)

const cards = (page: Page) => page.locator('.ck-slate-card');
const buttons = (page: Page) => page.getByTestId('game-menu');

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(NOW);
});

async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(cards(page).first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Every button: its size, and the parts of its card (text, logo) its box covers by more than half a pixel. */
const measure = (page: Page) =>
  buttons(page).evaluateAll((bs) =>
    bs.map((b) => {
      const r = b.getBoundingClientRect();
      const card = b.closest('.ck-slate-card')!;
      const c = card.getBoundingClientRect();
      const boxes: [string, DOMRect][] = [...card.querySelectorAll('img')].map((i) => ['logo', i.getBoundingClientRect()]);
      const walk = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (b.contains(n) || !n.textContent!.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const q of range.getClientRects()) boxes.push([n.textContent!, q]);
      }
      const covers = boxes.filter(([, q]) => q.width && q.left < r.right - 0.5 && q.right > r.left + 0.5 && q.top < r.bottom - 0.5 && q.bottom > r.top + 0.5).map(([t]) => t);
      return { w: r.width, h: r.height, inside: r.left >= c.left && r.right <= c.right && r.top >= c.top && r.bottom <= c.bottom, covers };
    }),
  );

const sizes = (page: Page) => cards(page).evaluateAll((cs) => cs.map((c) => [c.getBoundingClientRect().width, c.getBoundingClientRect().height]));

for (const [where, url, extra] of [
  ['the Slate page, notes hidden', `${APP}?view=league&layout=slate&date=${DATE}`, 'page'],
  ['the Slate part', `${APP}slate.html?date=${DATE}&notes=0`, 0],
  ['the live copy', `${APP}slate.html?date=${DATE}&copy=1&menu=1&notes=0`, undefined],
] as const)
  test(`${where}: the arrow, no "⋯", a 22 × 20 box covering nothing, the card's size as before; it opens the links @size`, async ({ page }) => {
    await open(page, url);
    expect(await buttons(page).count()).toBe(await cards(page).count());
    await expect(page.getByText('⋯')).toHaveCount(0);
    for (const b of await buttons(page).all()) await expect(b.getByTestId('game-menu-chevron')).toBeVisible();
    for (const m of await measure(page)) expect(m).toEqual({ w: 22, h: 20, inside: true, covers: [] });
    // (a copy's cards have the copy's width: there, the size without the buttons)
    const now = await sizes(page);
    if (extra === 'page') {
      await buttons(page).evaluateAll((bs) => bs.forEach((b) => b.remove()));
      expect(now).toEqual(await sizes(page));
      await open(page, url);
    } else if (extra !== undefined) for (const s of now) expect(s).toEqual([CARD.w + extra, CARD.h]);
    else {
      await open(page, url.replace('&menu=1', ''));
      await expect(buttons(page)).toHaveCount(0);
      expect(now).toEqual(await sizes(page));
      await open(page, url);
    }
    const b = buttons(page).first();
    expect(await b.evaluate((e) => [getComputedStyle(e).borderTopWidth, getComputedStyle(e).borderTopStyle, getComputedStyle(e).borderTopLeftRadius])).toEqual(['1px', 'solid', '6px']);
    await b.click();
    await expect(page.getByTestId('game-links-popup')).toBeVisible();
    await expect(page.getByTestId('game-links-popup').locator('.ck-game-links a').last()).toHaveText(/ last 10 ↗$/);
  });

test('notes shown: the button in the away row, covering nothing, also on a Cup night and a night with late tip-offs @size', async ({ page }) => {
  for (const date of [DATE, '2026-11-27', '2026-12-25']) {
    await open(page, `${APP}?view=league&layout=slate&date=${date}`);
    await setNotes(page, true);
    await expect(page.locator('.ck-slate-at [data-testid="game-menu"]').first()).toBeVisible();
    const withButtons = await sizes(page);
    for (const m of await measure(page)) expect(m, date).toEqual({ w: 22, h: 20, inside: true, covers: [] });
    await buttons(page).evaluateAll((bs) => bs.forEach((b) => b.remove()));
    expect(await sizes(page), date).toEqual(withButtons);
  }
});

test('with stay away and one bet beside it, the button still covers nothing @size', async ({ page }) => {
  await open(page, `${APP}?view=league&layout=slate&date=${DATE}`);
  const card = cards(page).first();
  await card.getByTestId('marks-spot').click();
  await page.getByTestId('marks-menu').getByTestId('mark-stay-away').click();
  await page.getByTestId('marks-menu').getByTestId('mark-one-bet').click();
  await page.keyboard.press('Escape');
  await expect(card.getByTestId('markcol-bet')).toBeVisible();
  expect((await measure(page))[0]).toEqual({ w: 22, h: 20, inside: true, covers: [] });
  const [b, away, odds] = await Promise.all([card.getByTestId('game-menu').boundingBox(), card.getByTestId('markcol-away').boundingBox(), card.getByTestId('slate-odds').first().boundingBox()]);
  // the button ends the column, over the eyes; the marks stand before it (CK-194)
  expect(away!.x + away!.width).toBeLessThanOrEqual(b!.x + 0.5);
  expect(away!.x).toBeGreaterThanOrEqual(odds!.x + odds!.width);
});

test('a cold game: "❄" in the same box @size', async ({ page }) => {
  await page.route('https://api.open-meteo.com/**', async (route) => {
    const n = new URL(route.request().url()).searchParams.get('latitude')!.split(',').length;
    const hours = Array.from({ length: 72 }, (_, i) => new Date(Date.parse(`${DATE}T00:00:00Z`) + i * 3_600_000).toISOString().slice(0, 16));
    const one = { hourly: { time: hours, apparent_temperature: hours.map(() => -15) } };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(n === 1 ? one : Array(n).fill(one)) });
  });
  await open(page, `${APP}?view=league&layout=slate&date=${DATE}`);
  const b = buttons(page).first();
  await expect(b).toHaveText('❄');
  await expect(b.getByTestId('game-menu-chevron')).toHaveCount(0);
  await expect(b).toHaveAttribute('title', /^Very cold at tip-off \(feels like −15 °C\)/);
  expect((await measure(page))[0]).toEqual({ w: 22, h: 20, inside: true, covers: [] });
  expect(await b.evaluate((e) => getComputedStyle(e).color)).toBe('rgb(159, 216, 255)');
  const cold = await sizes(page);
  await buttons(page).evaluateAll((bs) => bs.forEach((e) => e.remove()));
  expect(await sizes(page)).toEqual(cold);
});

test('a count before the arrow widens the box to the left; nothing else moves @size', async ({ page }) => {
  await open(page, `${APP}slate.html?date=${DATE}&copy=1&menu=1&notes=0`);
  const others = () => page.locator('.ck-slate-card, .ck-slate-card *:not(.ck-game-menu, .ck-game-menu *)').evaluateAll((es) => es.map((e) => JSON.stringify(e.getBoundingClientRect())));
  const [before, was] = [await others(), (await buttons(page).first().boundingBox())!];
  await page.addStyleTag({ content: '.ck-game-menu::before { content: "3"; }' });
  const now = (await buttons(page).first().boundingBox())!;
  expect(now.width).toBeGreaterThan(was.width);
  expect(now.x + now.width).toBeCloseTo(was.x + was.width, 1);
  expect(now.height).toBe(was.height);
  expect(await others()).toEqual(before);
});
