// CK-141: the Spots page fills the width; by time a game's two teams share one rounded card with the Slate's time rail
// and no Opp. column; sorted by another column (or filtered by a count) each team is its own card, with its opponent.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

const DAY = '2026-12-16'; // 13 games
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'desktop widths, set per test');
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
});

const open = async (page: Page, day = DAY) => {
  await page.goto(`${APP}?view=league&layout=spots&date=${day}`);
  await expect(page.getByTestId('spots-table')).toBeVisible();
};
const cards = (page: Page) => page.getByTestId('spots-card').evaluateAll((cs) => cs.map((c) => [...c.querySelectorAll('[data-testid="spot-row"]')].map((r) => r.getAttribute('data-team'))));
const opp = (page: Page) => page.getByTestId('spots-sort-opp');

test('by game: a card holds both teams beside one time rail, no Opp. column', async ({ page }) => {
  await open(page);
  const all = await cards(page);
  expect(all).toHaveLength(13);
  for (const c of all) expect(c).toHaveLength(2);
  expect(all).toContainEqual(['CLE', 'ORL']);
  await expect(opp(page)).toHaveCount(0);
  await expect(page.locator('.ck-spots-opp')).toHaveCount(0);
  for (const card of await page.getByTestId('spots-card').all()) {
    const rail = card.getByTestId('spots-rail');
    await expect(rail).toHaveCount(1);
    await expect(rail.getByTestId('spot-time')).toHaveText(/^\d\d:\d\d$/);
    await expect(rail.getByTestId('series-chip')).toHaveCount(1);
    await expect(rail.getByTestId('game-link')).toHaveCount(1);
    // the rail runs down both rows; "@" is on the home team's line only
    const [r, a, h] = await Promise.all([rail, card.getByTestId('spot-row').nth(0), card.getByTestId('spot-row').nth(1)].map((l) => l.boundingBox()));
    expect(Math.abs(r!.y - a!.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(r!.y + r!.height - h!.y - h!.height)).toBeLessThanOrEqual(1);
    await expect(card.locator('.ck-spots-at')).toHaveText(['', '@']);
    expect(await rail.evaluate((e) => getComputedStyle(e).borderTopLeftRadius)).toBe('10px');
  }
});

test('sorted by a column: single teams with Opp., in that column’s order; the time brings the games back', async ({ page }) => {
  await open(page);
  await page.getByTestId('spots-sort-miles').click();
  let all = await cards(page);
  expect(all).toHaveLength(26);
  for (const c of all) expect(c).toHaveLength(1);
  await expect(opp(page)).toBeVisible();
  await expect(page.locator('[data-team="CLE"] .ck-spots-opp')).toHaveText('@ ORL');
  await expect(page.locator('[data-team="ORL"] .ck-spots-opp')).toHaveText('vs CLE');
  const miles = (await page.locator('td.ck-spots-miles').allInnerTexts()).map((t) => (/([\d,]+) mi/.exec(t) ? Number(/([\d,]+) mi/.exec(t)![1]!.replace(',', '')) : 0));
  expect(miles).toEqual([...miles].sort((a, b) => b - a));
  await opp(page).click();
  const names = (await page.locator('td.ck-spots-opp').allInnerTexts()).map((t) => t.replace(/^(@|N|vs) /, ''));
  expect(names).toEqual([...names].sort());
  await page.getByTestId('spots-sort-time').click();
  all = await cards(page);
  expect(all).toHaveLength(13);
  await expect(opp(page)).toHaveCount(0);
  // a count's filter leaves single teams: each with its opponent
  await page.getByTestId('spot-chip-b2b2').click();
  expect((await cards(page)).flat().sort()).toEqual(['CLE', 'SAS']);
  await expect(opp(page)).toBeVisible();
});

for (const [width, font] of [[1900, 18], [1366, 16], [1100, 14]] as const)
  test(`the cards fill the page at ${width}, nothing cut, no sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height: 870 });
    for (const day of [DAY, '2026-11-20']) {
      await open(page, day); // Nov 20: a Cup night, the fullest rails
      for (const sort of [undefined, 'spots-sort-rest']) {
        if (sort) await page.getByTestId(sort).click();
        const m = await page.evaluate(() => {
          const s = document.querySelector<HTMLElement>('[data-testid="spots-scroll"]')!;
          const t = s.querySelector('table')!;
          const out = [...s.querySelectorAll('td')].filter((td) => [...td.querySelectorAll('*')].some((e) => e.getBoundingClientRect().right > td.getBoundingClientRect().right + 0.5));
          return { free: s.clientWidth - t.getBoundingClientRect().width, over: s.scrollWidth - s.clientWidth, page: document.documentElement.scrollWidth - document.documentElement.clientWidth, font: getComputedStyle(t).fontSize, out: out.map((e) => e.textContent) };
        });
        expect(Math.abs(m.free)).toBeLessThanOrEqual(1);
        expect(m.over).toBeLessThanOrEqual(0);
        expect(m.page).toBeLessThanOrEqual(0);
        expect(m.font).toBe(`${font}px`);
        expect(m.out).toEqual([]);
      }
    }
  });
