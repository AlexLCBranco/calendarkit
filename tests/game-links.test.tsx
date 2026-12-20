// @vitest-environment jsdom
// CK-15: the Slate card's game button and its links; the team injury links.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { gameLinks, injuryUrl, NBA_INJURY_REPORT_URL, PLAYER_PROPS_URL, useGameLinksPopup } from '../src/slate/gameLinks';
import { SlateCopy, SlateDay } from '../src/slate/SlateCard';
import { TEAMS } from '../src/data/teams';
import type { CalendarData } from '../src/data/model';
import * as kit from '../src/slate/kit';
import { data } from './feed';

afterEach(cleanup);

describe('ESPN injury pages', () => {
  it('all 30 built and well-formed, all different', () => {
    const urls = TEAMS.map((t) => injuryUrl(t.id));
    for (const [i, u] of urls.entries()) expect(u, TEAMS[i]!.tricode).toMatch(/^https:\/\/www\.espn\.com\/nba\/team\/injuries\/_\/name\/[a-z]{2,4}\/[a-z0-9]+(-[a-z0-9]+)+$/);
    expect(new Set(urls).size).toBe(30);
    expect(injuryUrl(1610612744)).toBe('https://www.espn.com/nba/team/injuries/_/name/gs/golden-state-warriors');
    expect(injuryUrl(0)).toBeUndefined();
  });
  it('a game: props, away injuries, home injuries, the official report', () => {
    expect(gameLinks(1610612738, 1610612743).map((l) => l.label)).toEqual(['Player props', 'BOS injuries', 'DEN injuries', 'Official NBA injury report']);
    expect(gameLinks(1610612738, 1610612743)[0]!.url).toBe(PLAYER_PROPS_URL);
    expect(NBA_INJURY_REPORT_URL).toMatch(/^https:\/\/official\.nba\.com\/nba-injury-report/);
  });
});

function Host({ data, date }: { data: CalendarData; date: string }) {
  const pop = useGameLinksPopup(data);
  return (
    <div {...pop.handlers}>
      <SlateDay data={data} date={date} width={1840} timeZone="UTC" gameMenu />
      {pop.node}
    </div>
  );
}

describe('the button', () => {
  const date = [...data.byDate.keys()].sort()[12]!;
  it('one per card, in the away row; it opens the 4 links', () => {
    render(<Host data={data} date={date} />);
    const buttons = screen.getAllByTestId('game-menu');
    expect(buttons).toHaveLength(document.querySelectorAll('.ck-slate-card').length);
    for (const b of buttons) expect(b.closest('.ck-slate-row')!.getAttribute('data-side')).toBe('away');
    fireEvent.mouseOver(buttons[0]!);
    const links = [...screen.getByTestId('game-links-popup').querySelectorAll('a')];
    expect(links).toHaveLength(4);
    for (const a of links) expect(a.getAttribute('target')).toBe('_blank');
  });
  it('not without gameMenu: a copy (the images of calendarkit), the Slate', () => {
    render(<SlateCopy data={data} games={data.byDate.get(date)!} cols={2} cardWidth={500} timeZone="UTC" />);
    expect(screen.queryAllByTestId('game-menu')).toHaveLength(0);
    cleanup();
    render(<SlateDay data={data} date={date} width={1840} timeZone="UTC" />);
    expect(screen.queryAllByTestId('game-menu')).toHaveLength(0);
  });
  it('a copy shown live with gameMenu (the whiteboard): one per card, in the away row, the same button as on the Slate; it opens the links', () => {
    const games = data.byDate.get(date)!;
    const markup = (root: ParentNode) => [...root.querySelectorAll('[data-testid="game-menu"]')].map((b) => b.outerHTML);
    const slate = markup(render(<SlateDay data={data} date={date} width={1840} timeZone="UTC" gameMenu />).container);
    cleanup();
    function CopyHost() {
      const pop = useGameLinksPopup(data);
      return (
        <div {...pop.handlers}>
          <SlateCopy data={data} games={games} cols={2} cardWidth={500} timeZone="UTC" gameMenu />
          {pop.node}
        </div>
      );
    }
    const { container } = render(<CopyHost />);
    const buttons = screen.getAllByTestId('game-menu');
    expect(buttons).toHaveLength(games.length);
    expect(buttons.map((b) => b.closest('[data-game-id]')!.getAttribute('data-game-id'))).toEqual(games.map((g) => g.gameId));
    for (const b of buttons) {
      expect(b.closest('.ck-slate-row')!.getAttribute('data-side')).toBe('away');
      expect(b.parentElement!.className).toBe('ck-slate-at');
    }
    expect(markup(container)).toEqual(slate);
    fireEvent.mouseOver(buttons[0]!);
    expect(screen.getByTestId('game-links-popup').querySelectorAll('a')).toHaveLength(4);
  });
});

// CK-119: a small down arrow in a box; for the gauntlet (GT-76) the arrow is the button's own child element
describe('the kit\'s button', () => {
  it('is exported with the card, has data-game-links and its name, and holds only the arrow', () => {
    const date = [...data.byDate.keys()].sort()[12]!;
    const g = data.byDate.get(date)![0]!;
    const { container } = render(<kit.SlateCopy data={data} games={[g]} cols={1} cardWidth={700} timeZone="UTC" gameMenu />);
    const b = container.querySelector('button.ck-game-menu')!;
    expect(b.getAttribute('data-game-links')).toBe(g.gameId);
    expect(b.getAttribute('data-testid')).toBe('game-menu');
    expect(b.getAttribute('aria-label')).toMatch(/^Links for .+ at .+: player props, injuries$/);
    expect(b.textContent).toBe('');
    expect([...b.children].map((c) => c.tagName.toLowerCase())).toEqual(['svg']);
  });
});
