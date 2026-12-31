// CK-199: every stretch chip ("7in11") carries the game's number in its stretch in a round mark on its corner; the chip keeps
// its size, and the plain dot that stood there on a back-to-back is gone.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { copyViewButton } from './shareMenu';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

// Memphis' 7in11: Nov 13 is its 2nd game, Nov 14 its 3rd; New Orleans' Nov 13 is the 5th of its own
const DAY = '2026-11-13';
const open = async (page: Page, query: string) => {
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(`${APP}?${query}`);
};

test('a Slate card: the number on both teams’ chips, no plain dot, the chip as big as without it @size', async ({ page }) => {
  await open(page, `view=league&layout=slate&date=${DAY}`);
  const card = page.locator('.ck-slate-card', { hasText: 'Grizzlies' });
  await expect(card.locator('.ck-fx-chip')).toHaveText(['7in11', '7in11']);
  expect(await card.locator('.ck-fx-chip').evaluateAll((es) => es.map((e) => getComputedStyle(e, '::after').content.replace(/"/g, '')))).toEqual(['2', '5']);
  // both are on a back-to-back after two days off: the badge, the two nights and the chip, nothing else
  expect(await card.locator('.ck-fx').evaluateAll((es) => es.map((e) => e.children.length))).toEqual([4, 4]);
  const sizes = await card.locator('.ck-fx-chip').first().evaluate((e) => {
    const box = () => [e.getBoundingClientRect().width, e.getBoundingClientRect().height];
    const withMark = box();
    e.removeAttribute('data-nth');
    return [withMark, box()];
  });
  expect(sizes[0]).toEqual(sizes[1]);
});

for (const [name, query, chip] of [
  ['League List', `view=league&layout=list&date=${DAY}`, '.ck-fx-chip'],
  ['Team List', `view=team&layout=list&team=MEM&on=${DAY}`, '.ck-fx-chip'],
  ['Team Calendar', `view=team&layout=calendar&team=MEM&on=${DAY}`, '.ck-day-cell :is(.ck-tif, .ck-opp-tif)'],
  ['Grid', `view=league&layout=grid&date=${DAY}`, '.ck-fx-chip'],
  ['Spots', `view=league&layout=spots&date=${DAY}`, '.ck-spot-stretch'],
  ['two schedules', 'view=matchup&game=0022600426', '.ck-fx-chip'],
] as const)
  test(`${name}: every stretch chip has its number, the one its words say`, async ({ page }) => {
    await open(page, query);
    await expect(page.locator(chip).first()).toBeVisible();
    const seen = await page.locator(chip).evaluateAll((es) => es.map((e) => ({ text: e.textContent!, n: getComputedStyle(e, '::after').content.replace(/"/g, '') })));
    for (const { text, n } of seen) {
      expect(n, text).toMatch(/^[1-7]$/);
      if (text.includes('·')) expect(text).toMatch(new RegExp(`· ${n}(st|nd|rd|th)$`));
    }
  });

test('a copied picture has the numbers too', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, `view=league&layout=list&date=${DAY}`);
  await expect(page.locator('.ck-fx-chip').first()).toBeVisible();
  // the picture is an SVG of the page's own elements, read before it is drawn
  await page.evaluate(() => {
    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!;
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      ...src,
      set(v: string) {
        if (v.startsWith('data:image/svg')) (window as unknown as { __svg?: string }).__svg = decodeURIComponent(v);
        src.set!.call(this, v);
      },
    });
  });
  await (await copyViewButton(page)).click();
  await expect.poll(() => page.evaluate(() => !!(window as unknown as { __svg?: string }).__svg), { timeout: 30_000 }).toBe(true);
  const svg = await page.evaluate(() => (window as unknown as { __svg: string }).__svg);
  for (const n of [2, 5]) expect(svg, `the mark ${n}`).toMatch(new RegExp(`content: ?['"]?(&quot;)?${n}\\b`));
});
