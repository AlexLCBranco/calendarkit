// CK-169, public only: a team's calendar cell has the two teams stacked, away over home, the "@" alone in the first
// column; badges and names start at one x, scores end at one; chips that do not fit wait behind a "+1".
// On the public site the tricode badge is logo and name in one (CK-121), so "logo" and "tricode" are the same box here.
import { expect, test, type Page } from '@playwright/test';
import { rawGames } from '../snapshot';

// Memphis' November has the season's fullest cell (Nov 13: "W1 B2B 1/2 · AH 7in11 · 2nd" after a score), measured over
// every team and month
const open = async (page: Page, query = '', now = '2026-11-15T15:00:00Z') => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date(now));
  await page.goto(`/calendar/?view=team&layout=calendar&team=MEM${query}`);
  await expect(page.locator('.ck-day-cell').getByTestId('two-teams').first()).toBeVisible();
  await expect(page.locator('.ck-team-probe')).toHaveCount(0);
};

/** Every game cell on show: where its parts are (px). */
const cells = (page: Page) =>
  page.locator('.ck-day-cell:has([data-testid="two-teams"])').evaluateAll((els) =>
    els.map((c) => {
      const box = (e: Element) => {
        const r = e.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, mid: (r.top + r.bottom) / 2 };
      };
      const all = (sel: string) => [...c.querySelectorAll(sel)].map(box);
      const textLeft = (e: Element) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        return r.getBoundingClientRect().left;
      };
      const ats = [...c.querySelectorAll('.ck-two-at')];
      return {
        date: (c as HTMLElement).dataset.date!,
        cell: box(c),
        card: box(c.querySelector('.ck-card')!),
        names: all('.ck-two-teams .ck-team'),
        texts: [...c.querySelectorAll('.ck-two-teams .ck-team')].map(textLeft),
        scores: all('.ck-two-score'),
        at: ats.map((e) => e.textContent!.trim()),
        atBox: box(ats[1]!.firstElementChild!),
        sides: all('.ck-two-chips'),
        chips: all('.ck-two-chip:not([data-out])'),
        // the middles of everything on the card, top to bottom: a step of more than 6 px starts a line
        lines: [...c.querySelectorAll('.ck-mc-top > *, .ck-two-teams .ck-team, .ck-two-score, .ck-two-chip:not([data-out])')].map((e) => box(e).mid).sort((a, b) => a - b).filter((y, i, ys) => !i || y - ys[i - 1]! > 6).length,
      };
    }),
  );

for (const [what, query] of [['month', ''], ['1 week', '&span=1w'], ['2 weeks', '&span=2w']] as const) {
  test(`${what}: the badges, names and scores line up, the "@" is alone in the first column, nothing crosses the edge`, async ({ page }) => {
    await open(page, query);
    const all = await cells(page);
    expect(all.length).toBeGreaterThan(1);
    for (const c of all) {
      expect(c.names, c.date).toHaveLength(2);
      expect(Math.abs(c.names[0]!.left - c.names[1]!.left), `${c.date} badges`).toBeLessThan(0.5);
      expect(Math.abs(c.texts[0]! - c.texts[1]!), `${c.date} names`).toBeLessThan(0.5);
      expect(c.names[1]!.top, `${c.date} away over home`).toBeGreaterThanOrEqual(c.names[0]!.bottom);
      expect(c.at[0], `${c.date} the away line's first column is empty`).toBe('');
      expect(c.at[1]).toMatch(/^[@N]$/);
      expect(c.atBox.right).toBeLessThanOrEqual(c.names[1]!.left);
      if (c.scores.length) expect(Math.abs(c.scores[0]!.right - c.scores[1]!.right), `${c.date} scores`).toBeLessThan(0.5);
      expect(Math.abs(c.sides[0]!.left - c.sides[1]!.left), `${c.date} chips start`).toBeLessThan(0.5);
      for (const chip of c.chips) expect(chip.right, `${c.date} a chip at the edge`).toBeLessThanOrEqual(c.cell.right - 1);
      expect(c.card.bottom, `${c.date} inside the cell`).toBeLessThanOrEqual(c.cell.bottom + 0.5);
      if (!query) expect(c.lines, `${c.date} lines`).toBeLessThanOrEqual(3);
    }
    expect(all.some((c) => c.scores.length)).toBe(true);
  });
}

test('a played game has no status word (CK-189); the names keep the size they had; the own team stays underlined', async ({ page }) => {
  await open(page);
  const cell = page.locator('.ck-day-cell[data-date="2026-11-13"]');
  await expect(cell.getByTestId('tipoff')).toHaveCount(0);
  expect(await cell.innerText()).not.toMatch(/final/i);
  await expect(cell.locator('.ck-mc-top')).toHaveCount(1);
  await expect(cell.locator('.ck-mc-line')).toHaveCount(0);
  // v1.213.0's one-line matchup: 1.15 of the card's 12 px
  for (const size of await page.locator('.ck-two-teams .ck-team').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)))) expect(size).toBeCloseTo(13.8, 1);
  expect(Number(await page.locator('.ck-team-grid').getAttribute('data-scale'))).toBeGreaterThanOrEqual(1) /* v1.213.0: 1.02 */;
  expect(await cell.locator('.ck-team.ck-self').evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe('underline');
  await expect(cell.locator('.ck-team.ck-self')).toHaveText('MEM');
});

test('the fullest cell of the season: the last chip waits behind "+1", a hover shows it', async ({ page }) => {
  await open(page);
  const own = page.locator('.ck-day-cell[data-date="2026-11-13"]').getByTestId('team-line');
  await expect(own.locator('.ck-b2b-label')).toBeVisible();
  await expect(own.getByTestId('tif')).toBeHidden();
  const more = own.getByTestId('more-chips');
  await expect(more).toHaveText('+1');
  await more.hover();
  await expect(page.getByTestId('tooltip')).toContainText(/^7in11 · 2nd: 7 games in 11 days/);
  // a line whose chips all fit has no "+1"
  const free = page.locator('.ck-day-cell[data-date="2026-11-16"]').getByTestId('team-line');
  await expect(free.getByTestId('tif')).toBeVisible();
  await expect(free.getByTestId('more-chips')).toBeHidden();
});

// CK-189: no "Final" beside a score on the public site either; the stretch cards keep the line, so their chips stay level
test('no status word on the Slate, in the 2 weeks of a team, or on the Cup Final’s own cell', async ({ page }) => {
  await open(page, '&span=2w', '2026-11-14T15:00:00Z'); // Nov 13 is played
  const played = page.locator('.ck-scard.ck-card-final');
  await expect(played.first()).toBeVisible();
  for (const s of await played.getByTestId('tipoff').allTextContents()) expect(s.trim()).toMatch(/^(\d?OT)?$/);
  await page.goto('/calendar/?view=league&layout=slate&on=2026-11-02');
  await expect(page.getByTestId('slate-status')).toHaveCount(15);
  for (const s of await page.getByTestId('slate-status').allTextContents()) expect(s).toMatch(/^\d\d:\d\d( \d?OT)?$/); // when it started (CK-192)
  const final = rawGames.find((g) => g.gameId.startsWith('006') && g.gameStatus === 3);
  if (final) {
    await page.clock.setFixedTime(new Date('2026-12-26T15:00:00Z'));
    await page.goto(`/calendar/?view=team&layout=calendar&team=${final.homeTeam.teamTricode}`);
    const cell = page.locator(`.ck-card[data-game-id="${final.gameId}"]`);
    await expect(cell).toBeVisible();
    expect((await cell.innerText()).match(/final/gi)).toHaveLength(1);
  }
});
