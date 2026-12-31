// CK-197: the Grid of all teams' weeks: nothing cut in its head, results and the Slate's marks in its cells, sorted by
// games, the two teams of the game under the pointer lit.
import { expect, test, type Page } from './fixtures';
import { asOf, nightGames } from './snapshot';

const OWNER = { width: 1900, height: 870 };

async function open(page: Page, date: string, now = date, unplayed = true) {
  await page.clock.setFixedTime(new Date(`${now}T15:00:00Z`));
  if (unplayed) await asOf(page, now);
  await page.goto(`/calendar/?view=league&layout=grid&date=${date}`);
  await expect(page.locator('.ck-lgrid [data-team]')).toHaveCount(30);
}
const lit = (page: Page) => page.locator('.ck-lgrid-table > [data-lit]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.team!).sort());

test('CK-197: the date box, the day headings and the cells are whole, the 30 rows fit without a scroll bar @size', async ({ page }, info) => {
  if (info.project.name === 'desktop-xl') await page.setViewportSize(OWNER);
  // the week across New Year; a busy week all played
  for (const [date, now] of [['2026-12-28', '2026-12-28'], ['2026-12-14', '2026-12-28']] as const) {
    await open(page, date, now);
    await page.addStyleTag({ content: '[data-nth]::after { display: none !important }' }); // a stretch chip's corner mark stands outside it on purpose (CK-199): only text is measured here
    const r = await page.evaluate(() => ({
      cut: [...document.querySelectorAll<HTMLElement>('.ck-date-box *, .ck-lgrid-table *')].filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map((e) => `${e.className}: ${e.textContent}`),
      scroll: document.documentElement.scrollHeight - document.documentElement.clientHeight,
      below: [...document.querySelectorAll('.ck-lgrid-row')].at(-1)!.getBoundingClientRect().bottom - window.innerHeight,
    }));
    expect(r.cut, date).toEqual([]);
    expect(r.scroll, date).toBeLessThanOrEqual(0);
    expect(r.below, date).toBeLessThanOrEqual(0);
  }
  await open(page, '2026-12-28');
  await expect(page.getByTestId('period-title')).toHaveText('Dec 28 – Jan 3, 2027');
  // the day, its games under it, the holiday under both
  const [day, count, chip] = await page.locator('.ck-lgrid-head [data-date="2027-01-01"]').evaluate((e) => ['.ck-lgrid-date', '.ck-wday-count', '.ck-bigday'].map((s) => e.querySelector(s)!.getBoundingClientRect()).map((b) => [b.top, b.bottom]));
  expect(count![0]).toBeGreaterThanOrEqual(day![1]! - 1);
  expect(chip![0]).toBeGreaterThanOrEqual(count![1]! - 1);
  await page.screenshot({ path: `test-output/ck197/${info.project.name}.png` });
});

test('CK-197: a finished game’s cell has the result, green won, red lost; a 2nd night stays yellow', async ({ page }) => {
  await page.setViewportSize(OWNER);
  await open(page, '2026-12-14', '2026-12-28');
  const g = nightGames('2026-12-14').find((x) => x.gameStatus === 3)!;
  const [a, h] = [g.awayTeam, g.homeTeam];
  const cell = (tri: string) => page.locator(`.ck-lgrid [data-team="${tri}"] [data-date="2026-12-14"] .ck-gcell`);
  const words = (me: typeof a, opp: typeof a, at: string) => `${me.score! > opp.score! ? 'W' : 'L'} ${me.score}–${opp.score} ${at} ${opp.teamTricode}`;
  await expect(cell(h.teamTricode!).locator('.ck-gwords')).toHaveText(words(h, a, 'vs'));
  await expect(cell(a.teamTricode!).locator('.ck-gwords')).toHaveText(words(a, h, '@'));
  const bg = (sel: string) => page.locator(`.ck-lgrid-table ${sel}`).evaluateAll((els) => [...new Set(els.map((e) => getComputedStyle(e).backgroundColor))]);
  expect(await bg('.ck-gcell-w:not(.ck-gcell-n2)')).toEqual(['rgb(31, 143, 95)']);
  expect(await bg('.ck-gcell-l:not(.ck-gcell-n2)')).toEqual(['rgb(184, 64, 58)']);
  expect(await bg('.ck-gcell-n2')).toEqual(['rgb(245, 224, 66)']);
  expect(await bg('.ck-gcell-w.ck-gcell-n2 .ck-gres')).toEqual(['rgb(31, 143, 95)']);
});

test('CK-197: the cells’ marks are the Slate’s for a night, with the Slate’s pop-ups', async ({ page }) => {
  await page.setViewportSize(OWNER);
  const night = '2026-12-29';
  await open(page, night, '2026-12-28');
  type Marks = Record<string, { tv?: string | null; stretch?: string; rest?: string; tip?: string | null }>;
  const grid: Marks = Object.fromEntries(
    await page.locator(`.ck-lgrid-table .ck-lgrid-cell[data-date="${night}"] .ck-gcell`).evaluateAll((els) =>
      els.map((e) => [
        `${(e as HTMLElement).dataset.gameId} ${/^@/.test(e.querySelector('.ck-gwords')!.textContent!) ? 'away' : 'home'}`,
        { tv: e.querySelector('[data-testid="grid-tv"]')?.getAttribute('data-tip'), stretch: e.querySelector('.ck-fx-chip')?.textContent, rest: e.querySelector('.ck-fx-rest')?.textContent, tip: e.querySelector('.ck-fx-chip')?.getAttribute('data-tip') },
      ]),
    ),
  );
  await page.goto(`/calendar/?view=league&layout=slate&date=${night}`);
  await expect(page.locator('.ck-slate-card')).toHaveCount(nightGames(night).length);
  const slate: Marks = Object.fromEntries(
    await page.locator('.ck-slate-card .ck-slate-row').evaluateAll((els) =>
      els.map((e) => {
        const card = e.closest<HTMLElement>('.ck-slate-card')!;
        return [
          `${card.dataset.gameId} ${(e as HTMLElement).dataset.side}`,
          { tv: card.querySelector('[data-testid="tv-badge"]')?.getAttribute('data-tip'), stretch: e.querySelector('.ck-fx-chip')?.textContent, rest: e.querySelector('.ck-fx-rest[data-tier="long"]')?.textContent, tip: e.querySelector('.ck-fx-chip') ? e.querySelector('[data-testid="fatigue"]')!.getAttribute('data-tip') : undefined },
        ];
      }),
    ),
  );
  expect(Object.values(grid).filter((m) => m.tv && m.stretch).length).toBeGreaterThan(0);
  expect(Object.values(grid).filter((m) => m.rest).length).toBeGreaterThan(0);
  expect(grid).toEqual(slate);
});

test('CK-197: "Games" sorts most first, fewest first, then A to Z; other weeks keep the order asked for', async ({ page }) => {
  await page.setViewportSize(OWNER);
  await open(page, '2026-12-28');
  const rows = () => page.locator('.ck-lgrid-table [data-team]').evaluateAll((els) => els.map((e) => [(e as HTMLElement).dataset.team!, Number(e.querySelector('.ck-lgrid-n')!.textContent)] as const));
  const az = await rows();
  const by = (dir: 1 | -1) => [...az].sort((a, b) => dir * (a[1] - b[1]));
  const sort = page.getByTestId('grid-sort');
  const at = (await sort.boundingBox())!;
  await sort.click();
  await expect(sort).toHaveText('Games▼');
  expect(await rows()).toEqual(by(-1));
  await page.getByTestId('side-next').click();
  const n = (await rows()).map((r) => r[1]);
  expect(n).toEqual([...n].sort((a, b) => b - a));
  await page.getByTestId('side-prev').click();
  await sort.click();
  await expect(sort).toHaveText('Games▲');
  expect(await rows()).toEqual(by(1));
  expect((await sort.boundingBox())!.x).toBe(at.x);
  await sort.click();
  await expect(sort).toHaveText('Games');
  expect(await rows()).toEqual(az);
});

test('CK-197: pointing at a game lights its two teams’ rows and dims the others; nothing moves; off it, all as before', async ({ page }) => {
  await page.setViewportSize(OWNER);
  await open(page, '2026-12-28');
  const g = nightGames('2026-12-29')[0]!;
  const [a, h] = [g.awayTeam.teamTricode!, g.homeTeam.teamTricode!];
  const boxes = () => page.locator('.ck-lgrid-table [data-team]').evaluateAll((els) => els.map((e) => JSON.stringify(e.getBoundingClientRect())));
  const dim = () => page.locator('.ck-lgrid-table [data-team]').evaluateAll((els) => els.filter((e) => Number(getComputedStyle(e).opacity) < 1).length);
  await page.mouse.move(5, 5);
  const before = await boxes();
  for (const tri of [a, h]) {
    await page.locator(`.ck-lgrid [data-team="${tri}"] [data-date="2026-12-29"] .ck-gcell`).hover({ position: { x: 8, y: 8 } });
    expect(await lit(page)).toEqual([a, h].sort());
    expect(await dim()).toBe(28);
    expect(await boxes()).toEqual(before);
  }
  await page.locator('.ck-lgrid-corner').hover();
  expect(await lit(page)).toEqual([]);
  expect(await dim()).toBe(0);
});

test('CK-197: the key is beside List · Calendar · Grid, on the Grid only', async ({ page }) => {
  await page.setViewportSize(OWNER);
  await open(page, '2026-12-28');
  const key = page.getByTestId('grid-legend');
  await expect(key.locator('.ck-gcell')).toHaveText(['home game', 'away game', '1st night', '2nd night']);
  const [k, tabs] = [(await key.boundingBox())!, (await page.getByRole('tablist', { name: 'Layout' }).boundingBox())!];
  expect(Math.abs(k.y + k.height / 2 - tabs.y - tabs.height / 2)).toBeLessThan(2);
  expect(k.x + k.width).toBeLessThanOrEqual(tabs.x);
  // its boxes are whole
  expect(await key.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
  await page.getByRole('tab', { name: 'Calendar' }).click();
  await expect(key).toHaveCount(0);
});
