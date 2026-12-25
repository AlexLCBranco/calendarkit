// CK-155: the two-schedules page (POR @ BOS, Dec 23, 2026). It opens on its List; one line over both layouts compares the
// two teams' situation that night; a Calendar cell holds the time or the score and the opponent, the rest in its hover;
// the date box shows its whole range.

import { expect, test, type Page } from './fixtures';
import { asOf } from './snapshot';

const OWNER = { width: 1900, height: 870 };
const GAME = '0022600426';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function open(page: Page, query: string) {
  if (test.info().project.name === 'desktop-xl') await page.setViewportSize(OWNER);
  await asOf(page, '2026-12-23');
  await page.clock.setFixedTime(new Date('2026-12-23T15:00:00Z'));
  await page.goto(`/calendar/?view=matchup&game=${GAME}${query}`);
  await expect(page.locator('[data-testid="matchup-lists"], [data-testid="matchup-lanes"]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

test('CK-155: the page opens on its List, the summary line compares the two teams in both layouts', async ({ page }) => {
  await open(page, '');
  await expect(page.getByTestId('matchup-lists')).toBeVisible();
  await expect(page).toHaveURL(/layout=list/);
  const line = page.getByTestId('matchup-summary');
  const said = 'POR: 2 days rest, road game 4 of 6 · BOS: 3 days rest, home game 5 of 7';
  await expect(line).toHaveText(said);
  // it is about the game that was opened, whichever days are on show
  await page.getByRole('button', { name: 'Next week' }).click();
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(line).toHaveText(said);
  await page.getByRole('tab', { name: 'Calendar' }).click();
  await expect(page.getByTestId('matchup-lanes')).toBeVisible();
  await expect(line).toHaveText(said);
});

test('CK-155: a List row is one line, nothing over anything: time, short run chip, chips, matchup, "↗", record @size', async ({ page }) => {
  await open(page, '&layout=list');
  const rows = await page.locator('.ck-mlist-game > .ck-card').evaluateAll((cs) =>
    cs.map((c) => {
      const row = c.getBoundingClientRect();
      const parts = [...c.children].map((e) => ({ name: e.className, r: e.getBoundingClientRect(), clipped: e.scrollWidth > e.clientWidth + 1 && e.classList.contains('ck-run-label') })).filter((p) => p.r.width > 0);
      return {
        text: c.textContent,
        run: c.querySelector('.ck-run-label')?.textContent,
        links: c.querySelectorAll('[data-testid="game-link"]').length,
        out: parts.filter((p) => p.r.top < row.top - 0.5 || p.r.bottom > row.bottom + 0.5 || p.r.right > row.right + 0.5 || p.clipped).map((p) => p.name),
        over: parts.flatMap((a, i) => parts.slice(i + 1).filter((b) => Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 0.5).map((b) => `${a.name} / ${b.name}`)),
      };
    }),
  );
  expect(rows.length).toBeGreaterThan(10);
  for (const r of rows) {
    expect(r.out, r.text!).toEqual([]);
    expect(r.over, r.text!).toEqual([]);
    expect(r.links, r.text!).toBe(1);
    if (r.run) expect(r.run).toMatch(/^(Road|Home) \d+\/\d+$/);
  }
  expect(rows.filter((r) => r.run).length).toBeGreaterThan(5);
});

test('CK-155: a Calendar cell is the time or the score and the opponent; its hover says the rest @size', async ({ page }) => {
  await open(page, '&layout=calendar');
  await expect(page.locator('.ck-lanes[data-scale]')).toBeVisible();
  const cells = await page.locator('.ck-lane-card').evaluateAll((cs) =>
    cs.map((c) => ({
      text: (c as HTMLElement).innerText.replace(/\s+/g, ' ').trim(),
      fits: c.scrollWidth <= c.clientWidth + 0.5 && c.getBoundingClientRect().bottom <= c.parentElement!.getBoundingClientRect().bottom,
    })),
  );
  expect(cells.length).toBeGreaterThan(10);
  for (const c of cells) {
    expect(c.text).toMatch(/^(\d{2,3}–\d{2,3}|\d{2}:\d{2}) ↗ (@|N|vs) [A-Z]{3}$/);
    expect(c.fits, c.text).toBe(true);
  }
  // both kinds: played and to come
  expect(cells.some((c) => c.text.includes('–')) && cells.some((c) => c.text.includes(':'))).toBe(true);
  // tiredness on the opponent's letters: IND on the 2nd night of a back-to-back, WAS on the 1st; the key under the lanes
  const opp = (date: string) => page.locator(`[data-testid="lane-cell"][data-date="${date}"] [data-testid="lane-opp"] > .ck-fm`).first();
  await expect(opp('2026-12-17')).toHaveClass(/ck-fm-n2/);
  await expect(opp('2026-12-26')).toHaveClass(/ck-fm-n1/);
  await expect(page.getByTestId('fatigue-legend')).toContainText('2nd night of a back-to-back');
  // one hover for the whole cell, also over the opponent's letters
  const tip = page.getByTestId('tooltip');
  for (const at of [page.locator('[data-testid="lane-cell"][data-focus]').first(), page.locator('[data-testid="lane-cell"][data-focus] [data-testid="lane-opp"]').first()]) {
    await page.mouse.move(2, 2);
    await at.hover();
    await expect(tip).toContainText('POR @ BOS · Wed, Dec 23 · 21:30');
    await expect(tip).toContainText(/POR: [WL]\d+ · 2 days rest · road game 4 of 6/);
    await expect(tip).toContainText(/BOS: \d+-\d+ going in · [WL]\d+ · 3 days rest · home game 5 of 7/);
  }
  expect(await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBe(0);
});

test('CK-155: the date box shows the whole range, over New Year too @size', async ({ page }) => {
  await open(page, '&on=2026-12-19');
  const title = page.getByTestId('period-title');
  await expect(title).toHaveText('Dec 19, 2026 – Jan 1, 2027');
  const r = await title.evaluate((e) => {
    const ink = document.createRange();
    ink.selectNodeContents(e);
    const [t, b] = [ink.getBoundingClientRect(), e.getBoundingClientRect()];
    return { left: t.left - b.left, right: b.right - t.right };
  });
  expect(r.left).toBeGreaterThanOrEqual(0);
  expect(r.right).toBeGreaterThanOrEqual(0);
});
