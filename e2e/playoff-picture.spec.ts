// CK-45: Standings › "If the season ended today" — the play-in and the playoff bracket from the table on show, played
// by clicks to a champion, beside both conference tables on one 1920 × 900 screen.
import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once'));

const CONFS = ['West', 'East'] as const;
const match = (page: Page, key: string) => page.locator(`[data-testid="po-match"][data-key="${key}"]`);
const teams = (page: Page, key: string) => match(page, key).getByTestId('po-team').evaluateAll((els) => els.map((e) => e.getAttribute('data-team')));
/** A conference's table beside the bracket, in seed order (tricodes). */
const tableOrder = (page: Page, conf: string) => page.locator(`[data-testid="po-mini"][data-conference="${conf}"] tbody tr`).evaluateAll((rows) => rows.map((r) => r.getAttribute('data-team')!));
const noScroll = (page: Page) =>
  page.evaluate(() => {
    const de = document.documentElement;
    const st = document.querySelector('[data-testid="standings"]')!;
    return de.scrollWidth <= de.clientWidth && de.scrollHeight <= de.clientHeight && st.scrollWidth <= st.clientWidth && st.scrollHeight <= st.clientHeight;
  });

test('open it, play both play-ins and a full bracket to a champion; take back, reset; fits 1920 × 900', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto(`${APP}?view=standings`);
  await expect(page.getByTestId('standings-table')).toHaveCount(2);
  await expect(page.getByTestId('playoff-picture')).toHaveCount(0);
  const toggle = page.getByTestId('po-toggle');
  await expect(toggle).toHaveText('If the season ended today');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  const picture = page.getByTestId('playoff-picture');
  await expect(picture).toBeVisible();

  // table and bracket together on one screen, nothing scrolls
  await expect(page.getByTestId('po-mini')).toHaveCount(2);
  for (const conf of CONFS) await expect(page.locator(`[data-testid="po-mini"][data-conference="${conf}"] tbody tr`)).toHaveCount(15);
  expect(await noScroll(page)).toBe(true);
  for (const part of [page.getByTestId('po-mini').first(), page.getByTestId('po-mini').last(), page.getByTestId('po-bracket'), page.getByTestId('po-rules')]) await expect(part).toBeInViewport({ ratio: 1 });
  // the rules, in plain words
  await expect(page.getByTestId('po-rules')).toContainText('Team 7 plays team 8. The winner is in, as seed 7.');
  await expect(page.getByTestId('po-rules')).toContainText('Team 9 plays team 10. The loser goes home.');
  await expect(page.getByTestId('po-rules')).toContainText('The loser of game 1 plays the winner of game 2. The winner is in, as seed 8.');

  for (const conf of CONFS) {
    const t = await tableOrder(page, conf);
    // filled from the table: 7 v 8, 9 v 10, and the first round's known games; the higher seed has home court
    expect(await teams(page, `PI-${conf}-78`)).toEqual([t[6], t[7]]);
    expect(await teams(page, `PI-${conf}-910`)).toEqual([t[8], t[9]]);
    expect(await teams(page, `R1-${conf}-2`)).toEqual([t[3], t[4]]);
    expect(await teams(page, `R1-${conf}-3`)).toEqual([t[2], t[5]]);
    expect(await teams(page, `R1-${conf}-1`)).toEqual([t[0], null]);
    await expect(match(page, `R1-${conf}-2`)).toHaveAttribute('data-home', t[3]!);
    await expect(match(page, `PI-${conf}-78`).getByTestId('po-team').first().getByTestId('po-home')).toHaveText('H');
    // the play-in: 7 beats 8; 10 beats 9; then the loser of 7 v 8 (8, at home) against 10 — 10 wins
    await match(page, `PI-${conf}-78`).getByTestId('po-team').first().click();
    await match(page, `PI-${conf}-910`).getByTestId('po-team').last().click();
    expect(await teams(page, `PI-${conf}-8`)).toEqual([t[7], t[9]]);
    await expect(match(page, `PI-${conf}-8`)).toHaveAttribute('data-home', t[7]!);
    await match(page, `PI-${conf}-8`).getByTestId('po-team').last().click();
    // 7 stays 7th, 10 is the 8th seed; 9 and 8 went home
    expect(await teams(page, `R1-${conf}-4`)).toEqual([t[1], t[6]]);
    expect(await teams(page, `R1-${conf}-1`)).toEqual([t[0], t[9]]);
    const mini = page.locator(`[data-testid="po-mini"][data-conference="${conf}"]`);
    await expect(mini.locator(`tr[data-team="${t[6]}"]`).getByTestId('po-in')).toHaveText('seed 7');
    await expect(mini.locator(`tr[data-team="${t[9]}"]`).getByTestId('po-in')).toHaveText('seed 8');
    expect(await mini.locator('tr[data-out="true"]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-team')))).toEqual([t[7], t[8], ...t.slice(10)]);
  }

  // the bracket: every game to its top team, West wins the Finals
  const west = await tableOrder(page, 'West');
  for (const key of [...CONFS.flatMap((c) => [`R1-${c}-1`, `R1-${c}-2`, `R1-${c}-3`, `R1-${c}-4`, `R2-${c}-1`, `R2-${c}-2`, `CF-${c}`]), 'F']) {
    const first = match(page, key).getByTestId('po-team').first();
    await first.click();
    await expect(first).toHaveAttribute('aria-pressed', 'true');
  }
  const champion = page.getByTestId('po-champion');
  await expect(champion).toHaveAttribute('data-team', west[0]!);
  await expect(picture).toHaveAttribute('data-picks', '21');
  expect(await noScroll(page)).toBe(true);
  mkdirSync('test-output', { recursive: true });
  await page.screenshot({ path: 'test-output/playoff-picture.png' });

  // click a winner again: its pick and the ones after it are cleared, the rest stays
  await match(page, 'R1-West-1').getByTestId('po-team').first().click();
  await expect(champion).not.toHaveAttribute('data-team');
  await expect(picture).toHaveAttribute('data-picks', '17');
  await expect(match(page, 'CF-East')).toHaveAttribute('data-winner', /[A-Z]{3}/);

  // reset empties it
  await page.getByTestId('po-reset').click();
  await expect(picture).toHaveAttribute('data-picks', '0');
  await expect(page.locator('[data-testid="po-team"][aria-pressed="true"]')).toHaveCount(0);
  await expect(page.getByTestId('po-in')).toHaveCount(0);
  await expect(page.getByTestId('po-reset')).toBeDisabled();

  // the bracket starts from the date Standings is showing
  await page.getByTestId('st-prev').click();
  await expect(toggle).toHaveText(/^If the season ended on [A-Z][a-z]{2} \d{1,2}$/);
  for (const conf of CONFS) {
    const t = await tableOrder(page, conf);
    expect(await teams(page, `PI-${conf}-78`)).toEqual([t[6], t[7]]);
    expect(await teams(page, `R1-${conf}-2`)).toEqual([t[3], t[4]]);
  }

  // off again: the full tables are back
  await toggle.click();
  await expect(picture).toHaveCount(0);
  await expect(page.getByTestId('standings-table')).toHaveCount(2);
});
