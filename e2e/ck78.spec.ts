// CK-78: in a stretch pop-up (3in4, road trip ...), a played game's square is green for the team's win and red for its
// loss, from a `data-result` attribute (the gauntlet hides the colours with it while scores are hidden); a game still to
// come keeps today's colour. The served schedule is set so that every game before Nov 11 is final, BOS winning
// and losing in turn, and every game from Nov 11 on is still to come. Logic: tests/daystrip.test.tsx.
import { expect, test } from './fixtures';
import { APP } from './app';

const NOW = new Date('2026-11-11T15:00:00Z');
const CUT = '2026-11-11';
const BOS = 1610612738;
test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

type Side = { teamId: number; score: number };
type RawGame = { gameDateEst: string; gameStatus: number; gameStatusText: string; homeTeam: Side; awayTeam: Side };

test('a stretch with played and coming games: green win, red loss, today’s colour for the rest', async ({ page }) => {
  await page.route('**/data/schedule.json', async (route) => {
    const raw = await (await route.fetch()).json();
    let n = 0;
    for (const d of raw.leagueSchedule.gameDates as { games: RawGame[] }[])
      for (const g of d.games) {
        const played = g.gameDateEst.slice(0, 10) < CUT;
        g.gameStatus = played ? 3 : 1;
        g.gameStatusText = played ? 'Final' : '7:00 pm ET';
        if (!played) [g.homeTeam.score, g.awayTeam.score] = [0, 0];
        else if (g.homeTeam.teamId === BOS || g.awayTeam.teamId === BOS) {
          const bosWins = n++ % 2 === 0;
          const bosHome = g.homeTeam.teamId === BOS;
          [g.homeTeam.score, g.awayTeam.score] = bosWins === bosHome ? [110, 100] : [100, 110];
        } else [g.homeTeam.score, g.awayTeam.score] = [105, 99];
      }
    await route.fulfill({ json: raw });
  });
  await page.clock.setFixedTime(NOW);
  await page.goto(`${APP}?view=team&layout=list&team=BOS`);
  await expect(page.locator('[data-game-id]').first()).toBeVisible();

  const tip = page.getByTestId('tooltip');
  const strips = page.locator('[data-tip-days][data-tip-games]');
  let found = false;
  for (let i = 0; i < (await strips.count()) && !found; i++) {
    const el = strips.nth(i);
    const days = (await el.getAttribute('data-tip-days'))!.split(' ').map((d) => d.slice(0, 10));
    if (!(days[0]! < CUT && days.filter((d) => d < CUT).length >= 2 && days[days.length - 1]! >= CUT)) continue;
    await el.scrollIntoViewIfNeeded();
    await el.hover();
    await expect(tip.getByTestId('tip-days')).toBeVisible();
    const squares = tip.locator('[data-testid="tip-day"]');
    const rows = await squares.evaluateAll((els) =>
      els.map((e) => {
        const sq = e.querySelector<HTMLElement>('.ck-tip-sq')!;
        return { date: e.getAttribute('data-date')!, kind: e.getAttribute('data-kind')!, result: sq.getAttribute('data-result'), bg: getComputedStyle(sq).backgroundColor, border: getComputedStyle(sq).borderTopColor };
      }),
    );
    const games = rows.filter((r) => r.kind !== 'rest');
    const played = games.filter((r) => r.date < CUT);
    const coming = games.filter((r) => r.date >= CUT);
    if (!played.some((r) => r.result === 'win') || !played.some((r) => r.result === 'loss') || !coming.length) {
      await page.mouse.move(5, page.viewportSize()!.height - 5);
      await expect(tip).toHaveCount(0);
      continue;
    }
    found = true;
    expect(played.every((r) => r.result === 'win' || r.result === 'loss')).toBe(true);
    expect(coming.every((r) => r.result === null)).toBe(true);
    const win = played.find((r) => r.result === 'win')!;
    const loss = played.find((r) => r.result === 'loss')!;
    expect(win.border).toBe('rgb(76, 195, 138)'); // green
    expect(loss.border).toBe('rgb(229, 115, 109)'); // red
    expect(new Set([win.bg, loss.bg, coming[0]!.bg]).size).toBe(3);
    expect(coming[0]!.border).toBe('rgb(124, 77, 204)'); // today's purple
    for (const r of rows.filter((x) => x.kind === 'rest')) expect(r.result).toBeNull();
  }
  expect(found, 'a BOS stretch across Nov 11 with a win, a loss and a game to come').toBe(true);
});
