// @vitest-environment jsdom
// CK-137: one date format, "Sun, Dec 20" ("Dec 20" without its weekday): no day/month, day-month, "20 Dec" or
// computer date ("2026-12-20") in any view's text, tooltip or label.
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CalendarView } from '../src/components/CalendarView';
import { slateHeaderLabel } from '../src/slate/header';
import { data } from './feed';
import { NOW, said, VIEWS, XL, type Initial } from './everyView';
import { TEAM } from './synthetic';

afterEach(cleanup);

const DAY = '(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)';
const MON = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)';
const OTHER = new RegExp(`\\b${DAY} \\d|\\b\\d\\d/\\d\\d\\b|\\b\\d{1,2} ${MON}\\b|\\b\\d{4}-\\d\\d-\\d\\d\\b`);
// a line of days off names its days without the month, the owner's wording (CK-148): "Mon 21 – Tue 22 · 2 days off"
const OFF = new RegExp(`^${DAY} \\d{1,2}(?: – ${DAY} \\d{1,2})?(?:, \\d+ days? off)?$`);
const wrong = (el: HTMLElement) => [...new Set(said(el).map((s) => s.replace(/https?:\S+/g, '').trim()).filter((s) => OTHER.test(s) && !OFF.test(s)))];

describe('one date format', () => {
  it('the check itself catches the old forms and passes the new one', () => {
    for (const s of ['Sun 20/12', 'since Mon 14/12', 'Wed 18-11', 'Thu 10 Dec', '10 to 22 Dec', '29 Nov', 'last played 2026-12-02']) expect(OTHER.test(s), s).toBe(true);
    for (const s of ['Sun, Dec 20', 'Dec 10 – 22', 'Dec 28, 2026 – Jan 3, 2027', 'Mon Dec 21, 00:00', '1/2', '10-12']) expect(OTHER.test(s), s).toBe(false);
  });
  for (const [name, initial, size] of VIEWS)
    it(name, async () => {
      const el = render(<CalendarView data={data} size={size} now={NOW} timeZone="UTC" initial={initial} />).container;
      await waitFor(() => expect(el.textContent!.length).toBeGreaterThan(500));
      expect(wrong(el)).toEqual([]);
    });
  it('a zoomed stretch', async () => {
    const el = render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'calendar', teamId: TEAM.BOS, zm: { from: '2026-11-27', to: '2026-12-05' } } as Initial} />).container;
    await screen.findByTestId('zoom-title');
    expect(screen.getByTestId('zoom-title').textContent).toMatch(/^BOS · Nov 27 – Dec 5 · 9 days/);
    expect(wrong(el)).toEqual([]);
  });
  it('the team list’s map: the travel text under it', async () => {
    const el = render(<CalendarView data={data} size={XL} now={NOW} timeZone="UTC" initial={{ mode: 'team', layout: 'list', teamId: TEAM.BOS }} />).container;
    const panel = await waitFor(() => { const p = el.querySelector<HTMLElement>('[data-leg="this"]'); expect(p).not.toBeNull(); return p!; });
    expect(panel.textContent).toMatch(new RegExp(`${DAY}, ${MON} \\d{1,2} \\d\\d:\\d\\d`));
    expect(wrong(el)).toEqual([]);
  });
  it('the Slate’s header line', () => expect(slateHeaderLabel('2026-12-20')).toBe('SLATE · Sun, Dec 20 · NBA'));
});
