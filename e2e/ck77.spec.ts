// CK-77: a team's month calendar fills the empty boxes of its first and last week with the days of the months next
// door, dimmed, with their games. December 2026 for BOS: Nov 29, Nov 30, Jan 1, Jan 2. Their games are the ones the
// November and January months show on those days. The page and the month's boxes keep their size: compared with the
// last build before CK-7 (BEFORE, built and served in this run by refbuild.ts), but for the line under the month (CK-152). A click on a dimmed box's empty part
// moves the month.
import type { Server } from 'node:http';
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { serveRef } from './refbuild';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

const BEFORE = 'c3bfdc4ac3b89920a410c7d1f9e0c32346a33278'; // v1.130.0: empty boxes
const NEXT_DOOR = ['2026-11-29', '2026-11-30', '2027-01-01', '2027-01-02'];

let ref: { base: string; server: Server } | undefined;
test.afterAll(() => ref?.server.close());

async function month(page: Page, on: string, base?: string) {
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${base ? new URL(APP, base).href : APP}?view=team&layout=calendar&team=BOS&on=${on}`);
  await expect(page.locator('.ck-team-grid[data-scale] [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const cell = (page: Page, d: string) => page.locator(`.ck-team-grid [data-date="${d}"]`);
const gameOn = (page: Page, d: string) => cell(page, d).locator('[data-game-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-game-id')));

test('December 2026 (BOS): the four boxes next door show their days and games, dimmed', async ({ page }) => {
  const expected = new Map<string, (string | null)[]>();
  await month(page, '2026-11-15');
  for (const d of NEXT_DOOR.slice(0, 2)) expected.set(d, await gameOn(page, d));
  await month(page, '2027-01-15');
  for (const d of NEXT_DOOR.slice(2)) expected.set(d, await gameOn(page, d));
  expect([...expected.values()].flat().length, 'BOS plays on at least one of the four days').toBeGreaterThan(0);

  await month(page, '2026-12-01');
  await expect(page.locator('.ck-team-grid .ck-cell-outside')).toHaveCount(4);
  for (const [d, label] of [['2026-11-29', 'Nov 29'], ['2026-11-30', 'Nov 30'], ['2027-01-01', 'Jan 1'], ['2027-01-02', 'Jan 2']] as const) {
    await expect(cell(page, d)).toHaveClass(/ck-cell-outside/);
    await expect(cell(page, d).locator('.ck-daynum')).toHaveText(label);
    expect(await gameOn(page, d), d).toEqual(expected.get(d));
    // dimmed: its content is faint, a box of the month is not
    expect(Number(await cell(page, d).locator('.ck-daynum').evaluate((e) => getComputedStyle(e).opacity))).toBeLessThan(0.6);
  }
  expect(await cell(page, '2026-12-02').locator('.ck-daynum').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  // the copy-day button stays hover-only on a dimmed box too
  await page.mouse.move(0, 0);
  for (const d of NEXT_DOOR) for (const o of await cell(page, d).locator('.ck-copy-hover').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity))) expect(o, d).toBe('0');
});

test('the page and the month boxes keep their size (against the last build) @size', async ({ page }) => {
  test.setTimeout(240_000); // the first run builds BEFORE
  ref ??= await serveRef(BEFORE);
  const measure = () =>
    page.evaluate(() => {
      const r = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const c = r('.ck-team-grid [data-date="2026-12-02"]');
      // the height of CK-152's line, taken from the month's five weeks
      const line = document.querySelector('[data-testid="month-hint"]')?.getBoundingClientRect().height ?? 0;
      return { page: document.documentElement.scrollHeight, inner: window.innerHeight, grid: Math.round(r('.ck-team-grid').height + line), cell: [Math.round(c.width), Math.round(c.height + line / 5)], scale: document.querySelector('.ck-team-grid')!.getAttribute('data-scale') };
    });
  await month(page, '2026-12-01', ref.base);
  const before = await measure();
  await month(page, '2026-12-01');
  const now = await measure();
  // the cells' text scale may move a step: CK-81 changed the tricodes' weights (away @ home); the boxes may not
  expect({ ...now, scale: undefined }).toEqual({ ...before, scale: undefined });
  expect(Math.abs(Number(now.scale) - Number(before.scale))).toBeLessThanOrEqual(0.02);
  expect(now.page).toBeLessThanOrEqual(now.inner); // no page scroll
});

test("a click on a dimmed box's empty part moves the month", async ({ page }) => {
  await month(page, '2026-12-01');
  // its edge: the number is a link of its own (CK-166), and a run's tag may stand beside it
  const beside = (d: string) => cell(page, d).click({ position: { x: 2, y: 2 } });
  await beside('2027-01-02');
  await expect(cell(page, '2027-01-02')).not.toHaveClass(/ck-cell-outside/);
  await expect(cell(page, '2027-01-31')).toBeVisible();
  await beside('2026-12-31'); // back: Dec 31 is a dimmed box of January
  await expect(cell(page, '2026-12-15')).toBeVisible();
  await expect(cell(page, '2026-12-31')).not.toHaveClass(/ck-cell-outside/);
});
