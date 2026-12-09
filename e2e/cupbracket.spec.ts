// Cup › Bracket on a real layout: the real knockout bracket fills the window at the desktop sizes (no scroll bar,
// nothing cut off), seven games and seven lines, the tab in the address and the page title. With a mocked ESPN answer
// a quarterfinal goes LIVE with the score so far, then final: the winner lights up, moves into the semifinal and its
// line takes its colour, with no reload.

import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'fixed window sizes: one desktop project'));

type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string; gameStatus: number; gameSubLabel: string; awayTeam: { teamId: number; teamTricode: string | null }; homeTeam: { teamId: number; teamTricode: string | null } };
const raw = JSON.parse(readFileSync('public/data/schedule.json', 'utf8')) as { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
const qfs = raw.leagueSchedule.gameDates.flatMap((d) => d.games).filter((g) => /Quarterfinal/.test(g.gameSubLabel) && g.homeTeam.teamTricode);
/** A quarterfinal still to play in the snapshot (none once they are all played: the live test is skipped). */
const qf = qfs.find((g) => g.gameStatus === 1);

const overflows = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>('[data-testid="cup-bracket"] *')) {
      const cs = getComputedStyle(e);
      if (e.scrollWidth > e.clientWidth + 1 && cs.overflowX !== 'visible' && !e.closest('.ck-lb-line, .ck-lb-venue, .ck-lb-gwhen')) out.push(`cut off: ${e.className} "${e.textContent?.slice(0, 60)}"`);
      if (e.scrollHeight > e.clientHeight + 1 && cs.overflowY !== 'visible') out.push(`cut off (height): ${e.className}`);
      if (e.getBoundingClientRect().bottom > innerHeight + 0.5) out.push(`below the window: ${e.className}`);
    }
    const d = document.documentElement;
    if (d.scrollHeight > innerHeight) out.push(`page scrolls: ${d.scrollHeight} > ${innerHeight}`);
    if (d.scrollWidth > innerWidth) out.push(`page scrolls sideways: ${d.scrollWidth} > ${innerWidth}`);
    return out;
  });

for (const size of [{ width: 1920, height: 900 }, { width: 1920, height: 950 }, { width: 1600, height: 1000 }])
  test(`${size.width}×${size.height}: the bracket fills the window, seven games and their lines, nothing cut off`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto(`${APP}?view=cup&cup=bracket`);
    const b = page.getByTestId('cup-bracket');
    await expect(b).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(b.getByTestId('lb-match')).toHaveCount(7);
    await expect(b.getByTestId('lb-line')).toHaveCount(7);
    // the quarterfinals the feed has: their teams on screen
    for (const g of qfs) await expect(b.locator(`[data-testid="lb-team"][data-team="${g.homeTeam.teamTricode}"]`).first()).toBeVisible();
    expect(await overflows(page)).toEqual([]);
    // the lines join the boxes: each starts at its game's edge
    const gaps = await page.evaluate(() => {
      const grid = document.querySelector('.ck-lb-grid')!.getBoundingClientRect();
      return [...document.querySelectorAll<SVGPathElement>('[data-testid="lb-line"]')].map((p) => {
        const [x, y] = p.getAttribute('d')!.match(/-?[\d.]+/g)!.slice(0, 2).map(Number);
        const r = document.querySelector(`[data-key="${p.dataset.from}"]`)!.getBoundingClientRect();
        const inside = x! >= r.left - grid.left - 1 && x! <= r.right - grid.left + 1 && y! >= r.top - grid.top - 1 && y! <= r.bottom - grid.top + 1;
        return inside ? '' : p.dataset.from;
      });
    });
    expect(gaps.filter(Boolean)).toEqual([]);
  });

test('the Bracket tab: in the How switch, the address and the page title; Groups and back', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto(`${APP}?view=cup&cup=standings`);
  await page.getByRole('tablist', { name: 'Cup view' }).getByRole('tab', { name: 'Bracket' }).click();
  await expect(page.getByTestId('cup-bracket')).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get('cup')).toBe('bracket');
  await expect(page).toHaveTitle(/Cup bracket/);
  await page.goBack();
  await expect(page.getByTestId('cup-grid')).toBeVisible();
  await page.goForward();
  await expect(page.getByTestId('cup-bracket')).toBeVisible();
});

test('a quarterfinal goes LIVE with the score, then final: the winner lights up, reaches the semifinal, its line in its colour', async ({ page }) => {
  test.skip(!qf, 'every quarterfinal is already played in the snapshot');
  const g = qf!;
  const KEY = `${g.awayTeam.teamTricode}@${g.homeTeam.teamTricode}`;
  const DATE = g.gameDateEst.slice(0, 10);
  const live = { date: DATE, games: {}, live: true, inPlay: { [KEY]: { away: 58, home: 61, period: 3, clock: '4:12', status: 'STATUS_IN_PROGRESS' } } };
  const done = { date: DATE, games: {}, live: false, finals: { [KEY]: { away: 99, home: 104, statusText: 'Final' } } };
  let answer: object = live;
  await page.route('**/api/odds**', (r) => r.fulfill({ json: answer }));
  await page.clock.install({ time: Date.parse(g.gameDateTimeUTC) + 60 * 60_000 });
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto(`${APP}?view=cup&cup=bracket`);
  const m = page.locator(`[data-testid="lb-match"]:has([data-team="${g.homeTeam.teamTricode}"]):has([data-team="${g.awayTeam.teamTricode}"])`).first();
  await expect(m).toHaveAttribute('data-state', 'live');
  await expect(m.getByTestId('live')).toHaveText('LIVE Q3 4:12');
  await expect(m.locator('.ck-lb-score')).toHaveCount(2);
  const key = (await m.getAttribute('data-key'))!;
  await expect(page.locator(`[data-testid="lb-line"][data-from="${key}"]`)).toHaveClass(/ck-lb-line-live/);
  answer = done;
  await page.clock.runFor(61_000);
  await expect(m).toHaveAttribute('data-state', 'final');
  await expect(m).toHaveAttribute('data-winner', g.homeTeam.teamTricode!);
  await expect(m.locator(`[data-team="${g.homeTeam.teamTricode}"]`)).toHaveClass(/ck-lb-won/);
  await expect(m.locator(`[data-team="${g.awayTeam.teamTricode}"]`)).toHaveClass(/ck-lb-lost/);
  const sf = page.locator(`[data-testid="lb-match"][data-key="SF-${key.split('-')[1]}"]`);
  await expect(sf.locator(`[data-team="${g.homeTeam.teamTricode}"]`)).toBeVisible();
  const line = page.locator(`[data-testid="lb-line"][data-from="${key}"]`);
  await expect(line).toHaveAttribute('data-team', g.homeTeam.teamTricode!);
  await expect(line).toHaveClass(/ck-lb-line-won/);
});

// Where the Cup opens: Groups during group play, the Bracket once group play is over (the last group night is Nov 27).
for (const [day, tab, testId] of [['2026-11-20', 'Groups', 'cup-grid'], ['2026-11-28', 'Bracket', 'cup-bracket'], ['2026-12-09', 'Bracket', 'cup-bracket']] as const)
  test(`on ${day} the Cup opens on ${tab}, from the address and from the top bar`, async ({ page }) => {
    await page.clock.install({ time: Date.parse(`${day}T18:00:00Z`) });
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto(`${APP}?view=cup`);
    await expect(page.getByTestId(testId)).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Cup view' }).getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => new URL(page.url()).searchParams.get('cup')).toBe(tab === 'Groups' ? 'standings' : 'bracket');
    // leave the Cup and come back through the top bar: the same first page
    await page.goto(`${APP}?view=league`);
    await page.getByRole('button', { name: 'Cup', exact: true }).click();
    await expect(page.getByTestId(testId)).toBeVisible();
  });

test('Groups after the last group night: the tables are final, not "if group play ended today"', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto(`${APP}?view=cup&cup=standings`);
  await expect(page.getByTestId('cup-ifended')).toHaveText('Final group tables');
});

test('CK-50: the trophy is a still picture (no running animation, also on the trophy box)', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto(`${APP}?view=cup&cup=bracket`);
  const trophy = page.locator('.ck-lb-trophy');
  await expect(trophy).toBeVisible();
  const moving = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.ck-lb-trophy, .ck-lb-champ, .ck-kb-trophy, .ck-hb-trophy')].map((e) => ({
      cls: e.className,
      name: getComputedStyle(e).animationName,
      running: e.getAnimations().length,
    })),
  );
  expect(moving.length).toBeGreaterThan(0);
  for (const m of moving) expect(m, m.cls).toMatchObject({ name: 'none', running: 0 });
});
