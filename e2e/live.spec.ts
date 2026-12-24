// CK-21: live scores. With a mocked ESPN answer (through /calendar/api/odds), a game being played shows its score so
// far and a red LIVE label in the League List, the Team Calendar and the Slate, then turns into the final score without
// a reload. The page's clock is faked so the minute refresh can be stepped.

import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

type RawGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string; gameStatus: number; gameSubtype?: string; awayTeam: { teamId: number; teamTricode: string | null }; homeTeam: { teamId: number; teamTricode: string | null } };
const raw = JSON.parse(readFileSync('public/data/schedule.json', 'utf8')) as { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
// the first night the served snapshot has still to play (a fixed date stops working once the daily update marks its
// games final), and its last regular-season game: no other game tips off after it, so once it is final nothing more
// is asked
const all = raw.leagueSchedule.gameDates.flatMap((d) => d.games).filter((x) => /^002/.test(x.gameId) && !/in-season/.test(x.gameSubtype ?? '') && x.homeTeam.teamTricode && x.awayTeam.teamTricode);
const DATE = all.find((x) => x.gameStatus === 1)!.gameDateEst.slice(0, 10);
const g = all.filter((x) => x.gameDateEst.startsWith(DATE) && x.gameStatus === 1).sort((a, b) => a.gameDateTimeUTC.localeCompare(b.gameDateTimeUTC)).at(-1)!;
const KEY = `${g.awayTeam.teamTricode}@${g.homeTeam.teamTricode}`;
const TIP = Date.parse(g.gameDateTimeUTC);

const live = { date: DATE, games: {}, live: true, inPlay: { [KEY]: { away: 58, home: 61, period: 3, clock: '4:12', status: 'STATUS_IN_PROGRESS' } } };
// the night over: this game final in OT, the night's other games final too (a game within its live window and not
// final keeps its date asked, as it should)
const others = Object.fromEntries(all.filter((x) => x.gameDateEst.startsWith(DATE) && x !== g).map((x) => [`${x.awayTeam.teamTricode}@${x.homeTeam.teamTricode}`, { away: 100, home: 90, statusText: 'Final' }]));
const done = { date: DATE, games: {}, live: false, finals: { ...others, [KEY]: { away: 101, home: 99, statusText: 'Final/OT' } } };

async function open(page: Page, url: string, first: object = live) {
  let answer: object = first;
  const dates: (string | null)[] = [];
  await page.route('**/api/odds**', (r) => (dates.push(new URL(r.request().url()).searchParams.get('date')), r.fulfill({ json: answer })));
  await page.clock.install({ time: TIP + 60 * 60_000 });
  await page.goto(url);
  return { finish: () => void (answer = done), asked: () => dates.length, dates: () => dates };
}

const RED = 'rgb(224, 40, 46)';

test('League List: the score so far and a red LIVE Q3 4:12, then the final with OT, no reload', async ({ page }) => {
  const m = await open(page, `${APP}?view=league&layout=list&date=${DATE}`);
  const row = page.locator(`.ck-card[data-game-id="${g.gameId}"]`);
  await expect(row.getByTestId('live')).toHaveText('LIVE Q3 4:12');
  await expect(row.locator('.ck-score')).toHaveText(['58', '61']);
  expect(await row.locator('.ck-live-tag').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(RED);
  // only the games in play or near tip-off are asked about: one date
  expect(new Set(m.dates())).toEqual(new Set([DATE]));
  m.finish();
  await page.clock.runFor(61_000);
  await expect(row.getByTestId('live')).toHaveCount(0);
  await expect(row.locator('.ck-score')).toHaveText(['101', '99']);
  await expect(row.locator('.ck-ot')).toHaveText('OT');
  // over: nothing more is asked
  const n = m.asked();
  await page.clock.runFor(5 * 61_000);
  expect(m.asked()).toBe(n);
});

test('Team Calendar: LIVE and the score in the cell', async ({ page }) => {
  await open(page, `${APP}?view=team&layout=calendar&team=${g.awayTeam.teamTricode}&date=${DATE}`);
  const cell = page.locator(`.ck-day-cell .ck-card[data-game-id="${g.gameId}"]`);
  await expect(cell.getByTestId('live')).toContainText('LIVE');
  await expect(cell).toContainText('58');
  await expect(cell).toContainText('61');
  expect(await cell.locator('.ck-live-tag').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(RED);
});

test('League Calendar: the score so far after the teams and LIVE at the end of the line, inside its cell; then the final with OT (CK-153) @size', async ({ page }) => {
  const m = await open(page, `${APP}?view=league&layout=calendar&date=${DATE}`, { ...live, inPlay: { [KEY]: { away: 112, home: 111, period: 4, clock: '0:12', status: 'STATUS_IN_PROGRESS' } } });
  const line = page.locator(`.ck-month-game[data-game-id="${g.gameId}"]`);
  await expect(line).toHaveText(`${g.awayTeam.teamTricode}@${g.homeTeam.teamTricode}112–111LIVE`);
  const r = await line.evaluate((l) => {
    const box = (s: string) => l.querySelector(s)!.getBoundingClientRect();
    return { tag: box('.ck-live-tag').right, cell: l.closest('.ck-cell')!.getBoundingClientRect().right, score: box('.ck-mscore:last-child').right, tagLeft: box('.ck-live-tag').left };
  });
  expect(r.tag).toBeLessThanOrEqual(r.cell);
  expect(r.tagLeft).toBeGreaterThanOrEqual(r.score);
  m.finish();
  await page.clock.runFor(61_000);
  await expect(line).toHaveText(`${g.awayTeam.teamTricode}@${g.homeTeam.teamTricode}101–99OT`);
});

test('Slate: LIVE Q3 4:12 in the status, the scores by the names; then Final OT', async ({ page }) => {
  const m = await open(page, `${APP}?view=league&layout=slate&date=${DATE}`);
  const card = page.locator(`.ck-slate-card[data-game-id="${g.gameId}"]`);
  await expect(card.getByTestId('slate-status')).toHaveText('LIVE Q3 4:12');
  await expect(card.locator('.ck-slate-score')).toHaveText(['58', '61']);
  m.finish();
  await page.clock.runFor(61_000);
  await expect(card.getByTestId('slate-status')).toHaveText('Final OT');
  await expect(card.locator('.ck-slate-score')).toHaveText(['101', '99']);
});

test('Slate: the live status stays clear of the game button beside it, the widest one too ("2OT 10:59") @size', async ({ page }) => {
  const widest = { ...live, inPlay: { [KEY]: { ...live.inPlay[KEY]!, period: 6, clock: '10:59' } } };
  await open(page, `${APP}?view=league&layout=slate&date=${DATE}`, widest);
  const card = page.locator(`.ck-slate-card[data-game-id="${g.gameId}"]`);
  await expect(card.getByTestId('slate-status')).toHaveText('LIVE 2OT');
  await expect(card.getByTestId('live')).toHaveAttribute('data-tip', 'Live: 2OT 10:59');
  const label = await card.locator('[data-testid="live"]').boundingBox();
  const menu = await card.locator('.ck-slate-at').first().boundingBox();
  expect(label!.x + label!.width).toBeLessThanOrEqual(menu!.x + 1);
  // and the card keeps the night's card height
  const heights = await page.locator('[data-testid="slate"] .ck-slate-card').evaluateAll((cs) => cs.map((c) => Math.round(c.getBoundingClientRect().height)));
  expect(new Set(heights).size, String(heights)).toBe(1);
});

// CK-110: in a calendar cell the badge is "LIVE" and the period only, no clock, and it never runs over the series chip
// beside it (the owner's screenshot: "LIVE Q4 4:54" printed over "G1/2"); the longest badge, "LIVE 2OT", too.
for (const [period, clock, text] of [[4, '4:54', 'LIVE Q4'], [6, '10:59', 'LIVE 2OT']] as const) {
  for (const width of [1366, 1920]) {
    for (const span of ['month', '2w'] as const) {
      test(`Team Calendar ${span} at ${width}: "${text}" with no clock, clear of the series chip @size`, async ({ page }, info) => {
        test.skip(info.project.name !== 'desktop', 'sets its own window sizes');
        await page.setViewportSize({ width, height: width === 1366 ? 768 : 1080 });
        await open(page, `${APP}?view=team&layout=calendar&team=${g.awayTeam.teamTricode}&date=${DATE}${span === '2w' ? '&span=2w' : ''}`, { ...live, inPlay: { [KEY]: { away: 112, home: 111, period, clock, status: 'STATUS_IN_PROGRESS' } } });
        const cell = page.locator(`.ck-card.ck-mcell[data-game-id="${g.gameId}"]`);
        await expect(cell.getByTestId('live')).toHaveText(text);
        await expect(cell).not.toContainText(clock);
        await expect(cell).toContainText('112');
        const badge = (await cell.getByTestId('live').boundingBox())!;
        // the month cell has the chip on its top line; the week ranges' zoomed cells under the card (the same day's box)
        const chip = (await page.locator(`[data-testid="series-chip"][data-series-game="${g.gameId}"]`).boundingBox())!;
        const apart = badge.x + badge.width <= chip.x + 0.5 || chip.x + chip.width <= badge.x + 0.5 || badge.y + badge.height <= chip.y + 0.5 || chip.y + chip.height <= badge.y + 0.5;
        expect(apart, `badge ${JSON.stringify(badge)} chip ${JSON.stringify(chip)}`).toBe(true);
      });
    }
  }
}
