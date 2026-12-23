// CK-94: the two teams' schedules side by side (List), WAS @ BOS on 16 Dec 2026 (14 days from 9 to 22 Dec, played games
// and games to come on both sides). On each side the "@" is at one x on every game row, with or without a score; every
// game reads away @ home (never "vs"), the side's own team heaviest and underlined; a road trip / homestand label sits
// inside its row; "Rest" is centred in its row like a game row's line.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

const TODAY = '2026-12-16';
type RawGame = { gameDateEst: string; gameStatus: number; gameStatusText: string; homeTeam: { score: number }; awayTeam: { score: number } };

async function open(page: Page) {
  // the served schedule as it stood on TODAY: the daily update keeps adding results, and once a team's last game of the
  // 14 days is final no row to come is left on its side
  await page.route('**/data/schedule.json', async (route) => {
    const raw = await (await route.fetch()).json();
    for (const d of raw.leagueSchedule.gameDates as { games: RawGame[] }[])
      for (const g of d.games) {
        if (g.gameDateEst.slice(0, 10) < TODAY) continue;
        g.gameStatus = 1;
        g.gameStatusText = '7:00 pm ET';
        g.homeTeam.score = g.awayTeam.score = 0;
      }
    await route.fulfill({ json: raw });
  });
  await page.clock.setFixedTime(new Date(`${TODAY}T15:00:00Z`));
  await page.goto(`${APP}?view=matchup&game=0022600368&layout=list`);
  await expect(page.getByTestId('matchup-lists')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

test('WAS | BOS: the "@" in one column per side, scores or not; away @ home, no "vs"; own team underlined @size', async ({ page }) => {
  await open(page);
  for (const side of ['away', 'home']) {
    const rows = await page.locator(`.ck-mlist-${side} .ck-mlist-game .ck-card`).evaluateAll((cs) =>
      cs.map((c) => {
        const at = c.querySelector('[data-testid="matchup-at"], .ck-vsat')!.getBoundingClientRect();
        const teams = [...c.querySelectorAll('.ck-teams .ck-team')];
        const self = c.querySelector('.ck-teams .ck-team.ck-self')!;
        return {
          at: at.left,
          scored: !!c.querySelector('.ck-teams .ck-score:not(:empty)'),
          text: (c.querySelector('.ck-teams')!.textContent ?? '').replace(/\s+/g, ' ').trim(),
          selfW: Number(getComputedStyle(self).fontWeight),
          underline: getComputedStyle(self).textDecorationLine,
          // no hole round the "@": the away code's right edge and the home code's left edge as near it as the score allows
          gapL: at.left - teams[0]!.getBoundingClientRect().right,
          gapR: teams[1]!.getBoundingClientRect().left - at.right,
        };
      }),
    );
    expect(rows.length, side).toBeGreaterThan(4);
    // both kinds of row on each side: played (a score) and to come
    expect(rows.some((r) => r.scored), side).toBe(true);
    expect(rows.some((r) => !r.scored), side).toBe(true);
    for (const r of rows) {
      expect(Math.abs(r.at - rows[0]!.at), `${side}: ${r.text}`).toBeLessThanOrEqual(1);
      expect(r.text, side).not.toMatch(/\bvs\b/);
      expect(r.text, side).toMatch(/ (@|N) /);
      expect(r.selfW, r.text).toBeGreaterThanOrEqual(800);
      expect(r.underline, r.text).toBe('underline');
      if (!r.scored) expect(Math.max(r.gapL, r.gapR), `${side}: ${r.text} has a hole round the "@"`).toBeLessThan(12);
    }
  }
  // the own team on whichever half: WAS hosted IND on the 10th, so that row reads "IND 105 @ 106 WAS"
  await expect(page.locator('.ck-mlist-away [data-row-date="2026-12-10"] .ck-teams')).toHaveText(/^\s*IND\s+105\s+@\s+106\s+WAS\s*$/);
  expect(await page.getByTestId('matchup-lists').innerText()).not.toMatch(/\bvs\b/);
});

test('WAS | BOS: road-trip / homestand labels inside their rows, over nothing; "Rest" centred; no page scroll @size', async ({ page }) => {
  await open(page);
  const labels = await page.locator('.ck-mlists .ck-card').evaluateAll((cs) =>
    cs.flatMap((c) => {
      const l = c.querySelector(':scope > .ck-run-label');
      if (!l) return [];
      const a = l.getBoundingClientRect();
      const r = c.getBoundingClientRect();
      const over = [...c.querySelectorAll('*')].filter((e) => {
        if (l.contains(e) || e.contains(l)) return false;
        const b = e.getBoundingClientRect();
        return b.width >= 1 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
      });
      return [{ date: c.getAttribute('data-row-date'), text: l.textContent, inside: a.top >= r.top && a.left >= r.left && a.bottom <= r.bottom && a.right <= r.right, over: over.map((e) => e.className) }];
    }),
  );
  expect(labels.length).toBeGreaterThan(2);
  for (const l of labels) {
    expect(l.text).toMatch(/^(Road trip|Homestand) · \d+\/\d+$/);
    expect(l.inside, `${l.date} ${l.text}`).toBe(true);
    // the owner's window: the label covers nothing of its row
    if (test.info().project.name === 'desktop-xl') expect(l.over, `${l.date} ${l.text}`).toEqual([]);
  }
  const rest = await page.locator('.ck-mlists .ck-rest-row').evaluateAll((rs) => rs.map((r) => {
    const a = r.getBoundingClientRect();
    const b = r.querySelector('.ck-rest')!.getBoundingClientRect();
    return (a.top + a.bottom) / 2 - (b.top + b.bottom) / 2;
  }));
  expect(rest.length).toBeGreaterThan(4);
  for (const d of rest) expect(Math.abs(d)).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight - document.scrollingElement!.clientHeight)).toBe(0);
  if (test.info().project.name === 'desktop-xl') await page.getByTestId('matchup-lists').screenshot({ path: 'test-output/ck94/was-bos.png' });
});
