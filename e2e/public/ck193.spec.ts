// CK-193: the public site opens on today, whatever day it was built, bookmarked or left open on.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(({ context }) => context.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' })));

const at = (day: string) => new Date(`${day}T15:00:00Z`); // São Paulo: noon
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const dayNo = (day: string) => new RegExp(`\\b${Number(day.slice(8))}$`);
const param = (page: Page, name: string) => new URL(page.url()).searchParams.get(name);

test('three days after the build: every page with a day opens on that day', async ({ page }) => {
  const { builtAt } = JSON.parse(readFileSync('dist-public/version.json', 'utf8')) as { builtAt: string };
  const feed = JSON.parse(readFileSync('dist-public/data/schedule.json', 'utf8')) as { leagueSchedule: { gameDates: { games: { gameDateEst?: string }[] }[] } };
  const days = feed.leagueSchedule.gameDates.flatMap((d) => d.games.map((g) => (g.gameDateEst ?? '').slice(0, 10))).filter(Boolean).sort();
  // out of season the site opens on the nearest day of it
  const later = iso(Date.parse(builtAt) + 3 * 86_400_000);
  const day = later < days[0]! ? days[0]! : later > days.at(-1)! ? days.at(-1)! : later;
  await page.clock.setFixedTime(at(day));
  for (const path of ['', '?view=league&layout=list', '?view=league&layout=slate', '?view=league&layout=spots', '?view=league&layout=calendar', '?view=league&layout=grid', '?view=team&layout=calendar&team=BOS', '?view=team&layout=list&team=BOS']) {
    await page.goto(`/calendar/${path}`);
    await expect(page, path).toHaveTitle(/ · Today — Hoops Calendar$/);
    expect([param(page, 'date'), param(page, 'on')], path).toEqual([null, null]);
    if (!path || /list$|slate/.test(path)) await expect(page.getByTestId('day-title'), path).toHaveText(dayNo(day));
  }
});

test('a bookmark saved on Dec 25 with that day in its address opens on today', async ({ page }) => {
  await page.clock.setFixedTime(at('2026-12-28'));
  for (const layout of ['list', 'slate', 'spots', 'calendar', 'grid']) {
    await page.goto(`/calendar/?view=league&layout=${layout}&date=2026-12-25`);
    await expect(page, layout).toHaveTitle(/ · Today — Hoops Calendar$/);
    expect([param(page, 'date'), param(page, 'on')], layout).toEqual([null, null]);
  }
});

test('a tab left on today and loaded again three days later shows the new today; one left on another day keeps it', async ({ page }) => {
  for (const layout of ['list', 'slate', 'spots', 'calendar', 'grid']) {
    await page.goto('about:blank');
    await page.clock.setFixedTime(at('2026-12-25'));
    await page.goto(`/calendar/?view=league&layout=${layout}`);
    await expect(page, layout).toHaveTitle(/ · Today — Hoops Calendar$/);
    await page.clock.setFixedTime(at('2026-12-28'));
    await page.reload();
    await expect(page, layout).toHaveTitle(/ · Today — Hoops Calendar$/);
    expect([param(page, 'date'), param(page, 'on')], layout).toEqual([null, null]);
  }
  await page.goto('/calendar/?view=league&layout=list');
  await page.getByLabel('Next day').click();
  await expect(page).toHaveTitle('League · Dec 29 — Hoops Calendar');
  await page.clock.setFixedTime(at('2026-12-31'));
  await page.reload();
  await expect(page.getByTestId('day-title')).toHaveText(/29$/);
  await expect(page).toHaveTitle('League · Dec 29 — Hoops Calendar');
});

test('another day’s address still opens that day', async ({ page, context }) => {
  await page.clock.setFixedTime(at('2026-12-28'));
  await page.goto('/calendar/');
  await page.getByLabel('Next day').click();
  await expect(page).toHaveTitle('League · Dec 29 — Hoops Calendar');
  const next = await context.newPage();
  await next.clock.setFixedTime(at('2026-12-31'));
  await next.goto(page.url());
  await expect(next.getByTestId('day-title')).toHaveText(/29$/);
  expect(param(next, 'on')).toBe('2026-12-29');
});
