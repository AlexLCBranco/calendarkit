// CK-152: picking a stretch of a team's month without a drag. A click on a run's tag opens the whole run, "Pick days"
// takes a first and a last day, the line under the month says how, and the selection bar names the days it zooms on.
// BOS, Dec 2026: a homestand from the 14th to the 28th (15 days, past the 14 a person can pick).
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function month(page: Page, search: string) {
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&${search}`);
  await expect(page.locator('.ck-team-grid [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const cell = (page: Page, d: string) => page.locator(`.ck-team-grid .ck-day-cell[data-date="${d}"]`);
const hint = (page: Page) => page.getByTestId('month-hint');
const span = async (page: Page) => [await page.getByTestId('zoom-view').getAttribute('data-from'), await page.getByTestId('zoom-view').getAttribute('data-to')];
const scroll = (page: Page) => page.evaluate(() => [Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight), Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)]);
/** The run on the first tag of `kind`: its first and last day, from the tag's own day strip. */
const runOf = (page: Page, kind: 'home' | 'road') =>
  page.locator(`.ck-run-tag [data-run="${kind}"]`).first().evaluate((e) => {
    const days = (e as HTMLElement).dataset.tipDays!.split(' ').map((d) => d.slice(0, 10));
    return [days[0]!, days.at(-1)!];
  });

test('a click on a run tag opens the whole run, and nothing stays open over it', async ({ page }) => {
  for (const kind of ['road', 'home'] as const) {
    await month(page, 'team=BOS&on=2026-12-01');
    const run = await runOf(page, kind);
    await page.locator(`.ck-run-tag [data-run="${kind}"]`).first().click();
    await expect(page.getByTestId('zoom-view')).toBeVisible();
    expect(await span(page)).toEqual(run);
    await expect(page.getByTestId('tooltip')).toHaveCount(0);
  }
  await page.getByTestId('zoom-back').click();
  await expect(page.getByTestId('team-month-head')).toContainText('December 2026');
});

test('a run past 14 days opens whole, fits the window and survives a reload; one crossing a month too @size', async ({ page }) => {
  for (const [team, on] of [['MIN', '2026-11-01'], ['GSW', '2027-01-01']] as const) {
    await month(page, `team=${team}&on=${on}`);
    const tags = page.locator('.ck-run-tag [data-run]');
    // the month's longest run
    const i = await tags.evaluateAll((es) => es.map((e) => (e as HTMLElement).dataset.tipDays!.split(' ').length).reduce((b, n, k, a) => (n > a[b]! ? k : b), 0));
    const days = await tags.nth(i).evaluate((e) => (e as HTMLElement).dataset.tipDays!.split(' ').map((d) => d.slice(0, 10)));
    expect(days.length).toBeGreaterThan(14);
    if (team === 'GSW') expect(days[0]!.slice(0, 7)).not.toBe(days.at(-1)!.slice(0, 7));
    await tags.nth(i).click();
    await expect(page.getByTestId('zoom-title')).toContainText(`${days.length} days`);
    expect(await span(page)).toEqual([days[0], days.at(-1)]);
    expect(await scroll(page)).toEqual([0, 0]);
    await page.reload();
    await expect(page.getByTestId('zoom-title')).toContainText(`${days.length} days`);
  }
});

test('Pick days: two clicks open the stretch, in either order; a game under the click does not open @size', async ({ page, context }) => {
  await month(page, 'team=BOS&on=2026-12-01');
  await expect(hint(page)).toHaveText('Drag over days to zoom in');
  expect(await scroll(page)).toEqual([0, 0]);
  for (const [a, b] of [['2026-12-10', '2026-12-19'], ['2026-12-19', '2026-12-10']] as const) {
    await page.getByTestId('pick-days').click();
    await expect(page.getByTestId('pick-days')).toHaveAttribute('aria-pressed', 'true');
    await expect(hint(page)).toHaveText('Click the first day');
    await cell(page, a).click();
    await expect(cell(page, a)).toHaveCSS('outline-style', 'solid');
    await cell(page, b).hover();
    await expect(hint(page)).toHaveText('Dec 10 – 19 · 10 days');
    await cell(page, b).click();
    await expect(page.getByTestId('zoom-view')).toBeVisible();
    expect(await span(page)).toEqual(['2026-12-10', '2026-12-19']);
    expect(context.pages()).toHaveLength(1);
    await page.getByTestId('zoom-back').click();
    await expect(page.getByTestId('pick-days')).toHaveAttribute('aria-pressed', 'false');
  }
});

test('Pick days: 14 days at most, Escape stops, the second click may be in the next month, and a week goes to the month', async ({ page }) => {
  await month(page, 'team=BOS&on=2026-12-01');
  await page.getByTestId('pick-days').click();
  await cell(page, '2026-12-06').click();
  await cell(page, '2026-12-20').hover();
  await expect(hint(page)).toHaveText('15 days: 14 at most');
  await cell(page, '2026-12-20').click();
  await expect(page.getByTestId('zoom-view')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(hint(page)).toHaveText('Drag over days to zoom in');
  // across the month's edge
  await page.getByTestId('pick-days').click();
  await cell(page, '2026-12-28').click();
  await page.getByRole('button', { name: 'Next month' }).first().click();
  await expect(page.getByTestId('team-month-head')).toContainText('January 2027');
  await cell(page, '2027-01-05').click();
  expect(await span(page)).toEqual(['2026-12-28', '2027-01-05']);
  // from a week: the month opens, ready for the first day
  await page.getByRole('tab', { name: '2 weeks' }).click();
  await page.getByTestId('pick-days').click();
  await expect(page.getByRole('tab', { name: 'Month' })).toHaveAttribute('aria-selected', 'true');
  await expect(hint(page)).toHaveText('Click the first day');
});

test('the selection bar names the days it will zoom on; a drag may start on a run tag', async ({ page }) => {
  await month(page, 'team=BOS&on=2026-12-01');
  const [a, b] = [(await cell(page, '2026-12-10').boundingBox())!, (await cell(page, '2026-12-19').boundingBox())!];
  await page.mouse.move(a.x + 5, a.y + a.height - 5);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 6, b.y + b.height - 6, { steps: 12 });
  await page.mouse.up();
  await expect(page.getByTestId('zoom-days')).toHaveText('Zoom on Dec 10 – 19 (10 days)');
  await page.keyboard.press('Escape');
  const tag = (await page.locator('.ck-run-tag [data-run]').first().boundingBox())!;
  await page.mouse.move(tag.x + 6, tag.y + tag.height / 2);
  await page.mouse.down();
  await page.mouse.move(tag.x + tag.width - 6, tag.y + tag.height / 2, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  await expect(page.getByTestId('zoom-view')).toHaveCount(0);
});
