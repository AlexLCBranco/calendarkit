// CK-74: in a team's calendar today is what you see first: a 2px bright outline and the day number in a filled chip,
// with or without a game, in Month, 1 week and 2 weeks. TV games keep their "TV" chip and only a thin teal line on the
// left edge: no filled background, no thick border. Nothing in the grid is brighter than today's outline.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

const TODAY = 'rgb(124, 192, 255)'; // --ck-today
const TV = 'rgb(63, 182, 139)'; // --ck-tv
const LAKERS = '?view=team&layout=calendar&team=LAL';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

const at = async (page: Page, date: string, span = '') => {
  await page.clock.setFixedTime(new Date(`${date}T15:00:00Z`)); // 12:00 in São Paulo (the projects' zone)
  await page.goto(`${APP}${LAKERS}${span}`);
  await expect(page.locator('.ck-team-grid[data-scale] [data-game-id]').first()).toBeVisible();
};
const look = (el: Element) => {
  const s = getComputedStyle(el);
  const n = getComputedStyle(el.querySelector('.ck-daynum')!);
  return { outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, shadow: s.boxShadow, image: s.backgroundImage, bg: s.backgroundColor, num: n.backgroundColor, opacity: s.opacity, game: !!el.querySelector('[data-game-id]') };
};
const todayLook = (page: Page) => page.locator('.ck-team-grid .ck-cell-today').evaluate(look);
const expectToday = (t: Awaited<ReturnType<typeof todayLook>>) => {
  expect(t.outline).toBe(`solid 2px ${TODAY}`);
  expect(t.num).toBe(TODAY);
  expect(t.opacity).toBe('1');
};

test('today with a TV game (LAL @ SAS, Nov 27): the outline and the filled day number, in every range', async ({ page }) => {
  for (const span of ['', '&span=1w', '&span=2w']) {
    await at(page, '2026-11-27', span);
    const t = await todayLook(page);
    expect(t.game, span).toBe(true);
    expectToday(t);
    await expect(page.locator('.ck-team-grid .ck-cell-today'), span).toHaveClass(/ck-cell-tv/);
    // no other cell has the outline or a filled day number
    const others = await page.locator('.ck-team-grid .ck-day-cell:not(.ck-cell-today)').evaluateAll((cs) => cs.filter((c) => getComputedStyle(c).outlineStyle !== 'none' || getComputedStyle(c.querySelector('.ck-daynum, .ck-sstrip-days')!).backgroundColor !== 'rgba(0, 0, 0, 0)').length);
    expect(others, span).toBe(0);
  }
});

test('today without a game: the same outline and filled day number', async ({ page }) => {
  await at(page, '2026-11-27');
  const free = await page.locator('.ck-team-grid .ck-day-cell:not(.ck-cell-game)').first().getAttribute('data-date');
  expect(free).toBeTruthy();
  await at(page, free!);
  const t = await todayLook(page);
  expect(t.game).toBe(false);
  expectToday(t);
});

test('TV cells: the "TV" chip and a thin teal line on the left, no filled background; also in the week ranges', async ({ page }) => {
  for (const span of ['', '&span=2w']) {
    await at(page, '2026-11-15', span);
    const tv = page.locator('.ck-team-grid .ck-cell-tv:not(.ck-cell-today)');
    expect(await tv.count(), span).toBeGreaterThan(0);
    expect(await page.locator('.ck-team-grid .ck-cell-tv [data-testid="tv-badge"]').count(), span).toBe(await page.locator('.ck-team-grid .ck-cell-tv').count());
    const cell = await tv.first().evaluate(look);
    const plain = await page.locator('.ck-team-grid .ck-cell-game:not(.ck-cell-tv):not(.ck-cell-today)').first().evaluate(look);
    expect(cell.image, span).toBe('none');
    expect(cell.bg, span).toBe(plain.bg);
    expect(cell.shadow, span).toBe(`${TV} 2px 0px 0px 0px inset`);
    expect(cell.outline.startsWith('none'), span).toBe(true);
  }
});
