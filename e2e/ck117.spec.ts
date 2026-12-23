// CK-117: a game's line in the league week calendar shows the teams, the yellow B2B mark and the "3in4" mark only. Rest
// days, the home / plane pictures and longer stretches ("4in6") are in the hover; the legend lists only what is drawn.

import { expect, test, type Page } from './fixtures';

const VIEW = { width: 1920, height: 913 };

async function openWeek(page: Page, date = '2026-12-18') {
  await page.goto(`/calendar/?view=league&layout=calendar&date=${date}`);
  await expect(page.locator('.ck-week-view .ck-month-game').first()).toBeVisible();
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
}

test('CK-117: Dec 18–24, only B2B and 3in4 on the lines; the rest in the hover; the legend has no other mark @size', async ({ page }, info) => {
  await openWeek(page);
  const week = page.locator('.ck-week-view');
  await expect(week.locator('[role="gridcell"]').first()).toHaveAttribute('data-date', '2026-12-18');
  await expect(week.locator('[role="gridcell"]').last()).toHaveAttribute('data-date', '2026-12-24');

  // the whole view, its legend included: no rest chip, no home / plane picture, no underline
  await expect(week.locator('.ck-fx-rest, .ck-fx-icon, .ck-fm-plane, .ck-fm-tif')).toHaveCount(0);
  const chips = await week.locator('.ck-month-game .ck-fx-chip').allTextContents();
  expect(chips.length).toBeGreaterThan(3);
  expect([...new Set(chips)]).toEqual(['3in4']);
  expect(await week.locator('.ck-month-game .ck-fx-b2b[data-leg="1"]').count()).toBeGreaterThan(3);
  expect(await week.locator('.ck-month-game .ck-fx-b2b[data-leg="2"]').count()).toBeGreaterThan(3);
  await expect(page.getByTestId('fatigue-legend')).toHaveText(/^B2B back-to-back, 1st night \(again tomorrow\) · B2B 2nd night \(played yesterday\) · 3in4 3 games in 4 days$/);

  // the legend's two B2B keys at one height, inside the legend's line
  const keys = await page.getByTestId('fatigue-legend').evaluate((l) => {
    const b = l.getBoundingClientRect();
    return [...l.querySelectorAll('.ck-fx-b2b')].map((e) => e.getBoundingClientRect()).map((r) => ({ top: r.top, cut: r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5 }));
  });
  expect(keys.map((k) => k.cut)).toEqual([false, false]);
  expect(Math.abs(keys[0]!.top - keys[1]!.top)).toBeLessThan(0.5);

  // the hover on a team: rest days with the game before, away @ home, the back-to-back's nights, the longer stretch
  const tip = page.getByTestId('tooltip');
  const hover = async (has: RegExp) => {
    const i = await week.locator('.ck-mtri-text').evaluateAll((els, src) => els.findIndex((e) => new RegExp(src).test(e.getAttribute('data-tip') ?? '')), has.source);
    expect(i, String(has)).toBeGreaterThanOrEqual(0);
    await week.locator('.ck-mtri-text').nth(i).hover();
    await expect(tip).toContainText(has);
  };
  await hover(/\d days off, last played \w{3}, \w{3} \d+, [A-Z]{3} [@N] [A-Z]{3}/);
  await hover(/\((home|away)\) → /);
  await hover(/[4-9]in\d+ · /);
  await page.mouse.move(2, 2);
  await page.screenshot({ path: `test-output/ck117/week-${info.project.name}.png` });

  // the team calendar keeps its chips
  await page.goto('/calendar/?view=team&layout=list&team=BOS&date=2026-12-18');
  await expect(page.locator('[data-testid="team-list"] .ck-fx-rest').first()).toBeVisible();
  await expect(page.locator('[data-testid="team-list"] .ck-fx-icon').first()).toBeVisible();
  await page.goto('/calendar/?view=team&layout=calendar&team=BOS&date=2026-12-18');
  await expect(page.locator('.ck-team-grid').getByText(/\b(B2B|\din\d+|\d+d)\b/).first()).toBeVisible();
});

test('CK-117: bigger teams and logos at the 1920 × 913 window, the 15-game day (Dec 23) with no scroll bar', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'the 1920 window');
  await page.setViewportSize(VIEW);
  await openWeek(page);
  const r = await page.evaluate(() => {
    const cells = [...document.querySelectorAll<HTMLElement>('.ck-week-view [role=gridcell]')];
    const box = (e: Element) => e.getBoundingClientRect();
    const day = cells.find((c) => c.dataset.date === '2026-12-23')!;
    return {
      games: Number(day.dataset.count),
      spare: box(day).bottom - Math.max(...[...day.querySelectorAll('li')].map((l) => box(l).bottom)),
      tri: parseFloat(getComputedStyle(document.querySelector('.ck-mtri-text')!).fontSize),
      logo: box(document.querySelector('.ck-month-game .ck-logo-backing')!).width,
      page: document.scrollingElement!.scrollHeight - document.scrollingElement!.clientHeight,
      cell: Math.max(...cells.map((c) => c.scrollHeight - c.clientHeight)),
      // each chip's text inside its chip and its track
      spill: [...document.querySelectorAll<HTMLElement>('.ck-month-game .ck-fx > *')].filter((c) => c.scrollWidth > Math.ceil(box(c).width) + 0.5 || box(c).right > box(c.parentElement!).right + 0.5 || box(c).left < box(c.parentElement!).left - 0.5).length,
    };
  });
  console.log(`[ck117] tricodes ${r.tri} px, logos ${r.logo} px, Dec 23: ${r.games} games, ${r.spare.toFixed(0)} px to spare`);
  expect(r.games).toBe(15);
  expect(r.tri).toBeGreaterThan(10); // 9.02 px before
  expect(r.logo).toBeGreaterThan(13); // 11.48 px before
  expect(r.spare).toBeGreaterThanOrEqual(0);
  expect(r.page).toBeLessThanOrEqual(0);
  expect(r.cell).toBeLessThanOrEqual(0);
  expect(r.spill).toBe(0);
});
