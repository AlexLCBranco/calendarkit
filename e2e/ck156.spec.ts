// CK-156: Standings opens on "Games": Main without Conf / Home / Road, then each team's last five games and next three
// as squares, worked out here from the raw schedule; one click the row team's schedule, a double click the game's page.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { asOf, rawGames } from './snapshot';

const DAY = '2026-12-20';
const teams = [...new Set(rawGames.filter((g) => g.gameId.startsWith('002')).map((g) => g.homeTeam.teamTricode))].filter((t): t is string => !!t);
const mine = (tri: string) => rawGames.filter((g) => g.gameId.startsWith('002') && [g.homeTeam.teamTricode, g.awayTeam.teamTricode].includes(tri)).sort((a, b) => a.gameDateTimeUTC.localeCompare(b.gameDateTimeUTC));
const day = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...o, timeZone: 'UTC' }).format(Date.parse(`${d.slice(0, 10)}T12:00:00Z`));

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'Standings is desktop only');
  await asOf(page, DAY);
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
});
const open = async (page: Page, w = 1900, h = 870) => {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${APP}?view=standings`);
  await expect(page.locator('[data-testid="standings-table"] tr[data-team]')).toHaveCount(30);
};

test('Standings opens on Games: its columns, and every team’s 5 + 3 squares from the schedule', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('tablist', { name: 'Standings columns' }).getByRole('tab').first()).toHaveText('Games');
  await expect(page.getByRole('tab', { name: 'Games', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('standings-table').first().locator('.ck-st-cols th')).toHaveText(['Seed ▲', '±', 'Team', 'W', 'L', 'Pct', 'GB', 'L10', 'Strk', 'Diff', 'Last 5 · next 3']);
  const shown = await page.locator('[data-testid="standings-table"] tr[data-team]').evaluateAll((rows) =>
    Object.fromEntries(rows.map((r) => [r.getAttribute('data-team')!, [...r.querySelectorAll('[data-testid="st-square"]')].map((s) => `${s.className.match(/ck-sq-(w|l|next)/)![1]} ${s.querySelector('.ck-sq-opp')!.textContent} ${s.querySelector('.ck-sq-res')!.textContent}`)])),
  );
  const want = Object.fromEntries(
    teams.map((tri) => {
      const gs = mine(tri);
      const line = (g: (typeof gs)[number], played: boolean) => {
        const home = g.homeTeam.teamTricode === tri;
        const [me, opp] = home ? [g.homeTeam, g.awayTeam] : [g.awayTeam, g.homeTeam];
        const at = (g as { isNeutral?: boolean }).isNeutral ? 'N\u00a0' : home ? 'vs\u00a0' : '@\u00a0';
        return `${played ? (me.score! > opp.score! ? 'w' : 'l') : 'next'} ${at}${opp.teamTricode} ${played ? `${me.score}-${opp.score}` : day(g.gameDateEst, { month: 'short', day: 'numeric' })}`;
      };
      const before = gs.filter((g) => g.gameDateEst.slice(0, 10) < DAY && g.gameStatus === 3);
      const after = gs.filter((g) => g.gameDateEst.slice(0, 10) >= DAY);
      return [tri, [...before.slice(-5).map((g) => line(g, true)), ...after.slice(0, 3).map((g) => line(g, false))]];
    }),
  );
  expect(shown).toEqual(want);
  for (const s of Object.values(shown)) expect(s).toHaveLength(8);
});

test('one click: the row team’s schedule; a double click: the game’s page in a new tab, this page stays', async ({ page, context }) => {
  await open(page);
  const square = page.locator('tr[data-team="SAS"] [data-testid="st-square"]').first();
  await context.route('https://hoopsjunkie.io/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
  const [tab] = await Promise.all([context.waitForEvent('page'), square.dblclick()]);
  expect(tab.url()).toBe(await square.getAttribute('href'));
  expect(tab.url()).toMatch(/^https:\/\/hoopsjunkie\.io\/games\/2026-12-\d\d\/[a-z]{3}-vs-[a-z]{3}$/);
  await tab.close();
  await page.waitForTimeout(400); // longer than a click waits for its second half
  await expect(page).toHaveURL(/view=standings$/);
  await square.click();
  await expect(page).toHaveURL(/view=team.*team=SAS/); // on the game: ck198.spec.ts
  await expect(page.getByTestId('team-picker')).toContainText('San Antonio Spurs');
});

test('the hover: the game on one line, what the clicks do on the other', async ({ page }) => {
  await open(page);
  const tip = page.getByTestId('tooltip');
  const gs = mine('SAS');
  const last = gs.filter((g) => g.gameDateEst.slice(0, 10) < DAY && g.gameStatus === 3).at(-1)!;
  const next = gs.find((g) => g.gameDateEst.slice(0, 10) >= DAY)!;
  const long = (d: string) => day(d, { weekday: 'short', month: 'short', day: 'numeric' });
  const home = last.homeTeam.teamTricode === 'SAS';
  const [me, opp] = home ? [last.homeTeam, last.awayTeam] : [last.awayTeam, last.homeTeam];
  const squares = page.locator('tr[data-team="SAS"] [data-testid="st-square"]');
  await squares.nth(4).hover();
  await expect(tip).toHaveText(`${long(last.gameDateEst)} · SAS ${me.score}, ${opp.teamTricode} ${opp.score} · ${home ? 'home' : 'away'}\nClick: this game in the Spurs’ calendar · double click: game page`, { useInnerText: true });
  await squares.nth(5).hover();
  const text = await tip.innerText();
  expect(text.split('\n')).toHaveLength(2);
  expect(text.startsWith(long(next.gameDateEst))).toBe(true);
  expect(text).toMatch(new RegExp(`\\d\\d:\\d\\d\\)? · ${next.awayTeam.teamTricode} [@N] ${next.homeTeam.teamTricode}\n`));
  // the key: one entry for the squares, on this set only
  await expect(page.getByTestId('legend-squares')).toContainText(/won.*lost.*to come/);
  await page.getByRole('tab', { name: 'Main', exact: true }).click();
  await expect(page.getByTestId('legend-squares')).toHaveCount(0);
  await expect(page).toHaveURL(/set=main/);
});

for (const [w, h] of [[1900, 870], [1860, 870], [1536, 730]] as const)
  test(`${w} × ${h}: both tables side by side, no sideways scroll, every square’s words inside it @size`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-xl', 'its own window size: once');
    await open(page, w, h);
    await page.evaluate(() => document.fonts.ready);
    // spring: the longest name in the league with a clinch letter beside it
    await page.evaluate(() => {
      const m = document.createElement('span');
      m.className = 'ck-st-clinch';
      m.textContent = 'nw';
      const cell = document.querySelector('tr[data-team="OKC"] .ck-st-teamcell')!;
      if (!cell.querySelector('.ck-st-clinch')) cell.append(m);
    });
    // the scores' squares: 1.5 px to spare, or letters drawn a little wider (Linux: whole pixels) don't fit
    const spare = w >= 1860 ? 1.5 : 0;
    const r = await page.evaluate((spare) => {
      const [a, b] = [...document.querySelectorAll('[data-testid="standings-table"]')].map((t) => t.getBoundingClientRect());
      const st = document.querySelector('[data-testid="standings"]')!;
      const out = [...document.querySelectorAll('.ck-sq')].filter((s) => [...s.children].some((c) => c.getBoundingClientRect().width > s.getBoundingClientRect().width - spare)).length;
      return { beside: a!.right <= b!.left && a!.top === b!.top, inside: b!.right <= innerWidth && b!.bottom <= innerHeight, scroll: st.scrollWidth - st.clientWidth, out };
    }, spare);
    expect(r).toEqual({ beside: true, inside: true, scroll: 0, out: 0 });
    // the score where there is room, the margin where there is not
    const s = page.locator('[data-testid="st-square"]').first();
    await expect(s.locator('.ck-sq-res')).toBeVisible({ visible: w >= 1860 });
    await expect(s.locator('.ck-sq-by')).toBeVisible({ visible: w < 1860 });
  });
