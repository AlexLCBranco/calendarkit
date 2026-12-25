// CK-81: a team's calendar (month, 2 weeks, 1 week) reads every game away @ home, never "vs"; the open team's
// tricode is the strongest in every cell; no cell's content overflows it and the page has no vertical scroll.
// GSW, December 2026: the Nov 29 box (next door, CK-77) reads "LAC 103 @ 105 GSW".
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function open(page: Page, span = '') {
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&team=GSW&on=2026-12-01${span}`);
  await expect(page.locator('.ck-team-grid[data-scale] [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const matchups = (page: Page) =>
  page.locator('.ck-team-grid .ck-day-cell .ck-matchup').evaluateAll((ms) =>
    ms.map((m) => ({ text: (m.textContent ?? '').replace(/\s+/g, ' ').trim(), self: m.querySelector('.ck-self')?.textContent?.trim(), selfW: m.querySelector('.ck-self') ? Number(getComputedStyle(m.querySelector('.ck-self')!).fontWeight) : 0, oppW: m.querySelector('.ck-opp') ? Number(getComputedStyle(m.querySelector('.ck-opp')!).fontWeight) : 0, underline: m.querySelector('.ck-self') ? getComputedStyle(m.querySelector('.ck-self')!).textDecorationLine : '' })),
  );
/** Cells whose content is taller or wider than the cell, and the page's vertical overflow. */
const overflow = (page: Page) =>
  page.evaluate(() => ({
    cells: [...document.querySelectorAll('.ck-team-grid .ck-day-cell')].filter((c) => c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1).map((c) => c.getAttribute('data-date')),
    page: document.scrollingElement!.scrollHeight - document.scrollingElement!.clientHeight,
  }));

test('GSW December 2026: no "vs", away @ home, Nov 29 reads LAC 103 @ 105 GSW @size', async ({ page }) => {
  await open(page);
  const ms = await matchups(page);
  expect(ms.length).toBeGreaterThan(10);
  for (const m of ms) {
    expect(m.text).not.toMatch(/\bvs\b/);
    expect(m.text).toMatch(/ (@|N) /);
    expect(m.self).toBe('GSW');
    expect(m.selfW, m.text).toBeGreaterThanOrEqual(800);
    expect(m.selfW).toBeGreaterThan(m.oppW);
    expect(m.underline).toBe('underline');
  }
  // home games: GSW after the "@"; away games: before it
  expect(ms.some((m) => /@ (\d+ )?GSW$/.test(m.text))).toBe(true);
  expect(ms.some((m) => /^GSW (\d+ )?@ /.test(m.text))).toBe(true);
  await expect(page.locator('.ck-team-grid [data-date="2026-11-29"] .ck-matchup')).toHaveText(/^\s*LAC\s+103\s+@\s+105\s+GSW\s*$/);
  // the team lines under the matchup keep the open team first
  for (const c of await page.locator('.ck-team-grid .ck-day-cell:has(.ck-mc-line)').all()) {
    const first = await c.locator('.ck-mc-line').first().getAttribute('data-testid');
    expect(first).not.toBe('opp-line');
  }
  expect(await overflow(page)).toEqual({ cells: [], page: 0 });
  if (test.info().project.name === 'desktop-xl') await page.locator('.ck-team-grid').screenshot({ path: 'test-output/ck81/gsw-december.png' });
});

for (const span of ['1w', '2w'])
  test(`GSW ${span}: no "vs", the open team strongest, nothing overflows @size`, async ({ page }) => {
    await open(page, `&span=${span}`);
    await expect(page.locator('.ck-team-month')).toHaveAttribute('data-span', span);
    const ms = await matchups(page);
    expect(ms.length).toBeGreaterThan(0);
    for (const m of ms) {
      expect(m.text).not.toMatch(/\bvs\b/);
      expect(m.self).toBe('GSW');
      expect(m.selfW).toBeGreaterThan(m.oppW);
    }
    expect(await overflow(page)).toEqual({ cells: [], page: 0 });
  });
