// CK-112: the Watch box offers 1H / 2H next to Whole game and 1Q–4Q on the row below; each sets, replaces and clears,
// draws its letters on the card's eyes and says itself in the hover; old marks still read; the box is no wider.
import { expect, test, type Page } from './fixtures';
import { setNotes } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
const KEY = 'ck:notes:v1';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(NOW);
  await page.goto('/calendar/?view=league&layout=slate&date=2026-11-15');
  await expect(page.getByTestId('slate')).toBeVisible();
  await setNotes(page, true);
});
const card = (page: Page, i: number) => page.locator('[data-testid="slate"] .ck-slate-card').nth(i);
const spot = (page: Page, i: number) => card(page, i).getByTestId('marks-spot');

test('halves and quarters: order, rows, set / replace / clear, letters on the eyes, hover words, box width @size', async ({ page }) => {
  await spot(page, 0).click();
  const menu = page.getByTestId('marks-menu');
  await expect(menu.getByTestId('marks-part-halves').locator('button')).toHaveText(['Whole game', '1H only', '2H only']);
  await expect(menu.getByTestId('marks-part-quarters').locator('button')).toHaveText(['1Q only', '2Q only', '3Q only', '4Q only']);
  for (const id of ['1h', '1q', '2q', '3q']) await expect(menu.getByTestId(`mark-part-${id}`)).toBeDisabled();
  // the box keeps its width (236) and no part button's words spill out of it
  const fit = await menu.evaluate((m) => ({
    w: m.getBoundingClientRect().width,
    over: [...m.querySelectorAll('.ck-mark-part')].filter((b) => b.scrollWidth > b.clientWidth + 0.5 || b.getBoundingClientRect().right > m.getBoundingClientRect().right).length,
  }));
  expect(fit).toEqual({ w: 236, over: 0 });
  await menu.getByTestId('mark-will-live').click();
  for (const id of ['1h', '1q', '2q', '3q']) {
    await menu.getByTestId(`mark-part-${id}`).click();
    const L = id.toUpperCase();
    await expect(spot(page, 0)).toHaveAttribute('data-marks', `will-live part-${id}`);
    await expect(menu.getByTestId(`mark-part-${id}`)).toHaveAttribute('aria-pressed', 'true');
    await expect(spot(page, 0).locator('[data-mark="eyes"]')).toHaveAttribute('data-letters', L);
    await expect(spot(page, 0)).toHaveAttribute('title', `Will watch live · ${L} only`);
  }
  // a second click clears it
  await menu.getByTestId('mark-part-3q').click();
  await expect(spot(page, 0)).toHaveAttribute('data-marks', 'will-live');
  await expect(menu.getByTestId('mark-whole')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
});

test('marks stored before CK-112 (2H / 4Q) still read', async ({ page }) => {
  const ids = await page.locator('[data-testid="slate"] .ck-slate-card').evaluateAll((cs) => cs.slice(0, 2).map((c) => c.getAttribute('data-game-id')!));
  await page.evaluate(
    ([k, a, b]) => {
      const n = (marks: string[]) => ({ pre: '', live: '', post: '', shown: 'pre', marks });
      localStorage.setItem(k, JSON.stringify({ [a]: n(['will-live', 'part-2h']), [b]: n(['will-rec', 'part-4q']) }));
    },
    [KEY, ids[0]!, ids[1]!] as const,
  );
  await page.reload();
  await expect(page.getByTestId('slate')).toBeVisible();
  await expect(spot(page, 0).locator('[data-mark="eyes"]')).toHaveAttribute('data-letters', '2H');
  await expect(spot(page, 1).locator('[data-mark="eyes"]')).toHaveAttribute('data-letters', '4Q');
});
