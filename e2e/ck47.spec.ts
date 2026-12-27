// CK-47: the copy layout shown live (the gauntlet whiteboard's Slate: slate.html?copy=1) draws each card's game button
// when the host asks for it (&menu=1) — where the Slate's own cards have it, opening the same pop-up — and a copy
// without it is as before: no button, the same card sizes.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { APP } from './app';

const DATE = '2026-11-16';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once'));

async function open(page: Page, query: string) {
  await page.goto(`${APP}slate.html?date=${DATE}&${query}`);
  await expect(page.locator('.ck-slate-card').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Each card's box, and its button's box inside the card (px from the card's corner, sub-pixel noise rounded off). */
const boxes = (page: Page) =>
  page.locator('.ck-slate-card').evaluateAll((cards) =>
    cards.map((c) => {
      const r = c.getBoundingClientRect();
      const b = c.querySelector('[data-testid="game-menu"]')?.getBoundingClientRect();
      const round = (n: number) => Math.round(n * 10) / 10;
      return { id: c.getAttribute('data-game-id'), w: round(r.width), h: round(r.height), button: b ? [round(b.x - r.x), round(b.y - r.y), round(b.width), round(b.height)] : null };
    }),
  );

for (const notes of ['notes=0', 'notes=1']) {
  test(`live copy (${notes}): one button per game with menu=1, none without, the cards the same size`, async ({ page }) => {
    await open(page, `copy=1&${notes}`);
    const bare = await boxes(page);
    expect(bare.length).toBeGreaterThan(1);
    expect(bare.every((c) => c.button === null)).toBe(true);
    await open(page, `copy=1&menu=1&${notes}`);
    const withMenu = await boxes(page);
    expect(withMenu.every((c) => c.button !== null)).toBe(true);
    await expect(page.getByTestId('game-menu')).toHaveCount(withMenu.length);
    expect(withMenu.map(({ id, w, h }) => ({ id, w, h }))).toEqual(bare.map(({ id, w, h }) => ({ id, w, h })));
    // in the away row's "@" cell, the home row keeps its "@"
    const rows = page.locator('.ck-slate-card').first().locator('.ck-slate-row');
    await expect(rows.nth(0).locator('.ck-slate-at [data-testid="game-menu"]')).toHaveCount(1);
    await expect(rows.nth(1).locator('.ck-slate-at')).toHaveText('@');
  });
}

test('live copy: the button is where the Slate page\'s cards have it, and opens the same pop-up', async ({ page }) => {
  // info-only cards are drawn at ×1 in both layouts, so the button's place in its card is the same to the pixel
  await open(page, 'notes=0');
  const slate = await boxes(page);
  await open(page, 'copy=1&menu=1&notes=0');
  const copy = await boxes(page);
  expect(copy.map((c) => [c.id, c.button])).toEqual(slate.map((c) => [c.id, c.button]));
  await page.getByTestId('game-menu').first().click();
  const pop = page.getByTestId('game-links-popup');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ck-game-link').filter({ hasText: 'NBA.com ↗' })).toHaveCount(1);
  await expect(pop.locator('.ck-game-link').last()).toHaveText(/ last 10 ↗$/);
});

test('live copy: "❄" on a cold game\'s button is the Slate\'s rule (unit-tested); here every button has the arrow without weather', async ({ page }) => {
  await open(page, 'copy=1&menu=1');
  for (const b of await page.getByTestId('game-menu').all()) {
    await expect(b).toHaveText('');
    await expect(b.getByTestId('game-menu-chevron')).toBeVisible();
  }
});
