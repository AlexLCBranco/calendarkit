// @vitest-environment jsdom
// Larger games where there is room: 1-week League Calendar lines scaled to the day cell (weekScale), Team Calendar
// cell content scaled to the cell (measured probe; CSS zoom). A narrow widget and phone cells keep their size.

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { CalendarView, LeagueWeekView, TeamMonthGrid, TEAM_SCALE_MAX } from '../src/components/CalendarView';
import { SCORE3_EM, busiestDayHeight, columnHeight, MONTH_LINE, MONTH_LINE_WIDTH, monthCellInner, scaleLine, timeGroups, WEEK_HEAD_H, WEEK_SCALE_FILL, WEEK_SCALE_MAX, weekScale, lineWidth, FX_COMPACT_EM, ONE_LINE, ONE_LINE_MIN_FONT, oneLineScale, oneLineWidth, scaleOneLine, seasonHeights, TRI_ROUNDING_ROOM, WIDEST_TRI_PX } from '../src/components/dayflow';
import { FATIGUE_LEGEND_H } from '../src/components/FatigueMark';
import { hasFatigue, leagueFatigue } from '../src/data/fatigue';
import { data } from './feed';
import { hasNationalTv, nationalTv, teamGames } from '../src/data/model';

afterEach(cleanup);

const XL = { width: 1840, height: 1000 }; // content at a 1920 × 1080 window, below the page padding
const NOW = Date.parse('2026-11-15T15:00:00Z');
const vars = (el: Element) => (el as HTMLElement).style;

describe('weekScale (1-week League Calendar)', () => {
  const busiest = busiestDayHeight(data.byDate, 'America/Sao_Paulo');

  it('the season’s busiest day is the tallest one-column day (every day checked)', () => {
    for (const games of data.byDate.values()) expect(columnHeight(timeGroups(games, 'America/Sao_Paulo'))).toBeLessThanOrEqual(busiest);
    expect(busiest).toBeGreaterThan(300);
  });

  it('1920 × 1080 (cell inner 249.4 × ~970 px): 1.25× with the 155 px line of round 4 (1.5× with the 119 px one), line and busiest day inside the fill share', () => {
    const w = monthCellInner(1840);
    const h = 984 - 10; // measured cell height minus padding and border
    const s = weekScale(w, h, busiest);
    expect(s).toBe(1.25);
    expect(s * MONTH_LINE_WIDTH).toBeLessThanOrEqual(w * WEEK_SCALE_FILL);
    expect(columnHeight(timeGroups([...data.byDate.values()].sort((a, b) => b.length - a.length)[0]!, 'America/Sao_Paulo'), scaleLine(s)) + WEEK_HEAD_H).toBeLessThanOrEqual(h);
    expect(s * busiest).toBeLessThanOrEqual((h - WEEK_HEAD_H) * WEEK_SCALE_FILL);
  });

  it('never above WEEK_SCALE_MAX, never below 1 (the base size), 0.05 steps; limited by width or height', () => {
    expect(weekScale(5000, 5000, busiest)).toBe(WEEK_SCALE_MAX);
    expect(weekScale(MONTH_LINE_WIDTH, 400, busiest)).toBe(1); // the width cutoff: a full-size line just fits
    expect(weekScale(100, 100, busiest)).toBe(1);
    expect(weekScale(monthCellInner(1248), 2000, busiest)).toBe(1); // 1280 px window (content 1248 px): 164.9 × 0.8 / 155 = 0.85 → 1
    expect(weekScale(1000, 24 + busiest * 1.3 / WEEK_SCALE_FILL, busiest)).toBe(1.3);
    for (let w = 100; w < 400; w += 7.3) expect((weekScale(w, 900, busiest) * 20) % 1).toBeCloseTo(0);
  });

  it('scaleLine multiplies every length; the scaled line width is the base width × s', () => {
    const L = scaleLine(1.5);
    // labelLine is a line-height ratio, not a length: kept
    for (const k of Object.keys(MONTH_LINE) as (keyof typeof MONTH_LINE)[]) expect(L[k]).toBe(k === 'labelLine' ? MONTH_LINE[k] : MONTH_LINE[k] * 1.5);
    expect(lineWidth(L)).toBe(232.5); // 155 × 1.5
  });
});

describe('oneLineScale (CK-60: one line per game)', () => {
  const busiest = busiestDayHeight(data.byDate, 'America/Sao_Paulo', undefined, ONE_LINE);
  // 1920 × 1080 with the bookmarks bar: a 1920 × 913 viewport; the week's cells measured 249 px inside, ~700 px tall
  const w = monthCellInner(1840);
  const h = 700;

  it('the widest line (both teams’ full chip sets, scores, TV) fills the cell: it fits, one more step does not', () => {
    const s = oneLineScale(w, h, busiest)!;
    expect(oneLineWidth(scaleOneLine(s))).toBeLessThanOrEqual(w - 1);
    expect(oneLineWidth(scaleOneLine(s + 0.01))).toBeGreaterThan(w - 1);
    // the reached size at 1920 (aim was 14 px; written here so a change shows): 0.96 × 11 px = 10.56 px (9.02 px before CK-117 took the rest chips and night icons off)
    expect(s).toBe(0.96);
  });

  it('the widest tricode (MEM) keeps room for Linux Chrome rounding each glyph to a whole px (CI drew it 0.5+ px past its slot)', () => {
    const s = oneLineScale(w, h, busiest)!;
    expect((ONE_LINE.tri - WIDEST_TRI_PX) * s).toBeGreaterThanOrEqual(TRI_ROUNDING_ROOM);
  });

  it('the season’s busiest day fits the column below the day header (every day checked)', () => {
    const s = oneLineScale(w, h, busiest)!;
    for (const games of data.byDate.values()) expect(columnHeight(timeGroups(games, 'America/Sao_Paulo'), scaleOneLine(s)) + WEEK_HEAD_H).toBeLessThanOrEqual(h);
    // a short cell: height decides
    const short = oneLineScale(w, 24 + busiest * 0.8, busiest)!;
    expect(short).toBe(0.8);
  });

  it('a day without scores drops the score slots; the empty chip slots stay (the "@" at one x)', () => {
    const L = scaleOneLine(1);
    expect(oneLineWidth(L) - oneLineWidth(L, false)).toBe(2 * ONE_LINE.score);
    expect(oneLineWidth(L)).toBeCloseTo(2 * (14 + 1 + 30 + 2 + FX_COMPACT_EM * 7.9 + 2 + 22) + 12 + 2 + 15, 6);
  });

  it('too small to read (under ONE_LINE_MIN_FONT): undefined, the two-row line stays (1280 px window)', () => {
    expect(oneLineScale(monthCellInner(1248), 2000, busiest)).toBeUndefined();
    const v = render(<LeagueWeekView data={data} start="2026-11-15" tvOnly={false} size={{ width: 1248, height: 800 }} onSelectDate={() => {}} />).container.querySelector('.ck-week-view')!;
    expect(v.getAttribute('data-line')).toBe('two');
    expect(v.getAttribute('data-scale')).toBe('1');
    expect(oneLineScale(5000, 5000, busiest)).toBe(WEEK_SCALE_MAX);
    expect(ONE_LINE_MIN_FONT).toBe(8);
    // CK-117: the shorter line doesn't pull 1600 px windows from the two-row line (11.5 px) to a smaller one-line text …
    expect(oneLineScale(monthCellInner(1520), 2000, busiest)).toBeUndefined();
    // … and a short 1920 window still keeps one line (the height may go down to ONE_LINE_MIN_FONT)
    expect(oneLineScale(w, 24 + busiest * 0.75, busiest)).toBe(0.75);
  });
});

describe('week view sizes', () => {
  it('1920 px: one line per game (CK-60), every length of ONE_LINE scaled, the line as wide as the cell', () => {
    const v = render(<LeagueWeekView data={data} start="2026-12-27" tvOnly={false} size={XL} onSelectDate={() => {}} />).container.querySelector('.ck-week-view')!;
    expect(v.getAttribute('data-line')).toBe('one');
    const s = Number(v.getAttribute('data-scale'));
    expect(s).toBe(oneLineScale(monthCellInner(XL.width), XL.height - 10 - FATIGUE_LEGEND_H * Math.max(1, s), busiestDayHeight(data.byDate, undefined, undefined, ONE_LINE)));
    for (const [name, base] of [['--ck-logo', 14], ['--ck-font', 11], ['--ck-label-font', 10], ['--ck-pill', 15], ['--ck-at-font', 9], ['--ck-score', 22], ['--ck-fx-side', 2]] as const) {
      expect(vars(v).getPropertyValue(name), name).toBe(`${base * s}px`);
    }
    expect(parseFloat(vars(v).getPropertyValue('--ck-line'))).toBeCloseTo(oneLineWidth(scaleOneLine(s)), 6);
    expect(parseFloat(vars(v).getPropertyValue('--ck-score-font'))).toBeCloseTo(11 * s, 6); // scores at the tricodes' size
  });

  it('a narrow widget keeps the full-size 155 px line (scale 1)', () => {
    const el = render(<LeagueWeekView data={data} start="2026-11-15" tvOnly={false} size={{ width: 900, height: 800 }} onSelectDate={() => {}} />);
    expect(el.container.querySelector('.ck-week-view')!.getAttribute('data-scale')).toBe('1');
    expect(vars(el.container.querySelector('.ck-week-view')!).getPropertyValue('--ck-line')).toBe('155px');
  });
});

describe('team calendar sizes', () => {
  it('desktop: cell content scaled (--ck-team-scale); the measuring probe is gone after render', () => {
    // a week range has the zoomed days' cells (CK-93): their own fit, no probe, the cards not scaled twice
    const wk = render(<TeamMonthGrid data={data} teamId={1610612747} month="2026-11" onMonthChange={() => {}} size={XL} now={NOW} timeZone="UTC" weeks={1} start="2026-11-01" />);
    const wg = wk.container.querySelector<HTMLElement>('.ck-team-grid')!;
    expect(wg.classList.contains('ck-week-zoom')).toBe(true);
    expect(wg.dataset.spread).toBe('on');
    expect(wg.style.getPropertyValue('--ck-team-scale')).toBe('1');
    expect(wg.style.getPropertyValue('--ck-zoom-scale')).toBe(wg.dataset.scale);
    expect(wk.container.querySelector('.ck-team-probe')).toBeNull();
    wk.unmount();
    // the Month range sizes its four-line cells from the probe's measured size; with nothing to measure: 1
    const el = render(<TeamMonthGrid data={data} teamId={1610612747} month="2026-11" onMonthChange={() => {}} size={XL} now={NOW} timeZone="UTC" />);
    const grid = el.container.querySelector<HTMLElement>('.ck-team-grid')!;
    const s = Number(grid.getAttribute('data-scale'));
    expect(s).toBe(1);
    expect(s).toBeLessThanOrEqual(TEAM_SCALE_MAX);
    expect(grid.style.getPropertyValue('--ck-team-scale')).toBe(String(s));
    expect(el.container.querySelector('.ck-team-probe')).toBeNull();
    expect(el.container.querySelector('[data-game-id="ck-probe"]')).toBeNull();
  });

  it('phone: cells keep their size (scale 1, no probe)', () => {
    const el = render(<CalendarView data={data} size={{ width: 360, height: 700 }} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'calendar', teamId: 1610612747 }} />);
    expect(el.container.querySelector('.ck-team-grid')!.getAttribute('data-scale')).toBe('1');
    expect(el.container.querySelector('.ck-team-probe')).toBeNull();
  });

  it('TV in a calendar cell: one green "TV" pill, the network names in its tooltip and aria-label (round 4)', () => {
    const el = render(<TeamMonthGrid data={data} teamId={1610612747} month="2026-11" onMonthChange={() => {}} size={XL} now={NOW} timeZone="UTC" />);
    const tvGames = teamGames(data, 1610612747).filter((g) => g.dateEt.startsWith('2026-11') && hasNationalTv(g));
    expect(tvGames.length).toBeGreaterThan(0);
    for (const g of tvGames) {
      const pill = el.container.querySelector(`.ck-day-cell[data-date="${g.dateEt}"] [data-testid="tv-badge"]`)!;
      expect(pill.textContent, g.dateEt).toBe('TV');
      expect(pill.getAttribute('data-tip')).toBe(nationalTv(g).join(' · '));
      expect(pill.getAttribute('aria-label')).toBe(`US national TV: ${nationalTv(g).join(', ')}`);
    }
    expect(el.container.querySelector('.ck-day-cell .ck-tv-name')).toBeNull();
  });

});

describe('week view scores (final games)', () => {
  it('the score font is the largest 0.1 px step whose 3 digits fit the 16 px score slot', () => {
    expect(MONTH_LINE.scoreFont * SCORE3_EM).toBeLessThanOrEqual(MONTH_LINE.score);
    expect((MONTH_LINE.scoreFont + 0.1) * SCORE3_EM).toBeGreaterThan(MONTH_LINE.score);
  });
});

describe('score font per slot (fits with exact and with whole-pixel digit widths, as Linux renders them)', () => {
  // Linux CI measured: 8.2 px → 15.00, 8.61 px → 18.00, 12.3 px → 24.00 (each digit rounded to whole px)
  // rounded with a 0.1 px margin (round(w + 0.1)): 8.5 px digits are 5.497 px, too close to rounding up
  const fits = (f: number, slot: number) => SCORE3_EM * f <= slot + 1e-9 && 3 * Math.round((SCORE3_EM / 3) * f + 0.1) <= slot + 1e-9;
  it('16 px slot (scale 1): 8.2 px; 1280 px 1 week (scale 1.05, 16.8 px slot): 8.3 px; 1920 px 1 week (24 px): 12.3 px', async () => {
    const { scoreFontFor } = await import('../src/components/dayflow');
    expect(scoreFontFor(16)).toBe(8.2);
    expect(scoreFontFor(16 * 1.05)).toBe(8.3);
    expect(scoreFontFor(24)).toBe(12.3);
    for (const slot of [16, 16.8, 17.6, 18.4, 20, 22, 24]) {
      const f = scoreFontFor(slot);
      expect(fits(f, slot), `${slot}`).toBe(true);
      expect(fits(Math.round((f + 0.1) * 10) / 10, slot), `${slot}: largest`).toBe(false);
    }
  });
});

describe('seasonHeights (opening the league calendar stays fast)', () => {
  it('both busiest-day heights in one pass, the same as busiestDayHeight; kept per data set and zone', () => {
    const fat = leagueFatigue(data);
    const fx = (g: { gameId: string }) => [...(fat.get(g.gameId)?.values() ?? [])].some(hasFatigue);
    const h = seasonHeights(data.byDate, 'America/Sao_Paulo', fx);
    expect(h.two).toBe(busiestDayHeight(data.byDate, 'America/Sao_Paulo', fx));
    expect(h.one).toBe(busiestDayHeight(data.byDate, 'America/Sao_Paulo', undefined, ONE_LINE));
    expect(seasonHeights(data.byDate, 'America/Sao_Paulo', fx)).toBe(h); // a second opening reuses it
    expect(seasonHeights(data.byDate, 'UTC', fx)).not.toBe(h);
  });
});
