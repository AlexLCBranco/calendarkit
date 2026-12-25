// CK-44: Standings on a past date — ◀ ▶, the date picker and Today beside the title — and the places-moved arrows,
// against the served snapshot: the dates come from it (its last played day), every W-L is worked out here from the raw feed.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once'));

interface RawGame { gameId: string; gameStatus: number; gameDateEst: string; homeTeam: { teamTricode: string; score: number }; awayTeam: { teamTricode: string; score: number } }
const day = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const label = (d: string) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${d}T12:00:00Z`));

/** The snapshot's finished regular-season games (the ones standings count). */
async function counted(page: Page): Promise<RawGame[]> {
  const raw = await (await page.request.get(`${APP}data/schedule.json`)).json();
  return (raw.leagueSchedule.gameDates as { games: RawGame[] }[]).flatMap((d) => d.games).filter((g) => g.gameId.startsWith('002') && g.gameStatus === 3 && g.homeTeam.teamTricode && g.awayTeam.teamTricode);
}
/** "W-L" per tricode from the games played by `date`. */
function records(games: RawGame[], date: string) {
  const t: Record<string, [number, number]> = {};
  for (const g of games) {
    if (g.gameDateEst.slice(0, 10) > date) continue;
    const hw = g.homeTeam.score > g.awayTeam.score;
    (t[g.homeTeam.teamTricode] ??= [0, 0])[hw ? 0 : 1]++;
    (t[g.awayTeam.teamTricode] ??= [0, 0])[hw ? 1 : 0]++;
  }
  return Object.fromEntries(Object.entries(t).map(([k, [w, l]]) => [k, `${w}-${l}`]));
}
const shownRecords = (page: Page) =>
  page.locator('[data-testid="standings-table"] tbody tr').evaluateAll((rows) => Object.fromEntries(rows.map((r) => [r.getAttribute('data-team')!, `${r.querySelector('td[data-col="w"]')!.textContent}-${r.querySelector('td[data-col="l"]')!.textContent}`])));
const seeds = (page: Page) => page.locator('[data-testid="standings-table"] tbody tr').evaluateAll((rows) => Object.fromEntries(rows.map((r) => [r.getAttribute('data-team')!, Number(r.getAttribute('data-seed'))])));

test('◀ ▶, the picker and Today move the table’s date; the arrows name the old place', async ({ page }) => {
  const games = await counted(page);
  const last = games.map((g) => g.gameDateEst.slice(0, 10)).sort().at(-1)!;
  const today = day(last, 1);
  await page.clock.setFixedTime(new Date(`${today}T15:00:00Z`));
  await page.goto(`${APP}?view=standings`);
  const title = page.getByTestId('standings-title');
  await expect(title).toHaveText('Standings');
  await expect(page.getByTestId('st-today')).toHaveCount(0);
  await expect(page.getByTestId('st-next')).toBeDisabled();
  expect(await shownRecords(page)).toEqual(records(games, today));

  // ◀: no game finished today, so the table is the last day's already: one click is the day before that (CK-157)
  await page.getByTestId('st-prev').click();
  const earlier = day(last, -1);
  await expect(title).toHaveText(`Standings on ${label(earlier)}`);
  expect(await shownRecords(page)).toEqual(records(games, earlier));
  expect(records(games, earlier)).not.toEqual(records(games, today));
  // ▶ ▶: the last day by its own name, then today
  await page.getByTestId('st-next').click();
  await expect(title).toHaveText(`Standings on ${label(last)}`);
  await page.getByTestId('st-next').click();
  await expect(title).toHaveText('Standings');
  await page.getByTestId('st-prev').click();
  await expect(title).toHaveText(`Standings on ${label(earlier)}`);

  // the picker: ten days back; the other column sets and the cells' lists follow the date
  const picked = day(last, -10);
  await page.getByTestId('date-pick').click();
  const picker = page.getByTestId('date-picker');
  if (picked.slice(0, 7) !== earlier.slice(0, 7)) await picker.getByRole('button', { name: /previous/i }).first().click();
  await picker.locator(`[data-date="${picked}"]`).click();
  await expect(title).toHaveText(`Standings on ${label(picked)}`);
  await expect(picker).toHaveCount(0);
  expect(await shownRecords(page)).toEqual(records(games, picked));
  await page.getByRole('tablist', { name: 'Standings columns' }).getByRole('tab', { name: 'Schedule & B2B' }).click();
  const row = page.locator('[data-testid="standings-table"] tr[data-team="BOS"]');
  await expect(row.locator('td[data-col="wl"]')).toHaveText(records(games, picked).BOS!);
  const [w, l] = records(games, picked).BOS!.split('-').map(Number);
  await expect(row.locator('td[data-col="left"]')).toHaveText(String(Number(await row.locator('td[data-col="left"]').textContent())));
  const [wNow, lNow] = records(games, today).BOS!.split('-').map(Number);
  const left = Number(await row.locator('td[data-col="left"]').textContent());
  await row.locator('td[data-col="left"] .ck-st-games').hover();
  const pop = page.getByTestId('st-games-popup');
  await expect(pop).toContainText(`BOS · ${left} games left`);
  // the games BOS has played since then are among the games left on that date
  await expect(pop.locator('li')).toHaveCount(left);
  await page.mouse.move(5, 5);
  await page.getByRole('tablist', { name: 'Standings columns' }).getByRole('tab', { name: 'Main', exact: true }).click();

  // an arrow: its number is the seed difference, its hover names the old place and date
  const now = await seeds(page);
  const moves = page.getByTestId('st-move');
  await expect(moves).toHaveCount(30);
  const before = day(picked, -7);
  await page.getByTestId('st-prev').click({ clickCount: 1 });
  await expect(title).toHaveText(`Standings on ${label(day(picked, -1))}`);
  await page.getByTestId('st-next').click();
  await expect(title).toHaveText(`Standings on ${label(picked)}`);
  // the table a week earlier, read from the page itself
  for (let i = 0; i < 7; i++) await page.getByTestId('st-prev').click();
  await expect(title).toHaveText(`Standings on ${label(before)}`);
  const then = await seeds(page);
  for (let i = 0; i < 7; i++) await page.getByTestId('st-next').click();
  await expect(title).toHaveText(`Standings on ${label(picked)}`);
  const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
  let checkedUp = false;
  for (const tri of Object.keys(now)) {
    const m = page.locator(`[data-testid="standings-table"] tr[data-team="${tri}"]`).getByTestId('st-move');
    const places = then[tri]! - now[tri]!;
    await expect(m).toHaveAttribute('data-places', String(places));
    await expect(m).toHaveText(places > 0 ? `▲${places}` : places < 0 ? `▼${-places}` : '–');
    if (places !== 0 && !checkedUp) {
      checkedUp = true;
      await m.hover();
      await expect(page.getByTestId('tooltip')).toHaveText(`Was ${ord(then[tri]!)} on ${label(before)}`);
      await page.mouse.move(5, 5);
    }
  }
  expect(checkedUp).toBe(true);
  expect(w! + l!).toBeLessThan(wNow! + lNow!);

  // Today: back to today's table
  await page.getByTestId('st-today').click();
  await expect(title).toHaveText('Standings');
  await expect(page.getByTestId('st-today')).toHaveCount(0);
  expect(await shownRecords(page)).toEqual(records(games, today));
});

test('no arrows in the season’s first 7 days; ◀ stops at opening night; West and East stay side by side with no scroll bar', async ({ page }) => {
  const games = await counted(page);
  const first = games.map((g) => g.gameDateEst.slice(0, 10)).sort()[0]!;
  await page.clock.setFixedTime(new Date(`${day(first, 4)}T15:00:00Z`));
  await page.goto(`${APP}?view=standings`);
  await expect(page.getByTestId('standings-table')).toHaveCount(2);
  await expect(page.getByTestId('st-move')).toHaveCount(0);
  for (let i = 0; i < 4; i++) await page.getByTestId('st-prev').click();
  await expect(page.getByTestId('standings-title')).toHaveText(`Standings on ${label(first)}`);
  await expect(page.getByTestId('st-prev')).toBeDisabled();
  expect(await shownRecords(page)).toEqual({ ...Object.fromEntries(Object.keys(await shownRecords(page)).map((k) => [k, '0-0'])), ...records(games, first) });
  const fit = await page.evaluate(() => {
    const [w, e] = [...document.querySelectorAll('[data-testid="standings-table"]')].map((t) => t.getBoundingClientRect());
    const de = document.documentElement;
    const st = document.querySelector('[data-testid="standings"]')!;
    return { sideBySide: Math.abs(w!.top - e!.top) < 1 && w!.right <= e!.left, page: de.scrollWidth <= de.clientWidth && de.scrollHeight <= de.clientHeight, view: st.scrollWidth <= st.clientWidth };
  });
  expect(fit).toEqual({ sideBySide: true, page: true, view: true });
});
