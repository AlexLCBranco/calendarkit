// @vitest-environment jsdom
// CK-136: a tip-off past midnight reads "00:00", never "00:00 (+1)", in every view; hovering it gives the local date.
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CalendarView } from '../src/components/CalendarView';
import { tipoff } from '../src/data/model';
import { data } from './feed';
import { NOW, said, VIEWS, XL, type Initial } from './everyView';

afterEach(cleanup);
const ZONE = 'America/Sao_Paulo';
const marked = (el: HTMLElement) => [...new Set(said(el).filter((s) => /\([+-]\d\)/.test(s)))];
const late = data.games.filter((g) => g.dateEt === '2026-11-17' && tipoff(g, ZONE).dayOffset === 1);

describe('no "(+1)" after a late tip-off', () => {
  for (const [name, initial, size] of VIEWS)
    it(name, async () => {
      const el = render(<CalendarView data={data} size={size} now={NOW} timeZone={ZONE} initial={initial} />).container;
      await waitFor(() => expect(el.textContent!.length).toBeGreaterThan(500));
      expect(marked(el)).toEqual([]);
    });

  for (const layout of ['slate', 'list'] as const)
    it(`${layout}: a night with games past midnight, the time alone and its local date on hover`, () => {
      expect(late.length).toBeGreaterThan(0);
      const el = render(<CalendarView data={data} size={XL} now={NOW} timeZone={ZONE} initial={{ layout, date: '2026-11-17' } as Initial} />).container;
      expect(marked(el)).toEqual([]);
      for (const g of late) {
        const time = el.querySelector(`[data-game-id="${g.gameId}"] [data-testid="tipoff"]`)!;
        expect(time.textContent).toBe(tipoff(g, ZONE).time);
        expect(time.querySelector('[title]')!.getAttribute('title')).toBe(`Wed Nov 18, ${time.textContent}`);
      }
    });
});
