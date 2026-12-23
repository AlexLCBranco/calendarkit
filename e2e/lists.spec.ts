// List | Calendar switch, the one-day league list and team list, in a real browser at every project width.
// The clock is fixed (Nov 15, 2026, 15:00 UTC) so the default day / next game are known. Screenshots of the four
// views go to e2e/screenshots/<project>-<league|team>-<list|calendar>.png.

import { expect, test, type Page } from './fixtures';
import { eachTeamMonth, showMonth } from './teamMonths';
import { clearScope, pickScope, scopeTeamId, teamBox } from './nav';

const NOW = new Date('2026-11-15T15:00:00Z');
const DEFAULT_DAY = '2026-11-15'; // evening games not over at 15:00 UTC

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}
function collectCdn(page: Page) {
  const cdn: string[] = [];
  page.on('request', (r) => r.url().includes('cdn.nba.com') && cdn.push(r.url()));
  return cdn;
}
const shot = (page: Page, name: string, project: string) => page.screenshot({ path: `e2e/screenshots/${project}-${name}.png` });
const selected = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });
/** The team, from the team box's list. */
async function pickTeam(page: Page, name: string) {
  await pickScope(page, name);
  await expect(teamBox(page)).toContainText(name);
}
/** League → Calendar is the week view where 7 columns fit a game line (desktop widths), else the count grid. */
const weekView = (project: string) => project === 'desktop' || project === 'desktop-xl';
const settle = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
async function open(page: Page, search: string) {
  await page.clock.setFixedTime(NOW);
  await page.goto(`/calendar/${search}`);
  await expect(page.getByRole('tablist', { name: 'Layout' })).toBeVisible();
}

/** Layout checks shared by every view: images loaded, nothing wider than its container, no sideways scroll. */
async function layoutChecks(page: Page) {
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  return page.evaluate(() => {
    const root = document.querySelector('.ck-root')!.getBoundingClientRect();
    const rows = [...document.querySelectorAll('.ck-card, .ck-month-game')];
    return {
      images: document.images.length,
      broken: [...document.images].filter((i) => i.naturalWidth === 0).map((i) => i.src),
      unbacked: [...document.querySelectorAll('.ck-card img, .ck-month-full img')].filter((i) => !i.parentElement!.classList.contains('ck-logo-backing')).length,
      clipped: rows.filter((r) => {
        const b = r.getBoundingClientRect();
        return b.width > 0 && (b.left < root.left - 0.5 || b.right > root.right + 0.5);
      }).length,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      pageScroll: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    };
  });
}

// Team games straight from the served snapshot (independent of the app's code): shown types, team in the game.
type FeedGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string; homeTeam: { teamId: number }; awayTeam: { teamId: number } };
async function feedTeamGames(page: Page, teamId: number) {
  return page.evaluate(async (teamId) => {
    const raw = await (await fetch('/calendar/data/schedule.json')).json();
    const games = (raw.leagueSchedule.gameDates as { games: FeedGame[] }[]).flatMap((d) => d.games);
    return games
      .filter((g) => /^00[2456]/.test(g.gameId) && (g.homeTeam.teamId === teamId || g.awayTeam.teamId === teamId))
      .map((g) => ({ id: g.gameId, date: g.gameDateEst.slice(0, 10) }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, teamId);
}
/** Rows whose height changes when their logos are hidden (should be none). */
const rowsWithoutLogosDiffer = (page: Page) =>
  page.evaluate(() => {
    const cards = [...document.querySelectorAll('.ck-card')];
    const h = () => cards.map((c) => c.getBoundingClientRect().height);
    const withLogos = h();
    const st = document.createElement('style');
    st.textContent = '.ck-card .ck-logo-backing, .ck-card .ck-logo-empty { display: none }';
    document.head.append(st);
    const without = h();
    st.remove();
    // rows with national TV names may take a second line for them on phones anyway (e.g. ORL @ BOS "Peacock · NBC
    // Sports Network", 47.5 px); since the league "B2B" badge left such a row can
    // fit one line without logos, so those rows are left out here (no row grew: heights diffed, docs/HISTORY.md)
    return cards.filter((c, i) => withLogos[i] !== without[i] && !c.querySelector('.ck-tv-name')).map((c) => c.textContent);
  });
const prevDay = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

test('List | Calendar switch: both options in League and Team, four views, layout kept and in the URL @size', async ({ page }, info) => {
  const errors = collectErrors(page);
  const cdn = collectCdn(page);
  const project = info.project.name;
  await open(page, '');
  const views: [string, string, () => Promise<void>][] = [
    ['League', 'List', () => expect(page.getByRole('region', { name: 'League schedule' })).toBeVisible()],
    ['League', 'Calendar', () => expect(page.getByRole('region', { name: weekView(project) ? 'League week' : 'Month navigator' })).toBeVisible()],
    ['Team', 'Calendar', () => expect(page.getByRole('region', { name: 'Celtics schedule' })).toBeVisible()],
    ['Team', 'List', () => expect(page.getByRole('region', { name: 'Celtics games' })).toBeVisible()],
  ];
  for (const [mode, layout, check] of views) {
    // League / Team is the scope picker (All teams / a team)
    const team = await scopeTeamId(page);
    if (mode === 'League' && team) await clearScope(page);
    if (mode === 'Team' && !team) await pickScope(page, 'Boston Celtics');
    await selected(page, layout).click();
    await expect(selected(page, 'List')).toBeVisible();
    await expect(selected(page, 'Calendar')).toBeVisible();
    await expect(selected(page, layout)).toHaveAttribute('aria-selected', 'true');
    expect(!!(await scopeTeamId(page))).toBe(mode === 'Team');
    await check();
    await expect(page).toHaveURL(new RegExp(`view=${mode.toLowerCase()}&layout=${layout.toLowerCase()}`));
    const r = await layoutChecks(page);
    expect(r.broken, `${mode} ${layout}`).toEqual([]);
    expect(r.unbacked).toBe(0);
    expect(r.clipped, `${mode} ${layout}`).toBe(0);
    expect(r.sideways, `${mode} ${layout}`).toBeLessThanOrEqual(0);
    if (layout === 'List') {
      expect(r.images).toBeGreaterThan(10); // logos in the list rows
      expect(r.pageScroll, 'list fills the window, scrolls inside').toBeLessThanOrEqual(1);
    }
    await page.mouse.move(0, 0);
    await shot(page, `${mode.toLowerCase()}-${layout.toLowerCase()}`, project);
  }
  // Team → List kept when going back to All teams; a team keeps the view (Calendar); a reload keeps it all
  await clearScope(page);
  await expect(page.getByRole('region', { name: 'League schedule' })).toBeVisible();
  await selected(page, 'Calendar').click();
  await pickScope(page, 'Boston Celtics');
  await expect(page.getByRole('region', { name: 'Celtics schedule' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Celtics schedule' })).toBeVisible();
  await expect(selected(page, 'Calendar')).toHaveAttribute('aria-selected', 'true');
  expect(cdn).toEqual([]);
  expect(errors).toEqual([]);
});

test('old ?view= links open the matching view', async ({ page }) => {
  const errors = collectErrors(page);
  await open(page, '?view=team&team=BOS');
  await expect(page.getByRole('region', { name: 'Celtics schedule' })).toBeVisible();
  await expect(selected(page, 'Calendar')).toHaveAttribute('aria-selected', 'true');
  await open(page, '?view=league&date=2026-11-02');
  await expect(page.getByRole('region', { name: 'League schedule' })).toBeVisible();
  await expect(page.getByTestId('day-title')).toHaveText(/Nov(ember)? 2$/);
  expect(errors).toEqual([]);
});

/**
 * The day's games straight from the served snapshot (independent of the app's code), in the list's order: tip-off
 * (TBD last), then gameId. Not the feed's own order: the NBA moves tip-offs without reordering the feed.
 */
const feedDay = (page: Page, date: string) =>
  page.evaluate(async (date) => {
    const raw = await (await fetch('/calendar/data/schedule.json')).json();
    type G = { gameId: string; gameDateEst: string; gameDateTimeUTC: string; gameStatus: number; gameStatusText: string };
    const tip = (g: G) => (g.gameStatus === 1 && /^tbd$/i.test(g.gameStatusText.trim()) ? Infinity : Date.parse(g.gameDateTimeUTC));
    return (raw.leagueSchedule.gameDates as { games: G[] }[])
      .flatMap((d) => d.games)
      .filter((g) => /^00[2456]/.test(g.gameId) && g.gameDateEst.startsWith(date))
      .sort((a, b) => tip(a) - tip(b) || a.gameId.localeCompare(b.gameId))
      .map((g) => g.gameId);
  }, date);
/** What the League List shows: its day sections and the game ids in them. */
const shownList = (page: Page) =>
  page.getByTestId('league-list').evaluate((el) => ({
    days: [...el.querySelectorAll<HTMLElement>('[data-day]')].map((d) => d.dataset.day!),
    ids: [...el.querySelectorAll<HTMLElement>('[data-game-id]')].map((d) => d.dataset.gameId!),
    title: document.querySelector('[data-testid="day-title"]')!.textContent!,
  }));

// One day on screen; only the arrows, the arrow keys, the date picker, Today and the day strip change it.
test('league list: one day at a time, never changed by scrolling, every navigation lands on the right day @size', async ({ page }, info) => {
  const errors = collectErrors(page);
  const cdn = collectCdn(page);
  const project = info.project.name;
  const desktop = project === 'desktop' || project === 'desktop-xl';
  await open(page, '');
  const list = page.getByTestId('league-list');
  await expect(page.getByTestId('day-title')).toHaveText(/Nov(ember)? 15$/);
  const expectDay = async (date: string) => {
    const want = await feedDay(page, date);
    await expect.poll(() => shownList(page).then((x) => [x.days, x.ids])).toEqual([[date], want]);
    expect(await list.evaluate((el) => el.querySelector('.ck-lday-head')!.getBoundingClientRect().top - el.getBoundingClientRect().top)).toBeLessThan(1.5);
  };
  await expectDay(DEFAULT_DAY);

  // the wheel and a scrollbar jump never change the day (the list may scroll within it)
  await list.hover();
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, i < 8 ? 600 : -300);
  await list.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await settle(page);
  await expect.poll(() => shownList(page).then((x) => [x.days, x.ids])).toEqual([[DEFAULT_DAY], await feedDay(page, DEFAULT_DAY)]);
  await expect(page.getByTestId('day-title')).toHaveText(/Nov(ember)? 15$/);
  expect(new URL(page.url()).searchParams.get('date')).toBe(DEFAULT_DAY); // The address names the day on show

  // every way to change the day; a new day starts at its top
  await page.getByLabel('Next day').click();
  await expectDay('2026-11-16');
  if (desktop) {
    await page.keyboard.press('ArrowRight');
    await expectDay('2026-11-17');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expectDay(DEFAULT_DAY);
  }
  await page.getByLabel('Previous day').click();
  await expectDay(desktop ? '2026-11-14' : DEFAULT_DAY); // desktop: back at Nov 15 by the keys first
  // a day in the strip's week (Nov 8–14 on desktop, Nov 15–21 elsewhere)
  await page.getByRole('tablist', { name: 'Week' }).getByRole('tab', { name: desktop ? /^Tuesday, November 10/ : /^Wednesday, November 18/ }).click();
  await expectDay(desktop ? '2026-11-10' : '2026-11-18');
  if (project !== 'phone') {
    await page.getByRole('button', { name: 'Today' }).click();
    await expectDay(DEFAULT_DAY);
  }
  if (project === 'phone') await page.getByRole('tablist', { name: 'Week' }).getByRole('tab', { name: /^Sunday, November 15/ }).click(); // no Today on phones
  await page.getByLabel('Next week').click();
  await expectDay('2026-11-22');
  if (desktop) {
    await page.getByTestId('date-pick').click();
    await page.getByTestId('date-picker').locator('[data-date="2026-11-27"]').click();
    await expectDay('2026-11-27');
  }
  expect(new URL(page.url()).searchParams.get('date')).toBe(desktop ? '2026-11-27' : '2026-11-22');
  expect(cdn).toEqual([]);
  expect(errors).toEqual([]);
});

// On a busy night the list scrolls within that day only.
test('league list: a 15-game night scrolls within the day only @size', async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths');
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width, height: 640 }); // a short window, so the 15 rows can't fit
  const date = '2026-11-02';
  await open(page, `?view=league&layout=list&date=${date}`);
  const want = await feedDay(page, date);
  expect(want).toHaveLength(15);
  const list = page.getByTestId('league-list');
  const m = await list.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight }));
  expect(m.sh).toBeGreaterThan(m.ch);
  await list.hover();
  for (let i = 0; i < 20; i++) await page.mouse.wheel(0, 500);
  await expect.poll(() => list.evaluate((el) => Math.ceil(el.scrollTop + el.clientHeight) >= el.scrollHeight - 1)).toBe(true);
  const end = await shownList(page);
  expect([end.days, end.ids]).toEqual([[date], want]);
  expect(end.title).toBe('Mon, Nov 2');
  // the end of the scroll is the day's last row (plus the day's own padding): no further days, no spacer
  const gap = await list.evaluate((el) => el.getBoundingClientRect().bottom - [...el.querySelectorAll('.ck-card')].at(-1)!.getBoundingClientRect().bottom);
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThan(20);
});

// The list starts at the page's left edge; the right side is free for the map.
test('league list: left-aligned at 1280 and 1920, right side free @size', async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths');
  await open(page, '');
  const r = await page.evaluate(() => {
    const root = document.querySelector('.ck-root')!.getBoundingClientRect();
    const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
    return { root: [root.left, root.right] as [number, number], bar: box('[data-testid="head-controls"]').left, strip: box('[data-testid="week-strip"]').left, list: box('[data-testid="league-list"]').left, head: box('.ck-lday-head').left, right: box('.ck-league-list').right };
  });
  for (const x of [r.bar, r.strip, r.list]) expect(Math.abs(x - r.root[0])).toBeLessThan(1);
  expect(Math.abs(r.head - r.root[0])).toBeLessThan(4);
  // the list column (LEAGUE_LIST_COLUMN 925, CK-49 × zoom) leaves the right side free
  const zoom = info.project.name === 'desktop-xl' ? 1.3 : 1;
  expect(r.right - r.root[0]).toBeCloseTo(925 * zoom, 0);
  expect(r.root[1] - r.right).toBeGreaterThan(260);
});

test('team list: every game in order, opens at the next game, earlier games above, markers and B2B @size', async ({ page }, info) => {
  const errors = collectErrors(page);
  await open(page, '?view=team&layout=list&team=LAL');
  const list = page.getByTestId('team-list');
  await expect(list.locator('article').first()).toBeAttached();
  const expected = await feedTeamGames(page, 1610612747);
  // opens at the next game not over (first game on or after Nov 15 at 15:00 UTC), at the top of the list (its month)
  const atOpen = await list.evaluate((el) => {
    const a = el.querySelector<HTMLElement>('article[data-next]')!;
    // CK-148: the list ends with its rows, so near a month's end it opens at its end, the next game on screen
    const left = el.scrollHeight - el.clientHeight - el.scrollTop;
    return { id: a.dataset.gameId!, offset: Math.min(a.getBoundingClientRect().top - el.getBoundingClientRect().top, Math.max(0, left)) };
  });
  // One month at a time — every month in turn
  const rows = (await eachTeamMonth(page, 'LAL', () => list.evaluate((el) =>
    [...el.querySelectorAll<HTMLElement>('article')].map((a) => ({
      id: a.dataset.gameId!,
      next: a.hasAttribute('data-next'),
      b2b: !!a.querySelector('.ck-b2b-n2, [data-testid="fatigue-team"] [data-night="2"]'), // The Fatigue component on desktop
      date: a.querySelector('.ck-date')!.textContent!,
      matchup: [...a.querySelector('.ck-matchup')!.querySelectorAll('.ck-self, .ck-vsat, .ck-opp')].map((e) => e.textContent).join(' '), // without scores
      imgs: a.querySelectorAll('.ck-logo-backing img').length,
    })),
  ))).flat();
  expect(rows.map((r) => r.id)).toEqual(expected.map((g) => g.id));
  expect(rows.length).toBeGreaterThanOrEqual(80);
  // night 2 of a back-to-back exactly where the team also played the previous calendar day
  const dates = new Set(expected.map((g) => g.date));
  expect(rows.map((r) => r.b2b)).toEqual(expected.map((g) => dates.has(prevDay(g.date))));
  expect(rows.filter((r) => r.b2b).length).toBeGreaterThan(5);
  for (const r of rows) {
    expect(r.date).toMatch(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat), [A-Z][a-z]{2} \d{1,2}$/);
    expect(r.matchup).toMatch(/^(LAL [@N] [A-Z]{3}|[A-Z]{3} [@N] LAL)/);
    expect(r.imgs).toBe(2);
  }
  const nextIdx = rows.findIndex((r) => r.next);
  expect(rows[nextIdx]!.id).toBe(atOpen.id);
  expect(expected[nextIdx]!.date >= '2026-11-15').toBe(true);
  expect(expected[nextIdx - 1]!.date < '2026-11-15').toBe(true);
  expect(Math.abs(atOpen.offset)).toBeLessThan(1.5);
  // markers and TV badge with network names (November: Cup group games)
  await showMonth(page, '2026-11');
  await expect(list.locator('.ck-cup').first()).toBeAttached();
  await expect(list.locator('[data-testid="tv-badge"]').first()).toHaveText(/\w/);
  if (info.project.name !== 'phone') expect(await rowsWithoutLogosDiffer(page)).toEqual([]);
  // Desktop (CK-148): the date over the time in the rail, the matchup beside them on one line, every row one height.
  // Phone: date, time and "LAL vs OPP" (both logos, plus the final score) always share one line;
  // the selected team's logo leaves no room on that line, so tags and the season line take a second line (every
  // row is two lines; three when B2B + long TV names fill line 2), and a played game's row leaves out its tip-off
  // time (measured; see docs/HISTORY.md).
  const phone = info.project.name === 'phone';
  const lines = (await eachTeamMonth(page, 'LAL', () => list.evaluate((el) =>
    [...el.querySelectorAll('article')].map((a) => {
      const shown = ['.ck-date', '[data-testid="tipoff"]', '.ck-matchup'].map((s) => a.querySelector(s)!.getBoundingClientRect()).filter((r) => r.height > 0);
      return {
        id: a.dataset.gameId,
        oneLine: new Set(shown.map((r) => Math.round(r.top + r.height / 2))).size === 1,
        railed: shown[0]!.bottom <= shown[1]!.top + 0.5 && shown[2]!.left > shown[0]!.right && shown[2]!.top > a.getBoundingClientRect().top && shown[2]!.height < 30,
        time: a.querySelector('[data-testid="tipoff"]')!.getBoundingClientRect().height > 0,
        final: !!a.querySelector('.ck-score'),
        tags: a.querySelector('.ck-tags')!.children.length,
        h: a.getBoundingClientRect().height,
        text: a.textContent,
      };
    }),
  ))).flat();
  expect(lines.filter((l) => !(phone ? l.oneLine : l.railed))).toEqual([]);
  expect(lines.filter((l) => l.time !== (!phone || !l.final))).toEqual([]); // time left out only on played phone rows
  if (phone) {
    expect(lines.filter((l) => !l.tags && l.h > 47.5).map((l) => `${l.id} ${l.h} ${l.text}`)).toEqual([]);
    expect(lines.filter((l) => l.h > 66.5).map((l) => `${l.id} ${l.h} ${l.text}`)).toEqual([]); // long tags (B2B + "Peacock · NBC Sports Network"): season on a 3rd line
  } else {
    expect(new Set(lines.map((l) => Math.round(l.h))).size).toBe(1);
    expect(Math.max(...lines.map((l) => l.h))).toBeLessThanOrEqual(38.5);
  }
  // earlier games: scroll up
  await list.hover();
  for (let i = 0; i < 40; i++) await page.mouse.wheel(0, -600);
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0);
  await expect(list.locator('article').first()).toBeInViewport();
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  expect(await page.evaluate(() => [...document.images].filter((i) => i.naturalWidth === 0).length)).toBe(0);
  // the same team box as Team → Calendar
  await pickTeam(page, 'Miami Heat');
  await expect(page.getByRole('region', { name: 'Heat games' })).toBeVisible();
  await selected(page, 'Calendar').click();
  await expect(teamBox(page)).toContainText(info.project.name === 'phone' ? 'MIA' : 'Miami Heat');
  expect(errors).toEqual([]);
});

test('team list season line: game number + record + streak on the right (after a final game, going in before), final score beside the names @size', async ({ page }, info) => {
  const errors = collectErrors(page);
  await open(page, '?view=team&layout=list&team=BOS');
  const list = page.getByTestId('team-list');
  await expect(list.locator('article').first()).toBeAttached();
  // expected straight from the served snapshot: regular games (002…) numbered in order; a Final game (gameStatus 3) shows
  // the feed's own W-L on it and the streak through it; a game to come, the last Final's
  const want = await page.evaluate(async () => {
    const BOS = 1610612738;
    const raw = await (await fetch('/calendar/data/schedule.json')).json();
    type T = { teamId: number; teamTricode: string; score: number };
    const games = (raw.leagueSchedule.gameDates as { games: { gameId: string; gameDateEst: string; gameStatus: number; homeTeam: T; awayTeam: T }[] }[])
      .flatMap((d) => d.games)
      .filter((g) => /^00[2456]/.test(g.gameId) && (g.homeTeam.teamId === BOS || g.awayTeam.teamId === BOS))
      .sort((a, b) => a.gameDateEst.localeCompare(b.gameDateEst));
    let n = 0;
    let rec: string | null = '0-0';
    let won = 0;
    let lost = 0; // counted here from the scores (the snapshot carries no W-L of its own)
    let streak = ''; // e.g. "L1": the run of equal results ending with the previous regular-season game
    return games.map((g) => {
      const [self, opp] = g.homeTeam.teamId === BOS ? [g.homeTeam, g.awayTeam] : [g.awayTeam, g.homeTeam];
      const final = g.gameStatus === 3;
      const regular = g.gameId.startsWith('002');
      if (regular && final && rec !== null) {
        const k = self.score > opp.score ? 'W' : 'L';
        if (k === 'W') won++;
        else lost++;
        rec = `${won}-${lost}`;
        streak = streak.startsWith(k) ? `${k}${Number(streak.slice(1)) + 1}` : `${k}1`;
      }
      const row = { id: g.gameId, game: regular ? `G${++n}` : null, record: regular ? (rec ?? '') : null, streak: regular ? (rec === null ? '' : streak) : null, scores: final ? [String(g.awayTeam.score), String(g.homeTeam.score)] : [] /* away @ home (CK-135) */ };
      if (regular && !final) rec = null;
      return row;
    });
  });
  expect(want.some((w) => w.scores.length)).toBe(true); // the snapshot has final games
  const rows = (await eachTeamMonth(page, 'BOS', () => list.evaluate((el) =>
    [...el.querySelectorAll<HTMLElement>('article')].map((a) => {
      const s = a.querySelector('[data-testid="season"]');
      const b = a.getBoundingClientRect();
      const r = s?.getBoundingClientRect();
      const rail = !!a.querySelector(':scope > .ck-rail'); // desktop (CK-148): the block's fixed columns, no longer the row's right end
      const pad = parseFloat(getComputedStyle(a).paddingRight) + parseFloat(getComputedStyle(a).borderRightWidth);
      return {
        id: a.dataset.gameId!,
        game: a.querySelector('.ck-gnum')?.textContent || null,
        record: s ? s.querySelector('.ck-record')!.textContent : null,
        streak: s ? s.lastElementChild!.textContent : null,
        scores: [...a.querySelectorAll('.ck-score')].map((x) => x.textContent),
        // phones: the block ends at the row's content edge
        right: r && !rail ? b.right - pad - r.right : 0,
        inside: !r || (r.left >= b.left && r.right <= b.right + 0.5),
        recRight: s ? s.querySelector('.ck-record')!.getBoundingClientRect().right : 0,
        month: a.dataset.rowDate!.slice(0, 7),
      };
    }),
  ))).flat();
  expect(rows.map(({ id, game, record, streak, scores }) => ({ id, game, record, streak, scores }))).toEqual(want);
  expect(want.some((w) => w.streak)).toBe(true);
  for (const r of rows) {
    expect(r.inside, r.id).toBe(true);
    expect(Math.abs(r.right), r.id).toBeLessThanOrEqual(0.5);
  }
  // records line up down each month's list (same right edge; a month with scores has their slots before it)
  for (const m of new Set(rows.map((r) => r.month))) expect(new Set(rows.filter((r) => r.game && r.month === m).map((r) => Math.round(r.recRight))).size, m).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await list.evaluate((el) => (el.scrollTop = 0));
  await page.mouse.move(0, 0);
  await shot(page, 'team-list-season', info.project.name);
  expect(errors).toEqual([]);
});

test('TV games only in all four views', async ({ page }, info) => {
  const errors = collectErrors(page);
  const noTv = (sel: string) => page.locator(sel).count();
  await open(page, '?view=league&layout=list&tv=1');
  // Every day is listed, so today (Nov 15: 9 games, none on national TV) says so instead of jumping
  await expect(page.getByTestId('no-games')).toHaveText('No national TV games today');
  await expect(page.locator('[data-testid="league-list"] article')).toHaveCount(0);
  await page.getByRole('button', { name: 'Next day' }).click();
  await expect(page.locator('[data-testid="league-list"] article').first()).toBeVisible();
  expect(await noTv('[data-testid="league-list"] article:not(:has([data-testid="tv-badge"]))')).toBe(0);
  await open(page, '?view=team&layout=list&team=LAL&tv=1');
  await expect(page.locator('[data-testid="team-list"] article').first()).toBeAttached();
  expect(await noTv('[data-testid="team-list"] article:not(:has([data-testid="tv-badge"]))')).toBe(0);
  await open(page, '?view=team&layout=calendar&team=LAL&tv=1');
  await expect(page.locator('.ck-cell-game').first()).toBeVisible();
  expect(await noTv('.ck-cell [data-game-id]:not(:has([data-testid="tv-badge"]))')).toBe(0);
  await open(page, '?view=league&layout=calendar&date=2026-11-02&tv=1');
  if (!weekView(info.project.name)) {
    await expect(page.getByRole('region', { name: 'Month navigator' })).toBeVisible();
  } else {
    await expect(page.locator('.ck-month-game').first()).toBeVisible();
    // final lines drop the TV pill (their slot holds OT), so only upcoming lines must carry it
    expect(await noTv('.ck-month-game:not(.ck-month-final):not(:has(.ck-tv-pill))')).toBe(0);
  }
  expect(errors).toEqual([]);
});
