// CK-80: the unset marks spot is very faint (a quarter of its old 0.32) and back to 0.32 only while its card is
// hovered; the four set watch states each look different at the card's size (pixels compared pairwise, and a side by
// side picture saved for the owner); the cards keep their heights.
import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
const OUT = 'test-output/ck80';
const STATES = ['will-live', 'will-rec', 'watched-live', 'watched-rec'];

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(NOW);
  await page.goto('/calendar/?view=league&layout=slate&date=2026-11-15');
  await expect(page.getByTestId('slate')).toBeVisible();
  await setNotes(page, true);
});
const card = (page: Page, i: number) => page.locator('[data-testid="slate"] .ck-slate-card').nth(i);
const heights = (page: Page) => page.locator('[data-testid="slate"] .ck-slate-card').evaluateAll((cs) => cs.map((c) => c.getBoundingClientRect().height));
async function mark(page: Page, i: number, id: string) {
  await card(page, i).getByTestId('marks-spot').click();
  const menu = page.getByTestId('marks-menu');
  await menu.getByTestId(`mark-${id}`).click();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
}

test('unset spot: very faint, back to 0.32 only while its card is hovered', async ({ page }) => {
  const faint = card(page, 0).locator('.ck-mark-faint');
  const op = () => faint.evaluate((e) => Number(getComputedStyle(e).opacity));
  await page.mouse.move(2, 2);
  expect(await op()).toBeCloseTo(0.08, 2);
  await card(page, 0).locator('.ck-slate-name').first().hover();
  await expect.poll(op).toBeCloseTo(0.32, 2);
  await page.mouse.move(2, 2);
  await expect.poll(op).toBeCloseTo(0.08, 2);
});

test('the four set states look different at the card size; the cards keep their heights @size', async ({ page }) => {
  const before = await heights(page);
  for (const [i, id] of STATES.entries()) await mark(page, i, id);
  await page.mouse.move(2, 2);
  for (const [i, id] of STATES.entries()) {
    const eyes = card(page, i).locator('[data-mark="eyes"]');
    await expect(eyes).toHaveAttribute('data-state', id);
    expect(Number(await eyes.evaluate((e) => getComputedStyle(e).opacity))).toBe(1);
  }
  expect(await heights(page)).toEqual(before);
  // each eyes drawn at its on-card size (40×24) on the card's background; pairwise share of clearly different pixels
  const diff = await page.evaluate(async (n) => {
    const cards = [...document.querySelectorAll('[data-testid="slate"] .ck-slate-card')].slice(0, n);
    const px = await Promise.all(
      cards.map(async (c) => {
        const svg = c.querySelector('[data-mark="eyes"]') as SVGSVGElement;
        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
        await img.decode();
        const cv = document.createElement('canvas');
        cv.width = 40;
        cv.height = 24;
        const g = cv.getContext('2d')!;
        g.fillStyle = getComputedStyle(c).backgroundColor;
        g.fillRect(0, 0, 40, 24);
        g.drawImage(img, 0, 0, 40, 24);
        return g.getImageData(0, 0, 40, 24).data;
      }),
    );
    const out: number[] = [];
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++) {
        let d = 0;
        for (let k = 0; k < px[a]!.length; k += 4) if (Math.abs(px[a]![k]! - px[b]![k]!) + Math.abs(px[a]![k + 1]! - px[b]![k + 1]!) + Math.abs(px[a]![k + 2]! - px[b]![k + 2]!) > 120) d++;
        out.push(d / (40 * 24));
      }
    return out;
  }, STATES.length);
  // every pair differs in at least 12% of the spot's pixels (a dot alone, as before CK-80, is about 2%)
  for (const d of diff) expect(d).toBeGreaterThan(0.12);
  mkdirSync(OUT, { recursive: true });
  for (const [i, id] of STATES.entries()) await card(page, i).getByTestId('marks-spot').screenshot({ path: `${OUT}/${id}.png` });
  // the four side by side, for the owner
  await page.evaluate((states) => {
    const row = document.createElement('div');
    row.id = 'ck80-row';
    row.style.cssText = 'position:fixed;left:10px;top:10px;z-index:9999;display:flex;gap:24px;padding:12px;background:#171a21;color:#e6e8ec;font:12px sans-serif';
    const cards = [...document.querySelectorAll('[data-testid="slate"] .ck-slate-card')];
    states.forEach((s, i) => {
      const cell = document.createElement('div');
      cell.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px';
      cell.append(cards[i]!.querySelector('[data-mark="eyes"]')!.cloneNode(true), s);
      row.append(cell);
    });
    const none = document.createElement('div');
    none.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px';
    none.append(cards[states.length]!.querySelector('[data-mark="eyes"]')!.cloneNode(true), 'unset');
    row.append(none);
    document.body.append(row);
  }, STATES);
  await page.locator('#ck80-row').screenshot({ path: `${OUT}/four-states.png` });
});
