// CK-63: the matchup page's List: the away team's list on the left, the home team's on the right, the dates once in the
// middle, one row per day (the same 14 days as the lanes), so a date is on one line across the page. Window: the
// owner's 1920 × 1080 with the bookmarks bar on, a 1920 × 913 viewport.

import { expect, test, type Page } from './fixtures';

const VIEW = { width: 1920, height: 913 };

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'the 1920 window'));

async function openList(page: Page, date: string) {
  await page.setViewportSize(VIEW);
  await page.goto(`/calendar/?view=league&layout=list&date=${date}`);
  const at = page.locator('.ck-league-list [data-testid="matchup-at"]').first();
  const id = (await at.getAttribute('data-matchup'))!;
  await at.click();
  // the List is what the page opens on (CK-155)
  await expect(page.getByTestId('matchup-lists')).toBeVisible();
  return id;
}

/** Each row's date and its top, per column (left side, dates, right side). */
const rowsOf = (page: Page) =>
  page.evaluate(() => {
    const col = (sel: string, attr: string) => [...document.querySelectorAll<HTMLElement>(sel)].map((e) => ({ date: e.getAttribute(attr)!, top: Math.round(e.getBoundingClientRect().top), bottom: Math.round(e.getBoundingClientRect().bottom), rest: e.classList.contains('ck-rest-row'), focus: e.classList.contains('ck-mlist-focus') }));
    return {
      left: col('[data-side="away"] [data-testid="list-row"]', 'data-row-date'),
      dates: col('[data-testid="list-date"]', 'data-date'),
      right: col('[data-side="home"] [data-testid="list-row"]', 'data-row-date'),
    };
  });

test('CK-63: the switch shows the two lists, the address keeps it over a reload, the same date is on one line', async ({ page }) => {
  const id = await openList(page, '2026-11-20');
  await expect(page).toHaveURL(new RegExp(`layout=list`));
  await expect(page).toHaveURL(new RegExp(`game=${id}`));
  const check = async () => {
    const r = await rowsOf(page);
    expect(r.dates).toHaveLength(14);
    expect(r.dates[7]!.date).toBe('2026-11-20');
    for (const side of [r.left, r.right]) {
      expect(side.map((x) => x.date)).toEqual(r.dates.map((x) => x.date));
      // the same line: each row's top and bottom within a pixel of its date's
      side.forEach((x, i) => {
        expect(Math.abs(x.top - r.dates[i]!.top), x.date).toBeLessThanOrEqual(1);
        expect(Math.abs(x.bottom - r.dates[i]!.bottom), x.date).toBeLessThanOrEqual(1);
      });
    }
    // the opening game: one highlighted row across both sides and the date, nothing else highlighted
    expect([r.left, r.dates, r.right].map((c) => c.filter((x) => x.focus).map((x) => x.date))).toEqual([['2026-11-20'], ['2026-11-20'], ['2026-11-20']]);
    await expect(page.locator(`[data-testid="list-row"][data-focus] [data-game-id="${id}"]`)).toHaveCount(2);
    return r;
  };
  await check();
  await page.reload();
  await expect(page.getByTestId('matchup-lists')).toBeVisible();
  await check();
  // over to the Calendar; back / forward: List, then Calendar again
  await page.getByRole('tab', { name: 'Calendar' }).click();
  await expect(page.getByTestId('matchup-lanes')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('matchup-lists')).toBeVisible();
  await page.goForward();
  await expect(page.getByTestId('matchup-lanes')).toBeVisible();
  // the next "@" (in the same tab) opens the view last chosen
  await page.getByRole('button', { name: 'Schedule' }).click();
  await expect(page.locator('.ck-league-list')).toBeVisible();
  await page.locator('.ck-league-list [data-testid="matchup-at"]').first().click();
  await expect(page.getByTestId('matchup-lanes')).toBeVisible();
});

test('CK-63: a rest day is "Rest" on the side of the team that rests only; the rows are cut; the arrows move 7 days', async ({ page }) => {
  await openList(page, '2026-11-20');
  const r = await rowsOf(page);
  const plays = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[data-testid="list-side"]')].map((s) => Number(s.getAttribute('data-team-id')));
    return ids;
  });
  expect(plays).toHaveLength(2);
  // a day one team plays and the other doesn't: "Rest" on the resting side only
  const oneRests = r.dates.findIndex((_, i) => r.left[i]!.rest !== r.right[i]!.rest);
  expect(oneRests).toBeGreaterThanOrEqual(0);
  const restSide = r.left[oneRests]!.rest ? 'away' : 'home';
  const playSide = restSide === 'away' ? 'home' : 'away';
  const day = r.dates[oneRests]!.date;
  await expect(page.locator(`[data-side="${restSide}"] [data-row-date="${day}"]`)).toHaveText('Rest');
  await expect(page.locator(`[data-side="${playSide}"] [data-row-date="${day}"] .ck-card`)).toBeVisible();
  // cut from the rows (still in the row's hover): the game number, the series chip, the TV badge; no date in the rows
  const rows = page.locator('[data-testid="matchup-lists"] .ck-card');
  expect(await rows.count()).toBeGreaterThan(4);
  for (const sel of ['.ck-gnum', '[data-testid="series-chip"], .ck-series', '[data-testid="tv-badge"]', '.ck-date'])
    expect(await page.locator(`[data-testid="matchup-lists"] .ck-card ${sel}`).count(), sel).toBe(0);
  const played = page.locator('[data-testid="matchup-lists"] .ck-card.ck-card-final').first();
  expect(await played.getAttribute('title')).toMatch(/Game \d+/);
  // kept: time, both fatigue columns, matchup, record; the "↗" since CK-155
  for (const sel of ['a[data-testid="game-link"]', '[data-testid="tipoff"]', '[data-testid="fatigue-team"]', '[data-testid="fatigue-opp"]', '.ck-matchup', '.ck-record'])
    await expect(played.locator(sel).first(), sel).toBeAttached();
  // the arrows move 7 days
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(page.getByTestId('list-date').first()).toHaveAttribute('data-date', '2026-11-20');
  await page.getByRole('button', { name: 'Previous week' }).click();
  await expect(page.getByTestId('list-date').first()).toHaveAttribute('data-date', '2026-11-13');
});

test('CK-63: no sideways scroll bar, nothing cut off a row, the text as large as the team\'s list', async ({ page }) => {
  await page.setViewportSize(VIEW);
  await page.goto('/calendar/?view=team&layout=list&team=BOS&date=2026-11-20');
  await expect(page.getByTestId('team-list')).toBeVisible();
  const font = (sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const listSize = await font('[data-testid="team-list"] .ck-card .ck-team');
  // an ordinary window and one of the busiest (both teams on back-to-backs and long stretches)
  for (const date of ['2026-11-20', '2027-03-16']) {
    await openList(page, date);
    expect(await font('[data-testid="matchup-lists"] .ck-card .ck-team')).toBeGreaterThanOrEqual(listSize);
    const r = await page.evaluate(() => {
      const d = document.documentElement;
      const cut = [...document.querySelectorAll<HTMLElement>('[data-testid="matchup-lists"] .ck-card')].filter((c) => {
        const b = c.getBoundingClientRect();
        return [...c.querySelectorAll<HTMLElement>('.ck-season, .ck-matchup, .ck-fat')].some((p) => p.getBoundingClientRect().right > b.right + 0.5);
      }).length;
      return { wide: d.scrollWidth - d.clientWidth, tall: d.scrollHeight - d.clientHeight, cut };
    });
    expect(r.wide, date).toBeLessThanOrEqual(0);
    expect(r.tall, date).toBeLessThanOrEqual(0);
    expect(r.cut, date).toBe(0);
  }
});
