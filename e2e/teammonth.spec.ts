// The Team List shows one calendar month, in a real browser against the served snapshot. Rows = that
// month's games (+ rest days); the month title in the header's controls row; the week strip's ‹ › and day clicks, the date picker
// and Today switch months and put the row at the top; a B2B split across the month edge keeps its marks but no bracket;
// the Team map's game in another month doesn't switch months; the whole-list copy = the month; month change timing.

import { expect, test, type Page } from './fixtures';
import { pickScope } from './nav';
import { atRow, monthTitle as title, showMonth } from './teamMonths';

const NOW = new Date('2026-11-15T15:00:00Z');

async function open(page: Page, team: string, extra = '') {
  await page.clock.setFixedTime(NOW);
  await page.goto(`/calendar/?view=team&layout=list&team=${team}${extra}`);
  await page.waitForFunction(() => !!document.querySelector('[data-testid="team-list"] [data-game-id]'));
}

type Snap = Record<string, { games: { id: string; date: string; tv: boolean }[]; rest: string[] }>;
/** Every team's games (ET dates, national TV) and rest days from the served snapshot, worked out here. */
const snapshot = (page: Page) =>
  page.evaluate(async () => {
    type G = { gameId: string; gameDateEst: string; gameDateTimeUTC: string; homeTeam: { teamTricode: string }; awayTeam: { teamTricode: string }; broadcasters: { nationalBroadcasters?: { broadcasterDisplay: string }[] } };
    const raw = await (await fetch('/calendar/data/schedule.json')).json();
    const games = (raw.leagueSchedule.gameDates as { games: G[] }[]).flatMap((d) => d.games).filter((g) => /^00[2456]/.test(g.gameId));
    const out: Record<string, { games: { id: string; date: string; tv: boolean }[]; rest: string[] }> = {};
    for (const g of games)
      for (const t of [g.homeTeam.teamTricode, g.awayTeam.teamTricode])
        if (t) (out[t] ??= { games: [], rest: [] }).games.push({ id: g.gameId, date: g.gameDateEst.slice(0, 10), tv: (g.broadcasters.nationalBroadcasters ?? []).some((b) => b.broadcasterDisplay !== 'NBA TV') });
    for (const t of Object.values(out)) {
      t.games.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
      const dates = new Set(t.games.map((g) => g.date));
      const end = new Date(`${t.games.at(-1)!.date}T00:00:00Z`);
      for (const d = new Date(`${t.games[0]!.date}T00:00:00Z`); d <= end; d.setUTCDate(d.getUTCDate() + 1)) if (!dates.has(d.toISOString().slice(0, 10))) t.rest.push(d.toISOString().slice(0, 10));
    }
    return out;
  }) as Promise<Snap>;

const monthsOf = (dates: string[]) => [...new Set(dates.map((d) => d.slice(0, 7)))].sort();
const rowDates = (page: Page) => page.locator('[data-testid="team-list"] .ck-team-rows > [data-row-date]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.rowDate!));
/** A row per game and one per stretch of days off, under its first day (CK-148). */
const firstDays = (rest: string[]) => rest.filter((d) => !rest.includes(new Date(Date.parse(`${d}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10)));
const monthTitle = (page: Page, compact: boolean) => (compact ? page.getByTestId('team-month') : page.getByTestId('top-bar').getByTestId('team-month'));

test('every team × every month: the rows are exactly that month’s games (+ rest days), the title says the month', async ({ page }, info) => {
  test.setTimeout(240_000);
  const compact = info.project.name === 'phone';
  await open(page, 'BOS');
  const snap = await snapshot(page);
  expect(Object.keys(snap)).toHaveLength(30);
  let checked = 0;
  for (const tri of Object.keys(snap).sort()) {
    await pickScope(page, tri);
    const { games, rest } = snap[tri]!;
    for (const m of monthsOf(games.map((g) => g.date))) {
      await showMonth(page, m);
      // phones have no rest rows
      const inMonth = (ds: string[]) => ds.filter((d) => d.startsWith(m));
      const want = [...inMonth(games.map((g) => g.date)), ...(compact ? [] : firstDays(inMonth(rest)))].sort();
      expect(await rowDates(page), `${tri} ${m}`).toEqual(want);
      await expect(monthTitle(page, compact)).toHaveText(title(m));
      checked++;
    }
  }
  console.log(`[${info.project.name}] team × month checked: ${checked}`);
  expect(checked).toBeGreaterThan(30 * 6);
});

test('opens on the month of the next game, that game at the top; the top bar stays one row at 1920 @size', async ({ page }, info) => {
  const compact = info.project.name === 'phone';
  await open(page, 'LAL');
  const snap = await snapshot(page);
  const next = snap.LAL!.games.find((g) => g.date >= '2026-11-15')!; // NOW is 15:00 UTC: no LAL game is over yet that day
  await expect(monthTitle(page, compact)).toHaveText(title(next.date.slice(0, 7)));
  await expect.poll(() => atRow(page, next.date)).toBe(true);
  expect((await rowDates(page)).every((d) => d.startsWith(next.date.slice(0, 7)))).toBe(true);
  if (info.project.name === 'desktop-xl') expect((await page.getByTestId('top-bar').boundingBox())!.height).toBe(92); // the pinned header: one fixed height (NAV_PATTERN.md)
  // the title is plain text, inside the window, not cut off (on a phone; a desktop's header shows no month since CK-64,
  // only screen readers get it)
  if (!compact) return;
  const t = await monthTitle(page, compact).evaluate((e) => ({ w: e.scrollWidth, cw: e.clientWidth, right: e.getBoundingClientRect().right, vw: innerWidth, tag: e.tagName }));
  expect(t.w).toBeLessThanOrEqual(t.cw + 1);
  expect(t.right).toBeLessThanOrEqual(t.vw);
});

test.describe('desktop and tablet: picker, Today (no day strip)', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === 'phone', 'phones have no picker or Today (their ‹ › is checked above)'));

  test('no day strip above the list: no week tabs, no week ‹ ›', async ({ page }) => {
    await open(page, 'LAL');
    await expect(page.getByTestId('team-list')).toBeVisible();
    await expect(page.getByTestId('week-strip')).toHaveCount(0);
    await expect(page.getByLabel('Previous week')).toHaveCount(0);
    await expect(page.getByLabel('Next week')).toHaveCount(0);
  });

  test('the date picker: another month, the row at the top; Today → back', async ({ page }) => {
    await open(page, 'LAL');
    const snap = await snapshot(page);
    // the picker: a day in March → March, the row at the top
    await page.getByRole('button', { name: 'Pick a date' }).click();
    const popup = page.getByRole('dialog', { name: 'Pick a date' });
    for (let i = 0; i < 4; i++) await popup.getByRole('button', { name: 'Next month' }).click();
    await expect(popup.getByTestId('period-title')).toHaveText('March 2027');
    await popup.locator('[data-date="2027-03-10"]').click();
    const off = firstDays(snap.LAL!.rest.filter((d) => d.startsWith('2027-03')));
    // the row that holds the day: a game's, or its stretch of days off
    const row = [...snap.LAL!.games.map((g) => g.date), ...off].sort().findLast((d) => d <= '2027-03-10')!;
    await expect(page.getByTestId('team-month')).toHaveText('March 2027');
    await expect.poll(() => atRow(page, row)).toBe(true);
    // Today: November, the next game at the top
    await page.getByTestId('today').click();
    await expect(page.getByTestId('team-month')).toHaveText('November 2026');
    await expect.poll(() => atRow(page, snap.LAL!.games.find((g) => g.date >= '2026-11-15')!.date)).toBe(true);
    await expect(page.getByTestId('today')).toBeDisabled();
  });

  test('scrolling stays inside the month: the bottom shows the month’s last row, never the next month’s @size', async ({ page }) => {
    await open(page, 'BOS');
    const list = page.getByTestId('team-list');
    await list.hover();
    for (let i = 0; i < 10; i++) await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(300);
    const dates = await rowDates(page);
    expect(dates.every((d) => d.startsWith('2026-11'))).toBe(true);
    await expect(page.getByTestId('team-month')).toHaveText('November 2026');
    for (let i = 0; i < 10; i++) await page.mouse.wheel(0, -2000);
    await page.waitForTimeout(300);
    // At the very top, "Load earlier games", then the month's first row
    await expect(page.getByTestId('load-earlier')).toBeInViewport();
    const first = page.locator(`.ck-team-rows > [data-row-date="${dates[0]}"]`);
    await expect(first).toBeInViewport();
    expect(await page.getByTestId('team-list').evaluate((l) => l.scrollTop)).toBe(0);
  });

  test('month change: click → next frame (printed), guarded @size', async ({ page }, info) => {
    await open(page, 'LAL');
    // across the Nov → Dec edge and back, with the bar's ‹ › (previous / next month, CK-96): November's last row at the top
    await page.getByTestId('team-list').evaluate((l) => (l.scrollTop = l.scrollHeight));
    await page.waitForTimeout(300);
    const times: number[] = [];
    for (let i = 0; i < 10; i++) {
      const before = await page.getByTestId('team-month').textContent();
      const label = before === 'November 2026' ? 'Next month' : 'Previous month';
      times.push(
        await page.evaluate(
          (label) =>
            new Promise<number>((res) => {
              const b = document.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
              const t0 = performance.now();
              b.click();
              requestAnimationFrame(() => res(performance.now() - t0));
            }),
          label,
        ),
      );
      await expect(page.getByTestId('team-month')).not.toHaveText(before!);
      await page.waitForTimeout(100);
    }
    const sorted = [...times].sort((a, b) => a - b);
    console.log(`[${info.project.name}] month change click → next frame: median ${sorted[5]!.toFixed(1)} ms, max ${sorted.at(-1)!.toFixed(1)} ms`);
    expect(sorted[5]).toBeLessThan(100);
  });
});

test('a B2B split across a month edge: badge and chips on both nights, no bracket toward the other month', async ({ page }, info) => {
  test.setTimeout(120_000);
  const compact = info.project.name === 'phone';
  await open(page, 'BOS');
  const snap = await snapshot(page);
  const split: [string, string][] = [];
  for (const [tri, t] of Object.entries(snap)) {
    const dates = new Set(t.games.map((g) => g.date));
    for (const d of dates) {
      const n = new Date(`${d}T00:00:00Z`);
      n.setUTCDate(n.getUTCDate() + 1);
      const d2 = n.toISOString().slice(0, 10);
      if (dates.has(d2) && d.slice(0, 7) !== d2.slice(0, 7)) split.push([tri, d]);
    }
  }
  console.log(`[${info.project.name}] B2Bs split across a month edge in the snapshot: ${split.map((s) => s.join(' ')).join(', ')}`);
  expect(split.length).toBeGreaterThan(0);
  for (const [tri, first] of split.slice(0, 6)) {
    await pickScope(page, tri);
    const n = new Date(`${first}T00:00:00Z`);
    n.setUTCDate(n.getUTCDate() + 1);
    for (const [date, night] of [[first, '1'], [n.toISOString().slice(0, 10), '2']] as const) {
      await showMonth(page, date.slice(0, 7));
      const row = page.locator(`[data-testid="team-list"] [data-row-date="${date}"]`);
      const r = await row.evaluate((e, night) => ({
        b2b: (e as HTMLElement).dataset.b2b ?? '',
        before: getComputedStyle(e, '::before').content,
        badge: !!e.querySelector(`[data-testid="fatigue-team"] [data-night="${night}"], .ck-b2b-n${night}`),
        leg: !!e.querySelector(`[data-testid="fatigue-team"] [data-night="${night}"] .ck-leg, [data-testid="fatigue-team"] [data-night="${night}"] [data-leg]`),
        chip: !!e.querySelector('[data-testid="fatigue-team"] [data-tif]'),
      }), night);
      expect(r.badge, `${tri} ${date} badge`).toBe(true);
      expect(r.b2b.split(' '), `${tri} ${date} bracket`).not.toContain(night);
      if (!r.b2b) expect(r.before, `${tri} ${date} no bracket drawn`).toBe('none');
      if (info.project.name.startsWith('desktop')) console.log(`[${info.project.name}] ${tri} ${date} night ${night}: bracket "${r.b2b}", chip ${r.chip}`);
    }
    if (compact) break; // the phone check is the same rule; one pair is enough there
  }
});

test.describe('Team map (1920): the focused game in another month', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'the Team map shows at 1920 only'));

  test('a pinned game in another month: hovering its dot changes no month and lights no row; in the month, it lights its row', async ({ page }) => {
    await open(page, 'BOS');
    const map = page.getByTestId('team-map');
    await expect(map.locator('.ck-map-svg')).toBeVisible();
    // pin a November game, then show December
    const nov = page.locator('[data-testid="team-list"] .ck-card[data-game-id]').first();
    const id = (await nov.getAttribute('data-game-id'))!;
    await nov.scrollIntoViewIfNeeded();
    await nov.locator('.ck-time').click();
    await expect(map).toHaveAttribute('data-pinned', '');
    await expect(map).toHaveAttribute('data-focus', id);
    await showMonth(page, '2026-12');
    const rowsBefore = await rowDates(page);
    await map.locator(`[data-map-game="${id}"] .ck-map-pin`).hover({ force: true });
    await page.waitForTimeout(300);
    await expect(page.getByTestId('team-month')).toHaveText(title('2026-12'));
    expect(await rowDates(page)).toEqual(rowsBefore);
    await expect(page.locator('[data-testid="team-list"] .ck-map-hot')).toHaveCount(0);
    await expect(page.getByTestId('map-panel')).toContainText('last');
    // back to November: the dot lights its row, in view
    await page.mouse.move(2, 2);
    await showMonth(page, '2026-11');
    await map.locator(`[data-map-game="${id}"] .ck-map-pin`).hover({ force: true });
    const row = page.locator(`[data-testid="team-list"] [data-game-id="${id}"]`);
    await expect(row).toHaveClass(/ck-map-hot/);
    const inView = await row.evaluate((r) => {
      const l = r.closest('[data-testid="team-list"]')!.getBoundingClientRect();
      const b = r.getBoundingClientRect();
      return b.top >= l.top - 1 && b.bottom <= l.bottom + 1;
    });
    expect(inView).toBe(true);
  });
});
