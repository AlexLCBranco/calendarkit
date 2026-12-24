// CK-122: the public site without the "personal" list: no Underdog, Hoops Junkie or gauntlet link, no "stay away", no
// copy-as-image buttons; a game's link is a Google search for it; Share keeps its link and pictures, always with the
// site's name. (The private site's own specs check that it keeps all of it.) Run: npm run e2e:public.

import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { TEAM_BY_ID } from '../../src/data/teams';

const DAY = '2026-11-15';
const LATE = '2026-12-18'; // after the Cup: every group game and knockout game has a result
type Game = { gameId: string; gameDateEst?: string; gameSubtype?: string; broadcasters?: { nationalBroadcasters: unknown[] }; homeTeam: { teamId: number }; awayTeam: { teamId: number } };
const feed = JSON.parse(readFileSync('public/data/schedule.json', 'utf8')) as { leagueSchedule: { gameDates: { gameDate: string; games: Game[] }[] } };
const GAMES = new Map(feed.leagueSchedule.gameDates.flatMap((d) => d.games.map((g) => [g.gameId, { ...g, date: (g.gameDateEst ?? '').slice(0, 10) }] as const)));

/** "Boston Celtics Detroit Pistons November 15, 2026", worked out here from the schedule file. */
function wanted(gameId: string): string {
  const g = GAMES.get(gameId)!;
  const name = (id: number) => `${TEAM_BY_ID.get(id)!.city} ${TEAM_BY_ID.get(id)!.name}`;
  const day = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }).format(Date.parse(`${g.date}T12:00:00Z`));
  return `${name(g.awayTeam.teamId)} ${name(g.homeTeam.teamId)} ${day}`;
}
const ALL = new Set([...GAMES.values()].filter((g) => TEAM_BY_ID.has(g.homeTeam.teamId) && TEAM_BY_ID.has(g.awayTeam.teamId)).map((g) => wanted(g.gameId)));

// Cup nights with a national TV game: the fullest strips
const CUP_TV = feed.leagueSchedule.gameDates.map((d) => d.games.filter((g) => g.gameSubtype === 'in-season' && g.broadcasters?.nationalBroadcasters.length).map((g) => (g.gameDateEst ?? '').slice(0, 10))[0]).filter((d): d is string => !!d).slice(0, 4);

// [address, the clock's day, does it show game links]
const VIEWS: Record<string, [string, string, boolean]> = {
  slate: [`?view=league&layout=slate&date=${DAY}`, DAY, true],
  spots: [`?view=league&layout=spots&date=${DAY}`, DAY, false],
  notes: ['?view=league&layout=notes', DAY, false],
  list: [`?view=league&layout=list&date=${DAY}`, DAY, true],
  week: [`?view=league&layout=calendar&date=${DAY}`, DAY, true],
  grid: [`?view=league&layout=grid&date=${DAY}`, DAY, true],
  month: [`?view=team&layout=calendar&team=BOS&on=${DAY}`, DAY, true],
  twoWeeks: [`?view=team&layout=calendar&team=BOS&span=2w&on=${DAY}`, DAY, true],
  zoom: ['?view=team&layout=calendar&team=BOS&zoom=2026-11-10..2026-11-19', DAY, true],
  teamList: [`?view=team&layout=list&team=BOS&on=${DAY}`, DAY, true],
  matchupList: [`?view=matchup&layout=list&game=${[...GAMES.values()].find((g) => g.date === DAY)!.gameId}`, DAY, true],
  matchupCalendar: [`?view=matchup&layout=calendar&game=${[...GAMES.values()].find((g) => g.date === DAY)!.gameId}`, DAY, true],
  standings: ['?view=standings', DAY, false],
  groups: ['?view=cup&cup=standings', LATE, true],
  bracket: ['?view=cup&cup=bracket', LATE, true],
  cupSchedule: ['?view=cup&cup=schedule', LATE, true],
  cupTeam: ['?view=cup&cup=schedule&cl=team&ct=BOS', LATE, true],
  simulator: ['?view=cup&cup=simulator', LATE, true],
};
const OUT = /hoops ?junkie|gauntlet|underdog|stay away|as image|injur|⏱/i;

async function open(page: Page, url: string, day = DAY, weather = '[]') {
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: weather }));
  await page.clock.setFixedTime(new Date(`${day}T15:00:00Z`));
  await page.goto(`/calendar/${url}`);
  await expect(page.getByTestId('top-bar')).toBeVisible();
}

/** Every Google link on the page: its search, and the game it sits in (when its box says which). */
const searches = (page: Page) =>
  page.locator('a[href*="google."]').evaluateAll((as) => as.map((a) => ({ q: new URL((a as HTMLAnchorElement).href).searchParams.get('q')!, start: (a as HTMLAnchorElement).href.split('?')[0], blank: (a as HTMLAnchorElement).target, id: a.closest('[data-game-id]')?.getAttribute('data-game-id') ?? undefined })));
async function checkSearches(page: Page, some: boolean) {
  if (some) await expect(page.locator('a[href*="google."]').first()).toBeVisible();
  const all = await searches(page);
  for (const s of all) {
    expect(s).toMatchObject({ start: 'https://www.google.com/search', blank: '_blank' });
    expect(ALL.has(s.q), s.q).toBe(true);
  }
  // a Slate card's Cup squares are other games: checked against the season above, not against the card
  return all;
}

for (const [name, [url, day, some]] of Object.entries(VIEWS))
  test(`${name}: none of the personal list; its game links are Google searches`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await open(page, url, day);
    await checkSearches(page, some);
    const said = await page.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll('*')].flatMap((e) => ['title', 'data-tip', 'aria-label', 'href'].map((a) => e.getAttribute(a) ?? ''))].join('\n'));
    expect(said.match(new RegExp(`.{0,40}(${OUT.source}).{0,40}`, 'i'))?.[0]).toBeUndefined();
    for (const id of ['underdog-link', 'copy-day', 'copy-game', 'copy-selection', 'mark-count-away']) await expect(page.getByTestId(id), id).toHaveCount(0);
    expect(errors).toEqual([]);
  });

test('the right game in the right place: the Slate, the lists and the bracket', async ({ page }) => {
  for (const [url, day, box] of [[VIEWS.slate![0], DAY, '.ck-slate-card'], [VIEWS.list![0], DAY, '.ck-card'], [VIEWS.teamList![0], DAY, '.ck-card'], [VIEWS.month![0], DAY, '.ck-card'], [VIEWS.simulator![0], LATE, 'a.ck-sim-real']] as const) {
    await open(page, url, day);
    await expect(page.locator(box).first()).toBeVisible();
    const links = await page.locator(box).evaluateAll((els) => els.flatMap((e) => (e.matches('a') ? [e] : [...e.querySelectorAll('[data-testid="game-link"], [data-testid="score-link"]')]).map((a) => ({ id: (e as HTMLElement).dataset.gameId!, q: new URL((a as HTMLAnchorElement).href).searchParams.get('q') }))));
    expect(links.length, url).toBeGreaterThan(3);
    for (const l of links) expect(l.q, `${url} ${l.id}`).toBe(wanted(l.id));
    // a team calendar's cells have the "↗" (CK-149), one each, checked above with the matchup's own link
    if (url === VIEWS.month![0]) await expect(page.locator('.ck-mc-top > .ck-slate-link')).toHaveCount(await page.locator('.ck-mcell[data-game-id]').count());
  }
});

test('the season-series popup’s squares search their own game', async ({ page }) => {
  await open(page, VIEWS.slate![0]);
  await page.getByTestId('series-chip').first().hover();
  const squares = page.getByTestId('series-popup').getByTestId('series-square');
  await expect(squares.first()).toBeVisible();
  for (const sq of await squares.all()) {
    const href = await sq.getByTestId('series-link').getAttribute('href');
    expect(new URL(href!).searchParams.get('q')).toBe(wanted((await sq.getAttribute('data-game-id'))!));
  }
});

test('the marks menu: the eyes and the parts, no stay away', async ({ page }) => {
  await open(page, VIEWS.slate![0]);
  await page.getByTestId('marks-spot').first().click();
  const menu = page.getByTestId('marks-menu');
  await expect(menu.getByTestId('mark-will-live')).toBeVisible();
  await expect(menu.getByTestId('mark-stay-away')).toHaveCount(0);
  await menu.getByTestId('mark-will-live').click();
  for (const p of ['whole', 'part-1h', 'part-2h', 'part-1q', 'part-2q', 'part-3q', 'part-4q']) await expect(menu.getByTestId(`mark-${p}`)).toBeEnabled();
  await menu.getByTestId('mark-part-2h').click();
  await expect(page.getByTestId('marks-spot').first()).toHaveAttribute('data-marks', 'will-live part-2h');
  await expect(page.getByTestId('mark-counts')).toHaveText(/^eyes 1$/);
});

for (const day of [DAY, ...CUP_TV])
  test(`a very cold night (${day}): the button stays a share icon, the ❄ is with the time, and the cards keep their size`, async ({ page }) => {
  await open(page, `?view=league&layout=slate&date=${day}`, day);
  await expect(page.getByTestId('game-menu-share').first()).toBeVisible();
  await expect(page.getByTestId('game-menu-chevron')).toHaveCount(0);
  await expect(page.getByTestId('cold-mark')).toHaveCount(0);
  const heights = () => page.locator('.ck-slate-card').evaluateAll((cs) => cs.map((c) => (c as HTMLElement).offsetHeight));
  const before = await heights();
  await page.unrouteAll();
  const hours = Array.from({ length: 72 }, (_, i) => new Date(Date.parse(`${day}T00:00:00Z`) + i * 3_600_000).toISOString().slice(0, 16));
  const one = { hourly: { time: hours, apparent_temperature: hours.map(() => -15) } };
  await page.route('https://api.open-meteo.com/**', (r) => {
    const n = new URL(r.request().url()).searchParams.get('latitude')!.split(',').length;
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(n === 1 ? one : Array(n).fill(one)) });
  });
  await page.reload();
  await expect(page.locator('.ck-slate-strip').getByTestId('cold-mark').first()).toHaveText('❄');
  const n = await page.locator('.ck-slate-card').count();
  await expect(page.locator('.ck-slate-strip').getByTestId('cold-mark')).toHaveCount(n);
  await expect(page.getByTestId('cold-mark')).toHaveCount(n);
  await expect(page.getByTestId('game-menu-share')).toHaveCount(n);
  expect(await heights()).toEqual(before);
});

test('Share: the link, the copied and the saved picture work, the picture always carries the public name and address', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  // what is written on the pictures' canvas
  await page.addInitScript(() => {
    const drawn: string[] = ((window as unknown as { drawn: string[] }).drawn = []);
    const real = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (this: CanvasRenderingContext2D, ...a: Parameters<typeof real>) {
      drawn.push(a[0]);
      return real.apply(this, a);
    };
    localStorage.setItem('ck:sharestrip:v1', 'off'); // an old setting changes nothing here
  });
  const drawn = () => page.evaluate(() => (window as unknown as { drawn: string[] }).drawn.splice(0));
  for (const [url, shown] of [[VIEWS.slate![0], 'slate'], [VIEWS.standings![0], 'standings-capture'], [VIEWS.groups![0], 'cup-grid']] as const) {
    await open(page, url);
    await expect(page.getByTestId(shown)).toBeVisible();
    const address = `${new URL(page.url()).host}/calendar`;
    await page.getByTestId('share-button').click();
    await expect(page.getByTestId('share-strip')).toHaveCount(0);
    await page.getByTestId('share-link').click();
    await expect(page.getByTestId('share-link')).toHaveText('Copied ✓');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(address);
    await page.getByTestId('copy-view').click();
    await expect(page.getByTestId('copy-view')).toHaveText('Copied ✓', { timeout: 30_000 });
    expect(await page.evaluate(async () => (await navigator.clipboard.read()).flatMap((i) => i.types))).toEqual(['image/png']);
    expect(await drawn()).toEqual(['Hoops Calendar', address]);
    const saved = page.waitForEvent('download');
    await page.getByTestId('save-view').click();
    expect((await saved).suggestedFilename()).toMatch(/^hoops-calendar-[a-z0-9-]+\.png$/);
    expect(await drawn()).toEqual(['Hoops Calendar', address]);
  }
  await open(page, VIEWS.slate![0]);
  await page.getByTestId('game-menu').first().hover();
  await expect(page.getByTestId('share-game-link')).toBeVisible();
  await page.getByTestId('share-game-picture').click();
  await expect(page.getByTestId('share-game-picture')).toHaveText('Copied ✓', { timeout: 30_000 });
  expect((await drawn())[0]).toBe('Hoops Calendar');
});

test('Cup › Schedule: a dragged box has only Copy link, and the link opens with the games outlined', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '?view=cup&cup=schedule&by=date', DAY);
  const rows = page.locator('[data-testid="cup-league"] [data-game-id]');
  await expect(rows.nth(1)).toBeVisible();
  const a = (await rows.nth(0).boundingBox())!;
  const b = (await rows.nth(1).boundingBox())!;
  await page.mouse.move(a.x + 4, a.y + 4);
  await page.mouse.down();
  await page.mouse.move(a.x + 30, a.y + 12, { steps: 4 });
  await page.mouse.move(b.x + b.width - 4, b.y + b.height - 4, { steps: 8 });
  await page.mouse.up();
  const bar = page.getByTestId('selection-bar');
  await expect(bar).toBeVisible();
  const said = await page.getByTestId('selection-count').innerText();
  await expect(bar.getByRole('button')).toHaveCount(2); // Copy link, ✕
  await page.keyboard.press('Control+c'); // no picture any more: nothing breaks
  await page.getByTestId('selection-link').click();
  await expect(page.getByTestId('selection-link')).toHaveText('Copied ✓');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain('games=');
  const fresh = await browser.newContext({ viewport: { width: 1920, height: 1080 }, timezoneId: 'America/Sao_Paulo' });
  const p = await fresh.newPage();
  await open(p, new URL(link).search, DAY);
  await expect(p.getByTestId('selection-count')).toHaveText(said);
  await fresh.close();
});

test('the files: none of it in the code', async () => {
  for (const f of readdirSync('dist-public/assets').filter((x) => x.endsWith('.js'))) {
    const s = readFileSync(`dist-public/assets/${f}`, 'utf8');
    expect(s.match(/.{0,40}(hoops ?junkie|gauntlet|underdog|stay.?away|as image|calendarkit-brown|injury).{0,40}/i)?.[0], f).toBeUndefined();
  }
});
