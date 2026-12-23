// The Team List shows one calendar month. e2e checks that cover every row of a season walk its months through
// the UI: the date picker's ‹ › and the month's first enabled day (desktop/tablet), or the month title's ‹ › (phones).

import { expect, type Page } from '@playwright/test';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "2026-11" → "November 2026" */
export const monthTitle = (month: string) => `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
/** "November 2026" → "2026-11" */
export const monthOfTitle = (title: string) => {
  const [m, y] = title.trim().split(' ');
  return `${y}-${String(MONTHS.indexOf(m!) + 1).padStart(2, '0')}`;
};

/** The months of a team's games in the served snapshot (regular season, Cup, play-in, playoffs), in order. */
export const teamMonths = (page: Page, tri: string) =>
  page.evaluate(async (tri) => {
    type G = { gameId: string; gameDateEst: string; homeTeam: { teamTricode: string }; awayTeam: { teamTricode: string } };
    const raw = await (await fetch('/calendar/data/schedule.json')).json();
    const dates = (raw.leagueSchedule.gameDates as { games: G[] }[]).flatMap((d) => d.games).filter((g) => /^00[2456]/.test(g.gameId) && (g.homeTeam.teamTricode === tri || g.awayTeam.teamTricode === tri)).map((g) => g.gameDateEst.slice(0, 7));
    const out: string[] = [];
    const last = dates.sort().at(-1)!;
    for (let m = dates[0]!; m <= last; ) {
      out.push(m);
      const [y, mm] = m.split('-').map(Number) as [number, number];
      m = mm === 12 ? `${y + 1}-01` : `${y}-${String(mm + 1).padStart(2, '0')}`;
    }
    return out;
  }, tri);

/** The month the Team List shows ("YYYY-MM"). */
export const shownMonth = async (page: Page) => monthOfTitle((await page.getByTestId('team-month').first().textContent())!);

/**
 * Shows `month` in the Team List through the UI. On desktop the same clicks a person makes — the date
 * picker's icon, its ‹ › months, the month's first open day — dispatched in the page in one go (a frame between steps)
 * instead of one Playwright action each: a season walk of 30 teams made ~2 500 round trips this way and took ~50 s per
 * project. The picker itself is tested click by click in datepicker.spec.ts.
 */
export async function showMonth(page: Page, month: string) {
  if ((await shownMonth(page)) === month) return;
  const fast = await page.evaluate(async (month) => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));
    const pick = document.querySelector<HTMLButtonElement>('button[aria-label="Pick a date"]');
    if (!pick) return false;
    pick.click();
    await frame();
    const popup = document.querySelector<HTMLElement>('[role="dialog"][aria-label="Pick a date"]')!;
    const want = new Date(`${month}-15T12:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const at = () => popup.querySelector('[data-testid="period-title"]')!.textContent!;
    for (let i = 0; i < 12 && at() !== want; i++) {
      const later = Date.parse(`1 ${want}`) > Date.parse(`1 ${at()}`);
      popup.querySelector<HTMLButtonElement>(`button[aria-label="${later ? 'Next month' : 'Previous month'}"]`)!.click();
      await frame();
    }
    popup.querySelector<HTMLButtonElement>(`[data-date^="${month}"]:not([disabled])`)!.click();
    return true;
  }, month);
  if (fast) {
    await expect(page.getByTestId('team-month').first()).toHaveText(monthTitle(month));
    return;
  }
  const pick = page.getByRole('button', { name: 'Pick a date' });
  if (await pick.count()) {
    await pick.click();
    const popup = page.getByRole('dialog', { name: 'Pick a date' });
    for (let i = 0; i < 12; i++) {
      const at = monthOfTitle((await popup.getByTestId('period-title').textContent())!);
      if (at === month) break;
      await popup.getByRole('button', { name: at < month ? 'Next month' : 'Previous month' }).click();
    }
    await popup.locator(`[data-date^="${month}"]:not([disabled])`).first().click();
  } else {
    for (let i = 0; i < 12; i++) {
      const at = await shownMonth(page);
      if (at === month) break;
      await page.getByRole('button', { name: at < month ? 'Next month' : 'Previous month' }).click();
      await expect(page.getByTestId('team-month')).not.toHaveText(monthTitle(at));
    }
  }
  await expect(page.getByTestId('team-month').first()).toHaveText(monthTitle(month));
}

/** Runs `fn` with each of the team's months shown in turn, collecting what it returns. */
export async function eachTeamMonth<T>(page: Page, tri: string, fn: (month: string) => Promise<T>): Promise<T[]> {
  const out: T[] = [];
  for (const m of await teamMonths(page, tri)) {
    await showMonth(page, m);
    out.push(await fn(m));
  }
  return out;
}

/**
 * The row of this date is where a jump puts it in the Team List: at the list's top or, when the list ends with its last
 * row before that (CK-148: nothing empty under it), whole on screen with the list at its end.
 */
export const atRow = (page: Page, date: string) =>
  page.getByTestId('team-list').evaluate((el, d) => {
    const box = el.getBoundingClientRect();
    const row = el.querySelector(`.ck-team-rows > [data-row-date="${d}"]`)?.getBoundingClientRect();
    const atEnd = el.scrollHeight - el.clientHeight - el.scrollTop < 1.5;
    return !!row && (Math.abs(row.top - box.top) < 1.5 || (atEnd && row.top >= box.top - 1 && row.bottom <= box.bottom + 1));
  }, date);
