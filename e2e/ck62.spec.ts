// CK-62: a press on the "@" of a game opens both teams' schedules (on the List: CK-155); here its Calendar: two lanes (the away team on top) over the
// same 14 days (the game's day, 7 before, 6 after), the game's column highlighted in both lanes, arrows ± 7 days, its own
// address and tab title. The other clicks keep going where they went: teams → the team's schedule, scores → the game
// page. Window: the owner's 1920 × 1080 with the bookmarks bar on, a 1920 × 913 viewport.

import { expect, test, type Locator, type Page } from './fixtures';

const VIEW = { width: 1920, height: 913 };

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'the 1920 window'));
test.use({ launchOptions: { args: ['--host-resolver-rules=MAP hoopsjunkie.io 127.0.0.1:9'] } });

/** The game's id and its two team ids, the away team first, from the row / card / line holding `at`. */
async function gameOf(at: Locator) {
  return at.evaluate((el) => {
    const id = el.getAttribute('data-matchup')!;
    return { id };
  });
}

/** The page opens on its List (CK-155): over to the Calendar. */
const toCalendar = (page: Page) => page.getByRole('tab', { name: 'Calendar' }).click();

async function expectMatchup(page: Page, id: string, focusOnShow = true) {
  await expect(page).toHaveURL(new RegExp(`view=matchup.*game=${id}|game=${id}.*view=matchup`));
  await expect(page.getByTestId('matchup-lanes')).toBeVisible();
  await expect(page.locator('.ck-lanes[data-scale]')).toBeVisible();
  const lanes = await page.getByTestId('lane').evaluateAll((ls) => ls.map((l) => Number(l.getAttribute('data-team-id'))));
  // the game in both lanes, in its highlighted column, from each team's side
  const focus = page.locator('[data-testid="lane-cell"][data-focus]');
  await expect(focus).toHaveCount(focusOnShow ? 2 : 0);
  if (focusOnShow) await expect(focus.locator(`[data-game-id="${id}"]`)).toHaveCount(2);
  return lanes;
}

/** The away and home team ids of a game, from the schedule the page loaded. */
const teamsOf = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    const raw = await (await fetch('/calendar/data/schedule.json')).json();
    for (const d of raw.leagueSchedule.gameDates) for (const g of d.games) if (g.gameId === id) return [g.awayTeam.teamId, g.homeTeam.teamId];
    return [];
  }, id);

test('CK-62: the "@" in the league list opens both schedules: lanes, the 14 days, the highlighted column, title, reload, back', async ({ page }) => {
  await page.setViewportSize(VIEW);
  await page.goto('/calendar/?view=league&layout=list&date=2026-11-20');
  const at = page.locator('.ck-league-list [data-testid="matchup-at"]').first();
  await expect(at).toHaveAttribute('title', 'Both schedules');
  const { id } = await gameOf(at);
  await at.click();
  await toCalendar(page);
  const lanes = await expectMatchup(page, id);
  const [away, home] = await teamsOf(page, id);
  expect(lanes).toEqual([away, home]);
  // 14 days: the game's day is the 8th
  const days = await page.getByTestId('lane-day').evaluateAll((ds) => ds.map((d) => d.getAttribute('data-date')));
  expect(days).toHaveLength(14);
  expect(days[7]).toBe('2026-11-20');
  expect(days[0]).toBe('2026-11-13');
  await expect(page.locator('[data-testid="lane-day"].ck-lane-focus')).toHaveAttribute('data-date', '2026-11-20');
  // each lane: a cell per day, empty on the days that team doesn't play
  for (const t of lanes) await expect(page.locator(`[data-testid="lane-cell"][data-team-id="${t}"]`)).toHaveCount(14);
  const tri = await page.getByTestId('matchup-title').textContent();
  await expect(page).toHaveTitle(`${tri!.split(' · ')[0]} — schedules`);
  expect(tri).toMatch(/^[A-Z]{3} @ [A-Z]{3}/);
  // the arrows move 7 days, both ways
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(page.getByTestId('lane-day').first()).toHaveAttribute('data-date', '2026-11-20');
  await page.getByRole('button', { name: 'Previous week' }).click();
  await page.getByRole('button', { name: 'Previous week' }).click();
  await expect(page.getByTestId('lane-day').first()).toHaveAttribute('data-date', '2026-11-06');
  // a reload keeps the page (the same game, the same days)
  await page.reload();
  await expect(page.getByTestId('lane-day').first()).toHaveAttribute('data-date', '2026-11-06');
  // the game's day is off screen now (Nov 6 – 19)
  expect(await expectMatchup(page, id, false)).toEqual(lanes);
  // a shared link (a fresh tab on the address) opens the same two teams around the game
  const fresh = await page.context().newPage();
  await fresh.setViewportSize(VIEW);
  await fresh.goto(page.url());
  expect(await expectMatchup(fresh, id)).toEqual(lanes);
  await expect(fresh.getByTestId('lane-day').nth(7)).toHaveAttribute('data-date', '2026-11-20');
  await fresh.close();
  // back: the List it opened on, then the league list (the arrows are steps of the same page, like the date arrows elsewhere)
  await page.goBack();
  await expect(page.getByTestId('matchup-lists')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/view=league/);
  await expect(page.locator('.ck-league-list')).toBeVisible();
  await page.goForward();
  await expect(page.getByTestId('matchup-lists')).toBeVisible();
  await page.goForward();
  await expectMatchup(page, id, false);
  await expect(page.getByTestId('lane-day').first()).toHaveAttribute('data-date', '2026-11-06');
});

test('CK-62: the "@" in the league calendar, a team calendar, the Slate and the Cup schedule opens the right two teams', async ({ page }) => {
  await page.setViewportSize(VIEW);
  const from = async (url: string, sel: string) => {
    await page.goto(url);
    const at = page.locator(sel).first();
    await expect(at).toBeVisible();
    const { id } = await gameOf(at);
    await at.click();
    await toCalendar(page);
    const lanes = await expectMatchup(page, id);
    expect(lanes).toEqual(await teamsOf(page, id));
  };
  await from('/calendar/?view=league&layout=calendar&date=2026-11-20', '.ck-week-view [data-testid="matchup-at"]');
  await from('/calendar/?view=team&layout=calendar&team=BOS&date=2026-11-20', '.ck-team-grid [data-testid="matchup-at"]');
  await from('/calendar/?view=team&layout=calendar&team=BOS&span=2w&date=2026-11-20', '.ck-team-grid [data-testid="matchup-at"]');
  await from('/calendar/?view=team&layout=list&team=BOS&date=2026-11-20', '.ck-team-list [data-testid="matchup-at"]');
  await from('/calendar/?view=league&layout=slate&date=2026-11-20', '[data-testid="slate"] [data-testid="matchup-at"]');
  await from('/calendar/?view=cup&cup=schedule&cl=league&by=date', '[data-testid="matchup-at"]');
});

test('CK-62: team clicks and score clicks go where they went before; the lanes\' team heads open the team', async ({ page, context }) => {
  await page.setViewportSize(VIEW);
  await context.route('https://hoopsjunkie.io/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
  await page.goto('/calendar/?view=league&layout=list&date=2026-11-20');
  const row = page.locator('.ck-league-list .ck-card.ck-card-final').first();
  // the score: the game page in a new tab, this page stays
  const popup = context.waitForEvent('page');
  await row.locator('[data-testid="score-link"]').first().click();
  expect((await popup).url()).toContain('hoopsjunkie.io');
  await expect(page).toHaveURL(/view=league/);
  // a team: its schedule here
  await row.locator('.ck-team').first().click();
  await expect(page).toHaveURL(/view=team/);
  // from the matchup: a lane's team name opens its schedule
  await page.goto('/calendar/?view=league&layout=list&date=2026-11-20');
  const at = page.locator('.ck-league-list [data-testid="matchup-at"]').first();
  const { id } = await gameOf(at);
  await at.click();
  await toCalendar(page);
  const [away] = await expectMatchup(page, id);
  await page.locator(`[data-testid="lane"][data-team-id="${away}"] [data-testid="lane-name"]`).click();
  await expect(page).toHaveURL(/view=team/);
  await expect(page.locator('.ck-team-grid, .ck-team-list').first()).toBeVisible();
});

test('CK-62: no scroll bar, and the text is at least as large as the team\'s 2-weeks calendar', async ({ page }) => {
  await page.setViewportSize(VIEW);
  const size = (sel: string) =>
    page.locator(sel).first().evaluate((el) => {
      // the tricode's drawn size: its font size times every zoom above it
      let z = 1;
      for (let x: Element | null = el; x; x = x.parentElement) z *= Number(getComputedStyle(x).zoom) || 1;
      return parseFloat(getComputedStyle(el).fontSize) * z;
    });
  await page.goto('/calendar/?view=team&layout=calendar&team=BOS&span=2w&date=2026-11-20');
  await expect(page.locator('.ck-team-grid[data-scale]')).toBeVisible();
  const twoWeeks = await size('.ck-team-grid .ck-card .ck-opp');
  // a busy window (both teams' fullest chip sets) and an ordinary one
  for (const date of ['2027-03-16', '2026-11-20', '2027-01-15']) {
    await page.goto(`/calendar/?view=league&layout=list&date=${date}`);
    await page.locator('[data-testid="matchup-at"]').first().click();
    await toCalendar(page);
    await expect(page.locator('.ck-lanes[data-scale]')).toBeVisible();
    const lanes = await size('.ck-lane-card .ck-opp');
    expect(lanes, `lane text on ${date}`).toBeGreaterThanOrEqual(twoWeeks - 0.01);
    const r = await page.evaluate(() => {
      const d = document.documentElement;
      // nothing of a game outside its cell
      const out = [...document.querySelectorAll('.ck-lane-card')].filter((c) => {
        const cell = c.parentElement!.getBoundingClientRect();
        const b = c.getBoundingClientRect();
        return b.bottom > cell.bottom + 0.5 || c.scrollWidth > c.clientWidth + 0.5;
      }).length;
      return { tall: d.scrollHeight - d.clientHeight, wide: d.scrollWidth - d.clientWidth, out };
    });
    expect(r.tall).toBeLessThanOrEqual(0);
    expect(r.wide).toBeLessThanOrEqual(0);
    expect(r.out).toBe(0);
  }
});
