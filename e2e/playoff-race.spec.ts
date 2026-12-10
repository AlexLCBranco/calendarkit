// CK-53: Standings › Playoff race — West and East against the two lines on one screen (1920 × 1080 less the browser's
// bars and the bookmarks bar: 1920 × 913), the tie-breakers under them; teams open their calendar, games their page.
import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once'));

const CONFS = ['West', 'East'] as const;
const table = (page: Page, conf: string) => page.locator(`[data-testid="race-table"][data-conference="${conf}"]`);
const noScroll = (page: Page) =>
  page.evaluate(() => {
    const de = document.documentElement;
    const st = document.querySelector('[data-testid="standings"]')!;
    return de.scrollWidth <= de.clientWidth && de.scrollHeight <= de.clientHeight && st.scrollWidth <= st.clientWidth && st.scrollHeight <= st.clientHeight;
  });

test('both conferences and the two lines on one screen; teams and games are links; one of race / bracket at a time', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T15:00:00Z'));
  await page.setViewportSize({ width: 1920, height: 913 });
  await page.goto(`${APP}?view=standings`);
  const toggle = page.getByTestId('race-toggle');
  await expect(toggle).toHaveText('Playoff race');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('playoff-race')).toBeVisible();
  await expect(page.getByTestId('standings-table')).toHaveCount(0);
  await expect(page.getByRole('tablist', { name: 'Standings columns' })).toHaveCount(0);

  for (const conf of CONFS) {
    const t = table(page, conf);
    await expect(t.locator('tr[data-team]')).toHaveCount(15);
    // the lines in plain words, right after 6th and 10th
    await expect(t.getByTestId('race-line')).toHaveText(['▲ Straight to the playoffs', '▲ Last play-in spot']);
    const after = await t.locator('tbody tr').evaluateAll((rows) => rows.map((r, i) => (r.getAttribute('data-testid') === 'race-line' ? (rows[i - 1] as HTMLElement).dataset.seed : null)).filter(Boolean));
    expect(after).toEqual(['6', '10']);
    // 7th to 10th marked Play-in, nobody else
    const playIn = await t.locator('tr[data-team]').evaluateAll((rows) => rows.filter((r) => r.querySelector('[data-testid="race-playin"]')).map((r) => r.getAttribute('data-seed')));
    expect(playIn).toEqual(['7', '8', '9', '10']);
    await expect(t.getByTestId('race-playin').first()).toHaveText('Play-in');
    // every team its games from both lines, in words; the top team is ahead of both, the bottom one behind both
    for (const row of await t.locator('tr[data-team]').all()) {
      await expect(row.getByTestId('race-gap')).toHaveText([/^(level|\d*½? (ahead|behind))$/, /^(level|\d*½? (ahead|behind))$/]);
      expect(await row.locator('[data-testid="race-last"]').count()).toBeLessThanOrEqual(5);
      expect(await row.locator('[data-testid="race-next"]').count()).toBeLessThanOrEqual(3);
    }
    const gaps = (r: string) => t.locator(`tr[data-seed="${r}"] [data-testid="race-gap"]`).evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-gap'))));
    expect(Math.min(...(await gaps('1')))).toBeGreaterThan(0);
    expect(Math.max(...(await gaps('15')))).toBeLessThan(0);
  }

  // the tie-breakers, in order, with a real example
  await expect(page.getByTestId('race-tie-steps').locator('li')).toHaveCount(7);
  await expect(page.getByTestId('race-tie-steps').locator('li').first()).toHaveText('Who won more of the games between the two teams.');
  await expect(page.getByTestId('race-tie-example')).toHaveText(/^Today: (.+ are level at \d+-\d+\. [A-Z]{3} goes first .+|no two teams have the same record\.)$/);

  // one screen: nothing scrolls, all of it in the window
  expect(await noScroll(page)).toBe(true);
  for (const part of [table(page, 'West'), table(page, 'East'), page.getByTestId('race-tiebreak')]) await expect(part).toBeInViewport({ ratio: 1 });
  mkdirSync('test-output', { recursive: true });
  await page.screenshot({ path: 'test-output/playoff-race.png' });

  // games open their page in a new tab: a result, a game to come, the race games' list
  const last = page.locator('a[data-testid="race-last"]').first();
  await expect(last).toHaveAttribute('href', /hoopsjunkie/);
  await expect(last).toHaveAttribute('target', '_blank');
  const next = page.locator('a[data-testid="race-next"]').first();
  await expect(next).toHaveAttribute('href', /hoopsjunkie/);
  await expect(next).toHaveAttribute('target', '_blank');
  const count = page.getByTestId('race-count').first();
  const n = Number(await count.textContent());
  await count.hover();
  const pop = page.getByTestId('race-games-popup');
  await expect(pop).toBeVisible();
  await expect(pop).toContainText(/games? left against its race/);
  await expect(pop.getByTestId('st-game-link')).toHaveCount(n);
  if (n) await expect(pop.getByTestId('st-game-link').first()).toHaveAttribute('href', /hoopsjunkie/);
  await page.keyboard.press('Escape');
  await page.mouse.move(5, 5);

  // the bracket button swaps the race out, and back
  await page.getByTestId('po-toggle').click();
  await expect(page.getByTestId('playoff-picture')).toBeVisible();
  await expect(page.getByTestId('playoff-race')).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(page.getByTestId('playoff-picture')).toHaveCount(0);
  await expect(page.getByTestId('playoff-race')).toBeVisible();

  // a team opens its calendar
  const team = await table(page, 'East').locator('tr[data-team]').first().getAttribute('data-team');
  await table(page, 'East').locator('tr[data-team]').first().locator('.ck-st-name').click();
  await expect(page).toHaveURL(new RegExp(`team=${team}`));
  await expect(page.getByTestId('team-picker')).toHaveAttribute('data-team-id', /\d+/);
});
