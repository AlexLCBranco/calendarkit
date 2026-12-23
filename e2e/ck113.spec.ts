// CK-113: "Will watch live highlights" / "Watched live highlights" in the Watch box: set, replace, clear; half-closed
// eyes on the card told apart from the other four states (pixels compared); the hover says what it means; a part sits
// beside the planned one and goes when it becomes watched; the box keeps its width; the cards keep their heights.
import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
const OUT = 'test-output/ck113';
const TIP = 'Live highlights: the game is on, you look up now and then';
const STATES = ['will-live', 'will-rec', 'watched-live', 'watched-rec', 'will-hl', 'watched-hl'];

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(NOW);
  await page.goto('/calendar/?view=league&layout=slate&date=2026-11-15');
  await expect(page.getByTestId('slate')).toBeVisible();
  await setNotes(page, true);
});
const card = (page: Page, i: number) => page.locator('[data-testid="slate"] .ck-slate-card').nth(i);
const spot = (page: Page, i: number) => card(page, i).getByTestId('marks-spot');
const heights = (page: Page) => page.locator('[data-testid="slate"] .ck-slate-card').evaluateAll((cs) => cs.map((c) => c.getBoundingClientRect().height));

test('both marks set, replace and clear; the hover says what they mean; a part beside the planned one only @size', async ({ page }) => {
  await spot(page, 0).click();
  const menu = page.getByTestId('marks-menu');
  expect(await menu.evaluate((m) => m.getBoundingClientRect().width)).toBe(236);
  await expect(menu.getByTestId('mark-will-hl')).toHaveText('Will watch live highlights');
  await expect(menu.getByTestId('mark-watched-hl')).toHaveText('Watched live highlights');
  await expect(menu.getByTestId('mark-will-hl')).toHaveAttribute('title', TIP);
  await menu.getByTestId('mark-will-live').click();
  await menu.getByTestId('mark-will-hl').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-hl');
  await expect(spot(page, 0).locator('[data-mark="eyes"]')).toHaveAttribute('data-state', 'will-hl');
  await expect(spot(page, 0)).toHaveAttribute('title', `Will watch live highlights\n${TIP}`);
  await menu.getByTestId('mark-part-3q').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-hl part-3q');
  await expect(spot(page, 0).locator('[data-mark="eyes"]')).toHaveAttribute('data-letters', '3Q');
  await expect(spot(page, 0)).toHaveAttribute('title', `Will watch live highlights · 3Q only\n${TIP}`);
  mkdirSync(OUT, { recursive: true });
  await menu.screenshot({ path: `${OUT}/menu.png` });
  await menu.getByTestId('mark-watched-hl').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'watched-hl');
  await expect(menu.getByTestId('mark-part-3q')).toBeDisabled();
  await menu.getByTestId('mark-watched-rec').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'watched-rec');
  await menu.getByTestId('mark-watched-hl').click();
  await menu.getByTestId('mark-watched-hl').click();
  await expect(spot(page, 0)).not.toHaveAttribute('data-marks');
});

test('half-closed eyes differ from the other four states at the card size; the cards keep their heights @size', async ({ page }) => {
  const before = await heights(page);
  // the six states stored on the first six cards (the menu path is the test above)
  const ids = await page.locator('[data-testid="slate"] .ck-slate-card').evaluateAll((cs, n) => cs.slice(0, n).map((c) => c.getAttribute('data-game-id')!), STATES.length);
  await page.evaluate(
    ([ids, states]) => localStorage.setItem('ck:notes:v1', JSON.stringify(Object.fromEntries(ids.map((id, i) => [id, { pre: '', live: '', post: '', shown: 'pre', marks: [states[i]] }])))),
    [ids, STATES] as const,
  );
  await page.reload();
  await expect(page.getByTestId('slate')).toBeVisible();
  await setNotes(page, true);
  await page.mouse.move(2, 2);
  for (const [i, id] of STATES.entries()) await expect(card(page, i).locator('[data-mark="eyes"]')).toHaveAttribute('data-state', id);
  expect(await heights(page)).toEqual(before);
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
    const d = (a: number, b: number) => {
      let k = 0;
      for (let j = 0; j < px[a]!.length; j += 4) if (Math.abs(px[a]![j]! - px[b]![j]!) + Math.abs(px[a]![j + 1]! - px[b]![j + 1]!) + Math.abs(px[a]![j + 2]! - px[b]![j + 2]!) > 120) k++;
      return k / (40 * 24);
    };
    // each highlights state against every other state
    return [4, 5].flatMap((h) => [0, 1, 2, 3, 4, 5].filter((o) => o !== h).map((o) => d(h, o)));
  }, STATES.length);
  for (const x of diff) expect(x).toBeGreaterThan(0.12);
  mkdirSync(OUT, { recursive: true });
  await page.evaluate((states) => {
    const row = document.createElement('div');
    row.id = 'ck113-row';
    row.style.cssText = 'position:fixed;left:10px;top:10px;z-index:9999;display:flex;gap:24px;padding:12px;background:#171a21;color:#e6e8ec;font:12px sans-serif';
    const cards = [...document.querySelectorAll('[data-testid="slate"] .ck-slate-card')];
    states.forEach((s, i) => {
      const cell = document.createElement('div');
      cell.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:4px';
      cell.append(cards[i]!.querySelector('[data-mark="eyes"]')!.cloneNode(true), s);
      row.append(cell);
    });
    document.body.append(row);
  }, STATES);
  await page.locator('#ck113-row').screenshot({ path: `${OUT}/six-states.png` });
});
