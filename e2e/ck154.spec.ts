// CK-154: All teams' third layout, the Grid: one row per team, one column per day of the week, all 30 teams on one
// screen. Every cell is read against the schedule file itself.

import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { TEAMS } from '../src/data/teams';
import { copyViewButton } from './shareMenu';
import { asOf } from './snapshot';

const OWNER = { width: 1900, height: 870 };
const START = '2026-12-14';
const DAYS = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(`${START}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));
type Side = { teamId: number; teamTricode: string };
type Game = { gameId: string; gameDateEst: string; isNeutral?: boolean; homeTeam: Side; awayTeam: Side };
const feed = JSON.parse(readFileSync('public/data/schedule.json', 'utf8')) as { leagueSchedule: { gameDates: { games: Game[] }[] } };
const WEEK = feed.leagueSchedule.gameDates.flatMap((d) => d.games).filter((g) => /^00[2456]/.test(g.gameId) && DAYS.includes(g.gameDateEst.slice(0, 10)));

async function open(page: Page, date = START, now = '2026-12-14T15:00:00Z') {
  await page.clock.setFixedTime(new Date(now));
  await asOf(page, now.slice(0, 10)); // the week is still to play: a finished game's cell has its result too (CK-197)
  await page.goto(`/calendar/?view=league&layout=grid&date=${date}`);
  await expect(page.locator('.ck-lgrid [data-team]')).toHaveCount(30);
}
const tabs = (page: Page) => page.getByRole('tablist', { name: 'Layout' }).getByRole('tab');
const cell = (page: Page, tri: string, date: string) => page.locator(`.ck-lgrid [data-team="${tri}"] [data-date="${date}"]`);

test('CK-154: 30 rows and 7 day columns; every cell is that day’s opponent, "vs XXX" at home, "@ XXX" away, empty on a day off; the last column counts them', async ({ page }) => {
  await open(page);
  await expect(page.locator('.ck-lgrid-head [data-date]')).toHaveCount(7);
  const rows = await page.locator('.ck-lgrid [data-team]').evaluateAll((els) => els.map((r) => ({ team: (r as HTMLElement).dataset.team!, cells: [...r.querySelectorAll('.ck-lgrid-cell')].map((c) => c.querySelector('.ck-gwords')?.textContent ?? ''), n: r.querySelector('.ck-lgrid-n')!.textContent })));
  expect(WEEK.length).toBeGreaterThan(40);
  const want = [...TEAMS]
    .sort((a, b) => a.tricode.localeCompare(b.tricode))
    .map((t) => {
      const cells = DAYS.map((d) => {
        const g = WEEK.find((x) => x.gameDateEst.startsWith(d) && (x.homeTeam.teamId === t.id || x.awayTeam.teamId === t.id));
        if (!g) return '';
        const home = g.homeTeam.teamId === t.id;
        return `${g.isNeutral ? 'N ' : home ? 'vs ' : '@ '}${home ? g.awayTeam.teamTricode : g.homeTeam.teamTricode}`;
      });
      return { team: t.tricode, cells, n: String(cells.filter(Boolean).length) };
    });
  expect(rows).toEqual(want);
});

test('CK-154: a home cell is lighter than an away one; a back-to-back is two cells side by side, outlined then filled yellow; the key says so', async ({ page }) => {
  await open(page, '2026-12-24', '2026-12-24T15:00:00Z');
  const look = (tri: string, date: string) => cell(page, tri, date).locator('.ck-gcell').evaluate((e) => ({ text: e.querySelector('.ck-gwords')!.textContent, bg: getComputedStyle(e).backgroundColor, ring: getComputedStyle(e).boxShadow }));
  const light = (rgb: string) => rgb.match(/\d+/g)!.slice(0, 3).reduce((s, n) => s + Number(n), 0);
  const [home, away] = [await look('BOS', '2026-12-25'), await look('MIA', '2026-12-25')];
  expect([home.text, away.text]).toEqual(['vs MIA', '@ BOS']);
  expect(light(home.bg)).toBeGreaterThan(light(away.bg) + 60);
  // GSW: Dec 27 at home, Dec 28 away
  const [first, second] = [await look('GSW', '2026-12-27'), await look('GSW', '2026-12-28')];
  expect(first.ring).toContain('rgb(245, 224, 66)');
  expect(first.bg).toBe(home.bg);
  expect(second.bg).toBe('rgb(245, 224, 66)');
  expect(home.ring + away.ring).toBe('nonenone');
  await expect(page.getByTestId('grid-legend')).toHaveText('home gameaway game1st night2nd night');
  await page.getByTestId('key-button').click();
  await expect(page.getByTestId('key-button-pop')).toContainText('2nd night (played yesterday)');
});

test('CK-154: all 30 teams on one screen, at the owner’s window without scrolling; no text cut off @size', async ({ page }, info) => {
  if (info.project.name === 'desktop-xl') await page.setViewportSize(OWNER);
  await open(page);
  const r = await page.evaluate(() => ({
    scroll: [document.documentElement.scrollHeight - document.documentElement.clientHeight, document.documentElement.scrollWidth - document.documentElement.clientWidth],
    below: document.querySelector('.ck-lgrid-table')!.getBoundingClientRect().bottom - window.innerHeight,
    font: parseFloat(getComputedStyle(document.querySelector('.ck-lgrid-table .ck-gcell')!).fontSize),
    cut: [...document.querySelectorAll<HTMLElement>('.ck-lgrid-table .ck-gcell, .ck-lgrid-table .ck-wday, .ck-lgrid-team')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.outerHTML.slice(0, 120)),
  }));
  expect(r.scroll.every((n) => n <= 0), JSON.stringify(r)).toBe(true);
  expect(r.below).toBeLessThanOrEqual(0);
  expect(r.font).toBeGreaterThanOrEqual(13);
  expect(r.cut).toEqual([]);
});

test('CK-154: the hover has the tip-off time and the rest; a click opens the game’s page, a team its Calendar, a day its List', async ({ page, context }) => {
  await open(page, '2026-12-24', '2026-12-24T15:00:00Z');
  const game = cell(page, 'GSW', '2026-12-28').locator('a');
  await game.hover();
  const tip = page.getByTestId('tooltip');
  await expect(tip).toContainText(/^Mon, Dec 28, .*\d\d:\d\d · GSW @ PHX/);
  await expect(tip).toContainText('2nd night of a back-to-back');
  await context.route((u) => u.hostname !== 'localhost', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: 'game' }));
  const popup = context.waitForEvent('page');
  await game.click();
  expect((await popup).url()).toBe('https://hoopsjunkie.io/games/2026-12-28/gsw-vs-phx');
  await page.locator('.ck-lgrid-head [data-date="2026-12-26"] button').click();
  await expect(page).toHaveURL(/view=league&layout=list&date=2026-12-26/);
  await page.goBack();
  await expect(page.locator('.ck-lgrid')).toBeVisible();
  await page.locator('[data-team="MIA"] .ck-lgrid-tri').click();
  await expect(page).toHaveURL(/view=team&layout=calendar&team=MIA/);
});

test('CK-154: List · Calendar · Grid for All teams, List · Calendar for a team; the arrows step a week; a reload and Schedule keep the Grid; it copies whole', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=calendar');
  await expect(tabs(page)).toHaveText(['List', 'Calendar', 'Grid']);
  await tabs(page).nth(2).click();
  await expect(page.getByTestId('period-title')).toHaveText('Dec 14 – 20');
  await expect(page).toHaveTitle(/^Grid · Today/); // CK-186
  await page.getByTestId('side-next').click();
  await expect(page.locator('.ck-lgrid-head [data-date]').first()).toHaveAttribute('data-date', '2026-12-21');
  await expect(page).toHaveTitle(/^Grid · Dec 21 – 27/);
  await page.getByTestId('where-tabs').getByRole('button', { name: 'Standings', exact: true }).click();
  await expect(page.locator('.ck-lgrid')).toHaveCount(0);
  await page.getByTestId('where-tabs').getByRole('button', { name: 'Schedule', exact: true }).click();
  await expect(page).toHaveURL(/layout=grid&date=2026-12-21/);
  await page.reload();
  await expect(page.locator('.ck-lgrid-head [data-date]').first()).toHaveAttribute('data-date', '2026-12-21');
  const copy = await copyViewButton(page);
  await copy.click();
  await expect(copy).toHaveAttribute('data-captured', /^\d+x\d+@/);
  await expect(page.locator('.ck-capture')).toHaveCount(0); // the copy is done
  await page.keyboard.press('Escape');
  await page.locator('[data-team="BOS"] .ck-lgrid-name').click();
  await expect(tabs(page)).toHaveText(['List', 'Calendar']);
});
