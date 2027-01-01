// CK-202, public only: every page holds from a phone (360 px) to a wide monitor (2560): nothing sideways, no text over
// text or cut, every control in reach; under 768 what is tapped is at least 40 px, and a tap shows what a mouse shows on
// hover (docs/NARROW.md). Each walk sets its own window.
import { expect, test, type Page } from '@playwright/test';
import { misfits, smallTargets } from '../fit';
import { PAGES, start } from './pages';

const WIDTHS = [360, 390, 430, 600, 768, 1024, 1280, 1366, 1536, 1920, 2560];
const HEIGHTS = [870, 640];
/** The header: up to four rows on a phone, a little higher with 40 px buttons, two rows. */
const headMax = (width: number) => (width < 608 ? 190 : width < 808 ? 104 : 93);

const open = async (page: Page, name: string) => {
  const { at, ready, press = [] } = PAGES[name]!;
  await page.goto(`/calendar/?${at}`);
  await expect(page.locator(ready).first(), name).toBeVisible();
  for (const id of press) await page.getByTestId(id).click();
  await page.evaluate(() => document.fonts.ready);
};

for (const phone of [true, false])
test.describe(`the walk, ${phone ? 'phones and small tablets' : 'the rest'}`, () => {
  test.describe.configure({ mode: 'parallel' });
  // a phone's page is as wide as its window: its scroll bar lies over it
  test.use({ isMobile: phone, hasTouch: phone });
  for (const width of WIDTHS.filter((w) => w < 768 === phone))
    test(`CK-202: every page fits ${width} px, ${HEIGHTS.join(' and ')} high @size`, async ({ page }) => {
      test.setTimeout(240_000);
      await start(page, width, HEIGHTS[0]!);
      for (const name of Object.keys(PAGES)) {
        await page.setViewportSize({ width, height: HEIGHTS[0]! });
        await open(page, name);
        for (const height of HEIGHTS) {
          await page.setViewportSize({ width, height });
          await expect.configure({ soft: true }).poll(() => misfits(page, headMax(width)), { message: `${name} at ${width} x ${height}`, timeout: 8_000 }).toEqual([]);
        }
        if (width < 768) await expect.configure({ soft: true }).poll(() => smallTargets(page), { message: `tap targets of ${name} at ${width}`, timeout: 4_000 }).toEqual([]);
      }
    });
});

test.describe('a finger', () => {
  test.use({ hasTouch: true, isMobile: true });
  const tip = (page: Page) => page.getByTestId('tooltip');
  const inside = async (page: Page, sel: string, what: string) => {
    const box = (await page.locator(sel).first().boundingBox())!;
    const { width, height } = page.viewportSize()!;
    expect(box.x, `${what}: left`).toBeGreaterThanOrEqual(0);
    expect(box.y, `${what}: top`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `${what}: right`).toBeLessThanOrEqual(width + 1);
    expect(box.y + box.height, `${what}: bottom`).toBeLessThanOrEqual(height + 1);
  };

  test('CK-202: a tap opens what a mouse shows on hover, pinned; a tap elsewhere closes it', async ({ page }) => {
    await start(page, 390, 870);
    await open(page, 'Slate');
    await page.locator('.ck-slate-card .ck-fx-chip').first().tap();
    await expect(tip(page)).toBeVisible();
    await expect(tip(page)).toHaveAttribute('data-pinned', 'true');
    await inside(page, '[data-testid="tooltip"]', 'the tip');
    await page.getByText('SLATE ·').first().tap({ position: { x: 4, y: 4 } });
    await expect(tip(page)).toBeHidden();
  });

  test('CK-202: a link with a tip shows it on the first tap and opens on the second', async ({ page, context }) => {
    await start(page, 390, 870);
    await open(page, 'Standings');
    const square = page.locator('.ck-sq').first();
    await square.tap();
    await expect(page.locator('.ck-tooltip, [role="tooltip"]').first()).toBeVisible();
    expect(context.pages()).toHaveLength(1);
    await expect(page).toHaveURL(/view=standings/);
    const went = Promise.race([context.waitForEvent('page'), page.waitForURL((u) => !u.search.includes('view=standings'))]);
    await square.tap();
    await went;
  });

  test('CK-202: a tap beside a small mark is the mark’s', async ({ page }) => {
    await start(page, 390, 870);
    await open(page, 'Slate');
    const box = (await page.locator('.ck-slate-card .ck-fx-chip').first().boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height + 6);
    await expect(tip(page)).toBeVisible();
  });

  test('CK-202: in a team’s month a day is one tap: its game opens under the month, a second tap closes it', async ({ page }) => {
    await start(page, 360, 640);
    await open(page, 'a team, month');
    const day = page.locator('.ck-day-cell[data-date="2026-12-23"]');
    await day.tap();
    const game = page.getByTestId('day-detail');
    await expect(game).toBeVisible();
    await expect(game).toContainText('Dec 23');
    await expect(game.locator('.ck-slate-link')).toHaveAttribute('href', /.+/);
    await expect.poll(() => misfits(page, 190)).toEqual([]);
    await expect.poll(() => smallTargets(page)).toEqual([]);
    await day.tap();
    await expect(game).toBeHidden();
  });

  test('CK-202: every kind of pop-up is inside a 360 px window @size', async ({ page }) => {
    test.setTimeout(120_000);
    await start(page, 360, 640);
    const cases: [string, string][] = [
      ['Slate', '.ck-slate-card .ck-fx-b2b'],
      ['Slate', '.ck-slate-card .ck-series'],
      ['Slate', '.ck-slate-card .ck-slate-streak'],
      ['Slate, a Cup night', '.ck-slate-card .ck-cup-slot'],
      ['Schedule, grid', '.ck-gcell'],
      ['Standings', '.ck-st-games'],
      ['Standings', '.ck-sq-next'],
      ['Cup, groups', '.ck-cup-slot'],
      ['two schedules, list', '.ck-mlist-game .ck-fx-b2b'],
    ];
    for (const [name, sel] of cases) {
      await open(page, name);
      await page.locator(sel).first().tap();
      const pop = page.locator('.ck-tooltip, [role="tooltip"], .ck-series-pop, .ck-pop-hover, [role="dialog"]').filter({ visible: true }).first();
      await expect(pop, `${sel} on ${name}`).toBeVisible();
      const box = (await pop.boundingBox())!;
      expect.soft(box.x, `${sel} on ${name}: left`).toBeGreaterThanOrEqual(0);
      expect.soft(box.x + box.width, `${sel} on ${name}: right`).toBeLessThanOrEqual(361);
      expect.soft(await pop.locator('a, .ck-tip-sq').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().right > 361).length), `${sel} on ${name}: all of it`).toBe(0);
      expect.soft(await smallTargets(page), `${sel} on ${name}: what is tapped in it`).toEqual([]);
    }
  });

  test('CK-202: the header’s own pop-ups are inside a 360 px window, and the page switches work from "View" @size', async ({ page }) => {
    await start(page, 360, 640);
    await open(page, 'a team, month');
    for (const name of ['Options', 'Key']) {
      await page.locator('.ck-header').getByRole('button', { name }).first().tap();
      const pop = page.locator('.ck-header .ck-pop').filter({ visible: true }).first();
      await expect(pop, name).toBeVisible();
      const box = (await pop.boundingBox())!;
      expect.soft(box.x, `${name}: left`).toBeGreaterThanOrEqual(0);
      expect.soft(box.x + box.width, `${name}: right`).toBeLessThanOrEqual(361);
      expect.soft(box.y + box.height, `${name}: bottom`).toBeLessThanOrEqual(641);
      await page.keyboard.press('Escape');
      await expect(pop).toBeHidden();
    }
    await page.getByTestId('view-button').tap();
    await page.locator('.ck-bar-view').getByRole('tab', { name: 'List', exact: true }).tap();
    await expect(page).toHaveURL(/layout=list/);
    await expect(page.locator('.ck-team-rows .ck-card').first()).toBeVisible();
  });
});
