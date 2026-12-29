// CK-24: a past NBA season from the Standings' season menu — its standings, play-in and bracket render, a series'
// hover lists its games with links, the address keeps the season, and the history loads only when opened.

import { expect, test } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

test('pick 2015-16: standings and bracket render, a series hover shows its games; the address keeps it', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => r.url().includes('/data/history/') && asked.push(new URL(r.url()).pathname.split('/').pop()!));
  await page.goto(`${APP}?view=standings`);
  await expect(page.getByTestId('standings-table')).toHaveCount(2);
  expect(asked, 'nothing of the history loads with this season').toEqual([]);
  await page.getByTestId('season-menu').click();
  await page.getByTestId('season-list').getByRole('option', { name: '2015-16' }).click();
  const h = page.getByTestId('nba-history');
  await expect(h).toHaveAttribute('data-year', '2016');
  await expect(page).toHaveURL(/season=2016/);
  await expect(page.getByTestId('hist-champion')).toHaveText('Champions: Cleveland Cavaliers (4–\u20603 over Golden State Warriors)');
  await expect(h.locator('[data-conference="West"] tbody tr').first()).toContainText('Golden State Warriors');
  await expect(h.locator('[data-conference="West"] tbody tr').first()).toContainText('73');
  await expect(page.getByTestId('hist-series')).toHaveCount(15);
  await expect(page.getByTestId('hist-playin')).toHaveCount(0); // before 2020-21
  // the Finals' hover: its seven games, each a link
  await page.locator('[data-testid="hist-series"][data-round="4"]').hover();
  const pop = page.getByTestId('hist-series-popup');
  await expect(pop).toContainText('NBA Finals: Cleveland Cavaliers 4–\u20603');
  await expect(pop.getByTestId('hist-game')).toHaveCount(7);
  await expect(pop.getByTestId('hist-game').last()).toHaveAttribute('href', 'https://www.nba.com/games?date=2016-06-19');
  // the champions table opens another season; a reload keeps it
  await page.getByTestId('hist-summary').getByRole('button', { name: '2022-23' }).click();
  await expect(h).toHaveAttribute('data-year', '2023');
  await expect(page.getByTestId('hist-playin').getByTestId('hist-game')).toHaveCount(6);
  await page.reload();
  await expect(page.getByTestId('nba-history')).toHaveAttribute('data-year', '2023');
  // back to this season
  await page.getByTestId('season-menu').click();
  await page.getByTestId('season-list').getByRole('option', { name: 'this season' }).click();
  await expect(page.getByTestId('standings-table')).toHaveCount(2);
  await expect(page).not.toHaveURL(/season=/);
});

test('CK-97: a past bracket has the trophy with the champion under the Finals; every past season has it', async ({ page }) => {
  await page.goto(`${APP}?view=standings&season=2026`);
  const trophy = page.getByTestId('hist-bracket').getByTestId('hist-trophy');
  await expect(trophy).toHaveAttribute('data-team', 'NYK');
  await expect(trophy).toContainText('🏆');
  await expect(trophy).toContainText('New York');
  await expect(trophy).toContainText('Knicks');
  await expect(trophy.locator('img')).toHaveCount(1);
  // it sits in the Finals column, under the Finals series box, which stays
  const finalsCol = page.locator('.ck-nh-col[data-round="4"]');
  await expect(finalsCol.getByTestId('hist-series')).toHaveCount(1);
  await expect(finalsCol.getByTestId('hist-trophy')).toHaveCount(1);
  const summary = page.getByTestId('hist-summary');
  const rows = await summary.locator('tbody tr').count();
  expect(rows).toBeGreaterThan(20);
  for (let i = 0; i < rows; i++) {
    const row = summary.locator('tbody tr').nth(i);
    const champ = (await row.locator('td').nth(1).textContent())!.trim();
    await row.getByRole('button').click();
    await expect(page.getByTestId('hist-trophy'), `row ${i}`).toHaveAttribute('data-team', champ);
  }
});

test('CK-98: a past bracket shows the Finals MVP under the trophy, and the champions table has the column', async ({ page }) => {
  await page.goto(`${APP}?view=standings&season=2016`);
  await expect(page.getByTestId('hist-trophy').getByTestId('hist-finals-mvp')).toHaveText('Finals MVP: LeBron James');
  const summary = page.getByTestId('hist-summary');
  await expect(summary.locator('thead th').nth(3)).toHaveText('Finals MVP');
  const row = summary.locator('tbody tr', { has: page.getByRole('button', { name: '2025-26' }) });
  await expect(row.getByTestId('hist-summary-mvp')).toHaveText('Jalen Brunson');
});
