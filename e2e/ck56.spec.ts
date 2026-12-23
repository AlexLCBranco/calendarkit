// CK-56: styling only the selected words of a Slate note — the bar over a selection, each of its buttons, the rest of
// the note untouched, kept over a reload (saved on click-away), an old plain note opening unchanged, the styles in the
// copied image.

import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { setNotes } from './nav';
import { copySlate } from './slatecopy';

const NOW = new Date('2026-11-15T15:00:00Z');
const KEY = 'ck:notes:v1';
const OUT = 'test-output/ck56';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate'));

async function openSlate(page: Page, seed?: Record<string, unknown>) {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.setFixedTime(NOW);
  if (seed) await page.addInitScript(([k, v]) => localStorage.getItem(k) ?? localStorage.setItem(k, v), [KEY, JSON.stringify(seed)] as const);
  await page.goto('/calendar/?view=league&layout=slate&date=2026-11-15');
  await expect(page.getByTestId('slate')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await setNotes(page, true);
}
const card = (page: Page, i: number) => page.locator('[data-testid="slate"] .ck-slate-card').nth(i);
const field = (page: Page, i: number) => card(page, i).getByTestId('note-text');
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), KEY);

/** Selects the characters [from, to) of the field's text (through its text nodes). */
async function select(page: Page, i: number, from: number, to: number) {
  await field(page, i).evaluate(
    (el, [from, to]) => {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const at = (n: number): [Node, number] => {
        let pos = 0;
        for (let t = w.nextNode(); t; t = w.nextNode()) {
          const len = t.textContent!.length;
          if (n <= pos + len) return [t, n - pos];
          pos += len;
        }
        throw new Error('past the text');
      };
      const r = document.createRange();
      w.currentNode = el;
      r.setStart(...at(from!));
      w.currentNode = el;
      r.setEnd(...at(to!));
      (el as HTMLElement).focus();
      document.getSelection()!.removeAllRanges();
      document.getSelection()!.addRange(r);
    },
    [from, to],
  );
  await expect(page.getByTestId('style-bar')).toBeVisible();
}
/** The drawn style of each word (computed), by its text. */
const words = (page: Page, i: number) =>
  field(page, i).evaluate((el) => {
    const out: Record<string, { color: string; weight: string; style: string; deco: string; bg: string }> = {};
    const root = getComputedStyle(el).color;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      const p = t.parentElement!;
      const cs = getComputedStyle(p);
      let deco = '';
      let bg = '';
      for (let e: HTMLElement | null = p; e && e !== el; e = e.parentElement) {
        deco += getComputedStyle(e).textDecorationLine.replace('none', '');
        const b = getComputedStyle(e).backgroundColor;
        if (b !== 'rgba(0, 0, 0, 0)') bg = b;
      }
      for (const word of t.textContent!.split(/\s+/).filter(Boolean)) out[word] = { color: cs.color === root ? 'default' : cs.color, weight: cs.fontWeight, style: cs.fontStyle, deco: deco.trim(), bg };
    }
    return out;
  });

test('colour two words: only they change; saved on click-away; a reload keeps them @size', async ({ page }) => {
  await openSlate(page);
  const id = (await card(page, 0).getAttribute('data-game-id'))!;
  await field(page, 0).click();
  await page.keyboard.type('fade the road dog tonight');
  // "road dog" = [9, 17)
  await select(page, 0, 9, 17);
  const bar = (await page.getByTestId('style-bar').boundingBox())!;
  mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: `${OUT}/bar.png`, clip: { x: bar.x - 40, y: bar.y - 10, width: bar.width + 200, height: bar.height + 90 } });
  await page.getByTestId('style-color-red').click();
  // click-away saves at once
  await page.getByTestId('slate-header').click();
  await expect(page.getByTestId('style-bar')).toHaveCount(0);
  const n = (await stored(page))[id];
  expect(n.pre).toBe('fade the road dog tonight');
  expect(n.fmt.pre).toEqual(['fade the ', ['road dog', { c: 'red' }], ' tonight']);
  const check = async () => {
    const w = await words(page, 0);
    expect(w.road!.color).toBe('rgb(255, 107, 107)');
    expect(w.dog!.color).toBe('rgb(255, 107, 107)');
    for (const x of ['fade', 'the', 'tonight']) expect(w[x]).toEqual({ color: 'default', weight: '400', style: 'normal', deco: '', bg: '' });
  };
  await check();
  await page.reload();
  await expect(page.getByTestId('slate')).toBeVisible();
  await setNotes(page, true);
  await expect(field(page, 0)).toHaveText('fade the road dog tonight');
  await check();
  mkdirSync(OUT, { recursive: true });
  await card(page, 0).screenshot({ path: `${OUT}/red-words.png` });
});

test('each button: bold, italic, underline, strikethrough, highlight, every colour; typing on keeps the text whole', async ({ page }) => {
  await openSlate(page);
  const id = (await card(page, 1).getAttribute('data-game-id'))!;
  await field(page, 1).click();
  const text = 'aa bb cc dd ee ff gg hh ii jj kk';
  await page.keyboard.type(text);
  const plan: [string, number][] = [['bold', 0], ['italic', 3], ['underline', 6], ['strike', 9], ['highlight', 12], ['color-white', 15], ['color-red', 18], ['color-yellow', 21], ['color-green', 24], ['color-blue', 27], ['color-grey', 30]];
  for (const [btn, at] of plan) {
    await select(page, 1, at, at + 2);
    await page.getByTestId(`style-${btn}`).click();
  }
  const w = await words(page, 1);
  expect(w.aa!.weight).toBe('700');
  expect(w.bb!.style).toBe('italic');
  expect(w.cc!.deco).toContain('underline');
  expect(w.dd!.deco).toContain('line-through');
  expect(w.ee!.bg).not.toBe('');
  expect([w.ff, w.gg, w.hh, w.ii, w.jj, w.kk].map((x) => x!.color)).toEqual(['rgb(255, 255, 255)', 'rgb(255, 107, 107)', 'rgb(255, 211, 77)', 'rgb(76, 217, 138)', 'rgb(90, 169, 255)', 'rgb(139, 147, 161)']);
  // a second click takes bold off again
  await select(page, 1, 0, 2);
  await expect(page.getByTestId('style-bold')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('style-bold').click();
  expect((await words(page, 1)).aa!.weight).toBe('400');
  // Enter adds a line; the text stays whole
  await field(page, 1).press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('next line');
  await page.getByTestId('slate-header').click();
  const n = (await stored(page))[id];
  expect(n.pre).toBe(`${text}\nnext line`);
  expect(n.fmt.pre.map((s: string | [string]) => (typeof s === 'string' ? s : s[0])).join('')).toBe(n.pre);
  await card(page, 1).screenshot({ path: `${OUT}/every-button.png` });
});

test('an old plain note opens unchanged; each space keeps its own styled text', async ({ page }) => {
  const ids = await (async () => {
    await page.clock.setFixedTime(NOW);
    await page.goto('/calendar/?view=league&layout=slate&date=2026-11-15');
    await expect(card(page, 0)).toBeVisible();
    return page.locator('[data-testid="slate"] .ck-slate-card').evaluateAll((cs) => cs.map((c) => c.getAttribute('data-game-id')!));
  })();
  const old = { pre: 'line one\nline <b>two</b>', live: 'LIVE text', post: '', shown: 'pre' };
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, JSON.stringify({ [ids[0]!]: old })] as const);
  await openSlate(page);
  await expect(field(page, 0)).toHaveText('line oneline <b>two</b>');
  expect(await field(page, 0).evaluate((e) => (e as HTMLElement).innerText)).toBe('line one\nline <b>two</b>');
  expect(await field(page, 0).locator('b').count()).toBe(0);
  // style a word in PRE, switch to LIVE: its own text, unstyled; back: still styled
  await select(page, 0, 0, 4);
  await page.getByTestId('style-italic').click();
  await page.getByTestId('slate-header').click();
  await card(page, 0).getByTestId('note-switch').click();
  await expect(field(page, 0)).toHaveText('LIVE text');
  expect(Object.values(await words(page, 0)).every((x) => x.style === 'normal')).toBe(true);
  await card(page, 0).getByTestId('note-switch').click();
  await card(page, 0).getByTestId('note-switch').click();
  // "line" is twice in the note: the first one, the styled one
  const first = field(page, 0).locator('span').first();
  await expect(first).toHaveText('line');
  expect(await first.evaluate((e) => getComputedStyle(e).fontStyle)).toBe('italic');
  const n = (await stored(page))[ids[0]!];
  expect(n.live).toBe('LIVE text');
  expect(n.fmt.live).toBeUndefined();
  expect(n.fmt.pre[0]).toEqual(['line', { i: 1 }]);
  expect(n.pre).toBe(old.pre);
});

test('copy as image shows the colours @size', async ({ page }) => {
  await openSlate(page);
  await field(page, 0).click();
  await page.keyboard.type('GREEN words here');
  await select(page, 0, 0, 5);
  await page.getByTestId('style-color-green').click();
  await page.getByTestId('slate-header').click();
  const r = await copySlate(page, 'copy-view', 'ck56-colours');
  const note = r.stage.cards[0]!.note!;
  expect(note.text).toBe('GREEN words here');
  const k = r.ratio;
  const found = await page.evaluate(
    async ({ png, x, y, w, h }) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      const d = ctx.getImageData(x, y, w, h).data;
      let green = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 1]! > 180 && d[i]! < 140 && d[i + 2]! < 170) green++;
      return green;
    },
    { png: r.png, x: Math.round(note.x * k), y: Math.round(note.y * k), w: Math.round(note.w * k), h: Math.round(note.h * k) },
  );
  expect(found).toBeGreaterThan(50);
});
