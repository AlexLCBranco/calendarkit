// CK-55: a game's marks on the Slate — the spot under the note's ⇄ (faint eyes when unset, the set marks' icons), its
// menu (set / clear each mark), saved with the game's note (a reload keeps them), the hover words, "stay away" dimming
// the card, the counts and their filter, copies drawing the set marks only — and the card, the note and the Slate
// keeping their exact sizes with no mark, one and four.

import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { setNotes } from './nav';
import { copySlate } from './slatecopy';

const NOW = new Date('2026-11-15T15:00:00Z');
const KEY = 'ck:notes:v1';
const OUT = 'test-output/ck55';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate'));

async function openSlate(page: Page) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.setFixedTime(NOW);
  await page.goto('/calendar/?view=league&layout=slate&date=2026-11-15');
  await expect(page.getByTestId('slate')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await setNotes(page, true);
}
const card = (page: Page, i: number) => page.locator('[data-testid="slate"] .ck-slate-card').nth(i);
const spot = (page: Page, i: number) => card(page, i).getByTestId('marks-spot');
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);
/** Every card's box, the note boxes', the grid's and the scroller's content size. */
const sizes = (page: Page) =>
  page.evaluate(() => {
    const box = (e: Element) => {
      const r = e.getBoundingClientRect();
      return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10);
    };
    const s = document.querySelector('[data-testid="slate"]')!;
    return { cards: [...s.querySelectorAll('.ck-slate-card')].map(box), notes: [...s.querySelectorAll('.ck-gnote')].map(box), grid: box(s.querySelector('.ck-slate-grid')!), scroll: [s.scrollWidth, s.scrollHeight], tools: box(document.querySelector('[data-testid="notes-tools"]')!) };
  });
async function mark(page: Page, i: number, ...ids: string[]) {
  await spot(page, i).click();
  const menu = page.getByTestId('marks-menu');
  await expect(menu).toBeVisible();
  for (const id of ids) await menu.getByTestId(`mark-${id}`).click();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
}

test('sizes: the cards, the notes and the Slate keep their exact sizes with no mark, one mark and four marks @size', async ({ page }) => {
  await openSlate(page);
  const before = await sizes(page);
  // unset: one faint pair of eyes
  await expect(spot(page, 0).locator('.ck-mark-faint')).toHaveCount(1);
  await mark(page, 0, 'will-live');
  expect(await sizes(page)).toEqual(before);
  await mark(page, 1, 'will-rec', 'part-2h', 'stay-away', 'one-bet');
  await expect(spot(page, 1)).toHaveAttribute('data-marks', 'will-rec part-2h stay-away one-bet');
  await expect(spot(page, 1).locator('svg')).toHaveCount(3);
  // the counts show in the bar's free room (wide enough at both desktop sizes) and add no row
  await expect(page.getByTestId('mark-counts')).toBeVisible();
  expect(await sizes(page)).toEqual(before);
  // the spot sits inside its card, under ⇄, right of the odds, above the note box
  const r = await card(page, 1).evaluate((c) => {
    const b = (s: string) => c.querySelector(s)!.getBoundingClientRect();
    return { c: c.getBoundingClientRect().toJSON(), m: b('[data-testid="marks-spot"]').toJSON(), sw: b('[data-testid="note-switch"]').toJSON(), note: b('.ck-gnote').toJSON(), odds: Math.max(...[...c.querySelectorAll('.ck-slate-odds')].map((o) => o.getBoundingClientRect().right)) };
  });
  expect(r.m.top).toBeGreaterThanOrEqual(r.sw.bottom);
  expect(r.m.bottom).toBeLessThanOrEqual(r.note.top);
  expect(r.m.left).toBeGreaterThan(r.odds);
  expect(r.m.right).toBeLessThanOrEqual(r.c.right);
  mkdirSync(OUT, { recursive: true });
  await card(page, 1).screenshot({ path: `${OUT}/marks-four.png` });
  await card(page, 0).screenshot({ path: `${OUT}/marks-one.png` });
  await card(page, 2).screenshot({ path: `${OUT}/marks-none.png` });
});

test('menu: each mark sets and clears; the part only beside a planned watch; a reload keeps them; the hover says them in words', async ({ page }) => {
  await openSlate(page);
  const id = (await card(page, 0).getAttribute('data-game-id'))!;
  await spot(page, 0).click();
  const menu = page.getByTestId('marks-menu');
  // no watch yet: the part can't be chosen
  await expect(menu.getByTestId('mark-part-2h')).toBeDisabled();
  for (const w of ['will-live', 'will-rec', 'watched-live', 'watched-rec']) {
    await menu.getByTestId(`mark-${w}`).click();
    await expect(spot(page, 0)).toHaveAttribute('data-marks', w);
    await expect(menu.getByTestId(`mark-${w}`)).toHaveAttribute('aria-pressed', 'true');
  }
  // a watched one: no part
  await expect(menu.getByTestId('mark-part-4q')).toBeDisabled();
  await menu.getByTestId('mark-watched-rec').click();
  await expect(spot(page, 0)).not.toHaveAttribute('data-marks');
  await menu.getByTestId('mark-will-live').click();
  await menu.getByTestId('mark-part-4q').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live part-4q');
  await menu.getByTestId('mark-whole').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live');
  await menu.getByTestId('mark-part-2h').click();
  for (const m of ['stay-away', 'one-bet']) {
    await menu.getByTestId(`mark-${m}`).click();
    await expect(menu.getByTestId(`mark-${m}`)).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live part-2h stay-away one-bet');
  // a click outside closes the menu
  await page.getByTestId('slate-header').click();
  await expect(menu).toHaveCount(0);
  await expect(spot(page, 0)).toHaveAttribute('title', 'Will watch live · 2H only · Stay away · The one bet');
  // saved with the game's note, at once
  expect((await stored(page))[id]).toMatchObject({ marks: ['will-live', 'part-2h', 'stay-away', 'one-bet'] });
  await page.reload();
  await expect(page.getByTestId('slate')).toBeVisible();
  await setNotes(page, true);
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live part-2h stay-away one-bet');
  await expect(spot(page, 0).locator('[data-mark="eyes"]')).toHaveAttribute('data-letters', '2H');
  // clearing every mark removes the game's entry (no note text either)
  await mark(page, 0, 'will-live', 'stay-away', 'one-bet');
  await expect(spot(page, 0)).not.toHaveAttribute('data-marks');
  await expect(spot(page, 0).locator('.ck-mark-faint')).toHaveCount(1);
  expect((await stored(page))[id]).toBeUndefined();
});

test('stay away dims the card\'s names and odds; the counts filter the night', async ({ page }) => {
  await openSlate(page);
  const op = (i: number) => card(page, i).locator('.ck-slate-name').first().evaluate((e) => getComputedStyle(e).opacity);
  expect(await op(0)).toBe('1');
  await mark(page, 0, 'stay-away');
  expect(Number(await op(0))).toBeLessThan(0.7);
  expect(Number(await card(page, 0).locator('.ck-slate-odds').first().evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(0.7);
  expect(await op(1)).toBe('1');
  await mark(page, 1, 'watched-live');
  await mark(page, 2, 'will-rec', 'one-bet');
  const total = await page.locator('[data-testid="slate"] .ck-slate-card').count();
  await expect(page.getByTestId('mark-count-eyes')).toHaveText('eyes 2');
  await expect(page.getByTestId('mark-count-away')).toHaveText('stay away 1');
  await expect(page.getByTestId('mark-count-bet')).toHaveText('one bet 1');
  const ids = async () => page.locator('[data-testid="slate"] .ck-slate-card').evaluateAll((cs) => cs.map((c) => c.getAttribute('data-game-id')));
  const all = await ids();
  await page.getByTestId('mark-count-eyes').click();
  expect(await ids()).toEqual([all[1], all[2]]);
  await page.getByTestId('mark-count-away').click();
  expect(await ids()).toEqual([all[0]]);
  await page.getByTestId('mark-count-away').click();
  await expect(page.locator('[data-testid="slate"] .ck-slate-card')).toHaveCount(total);
});

test('copy as image draws the set marks only (no faint eyes), inside each card, clear of the odds @size', async ({ page }) => {
  await openSlate(page);
  await mark(page, 0, 'will-live', 'part-4q', 'stay-away', 'one-bet');
  await mark(page, 1, 'watched-rec');
  const r = await copySlate(page, 'copy-view', 'ck55-marks');
  const [a, b, ...rest] = r.stage.cards;
  expect(a!.marks).toMatchObject({ set: 'will-live part-4q stay-away one-bet', icons: 3, faint: 0, inside: true, clearOfOdds: true });
  expect(b!.marks).toMatchObject({ set: 'watched-rec', icons: 1, faint: 0, inside: true, clearOfOdds: true });
  for (const c of rest) expect(c.marks).toMatchObject({ set: null, icons: 0, faint: 0 });
  // drawn in their colours, not as black shapes: the region holds near-white (the eyes), red (stay away) and gold (the bet)
  const k = r.ratio;
  const bx = a!.marks.box!;
  const found = await page.evaluate(
    async ({ png, x, y, w, h }) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      const d = ctx.getImageData(x, y, w, h).data;
      const out = { white: false, red: false, gold: false };
      for (let i = 0; i < d.length; i += 4) {
        const [R, G, B] = [d[i]!, d[i + 1]!, d[i + 2]!];
        if (R > 200 && G > 200 && B > 200) out.white = true;
        if (R > 200 && G < 120 && B < 120) out.red = true;
        if (R > 200 && G > 150 && G < 210 && B < 100) out.gold = true;
      }
      return out;
    },
    { png: r.png, x: Math.round(bx.x * k), y: Math.round(bx.y * k), w: Math.round(bx.w * k), h: Math.round(bx.h * k) },
  );
  expect(found).toEqual({ white: true, red: true, gold: true });
});
