// CK-92: a team's calendar shows each game's season-series chip ("G2/4") with the Slate's popup. GSW, December 2026:
// the Nov 29 box (LAC @ GSW) is the 2nd of 4 meetings. The month's text keeps its size and the page has no vertical scroll.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { asOf } from './snapshot';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function open(page: Page, span = '') {
  await asOf(page, '2026-12-14');
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&team=GSW&on=2026-12-01${span}`);
  await expect(page.locator('.ck-team-grid[data-scale] [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const pageOverflow = (page: Page) => page.evaluate(() => document.scrollingElement!.scrollHeight - document.scrollingElement!.clientHeight);

test('GSW December: the Nov 29 box shows G2/4, its hover opens the series popup, no page scroll @size', async ({ page }) => {
  await open(page);
  const cell = page.locator('.ck-team-grid [data-date="2026-11-29"]');
  const chip = cell.getByTestId('series-chip');
  await expect(chip).toHaveText('G2/4');
  // on one line with the tip-off, never a line of its own
  const top = cell.locator('.ck-mc-top');
  await expect(top.getByTestId('series-chip')).toHaveCount(1);
  // every game of the month has its chip (GSW's December is all regular season)
  const games = await page.locator('.ck-team-grid .ck-day-cell:not(.ck-cell-outside) [data-game-id]').count();
  expect(games).toBeGreaterThan(10);
  await expect(page.locator('.ck-team-grid .ck-day-cell:not(.ck-cell-outside) [data-testid="series-chip"]')).toHaveCount(games);
  // the month text keeps the size it had without the chip (1.2 at 1920 × 1080)
  if (test.info().project.name === 'desktop-xl') await expect(page.locator('.ck-team-grid')).toHaveAttribute('data-scale', '1.2');
  // nothing overflows a cell or the page
  const cells = await page.evaluate(() => [...document.querySelectorAll('.ck-team-grid .ck-day-cell')].filter((c) => c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1).map((c) => c.getAttribute('data-date')));
  expect(cells).toEqual([]);
  expect(await pageOverflow(page)).toBe(0);
  await chip.hover();
  const pop = page.getByTestId('series-popup');
  await expect(pop).toBeVisible();
  await expect(pop).toContainText('GSW leads 2–\u20600');
  if (test.info().project.name === 'desktop-xl') await page.locator('.ck-team-grid').screenshot({ path: 'test-output/ck92/gsw-december.png' });
});

for (const span of ['1w', '2w'])
  test(`GSW ${span}: every game shows its series chip, no page scroll @size`, async ({ page }) => {
    await open(page, `&span=${span}`);
    const games = await page.locator('.ck-team-grid [data-game-id]').count();
    expect(games).toBeGreaterThan(0);
    await expect(page.locator('.ck-team-grid [data-testid="series-chip"]')).toHaveCount(games);
    expect(await pageOverflow(page)).toBe(0);
  });
