// CK-117, as CK-153 redrew it: a game's line in the league week calendar marks back-to-backs and "3 games in 4 days"
// only, on the team's letters. Rest days, the home / plane pictures and longer stretches ("4in6") are in the hover; the
// key under the grid lists only what is drawn.

import { expect, test, type Page } from './fixtures';

const VIEW = { width: 1920, height: 913 };

async function openWeek(page: Page, date = '2026-12-18') {
  await page.goto(`/calendar/?view=league&layout=calendar&date=${date}`);
  await expect(page.locator('.ck-week-view .ck-month-game').first()).toBeVisible();
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
}

test('CK-117: Dec 18–24, only the back-to-back and 3-in-4 marks on the lines; the rest in the hover; the legend has no other mark @size', async ({ page }, info) => {
  await openWeek(page);
  const week = page.locator('.ck-week-view');
  await expect(week.locator('[role="gridcell"]').first()).toHaveAttribute('data-date', '2026-12-18');
  await expect(week.locator('[role="gridcell"]').last()).toHaveAttribute('data-date', '2026-12-24');

  // the whole view, its key included: no chip, no home / plane picture
  await expect(week.locator('.ck-fx, .ck-fx-b2b, .ck-fx-chip, .ck-fx-rest, .ck-fx-icon, .ck-fm-plane')).toHaveCount(0);
  for (const mark of ['n1', 'n2', 'tif']) expect(await week.locator(`.ck-month-game .ck-fm-${mark}`).count(), mark).toBeGreaterThan(3);
  await expect(page.getByTestId('fatigue-legend')).toHaveText(/^BOS 2nd night of a back-to-back \(played yesterday\) · BOS 1st night \(again tomorrow\) · BOS 3 games in 4 days$/);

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
    };
  });
  console.log(`[ck117] tricodes ${r.tri} px, logos ${r.logo} px, Dec 23: ${r.games} games, ${r.spare.toFixed(0)} px to spare`);
  expect(r.games).toBe(15);
  expect(r.tri).toBeGreaterThan(10);
  expect(r.logo).toBeGreaterThan(13);
  expect(r.spare).toBeGreaterThanOrEqual(0);
  expect(r.page).toBeLessThanOrEqual(0);
  expect(r.cell).toBeLessThanOrEqual(0);
});
