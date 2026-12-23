// CK-111: Shift + click on games selects them like a dragged box. On the team calendar, the league list and the Slate:
// a box around some games, then Shift + clicks on the same games, give the same count, the same bar actions and a
// copied picture of the same size; Shift + click on a selected game takes it out; a Shift + click opens nothing (no
// navigation, no new window) and highlights no text; a box followed by a Shift + click adds to it.

import { expect, test, type Page } from './fixtures';

const NOW = new Date('2026-11-15T15:00:00Z');

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop' && info.project.name !== 'desktop-xl', 'desktop widths only'));

async function open(page: Page, search: string) {
  await page.clock.setFixedTime(NOW);
  await page.goto(`/calendar/${search}`);
  await expect(page.locator('.ck-select-area [data-game-id]').first()).toBeVisible();
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
}

type R = { left: number; top: number; right: number; bottom: number; id: string };
/** The games matching `sel` fully on screen (clear of a list's auto-scroll zones), in page order. */
const shown = (page: Page, sel: string) =>
  page.evaluate((sel) => {
    return [...document.querySelectorAll<HTMLElement>(sel)]
      .map((e) => ({ e, r: e.getBoundingClientRect(), sc: e.closest('[data-select-scroller]')?.getBoundingClientRect() }))
      .filter(({ r, sc }) => r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && (!sc || (r.top >= sc.top + 60 && r.bottom <= sc.bottom - 60)))
      .map(({ e, r }) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, id: e.dataset.gameId! }));
  }, sel);

const highlighted = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ck-select-area [data-game-id]')].filter((e) => getComputedStyle(e).outlineStyle === 'solid').map((e) => e.dataset.gameId!));

const count = (page: Page) => page.getByTestId('selection-count').textContent();
/** The bar's actions (its buttons, by test id or label). */
const actions = (page: Page) => page.getByTestId('selection-bar').evaluate((bar) => [...bar.querySelectorAll('button, a')].map((b) => b.getAttribute('data-testid') ?? b.getAttribute('aria-label') ?? b.textContent));

async function drag(page: Page, a: { x: number; y: number }, b: { x: number; y: number }) {
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
}

async function shiftClick(page: Page, r: R) {
  await page.keyboard.down('Shift');
  await page.mouse.click((r.left + r.right) / 2, (r.top + r.bottom) / 2);
  await page.keyboard.up('Shift');
}

/** Copies the selection from the bar; the clipboard picture's size. */
async function copiedSize(page: Page) {
  await page.evaluate(() => navigator.clipboard.writeText(''));
  const button = page.getByTestId('copy-selection');
  await button.click();
  await expect(button).toHaveAttribute('data-state', 'copied', { timeout: 30_000 });
  const size = await page.evaluate(async () => {
    const item = (await navigator.clipboard.read()).find((i) => i.types.includes('image/png'))!;
    const bmp = await createImageBitmap(await item.getType('image/png'));
    return [bmp.width, bmp.height];
  });
  await expect(button).toHaveAttribute('data-state', 'idle', { timeout: 5000 });
  return size;
}

const cases = [
  { name: 'team calendar', search: '?view=team&layout=calendar&team=BOS', sel: '.ck-team-grid .ck-day-cell .ck-card' },
  { name: 'league list', search: '?view=league&layout=list&date=2026-11-15', sel: '.ck-lday .ck-card' },
  { name: 'Slate', search: '?view=league&layout=slate&date=2026-11-15', sel: '.ck-slate-card[data-game-id]' },
];

for (const k of cases) {
  test(`${k.name}: Shift + click selects like a box @size`, async ({ page, context }) => {
    test.setTimeout(120_000);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, k.search);
    const games = await shown(page, k.sel);
    expect(games.length).toBeGreaterThanOrEqual(3);
    const three = games.slice(0, 3);

    // a box around exactly those three: from the first's top-left corner to the third's bottom-right, kept inside
    // them sideways when they stack (a list) — on a calendar row they sit side by side
    const a = { x: Math.min(...three.map((g) => g.left)) + 3, y: Math.min(...three.map((g) => g.top)) + 3 };
    const b = { x: Math.max(...three.map((g) => g.right)) - 3, y: Math.max(...three.map((g) => g.bottom)) - 3 };
    if (three.every((g) => g.left === three[0]!.left)) a.x = b.x = (three[0]!.left + three[0]!.right) / 2 + 1;
    await drag(page, a, b);
    const boxed = await highlighted(page);
    const want = new Set(three.map((g) => g.id));
    // a box over a calendar may catch more than the three; the Shift + clicks below pick what it caught
    const picked = games.filter((g) => boxed.includes(g.id));
    console.log(`[ck111] ${k.name}: box ${boxed.length} games`);
    expect(boxed.length).toBeGreaterThanOrEqual(3);
    for (const id of want) expect(boxed).toContain(id);
    const boxCount = await count(page);
    const boxActions = await actions(page);
    const boxSize = await copiedSize(page);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('selection-bar')).toHaveCount(0);

    // the same games by Shift + click: nothing opens, no text is highlighted
    const url = page.url();
    const pages = context.pages().length;
    for (const g of picked) await shiftClick(page, g);
    expect(new Set(await highlighted(page))).toEqual(new Set(boxed));
    expect(await count(page)).toBe(boxCount);
    expect(await actions(page)).toEqual(boxActions);
    expect(await copiedSize(page)).toEqual(boxSize);
    expect(page.url()).toBe(url);
    expect(context.pages().length).toBe(pages);
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? '')).toBe('');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Shift + click on a selected one takes it out
    await shiftClick(page, picked[0]!);
    expect(new Set(await highlighted(page))).toEqual(new Set(boxed.filter((id) => id !== picked[0]!.id)));
    expect(await count(page)).toBe(`${boxed.length - 1} games selected`);

    // a box, then a Shift + click adds to it
    await page.keyboard.press('Escape');
    const one = games[0]!;
    await drag(page, { x: one.left + 3, y: one.top + 3 }, { x: one.left + 12, y: one.top + 9 });
    expect(await highlighted(page)).toEqual([one.id]);
    await shiftClick(page, games[2]!);
    expect(new Set(await highlighted(page))).toEqual(new Set([one.id, games[2]!.id]));
    expect(await count(page)).toBe('2 games selected');
    expect(page.url()).toBe(url);
  });
}

test('the Slate: Shift + click on three cards shows "3 games selected" @size', async ({ page }) => {
  await open(page, '?view=league&layout=slate&date=2026-11-15');
  const games = await shown(page, '.ck-slate-card[data-game-id]');
  for (const g of games.slice(0, 3)) await shiftClick(page, g);
  expect(await count(page)).toBe('3 games selected');
});
