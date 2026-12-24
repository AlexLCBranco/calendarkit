// CK-121: the public site without the "trouble" list: no odds, FanDuel, injuries, logos, ESPN or inside-NBA.com links on
// any screen, nor in any built file; tricode badges instead of logos; nothing left looking broken. (The private site's
// own specs check that it keeps all of it.) Run: npm run e2e:public.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const DAY = '2026-11-15';
const VIEWS = {
  slate: `?view=league&layout=slate&date=${DAY}`,
  spots: `?view=league&layout=spots&date=${DAY}`,
  list: `?view=league&layout=list&date=${DAY}`,
  week: `?view=league&layout=calendar&date=${DAY}`,
  month: `?view=team&layout=calendar&team=BOS&on=${DAY}`,
  teamList: `?view=team&layout=list&team=BOS&on=${DAY}`,
  standings: '?view=standings',
  groups: '?view=cup&cup=standings',
  bracket: '?view=cup&cup=bracket',
  cupSchedule: '?view=cup&cup=schedule',
  cupTeam: '?view=cup&cup=schedule&cl=team&ct=BOS',
  simulator: '?view=cup&cup=simulator',
};
const TROUBLE = /espn\.com|fanduel|official\.nba|stats\.nba|nba\.com|league ?pass/i;

async function open(page: Page, url: string) {
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(`/calendar/${url}`);
  await expect(page.getByTestId('top-bar')).toBeVisible();
}

for (const [name, url] of Object.entries(VIEWS))
  test(`${name}: badges, no logo, no link or word from the trouble list, no request for it`, async ({ page }) => {
    const errors: string[] = [];
    const asked: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('request', (r) => asked.push(r.url()));
    await open(page, url);
    // the badges are there: drawn alone or as the tricode itself (a Cup group's pills have the name alone)
    await expect(page.locator('[data-badge], [data-tri-badge]').first()).toBeVisible();
    await expect(page.locator('img[src*="logos/"]')).toHaveCount(0);
    const links = await page.locator('a[href]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
    expect(links.filter((l) => l !== 'https://www.nba.com/' && TROUBLE.test(l))).toEqual([]);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/undefined|NaN|Injuries|Player props|Ratings|one bet|\bodds\b/i);
    const titles = await page.locator('[title], [data-tip], [aria-label]').evaluateAll((es) => es.map((e) => ['title', 'data-tip', 'aria-label'].map((a) => e.getAttribute(a) ?? '').join(' ')).join('\n'));
    expect(titles).not.toMatch(/moneyline|\bodds\b|Player props|injuries|the one bet|\(as ESPN\)|NBA\.com/i);
    expect(asked.filter((u) => /api\/odds|logos\/|ratings\.json|past-seasons|data\/history/.test(u) || TROUBLE.test(u))).toEqual([]);
    expect(errors).toEqual([]);
  });

test('the Slate: no odds column, the game menu has no links, the marks menu no bet', async ({ page }) => {
  await open(page, VIEWS.slate);
  await expect(page.getByTestId('slate-odds')).toHaveCount(0);
  await page.getByTestId('game-menu').first().hover();
  const pop = page.getByTestId('game-links-popup');
  await expect(pop).toBeVisible();
  await expect(pop.locator('.ck-game-links')).toHaveCount(0);
  await expect(pop.getByTestId('game-share-lines')).toBeVisible();
  await page.mouse.move(5, 860);
  await page.getByTestId('marks-spot').first().click();
  await expect(page.getByTestId('marks-menu')).toBeVisible();
  await expect(page.getByTestId('mark-will-live')).toBeVisible();
  await expect(page.getByTestId('mark-one-bet')).toHaveCount(0);
});

test('a team’s page and the Cup’s team schedule have no Injuries link', async ({ page }) => {
  for (const v of [VIEWS.month, VIEWS.teamList, VIEWS.cupTeam]) {
    await open(page, v);
    await expect(page.locator('[data-tri-badge="BOS"], [data-badge="BOS"]').first()).toBeVisible();
    await expect(page.getByTestId('team-injuries')).toHaveCount(0);
  }
});

test('the streak popup keeps the games and has no Injuries link', async ({ page }) => {
  await open(page, VIEWS.standings);
  await page.locator('[data-streak]').first().hover();
  const pop = page.getByTestId('streak-popup');
  await expect(pop.getByTestId('streak-row').first()).toBeVisible();
  await expect(pop.getByTestId('popup-injuries')).toHaveCount(0);
  await expect(pop.locator('img')).toHaveCount(0);
});

test('the season-series popup is this season only', async ({ page }) => {
  await open(page, VIEWS.slate);
  await page.getByTestId('series-chip').first().hover();
  const pop = page.getByTestId('series-popup');
  await expect(pop.getByTestId('series-square').first()).toBeVisible();
  await expect(pop.getByTestId('series-prev-season')).toHaveCount(0);
  await expect(pop.getByTestId('series-next-season')).toHaveCount(0);
  await expect(pop.getByTestId('series-status')).not.toBeEmpty();
});

test('Standings: six column sets, this season only; the Cup has no History — also from an old address', async ({ page }) => {
  await open(page, '?view=standings&set=ratings');
  await expect(page.getByRole('tablist', { name: 'Standings columns' }).getByRole('tab')).toHaveText(['Games', 'Main', 'Splits', 'Extended', 'Form & scoring', 'Schedule & B2B']);
  await expect(page.getByTestId('season-strip')).toHaveCount(0);
  // CK-156: a square is the game's Google search here, and its hover says so
  const square = page.getByTestId('st-square').first();
  await expect(square).toHaveAttribute('href', /^https:\/\/www\.google\.com\/search/);
  await expect(square).toHaveAttribute('data-tip', /double click: search on Google$/);
  await open(page, '?view=standings&season=2010');
  await expect(page.getByTestId('standings-capture')).toBeVisible();
  await expect(page.getByTestId('nba-history')).toHaveCount(0);
  await open(page, '?view=cup&cup=history&hs=2024');
  await expect(page.getByRole('tablist', { name: 'Cup view' }).getByRole('tab')).toHaveText(['Groups', 'Bracket', 'Schedule', 'Simulator']);
  await expect(page.getByTestId('cup-history')).toHaveCount(0);
  await expect(page.getByTestId('cup-grid')).toBeVisible();
});

test('Go anywhere finds none of it', async ({ page }) => {
  await open(page, VIEWS.slate);
  await page.keyboard.press('Control+k');
  const box = page.getByPlaceholder(/Type a team/);
  await expect(box).toBeVisible();
  expect(await box.getAttribute('placeholder')).not.toMatch(/2023/);
  for (const q of ['cup 2023', '2015-16', 'ratings', 'odds', 'cup history']) {
    await box.fill(q);
    await expect(page.getByRole('option'), q).toHaveCount(0);
  }
  await box.fill('celtics');
  await expect(page.getByRole('option').first()).toBeVisible();
});

test('the files: no logos, no ESPN data, and none of it in the code', async () => {
  for (const f of ['logos', 'data/ratings.json', 'data/history', 'data/past-seasons.json']) expect(existsSync(`dist-public/${f}`), f).toBe(false);
  for (const f of ['data/schedule.json', 'fonts', 'version.json']) expect(existsSync(`dist-public/${f}`), f).toBe(true);
  for (const f of readdirSync('dist-public/assets').filter((x) => /\.(js|css)$/.test(x))) {
    const s = readFileSync(`dist-public/assets/${f}`, 'utf8').replaceAll('"https://www.nba.com/"', ''); // the bottom line's credit: the home page only (CK-123)
    expect(s.match(/.{0,40}(espn\.com|fanduel|moneyline|official\.nba|stats\.nba|www\.nba\.com|League Pass|logos\/|ratings\.json|past-seasons|data\/history|api\/odds|one-bet).{0,40}/i)?.[0], f).toBeUndefined();
  }
});
