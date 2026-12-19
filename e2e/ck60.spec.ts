// CK-60: the League Calendar draws every game as one line as wide as the day column (logo, team, its chips, score,
// "@", score, its chips, team, logo, TV / OT), sized so the widest line fills the column and the season's busiest day
// fits with no scroll bar. Window: 1920 × 1080 with the bookmarks bar on, a 1920 × 913 viewport.
// The aim was 14 px letters and scores; the widest line (both teams' B2B and "3in4" slots) allows
// REACHED px at that window, written here so a change shows.

import { expect, test, type Page } from './fixtures';

const REACHED = 10.56; // 9.02 before CK-117 took the rest chips and the night icons off the line
const VIEW = { width: 1920, height: 913 };

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'the 1920 window'));

async function openWeek(page: Page, date: string) {
  await page.setViewportSize(VIEW);
  await page.goto(`/calendar/?view=league&layout=calendar&date=${date}`);
  await expect(page.locator('.ck-week-view[data-line="one"] .ck-month-game').first()).toBeVisible();
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
}

/** Every line of the week: one row, nothing outside its cell; sizes; scroll bars on the page and in the cells. */
const measure = (page: Page) =>
  page.evaluate(() => {
    const box = (e: Element) => e.getBoundingClientRect();
    const lines = [...document.querySelectorAll('.ck-month-game')];
    const multi = lines.filter((l) => {
      const b = box(l);
      // every visible part of the line sits inside the line's own single row
      return [...l.querySelectorAll('.ck-logo-backing, .ck-mtri-text, .ck-at, .ck-mscore, .ck-fx:not(.ck-fx-empty), .ck-tv-pill, .ck-ot')].some((e) => {
        const r = box(e);
        return r.height > 0 && (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5);
      });
    });
    const outside = lines.filter((l) => {
      const c = l.closest('.ck-cell')!;
      const cb = box(c);
      return [...l.querySelectorAll('*')].some((e) => {
        const r = box(e);
        return r.width > 0 && (r.left < cb.left - 0.5 || r.right > cb.right + 0.5 || r.bottom > cb.bottom + 0.5);
      });
    });
    // chips beside their team, on the same line: away chips right of the away tricode, home chips left of the home one
    const besides = lines.filter((l) => l.querySelector('.ck-fx:not(.ck-fx-empty)')).map((l) => {
      const [a, h] = [...l.querySelectorAll('.ck-mtri-text')].map(box);
      const [fa, fh] = [...l.querySelectorAll('.ck-mfx > .ck-fx')].map(box);
      const at = box(l.querySelector('.ck-at')!);
      return a!.right <= fa!.left + 0.5 && fa!.right <= at.left + 0.5 && at.right <= fh!.left + 0.5 && fh!.right <= h!.left + 0.5;
    });
    const cells = [...document.querySelectorAll<HTMLElement>('.ck-week-view [role=gridcell]')];
    const sizes = (sel: string) => [...new Set([...document.querySelectorAll(sel)].filter((e) => e.textContent).map((e) => parseFloat(getComputedStyle(e).fontSize)))];
    const legend = document.querySelector<HTMLElement>('.ck-week-view > .ck-fm-legend')!;
    return {
      n: lines.length,
      counts: cells.map((c) => Number(c.dataset.count)),
      multi: multi.length,
      outside: outside.length,
      besides,
      tri: sizes('.ck-mtri-text'),
      score: sizes('.ck-mscore'),
      lineW: Math.max(...lines.map((l) => box(l).width)),
      cellInner: Math.min(...cells.map((c) => c.clientWidth - parseFloat(getComputedStyle(c).paddingLeft) - parseFloat(getComputedStyle(c).paddingRight))),
      pageScroll: document.scrollingElement!.scrollHeight - document.scrollingElement!.clientHeight,
      cellScroll: Math.max(...cells.map((c) => c.scrollHeight - c.clientHeight)),
      legend: { font: parseFloat(getComputedStyle(legend).fontSize), clipped: legend.scrollWidth - legend.clientWidth, h: box(legend).height },
    };
  });

test('CK-60: one line per game, as wide as the column; letters and scores at the reached size; no scroll bar', async ({ page }) => {
  await openWeek(page, '2026-11-15');
  const r = await measure(page);
  console.log(`[ck60] ${r.n} lines, tricodes ${r.tri.join('/')} px, scores ${r.score.join('/')} px, line ${r.lineW.toFixed(1)} of ${r.cellInner.toFixed(1)} px, legend ${r.legend.font} px`);
  expect(r.n).toBeGreaterThan(30);
  expect(r.multi).toBe(0);
  expect(r.outside).toBe(0);
  expect(r.besides.length).toBeGreaterThan(5);
  expect(r.besides.every(Boolean)).toBe(true);
  // letters and scores: one size each, at least the reached size (the aim of 14 px is out of reach with every chip on the line)
  expect(r.tri).toHaveLength(1);
  expect(r.tri[0]).toBeGreaterThanOrEqual(REACHED);
  expect(r.score.every((s) => s >= REACHED)).toBe(true);
  // the widest line fills the column (within a step of the scale)
  expect(r.lineW).toBeLessThanOrEqual(r.cellInner);
  expect(r.lineW).toBeGreaterThan(r.cellInner - 4);
  expect(r.pageScroll).toBeLessThanOrEqual(0);
  expect(r.cellScroll).toBeLessThanOrEqual(0);
  // the legend at the lines' size, on one line, nothing cut
  expect(r.legend.font).toBeCloseTo(r.tri[0]!, 2);
  expect(r.legend.clipped).toBeLessThanOrEqual(0);
  expect(r.legend.h).toBeLessThan(r.legend.font * 2);
});

test('CK-60: no scroll bar on a 13-game day and on the season’s busiest day', async ({ page }) => {
  await page.setViewportSize(VIEW);
  await page.goto('/calendar/?view=league&layout=calendar&date=2026-11-15');
  const perDay = await page.evaluate(async () => {
    const raw = await (await fetch('/calendar/data/schedule.json')).json();
    const m = new Map<string, number>();
    for (const d of raw.leagueSchedule.gameDates as { games: { gameId: string; gameDateEst: string }[] }[])
      for (const g of d.games) if (/^00[2456]/.test(g.gameId)) m.set(g.gameDateEst.slice(0, 10), (m.get(g.gameDateEst.slice(0, 10)) ?? 0) + 1);
    return [...m];
  });
  const busiest = perDay.sort((a, b) => b[1] - a[1])[0]!;
  const thirteen = perDay.find(([, n]) => n === 13)!;
  for (const [date] of [thirteen, busiest]) {
    await openWeek(page, date);
    const r = await measure(page);
    console.log(`[ck60] week of ${date}: most games in a day ${Math.max(...r.counts)}, page scroll ${r.pageScroll}, cell scroll ${r.cellScroll}`);
    expect(Math.max(...r.counts)).toBeGreaterThanOrEqual(13);
    expect(r.pageScroll).toBeLessThanOrEqual(0);
    expect(r.cellScroll).toBeLessThanOrEqual(0);
    expect(r.outside).toBe(0);
    expect(r.multi).toBe(0);
  }
});

test('CK-60: the loser’s letters and score stay readable (contrast 4.5 : 1 or more on the cell)', async ({ page }) => {
  await openWeek(page, '2026-11-15');
  const r = await page.evaluate(() => {
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!);
    };
    const ratio = (a: number[], b: number[]) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    const losers = [...document.querySelectorAll('.ck-month-final .ck-loss .ck-mtri-text, .ck-month-final .ck-mscore:not(.ck-score-win)')];
    return {
      n: losers.length,
      worst: Math.min(...losers.map((e) => ratio(rgb(getComputedStyle(e).color), rgb(getComputedStyle(e.closest('.ck-cell')!).backgroundColor)))),
    };
  });
  console.log(`[ck60] ${r.n} loser parts, lowest contrast ${r.worst.toFixed(2)}`);
  expect(r.n).toBeGreaterThan(10);
  expect(r.worst).toBeGreaterThanOrEqual(4.5);
});

test('CK-60: a day with no score keeps the teams close around the "@" (no empty score slots)', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-11T15:00:00Z'));
  await openWeek(page, '2026-12-18');
  const r = await page.evaluate(() => {
    const l = document.querySelector('.ck-noscore .ck-month-game')!;
    return { slots: [...l.querySelectorAll('.ck-mscore')].map((s) => s.getBoundingClientRect().width), days: document.querySelectorAll('.ck-noscore').length };
  });
  expect(r.days).toBeGreaterThan(0);
  expect(r.slots).toEqual([0, 0]);
});
