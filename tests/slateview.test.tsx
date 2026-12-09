// @vitest-environment jsdom
// League → Slate: desktop only, its own layout next to List | Calendar; the day changes with ← / → only; Team
// views show their List while the layout is Slate; the URL carries layout=slate.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CalendarView } from '../src/components/CalendarView';
import { readUrlState } from '../src/App';
import { data, feed } from './feed';
import { goTo, pickScope } from './nav';

afterEach(cleanup);

const NOW = Date.parse('2026-11-15T15:00:00Z');
const DESKTOP = { width: 1280, height: 900 };
const open = (size = DESKTOP, initial = {}) => render(<CalendarView data={data} size={size} now={NOW} timeZone="UTC" initial={{ mode: 'league', layout: 'slate', ...initial }} />);
const cards = () => [...document.querySelectorAll<HTMLElement>('[data-testid="slate"] .ck-slate-card')].map((c) => c.dataset.gameId);
const dayGames = (d: string) => feed.games.filter((g) => g.dateEt === d && /^00[2456]/.test(g.gameId)).map((g) => g.gameId).sort();

describe('Slate view', () => {
  it('desktop only: the Slate section from 960 px (CK-48), not on tablets or phones (they show the List)', () => {
    open();
    expect(screen.getByTestId('where-slate').getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('tablist', { name: 'Layout' })).toBeNull(); // no List / Calendar switch on the Slate
    expect(cards().sort()).toEqual(dayGames('2026-11-15'));
    cleanup();
    for (const size of [{ width: 736, height: 900 }, { width: 390, height: 800 }]) {
      open(size);
      expect(screen.queryByTestId('where-slate')).toBeNull();
      expect(document.querySelector('[data-testid="slate"]')).toBeNull();
      expect(document.querySelector('[data-testid="league-list"]')).toBeTruthy();
      cleanup();
    }
  });

  it('← / → change the day (keyboard and top bar), skipping days without games; Today comes back', () => {
    open();
    const title = () => screen.getByTestId('day-title').textContent;
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(title()).toBe('Mon, Nov 16, 2026');
    expect(cards().sort()).toEqual(dayGames('2026-11-16'));
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(title()).toBe('Sat, Nov 14, 2026');
    fireEvent.click(screen.getByLabelText('Next day'));
    expect(title()).toBe('Sun, Nov 15, 2026');
    // modifiers and fields keep their own arrow keys
    fireEvent.keyDown(window, { key: 'ArrowRight', shiftKey: true });
    fireEvent.keyDown(screen.getByLabelText('TV games only'), { key: 'ArrowRight' });
    expect(title()).toBe('Sun, Nov 15, 2026');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(title()).toBe('Sun, Nov 15, 2026');
  });

  it('no week toggle, no "All teams"; the team box opens the team’s List in Schedule (CK-48) and the Slate section comes back', () => {
    open();
    expect(screen.queryByRole('tab', { name: '2 weeks' })).toBeNull();
    expect(screen.queryByTestId('all-teams')).toBeNull();
    pickScope('Atlanta Hawks');
    expect(screen.getByTestId('where-slate').getAttribute('aria-current')).toBeNull();
    expect(screen.getByTestId('where-schedule').getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('tab', { name: 'List' }).getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('[data-testid="team-list"]')).toBeTruthy();
    goTo('Slate');
    expect(document.querySelector('[data-testid="slate"]')).toBeTruthy();
    goTo('Schedule'); // Schedule comes back to the team, as it was left
    expect(document.querySelector('[data-testid="team-list"]')).toBeTruthy();
  });

  it('the URL\'s layout=slate opens it', () => {
    expect(readUrlState('?view=league&layout=slate').layout).toBe('slate');
  });
});
