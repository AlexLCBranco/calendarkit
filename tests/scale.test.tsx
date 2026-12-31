// @vitest-environment jsdom
// Larger games where there is room: the league week's lines scaled to the day cell (weekScale), Team Calendar
// cell content scaled to the cell (measured probe; CSS zoom). A narrow widget and phone cells keep their size.

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { CaptureStage } from '../src/components/CaptureStage';
import { SizeClassContext } from '../src/components/widget';
import { TeamStretchView } from '../src/components/TeamStretchView';
import { CalendarView, LeagueWeekView, TeamMonthGrid, TEAM_SCALE_MAX } from '../src/components/CalendarView';
import { weekColumns, WEEK_ROW_WIDTH, SCORE3_EM, busiestDayHeight, columnHeight, WEEK_LINE, monthCellInner, scaleLine, scoreFontFor, timeGroups, WEEK_HEAD_H, WEEK_MIN_WIDTH, WEEK_SCALE_MAX, WEEK_SCALE_MIN, weekScale, lineWidth, TRI_ROUNDING_ROOM, WIDEST_TRI_PX } from '../src/components/dayflow';
import { WEEK_LEGEND_H } from '../src/components/FatigueMark';
import { data } from './feed';
import { hasNationalTv, nationalTv, teamGames } from '../src/data/model';

afterEach(cleanup);

const XL = { width: 1840, height: 1000 }; // content at a 1920 × 1080 window, below the page padding
const NOW = Date.parse('2026-11-15T15:00:00Z');
const vars = (el: Element) => (el as HTMLElement).style;

describe('weekScale (CK-153: the league week)', () => {
  const SP = 'America/Sao_Paulo';
  const busiest = busiestDayHeight(data.byDate, SP);
  // the owner's window, about 1900 × 870: the cells measured 247 px inside, about 700 px tall
  const w = monthCellInner(1840);
  const h = 700;

  it('the season’s busiest day is the tallest one (every day checked); kept per data set and zone', () => {
    const heights = [...data.byDate.values()].map((games) => columnHeight(timeGroups(games, SP)));
    expect(busiest).toBe(Math.max(...heights));
    expect(busiest).toBeGreaterThan(300);
    expect(busiestDayHeight(data.byDate, SP)).toBe(busiest);
  });

  it('at the owner’s size the letters are about one and a half times CK-117’s 10.56 px; the line and every day of the season fit', () => {
    const s = weekScale(w, h, busiest);
    expect((s * WEEK_LINE.font) / 10.56).toBeGreaterThanOrEqual(1.5);
    expect(lineWidth(scaleLine(s))).toBeLessThanOrEqual(w - 1);
    for (const games of data.byDate.values()) expect(columnHeight(timeGroups(games, SP), scaleLine(s)) + WEEK_HEAD_H).toBeLessThanOrEqual(h);
  });

  it('limited by the width, the height, WEEK_SCALE_MAX and WEEK_SCALE_MIN', () => {
    expect(weekScale(5000, 5000, busiest)).toBe(WEEK_SCALE_MAX);
    expect(weekScale(w, 24 + busiest * 0.8, busiest)).toBe(0.8);
    expect(weekScale(100, 100, busiest)).toBe(WEEK_SCALE_MIN);
    const narrow = weekScale(monthCellInner(1248), 2000, busiest); // a 1280 px window
    expect(narrow * WEEK_LINE.font).toBeGreaterThan(10.5);
    expect(lineWidth(scaleLine(narrow + 0.01))).toBeGreaterThan(monthCellInner(1248) - 1);
    expect(weekScale(monthCellInner(WEEK_ROW_WIDTH), 2000, busiest) * WEEK_LINE.font).toBeGreaterThanOrEqual(10); // the narrowest seven days in one row
  });

  it('CK-201: fewer days in a row where seven would not fit, and the letters stay as large', () => {
    expect([1248, WEEK_ROW_WIDTH, 1178, 928, 608, WEEK_MIN_WIDTH].map(weekColumns)).toEqual([7, 7, 4, 4, 3, 3]);
    for (const width of [1178, 928, 700, 608, WEEK_MIN_WIDTH]) expect(weekScale(monthCellInner(width, weekColumns(width)), Infinity, busiest) * WEEK_LINE.font, `${width}`).toBeGreaterThanOrEqual(10);
  });

  it('scaleLine multiplies every length; a day without scores drops the score slots', () => {
    const L = scaleLine(1.5);
    // labelLine is a line-height ratio, not a length: kept
    for (const k of Object.keys(WEEK_LINE) as (keyof typeof WEEK_LINE)[]) expect(L[k]).toBe(k === 'labelLine' ? WEEK_LINE[k] : WEEK_LINE[k] * 1.5);
    expect(lineWidth(L)).toBeCloseTo(lineWidth(WEEK_LINE) * 1.5, 6);
    expect(lineWidth(WEEK_LINE) - lineWidth(WEEK_LINE, false)).toBeCloseTo(WEEK_LINE.sgap + 2 * WEEK_LINE.score + WEEK_LINE.dash, 6);
  });

  it('the widest tricode (MEM) keeps room for Linux Chrome rounding each glyph to a whole px', () => {
    expect((WEEK_LINE.tri - WIDEST_TRI_PX) * weekScale(monthCellInner(WEEK_ROW_WIDTH), 2000, busiest)).toBeGreaterThanOrEqual(TRI_ROUNDING_ROOM);
  });

  it('1920 px: the view uses that scale, every length of WEEK_LINE scaled', () => {
    const v = render(<LeagueWeekView data={data} start="2026-12-27" tvOnly={false} size={XL} onSelectDate={() => {}} />).container.querySelector('.ck-week-view')!;
    const s = Number(v.getAttribute('data-scale'));
    expect(s).toBe(weekScale(monthCellInner(XL.width), XL.height - 10 - WEEK_LEGEND_H, busiestDayHeight(data.byDate)));
    for (const [name, k] of [['--ck-logo', 'logo'], ['--ck-font', 'font'], ['--ck-label-font', 'labelFont'], ['--ck-pill', 'pill'], ['--ck-at-font', 'atFont'], ['--ck-score', 'score'], ['--ck-sep', 'sep']] as const) {
      expect(vars(v).getPropertyValue(name), name).toBe(`${WEEK_LINE[k] * s}px`);
    }
    expect(parseFloat(vars(v).getPropertyValue('--ck-line'))).toBeCloseTo(lineWidth(scaleLine(s)), 6);
  });
});

describe('team calendar sizes', () => {
  it('desktop: cell content scaled (--ck-team-scale); the measuring probe is gone after render', () => {
    // a stretch has its own cards (CK-150): their own fit, the cards not scaled twice
    const wk = render(<TeamStretchView data={data} teamId={1610612747} span={{ from: '2026-11-01', to: '2026-11-07' }} weeks={1} size={XL} now={NOW} timeZone="UTC" />);
    const wg = wk.container.querySelector<HTMLElement>('.ck-team-grid')!;
    expect(wg.classList.contains('ck-stretch')).toBe(true);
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

describe('score font per slot (fits with exact and with whole-pixel digit widths, as Linux renders them)', () => {
  // Linux CI measured: 8.2 px → 15.00, 8.61 px → 18.00, 12.3 px → 24.00 (each digit rounded to whole px)
  // rounded with a 0.1 px margin (round(w + 0.1)): 8.5 px digits are 5.497 px, too close to rounding up
  const fits = (f: number, slot: number) => SCORE3_EM * f <= slot + 1e-9 && 3 * Math.round((SCORE3_EM / 3) * f + 0.1) <= slot + 1e-9;
  it('the largest 0.1 px step that fits, for every slot the week can have', () => {
    expect(scoreFontFor(16)).toBe(8.2);
    expect(scoreFontFor(16 * 1.05)).toBe(8.3);
    expect(scoreFontFor(24)).toBe(12.3);
    for (const slot of [16, 16.8, 17.6, 18.4, 20, 22, 24, 28, 29.8, 30]) {
      const f = scoreFontFor(slot);
      expect(fits(f, slot), `${slot}`).toBe(true);
      expect(fits(Math.round((f + 0.1) * 10) / 10, slot), `${slot}: largest`).toBe(false);
    }
  });
});

it('a copied picture carries the size steps of the window it was copied from (CK-201)', () => {
  render(
    <SizeClassContext.Provider value=" ck-w-small ck-w-half">
      <CaptureStage onReady={() => {}} width={900} className=" ck-x">
        <p>view</p>
      </CaptureStage>
    </SizeClassContext.Provider>,
  );
  expect(document.querySelector('.ck-capture')?.className).toBe('ck-root ck-capture ck-w-small ck-w-half ck-x');
});
