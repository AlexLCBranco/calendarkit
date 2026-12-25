// CK-84: in a zoomed stretch (CK-79, and from the List: CK-83) a day's big-day label ("Christmas") never covers another
// line of its box, the "Same arena since…" / "N mi since…" line included. It used to keep the month cell's rule (pinned
// to the cell's bottom-right corner), over the box's last line. Now it stays in that corner only where the corner is
// clear, else it goes in the day line; either way the text is never smaller than without the label. Since CK-150 it is
// the last line of a card's rail, and a line of a rest strip.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { calendarDataFromRaw } from '../src/data/load';
import { bigDays } from '../src/data/holidays';
import { milesSincePrev } from '../src/data/zoom';
import { TEAM_BY_ID } from '../src/data/teams';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

const data = calendarDataFromRaw(JSON.parse(readFileSync('public/data/schedule.json', 'utf8')));
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const tri = (id: number) => TEAM_BY_ID.get(id)!.tricode;

/** A team playing on `date` with a game before it (so its box has the miles line); a same-arena one first. */
function teamOn(date: string): string | undefined {
  let any: string | undefined;
  for (const g of data.games.filter((x) => x.dateEt === date)) {
    for (const id of [g.homeTeam.teamId, g.awayTeam.teamId]) {
      if (!TEAM_BY_ID.has(id)) continue;
      const m = milesSincePrev(data, id, g);
      if (m && m.miles === 0) return tri(id);
      if (m) any ??= tri(id);
    }
  }
  return any;
}

/** Every big-day label in the zoom against every other element of its cell's content: the overlapping pairs. */
const overlaps = (page: Page) =>
  page.evaluate(() => {
    const bad: string[] = [];
    for (const cell of document.querySelectorAll<HTMLElement>('.ck-stretch .ck-day-cell')) {
      const label = cell.querySelector<HTMLElement>('[data-testid="big-day"]');
      if (!label) continue;
      const a = label.getBoundingClientRect();
      if (label.scrollWidth > label.clientWidth + 0.5) bad.push(`${cell.dataset.date} "${label.textContent}" cut short`);
      for (const el of cell.querySelectorAll<HTMLElement>('.ck-zoom-in *')) {
        if (el === label || el.contains(label) || label.contains(el)) continue;
        const b = el.getBoundingClientRect();
        if (b.width < 1 || b.height < 1) continue;
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 0.5 && h > 0.5) bad.push(`${cell.dataset.date} "${label.textContent}" over "${(el.textContent ?? '').trim().slice(0, 40)}"`);
      }
    }
    return bad;
  });

/** Opens the zoom on from..to; `noLabels`: with the big-day labels taken out (the size the text has without them). */
async function zoom(page: Page, team: string, from: string, to: string, layout: 'calendar' | 'list', noLabels = false) {
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=${layout}&team=${team}&zoom=${from}..${to}${noLabels ? '&ck84=1' : ''}`);
  await expect(page.getByTestId('zoom-view')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(100);
  return Number(await page.locator('.ck-stretch').getAttribute('data-scale'));
}

test.beforeEach(async ({ page }) => {
  // `ck84=1` in the address: no big-day labels at all (hidden by a style in place before the app renders)
  await page.addInitScript(() => {
    if (!location.search.includes('ck84=1')) return;
    const style = () => {
      const s = document.createElement('style');
      s.textContent = '[data-testid="big-day"] { display: none !important; }';
      document.head.append(s);
    };
    if (document.head) style();
    else document.addEventListener('DOMContentLoaded', style);
  });
});

const XMAS = '2026-12-25';
const xmasTeam = teamOn(XMAS);

for (const n of [2, 14])
  for (const layout of ['calendar', 'list'] as const)
    test(`Christmas, ${n} days (${layout}): the label clears the "since…" line and costs no text size @size`, async ({ page }) => {
      test.skip(!xmasTeam, 'no game on 25 Dec in the data');
      const without = await zoom(page, xmasTeam!, addDays(XMAS, 1 - n), XMAS, layout, true);
      await expect(page.locator(`[data-testid="stretch-card"][data-date="${XMAS}"] [data-testid="big-day"]`)).toBeHidden();
      const scale = await zoom(page, xmasTeam!, addDays(XMAS, 1 - n), XMAS, layout);
      const cell = page.locator(`[data-testid="stretch-card"][data-date="${XMAS}"]`);
      await expect(cell.getByTestId('big-day')).toHaveText('Christmas');
      await expect(cell.getByTestId('zoom-miles')).toContainText('since');
      expect(await overlaps(page)).toEqual([]);
      expect(scale).toBe(without);
    });

for (const layout of ['calendar', 'list'] as const)
  test(`every big-day label of the season (${layout}): clear of its box's lines, no smaller text @size`, async ({ page }) => {
    test.setTimeout(300_000);
    const days = [...bigDays(data).keys()].filter((d) => teamOn(d)).sort();
    expect(days.length).toBeGreaterThan(5);
    const bad: string[] = [];
    for (const d of days) {
      const without = await zoom(page, teamOn(d)!, addDays(d, -1), d, layout, true);
      const scale = await zoom(page, teamOn(d)!, addDays(d, -1), d, layout);
      await expect(page.locator(`[data-testid="stretch-card"][data-date="${d}"] [data-testid="big-day"]`)).toBeVisible();
      bad.push(...(await overlaps(page)));
      if (scale !== without) bad.push(`${d}: text at ${scale}, ${without} without the label`);
    }
    expect(bad).toEqual([]);
  });
