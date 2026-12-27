// @vitest-environment jsdom
// CK-15, CK-165, CK-190: the Slate card's game button and its links to that game; the team injury links.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { injuryUrl, useGameLinksPopup } from '../src/slate/gameLinks';
import * as gate from '../src/gate';
import { gamePages, lastTenUrl } from '../src/private/gameMenuLinks';
import * as publicGate from '../src/gate.public';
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
});

describe('a game\'s own pages (CK-165)', () => {
  const g = data.games.find((x) => x.gameId.startsWith('002') && x.startTimeUtc)!;
  const tip = Date.parse(g.startTimeUtc!);
  const HOUR = 3_600_000;
  const href = `${g.awayTeam.teamTricode}-vs-${g.homeTeam.teamTricode}`.toLowerCase();
  it('a finished game: Hoop Rotations, then NBA.com, each that game\'s own page', () => {
    expect(gamePages(g, tip + 4 * HOUR)).toEqual([
      { label: 'Hoop Rotations', url: `https://rotationkit.vercel.app/?game=${g.gameId}` },
      { label: 'NBA.com', url: `https://www.nba.com/game/${href}-${g.gameId}` },
    ]);
  });
  it('not started, or still being played: no Hoop Rotations link', () => {
    for (const now of [tip - HOUR, tip + HOUR]) expect(gamePages(g, now).map((l) => l.label)).toEqual(['NBA.com']);
  });
  it('a game whose teams are not known yet has no NBA.com page', () => {
    expect(gamePages({ ...g, homeTeam: { ...g.homeTeam, teamId: 0, teamTricode: '' } }, tip - HOUR)).toEqual([]);
  });
  it('the public site: none', () => {
    expect(publicGate.gameLinks(g, tip + 4 * HOUR)).toEqual([]);
  });
});

// CK-190: the address is the StatMuse builder's own (statmuse-builder, src/domain/url.ts: the Player box and the period)
describe('each team\'s last 10 games', () => {
  const g = data.games.find((x) => x.awayTeam.teamTricode === 'BOS' && x.homeTeam.teamTricode)!;
  const team = (tricode: string) => TEAMS.find((t) => t.tricode === tricode)!;
  it('two lines after the game\'s own pages, away first, named as on the card', () => {
    const home = team(g.homeTeam.teamTricode);
    const links = gate.gameLinks(g, 0);
    expect(links.map((l) => l.label)).toEqual(['NBA.com', 'Celtics last 10', `${home.name} last 10`]);
    expect(links[1]!.url).toBe('https://statmuse-builder.vercel.app/?player=Celtics&period=last+10+games');
    expect(links[2]!.url).toBe(lastTenUrl(home.id));
  });
  it('every team by the builder\'s own name for it', () => {
    // statmuse-builder, src/domain/options.ts, TEAMS
    const names = '76ers,Bucks,Bulls,Cavaliers,Celtics,Clippers,Grizzlies,Hawks,Heat,Hornets,Jazz,Kings,Knicks,Lakers,Magic,Mavericks,Nets,Nuggets,Pacers,Pelicans,Pistons,Raptors,Rockets,Spurs,Suns,Thunder,Timberwolves,Trail Blazers,Warriors,Wizards'.split(',');
    const asked = TEAMS.map((t) => new URL(lastTenUrl(t.id)!).searchParams);
    expect(asked.map((q) => q.get('player')).sort()).toEqual(names.sort());
    for (const q of asked) expect(q.get('period')).toBe('last 10 games');
  });
  it('an undecided team has none', () => {
    expect(gate.gameLinks({ ...g, homeTeam: { ...g.homeTeam, teamId: 0, teamTricode: '' } }, 0).map((l) => l.label)).toEqual(['Celtics last 10']);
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
  it('one per card, in the away row; it opens that game\'s links', () => {
    render(<Host data={data} date={date} />);
    const buttons = screen.getAllByTestId('game-menu');
    expect(buttons).toHaveLength(document.querySelectorAll('.ck-slate-card').length);
    for (const b of buttons) expect(b.closest('.ck-slate-row')!.getAttribute('data-side')).toBe('away');
    fireEvent.mouseOver(buttons[0]!);
    const links = [...screen.getByTestId('game-links-popup').querySelectorAll('a')];
    const id = buttons[0]!.getAttribute('data-game-links')!;
    expect(links.length).toBeGreaterThan(0);
    for (const a of links) expect(a.getAttribute('href')).toMatch(/last 10/.test(a.textContent!) ? /^https:\/\/statmuse-builder\./ : new RegExp(id));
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
    expect([...screen.getByTestId('game-links-popup').querySelectorAll('a')].map((a) => a.textContent)).toEqual(expect.arrayContaining(['NBA.com ↗', expect.stringMatching(/ last 10 ↗$/)]));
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
    expect(b.getAttribute('aria-label')).toMatch(/^Links for .+ at .+: Hoop Rotations after the game, NBA\.com, each team's last 10 games$/);
    expect(b.textContent).toBe('');
    expect([...b.children].map((c) => c.tagName.toLowerCase())).toEqual(['svg']);
  });
});
