// CK-115: weather on the travel map, with a stand-in Open-Meteo answer (real weather changes): the focused game's
// arena snowing at −6° (feels −14°), everywhere else 24° and clear. The temperature by the city's name and at the end
// of each line under the map, the change next to a leg's miles, nothing for an old game, one request per map.

import { expect, test, type Page } from './fixtures';
import { ARENAS } from '../src/data/arenas';
import { showMonth } from './teamMonths';

const NOW = new Date('2026-11-15T15:00:00Z');
const TODAY = '2026-11-15';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', '1920 only: the Team map needs the room'));

type FeedGame = { gameId: string; gameDateEst: string; gameDateTimeUTC: string; arenaName: string; homeTeam: { teamTricode: string }; awayTeam: { teamTricode: string } };
const feedGames = async (page: Page, tri: string) => {
    const raw = await (await page.request.get('/calendar/data/schedule.json')).json();
    const games = (raw.leagueSchedule.gameDates as { games: FeedGame[] }[]).flatMap((d) => d.games).filter((g) => /^00[2456]/.test(g.gameId) && (g.homeTeam.teamTricode === tri || g.awayTeam.teamTricode === tri));
    return games.sort((a, b) => a.gameDateTimeUTC.localeCompare(b.gameDateTimeUTC)).map((g) => ({ id: g.gameId, date: g.gameDateEst.slice(0, 10), arena: g.arenaName }));
};

/** Stand in for Open-Meteo: the place at `snowLat` snowing at −6° (feels −14°), the others 24° and clear. Counts the requests. */
async function standIn(page: Page, snowLat: number) {
  const urls: string[] = [];
  await page.route('https://api.open-meteo.com/**', async (route) => {
    const q = new URL(route.request().url()).searchParams;
    urls.push(route.request().url());
    const start = Date.parse(`${q.get('start_date')}T00:00:00Z`);
    const end = Date.parse(`${q.get('end_date')}T23:00:00Z`);
    const time = Array.from({ length: (end - start) / 3_600_000 + 1 }, (_, i) => new Date(start + i * 3_600_000).toISOString().slice(0, 16));
    const body = q.get('latitude')!.split(',').map((lat) => {
      const snow = Math.abs(Number(lat) - snowLat) < 0.001;
      return { hourly: { time, temperature_2m: time.map(() => (snow ? -6 : 24)), apparent_temperature: time.map(() => (snow ? -14 : 24)), weather_code: time.map(() => (snow ? 73 : 0)) } };
    });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return urls;
}

test('BOS\'s next game: its arena snowing — on the map, at the end of the lines, the change on a leg, the credit; one request; nothing for an old game', async ({ page }) => {
  const games = await feedGames(page, 'BOS');
  const next = games.find((g) => g.date >= TODAY)!;
  const urls = await standIn(page, ARENAS.find((a) => a.arena === next.arena)!.lat);
  await page.clock.setFixedTime(NOW);
  await page.goto('/calendar/?view=team&layout=list&team=BOS');
  const map = page.getByTestId('team-map');
  await expect(map).toHaveAttribute('data-focus', next.id);

  // by the city's name: "−6° ❄", marked strongly, feels-like in the hover
  const city = map.locator('.ck-tv-this .ck-ml-strong .ck-wx');
  await expect(city).toHaveText('−6° ❄');
  await expect(city).toHaveAttribute('data-marks', 'snow cold');
  await expect(city).toHaveAttribute('title', /Feels like −14°/);
  // each team's "this" line ends with "−6° snow"
  const thisRows = page.getByTestId('map-panel').locator('[data-leg="this"]');
  await expect(thisRows).toHaveCount(2);
  for (const r of await thisRows.all()) await expect(r).toHaveText(/· −6° snow$/);
  // a last / next line elsewhere ends with "24° clear"
  await expect(page.getByTestId('map-panel').locator('.ck-tv-row .ck-wx', { hasText: '24° clear' }).first()).toBeVisible();
  // a leg into or out of the snow: the change next to its miles
  const change = map.getByTestId('leg-change').first();
  // Options → Temperature: °F: the map and its lines follow (CK-183)
  await page.getByTestId('options-button').click();
  const units = page.getByRole('radiogroup', { name: 'Temperature' });
  await units.getByRole('radio', { name: 'Fahrenheit' }).check();
  await expect(city).toHaveText('21° ❄');
  await expect(city).toHaveAttribute('title', /Feels like 7°/);
  await expect(change).toHaveText(/75° → 21°, snow|21°, snow → 75°/);
  await units.getByRole('radio', { name: 'Celsius' }).check();
  await page.keyboard.press('Escape');
  await expect(change).toBeVisible();
  await expect(change).toHaveText(/24° → −6°, snow|−6°, snow → 24°/);
  await expect(map.getByTestId('map-weather-credit')).toHaveText('Weather data by Open-Meteo.com');

  // an old game (more than 2 days back): no weather on it
  await showMonth(page, TODAY.slice(0, 7));
  const old = games.find((g) => g.date.startsWith(TODAY.slice(0, 7)))!;
  expect(old.date < '2026-11-13').toBe(true);
  const row = page.getByTestId('team-list').locator(`.ck-card[data-game-id="${old.id}"]`);
  await row.scrollIntoViewIfNeeded();
  await row.locator('.ck-time').click();
  await expect(map).toHaveAttribute('data-focus', old.id);
  await expect(map.locator('.ck-tv-this .ck-wx')).toHaveCount(0);
  await expect(page.getByTestId('map-panel').locator('[data-leg="this"] .ck-wx')).toHaveCount(0);
  await page.mouse.move(2, 2);
  await page.keyboard.press('Escape');
  await expect(map).toHaveAttribute('data-focus', next.id);
  await expect(city).toHaveText('−6° ❄');

  // one request for this page's map, every arena at once
  expect(urls).toHaveLength(1);
  expect(new URL(urls.at(-1)!).searchParams.get('latitude')!.split(',').length).toBeGreaterThan(10);
});

test('a page with no map open asks nothing', async ({ page }) => {
  const urls = await standIn(page, NaN);
  await page.clock.setFixedTime(NOW);
  await page.goto('/calendar/?view=league&layout=month&date=2026-11-15');
  await expect(page.locator('[data-game-id]').first()).toBeVisible();
  await page.waitForTimeout(500);
  expect(urls.filter((u) => new URL(u).searchParams.get('hourly')?.includes('weather_code'))).toHaveLength(0);
});
