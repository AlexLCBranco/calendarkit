// @vitest-environment jsdom
// League → Calendar: week view (one week row, 7 equal day columns, every game of each day at full line size in one
// column, grouped by local tip-off time), week navigation and month popup, TV pill, fatigue. Count grid below the measured width cutoff.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import * as CV from '../src/components/CalendarView';
import { addDays, hasNationalTv, nationalTv, tipoff } from '../src/data/model';
import { data as realData } from './feed';
import { dataOf, game, TEAM } from './synthetic';
import { TEAMS } from '../src/data/teams';
import type { CalendarData } from '../src/data/model';
import { leagueWeek } from '../src/components/calendarState';

afterEach(cleanup);

const { CalendarView } = CV;
const WEEK_MIN_WIDTH = (CV as Record<string, unknown>).WEEK_MIN_WIDTH as number | undefined;

const WIDE = { width: 1248, height: 800 }; // 1280 px window (the week view needs ≥ 1179 px for its 155 px line)
const XL = { width: 1840, height: 1000 }; // 1920 px window (1 column per day)
const NOW = Date.parse('2026-10-23T15:00:00Z');

function openWeek(data: CalendarData, date: string, size = WIDE, timeZone = 'UTC', onStateChange?: (s: CV.CalendarState) => void) {
  const el = render(<CalendarView data={data} size={size} now={NOW} timeZone={timeZone} initial={{ date, layout: 'calendar' }} onStateChange={onStateChange} />);
  return el;
}
const region = () => screen.getByRole('region', { name: 'League week' });
const cellOf = (root: ParentNode, date: string) => root.querySelector(`[data-date="${date}"]`)!;
const lines = (root: ParentNode, date: string) => [...root.querySelectorAll(`[data-date="${date}"] [data-game-id]`)];
const tris = (line: Element) => [...line.querySelectorAll('.ck-mtri')].map((t) => t.getAttribute('data-tricode'));
const shownDates = () => [...region().querySelectorAll('[role="gridcell"]')].map((c) => c.getAttribute('data-date'));
const title = () => screen.getByTestId('period-title').textContent!.replace('▾', '').trim();

describe('week view: structure', () => {
  it('opens with today in the first column (CK-59): 7 day cells Fri–Thu, every game of each day, none hidden', () => {
    render(<CalendarView data={realData} size={WIDE} now={NOW} timeZone="UTC" initial={{ layout: 'calendar' }} />);
    const week = leagueWeek('2026-10-23');
    expect(week).toEqual(['2026-10-23', '2026-10-24', '2026-10-25', '2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29']);
    expect(shownDates()).toEqual(week);
    expect(title()).toBe('Oct 23 – 29, 2026');
    for (const d of week) expect(lines(region(), d).map((l) => l.getAttribute('data-game-id')), d).toEqual((realData.byDate.get(d) ?? []).map((g) => g.gameId));
    expect(region().textContent).not.toMatch(/\+\s*\d+\s*more/i);
  });

  it('game count per week matches the data, for every 7 days of the season from its first day', () => {
    openWeek(realData, realData.dates[0]!);
    let start = realData.dates[0]!;
    let guard = 0;
    while (start <= realData.dates.at(-1)! && guard++ < 60) {
      const want = Array.from({ length: 7 }, (_, i) => realData.byDate.get(addDays(start, i))?.length ?? 0).reduce((a, b) => a + b, 0);
      expect(region().querySelectorAll('[data-game-id]').length, start).toBe(want);
      expect(shownDates()).toEqual(leagueWeek(start));
      const next = screen.getByLabelText('Next week') as HTMLButtonElement;
      if (next.disabled) break;
      fireEvent.click(next);
      start = addDays(start, 7);
    }
    // every 7-day block from the first game day to the last (Oct 20 – Apr 11: 174 days, 25 blocks), each visited once
    const days = (Date.parse(realData.dates.at(-1)!) - Date.parse(realData.dates[0]!)) / 86_400_000 + 1;
    expect(guard).toBe(Math.ceil(days / 7));
    expect(guard).toBe(25);
    // ~110 renders of a full week in jsdom take 4–6 s: above Vitest's 5 s default on a busy machine
  }, 30_000);

  it('a 15-game day (Nov 2) lists all 15 games in tip-off order', () => {
    const el = openWeek(realData, '2026-11-02');
    const day = realData.byDate.get('2026-11-02')!;
    expect(day).toHaveLength(15);
    expect(lines(el.container, '2026-11-02').map((l) => l.getAttribute('data-game-id'))).toEqual(day.map((g) => g.gameId));
  });

  it('each line (round 4, aligned): logo, AWAY, score slot, "@", score slot, HOME, logo, TV — every line; no legend', () => {
    const tips = [5, 2, 9, 0, 14, 7, 1, 12, 3, 10, 6, 13, 4, 11, 8];
    const games = tips.map((h, i) =>
      game({ date: '2026-11-10', utc: new Date(Date.UTC(2026, 10, 10, 23, 0) + h * 600_000).toISOString(), away: TEAMS[2 * i]!.id, home: TEAMS[2 * i + 1]!.id }),
    );
    const d = dataOf(games);
    const el = openWeek(d, '2026-11-10');
    const shown = lines(el.container, '2026-11-10');
    expect(shown).toHaveLength(15);
    expect(shown.map((l) => l.getAttribute('data-game-id'))).toEqual(d.byDate.get('2026-11-10')!.map((g) => g.gameId));
    for (const l of shown) {
      const g = games.find((x) => x.gameId === l.getAttribute('data-game-id'))!;
      expect(tris(l)).toEqual([g.awayTeam.teamTricode, g.homeTeam.teamTricode]);
      expect(l.textContent).toBe(`${g.awayTeam.teamTricode}@${g.homeTeam.teamTricode}`);
      // The parts up to the home logo are the game link's (a subgrid on the same columns)
      expect([...l.children].map((c) => c.className.split(' ')[0])).toEqual(['ck-mline', 'ck-tv-slot']);
      expect([...l.querySelector('.ck-mline')!.children].map((c) => c.className.split(' ')[0])).toEqual(['ck-logo-backing', 'ck-mtri', 'ck-mscore', 'ck-at', 'ck-mscore', 'ck-mtri', 'ck-logo-backing']);
      expect([...l.querySelectorAll('img')].map((i) => i.getAttribute('src'))).toEqual([`/calendar/logos/${g.awayTeam.teamTricode}.svg`, `/calendar/logos/${g.homeTeam.teamTricode}.svg`]);
    }
    expect(screen.queryByTestId('month-legend')).toBeNull();
    expect(cellOf(el.container, '2026-11-10').querySelector('[data-testid="tipoff"], [data-testid="tv-badge"], [data-testid="open-game"], .ck-tag')).toBeNull();
  });

  it('TBD teams show "TBD" with no <img>', () => {
    const el = openWeek(realData, '2026-12-04');
    const qf = lines(el.container, '2026-12-04').filter((l) => l.getAttribute('data-game-id')!.startsWith('002260120'));
    expect(qf).toHaveLength(2);
    for (const l of qf) {
      expect(tris(l)).toEqual(['TBD', 'TBD']);
      expect(l.querySelector('img')).toBeNull();
    }
  });

  it('every logo sits on the light backing', () => {
    const el = openWeek(realData, '2026-11-02');
    const imgs = [...el.container.querySelectorAll('.ck-week-view img')];
    expect(imgs.length).toBeGreaterThan(80);
    for (const i of imgs) expect(i.parentElement!.classList).toContain('ck-logo-backing');
  });

  it("today's cell is highlighted; days without games show the header only", () => {
    const el = openWeek(realData, '2026-10-23');
    expect(cellOf(el.container, '2026-10-23').classList).toContain('ck-cell-today');
    expect(el.container.querySelectorAll('.ck-cell-today')).toHaveLength(1);
    cleanup();
    // the first day of the season without games (today's seven days, Oct 23–29, all have games), in the first column
    let gap = realData.dates[0]!;
    while (realData.byDate.get(gap)?.length) gap = addDays(gap, 1);
    const el2 = openWeek(realData, gap);
    const empty = cellOf(el2.container, gap);
    expect(empty.querySelector('[data-game-id]')).toBeNull();
    expect((within(empty as HTMLElement).getByTestId('day-header') as HTMLButtonElement).disabled).toBe(true);
  });

  it('one week: 7 equal columns, one row of day cells', () => {
    openWeek(realData, '2026-11-15', XL);
    const grid = region().querySelector<HTMLElement>('[role="grid"]')!;
    expect(grid.classList).toContain('ck-grid'); // repeat(7, minmax(0, 1fr)) columns (calendar.css)
    expect(shownDates()).toEqual(leagueWeek('2026-11-15'));
  });
});

describe('week view: navigation', () => {
  it('prev/next by 1 week; disabled at the season’s ends', () => {
    const onStateChange = vi.fn();
    openWeek(realData, '2026-11-15', WIDE, 'UTC', onStateChange);
    expect(title()).toBe('Nov 15 – 21, 2026');
    fireEvent.click(screen.getByLabelText('Next week'));
    expect(title()).toBe('Nov 22 – 28, 2026');
    fireEvent.click(screen.getByLabelText('Next week'));
    expect(title()).toBe('Nov 29 – Dec 5, 2026');
    expect(onStateChange).toHaveBeenLastCalledWith(expect.objectContaining({ date: '2026-11-29' }));
    expect(shownDates()).toEqual(leagueWeek('2026-11-29'));
    fireEvent.click(screen.getByLabelText('Previous week'));
    expect(title()).toBe('Nov 22 – 28, 2026');
    cleanup();
    openWeek(realData, realData.dates[0]!);
    expect((screen.getByLabelText('Previous week') as HTMLButtonElement).disabled).toBe(true);
    cleanup();
    openWeek(realData, realData.dates.at(-1)!);
    expect((screen.getByLabelText('Next week') as HTMLButtonElement).disabled).toBe(true);
    expect(title()).toMatch(/2027$/);
  });

  it('title across a year: "Dec 30, 2026 – Jan 5, 2027"', () => {
    openWeek(realData, '2026-12-30');
    expect(title()).toBe('Dec 30, 2026 – Jan 5, 2027');
  });

  it('the calendar icon (round 21; was the title) opens a month popup with counts per day; a day becomes the first column (CK-59, no snapping to Sunday); Escape closes', () => {
    openWeek(realData, '2026-11-18');
    fireEvent.click(screen.getByTestId('date-pick'));
    const popup = screen.getByRole('dialog', { name: 'Jump to a week' });
    expect(within(popup).getByLabelText(`November 2: 15 games`)).toBeTruthy();
    expect(within(popup).getByText('November 2026')).toBeTruthy();
    expect(popup.querySelectorAll('.ck-cell-selected')).toHaveLength(7);
    for (const d of leagueWeek('2026-11-18')) expect(popup.querySelector(`[data-date="${d}"]`)!.classList).toContain('ck-cell-selected');
    fireEvent.click(within(popup).getByLabelText('Next month'));
    expect(within(popup).getByText('December 2026')).toBeTruthy();
    fireEvent.click(within(popup).getByLabelText(`December 16: ${realData.byDate.get('2026-12-16')!.length} games`));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(title()).toBe('Dec 16 – 22, 2026');
    expect(shownDates()).toEqual(leagueWeek('2026-12-16'));
    fireEvent.click(screen.getByTestId('date-pick'));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(title()).toBe('Dec 16 – 22, 2026');
  });

  it('a day header opens League → List at that day', () => {
    const el = openWeek(realData, '2026-11-15');
    fireEvent.click(within(cellOf(el.container, '2026-11-18') as HTMLElement).getByTestId('day-header'));
    expect(screen.queryByRole('region', { name: 'League week' })).toBeNull();
    expect(screen.getByTestId('day-title').textContent).toBe('Wed, Nov 18');
    expect(screen.getByRole('tab', { name: 'List' }).getAttribute('aria-selected')).toBe('true');
  });

  it('TV games only: every day lists only national-TV games, and never more than all games', () => {
    const el = openWeek(realData, '2026-11-15');
    const all = new Map(shownDates().map((d) => [d!, lines(el.container, d!).length]));
    fireEvent.click(screen.getByLabelText('TV games only'));
    for (const d of shownDates()) {
      const ids = lines(el.container, d!).map((l) => l.getAttribute('data-game-id'));
      expect(ids, d!).toEqual((realData.byDate.get(d!) ?? []).filter(hasNationalTv).map((g) => g.gameId));
      expect(ids.length).toBeLessThanOrEqual(all.get(d!)!);
    }
  });
});

describe('time groups', () => {
  for (const tz of ['America/Sao_Paulo', 'America/New_York']) {
    it(`${tz}: every game under the label of its local tip-off, groups in time order`, () => {
      const el = openWeek(realData, '2026-11-02', WIDE, tz);
      for (const date of ['2026-11-02', '2026-11-04', '2026-11-07']) {
        const groups = [...cellOf(el.container, date).querySelectorAll('.ck-tgroup')];
        const labels = groups.map((g) => g.querySelector('.ck-tlabel')!.textContent);
        expect(new Set(labels).size, date).toBe(labels.length);
        expect(labels, date).toEqual([...new Set(realData.byDate.get(date)!.map((g) => tipoff(g, tz).time))]);
        for (const grp of groups) {
          const label = grp.querySelector('.ck-tlabel')!.textContent;
          for (const li of grp.querySelectorAll('[data-game-id]')) expect(tipoff(realData.games.find((x) => x.gameId === li.getAttribute('data-game-id'))!, tz).time).toBe(label);
        }
      }
    });
  }

  it('after-midnight games are labelled with the time alone and stay on their NBA date', () => {
    const el = openWeek(realData, '2026-11-02', WIDE, 'America/Sao_Paulo');
    const last = [...cellOf(el.container, '2026-11-02').querySelectorAll('.ck-tlabel')].at(-1)!;
    expect(last.textContent).toMatch(/^00:\d\d$/);
    expect(last.querySelector('[title]')!.getAttribute('title')).toBe(`Tue Nov 3, ${last.textContent}`);
  });

  it('TBD-time games are grouped under "TBD", after the timed groups', () => {
    const el = openWeek(realData, '2026-12-04');
    const labels = [...cellOf(el.container, '2026-12-04').querySelectorAll('.ck-tlabel')].map((l) => l.textContent);
    expect(labels.at(-1)).toBe('TBD');
  });
});

describe('columns', () => {
  const SP = 'America/Sao_Paulo';
  const cols = (cell: Element) => [...cell.querySelectorAll('.ck-month-day > .ck-mcol')];
  const ids = (root: Element) => [...root.querySelectorAll('[data-game-id]')].map((l) => l.getAttribute('data-game-id'));

  it('column count (round 4, 155 px line): one column per day, at 1920 and 1280', () => {
    for (const size of [XL, WIDE]) {
      openWeek(realData, '2026-11-15', size, SP);
      expect(cols(cellOf(region(), '2026-11-15')), `${size.width}`).toHaveLength(1);
      cleanup();
    }
  });

  it('1920 px: every day one column, every game in tip-off order, no label ends the column', () => {
    const el = openWeek(realData, '2026-11-15', XL, SP);
    for (const date of shownDates()) {
      const games = realData.byDate.get(date!) ?? [];
      if (!games.length) continue;
      const c = cols(cellOf(el.container, date!));
      expect(c, date!).toHaveLength(1);
      expect(ids(c[0]!), date!).toEqual(games.map((g) => g.gameId));
      expect([...c[0]!.querySelectorAll('.ck-tlabel, [data-game-id]')].at(-1)!.matches('[data-game-id]'), date!).toBe(true);
    }
  });
});

describe('TV pill and fatigue marks (league)', () => {
  it('national-TV games: pill text exactly "TV", tooltip = network names; others: empty reserved slot', () => {
    const el = openWeek(realData, '2026-11-02');
    let tv = 0;
    for (const li of region().querySelectorAll('[data-game-id]')) {
      const g = realData.games.find((x) => x.gameId === li.getAttribute('data-game-id'))!;
      const pill = li.querySelector('.ck-tv-pill');
      expect(li.querySelector('.ck-tv-slot'), g.gameId).toBeTruthy();
      if (hasNationalTv(g)) {
        tv++;
        expect(pill!.textContent).toBe('TV');
        expect(pill!.getAttribute('data-tip')).toBe(nationalTv(g).join(', '));
      } else expect(pill).toBeNull();
    }
    expect(tv).toBeGreaterThan(3);
    expect(region().textContent).not.toMatch(/ESPN|NBC|Peacock|Prime Video|NBA TV|ABC|Telemundo/);
    // the floating tooltip shows the names on hover and on focus
    const pill = el.container.querySelector<HTMLElement>('.ck-tv-pill')!;
    fireEvent.mouseOver(pill);
    expect(screen.getByRole('tooltip').textContent).toBe(pill.getAttribute('data-tip'));
    fireEvent.mouseLeave(el.container.querySelector('.ck-root')!);
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.focus(pill);
    expect(screen.getByRole('tooltip').textContent).toBe(pill.getAttribute('data-tip'));
  });

  it('fatigue (round 6): the Fatigue component under the line; the tricodes keep no yellow fill or ring; no dot, labels or bars', () => {
    const d = dataOf([
      game({ id: '0022609801', date: '2026-11-01', utc: '2026-11-01T23:00:00Z', home: TEAM.BOS, away: TEAM.NYK }),
      game({ id: '0022609802', date: '2026-11-01', utc: '2026-11-01T23:30:00Z', home: TEAM.DEN, away: TEAM.MIA }),
      game({ id: '0022609901', date: '2026-11-02', utc: '2026-11-03T00:00:00Z', home: TEAM.LAL, away: TEAM.BOS }),
      game({ id: '0022609902', date: '2026-11-02', utc: '2026-11-03T00:30:00Z', home: TEAM.DEN, away: TEAM.NYK }),
    ]);
    const one = openWeek(d, '2026-11-02');
    expect(one.container.querySelectorAll('.ck-mfx .ck-fx-b2b').length).toBeGreaterThan(0);
    expect(one.container.querySelector('.ck-fm-n1, .ck-fm-n2')).toBeNull();
    expect(one.container.querySelector('.ck-b2b-mark, .ck-b2b-label, .ck-b2b-bar')).toBeNull();
  });
});

describe('narrow widths: count grid', () => {
  it(`cutoff ${WEEK_MIN_WIDTH} px: a full-size line (155 px, round 4) just fits a 7-column cell`, () => {
    expect(CV.MONTH_LINE_WIDTH).toBe(155);
    expect(WEEK_MIN_WIDTH).toBe(1179);
    expect(CV.monthCellInner(1179)).toBeGreaterThanOrEqual(CV.MONTH_LINE_WIDTH);
    expect(CV.monthCellInner(1178)).toBeLessThan(CV.MONTH_LINE_WIDTH);
  });

  for (const width of [360, 700, 1178]) {
    it(`${width} px: count-per-day grid (month), no game lines; a day opens the list`, () => {
      const el = openWeek(realData, '2026-11-02', { width, height: 800 });
      expect(screen.getByRole('region', { name: 'Month navigator' })).toBeTruthy();
      expect(screen.queryByRole('region', { name: 'League week' })).toBeNull();
      expect(screen.getByTestId('period-title').textContent).toBe('November 2026');
      expect(el.container.querySelectorAll('[data-date] [data-game-id]')).toHaveLength(0);
      fireEvent.click(screen.getByLabelText('November 2: 15 games'));
      expect(screen.getByRole('region', { name: 'League schedule' })).toBeTruthy();
    });
  }

  it('1179 px: week view', () => {
    openWeek(realData, '2026-11-02', { width: 1179, height: 800 });
    expect(region()).toBeTruthy();
  });
});
