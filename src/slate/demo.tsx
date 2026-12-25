// slate.html: the Slate's part on a page of its own, built from src/slate/ only — no calendarkit app shell.
// The tests compare it with calendarkit's Slate and check its requests, timers and storage listeners; it is also a
// working example for the gauntlet's Slate widget. URL: ?date=YYYY-MM-DD (the NBA / ET date; default today in ET)
// &width=<px> (default: the window less the page's padding) &tz=<IANA zone> &notes=0 (info-only cards) &n=<widgets>
// (that many grids of the same day, as on a whiteboard with several widgets) &copy=1 (the copy layout shown live, notes
// open for typing on a click: what the gauntlet's Slate widget shows — 2 columns, its card width; &menu=1: with each
// card's game button) &game=<gameId> (that
// game's card on its own, SlateGame: what a host mixing sports lays out itself; &game=all: every game of the night, one
// card each, in slateNight's order).

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { hoopsjunkieLink, loadCalendarData, nbaToday, localNotesStore, SlateCopy, SlateDay, SlateGame, slateCopyCardWidth, slateGames, slateNight, stripGamesOf, useGameLinksPopup, useTooltip, type CalendarData } from './index';
import { SLATE_GRID_GAP, slateCopyCup } from './kit';
import './slate.css';

const q = new URLSearchParams(location.search);
const date = q.get('date') ?? nbaToday(Date.now());
const width = Number(q.get('width') ?? innerWidth - 32);
const timeZone = q.get('tz') ?? undefined;
const notes = q.get('notes') === '0' ? undefined : localNotesStore();
const count = Math.max(1, Number(q.get('n') ?? 1));
const copy = q.get('copy') === '1';
const one = q.get('game');

/** The gauntlet's live copy (gauntlet src/slate/SlateWidget.tsx): 2 columns of calendarkit's copy card width. */
function LiveCopy({ data }: { data: CalendarData }) {
  const games = slateGames(data, date);
  const cardWidth = slateCopyCardWidth((1840 - SLATE_GRID_GAP) / 2, slateCopyCup(data, games));
  return <SlateCopy data={data} games={games} cols={Math.max(1, Math.min(2, games.length))} cardWidth={cardWidth} timeZone={timeZone} notes={notes} editNotes gameLink={hoopsjunkieLink} gameMenu={q.get('menu') === '1'} />;
}

/** Cards drawn alone, one under the other: the night's list (slateNight) with each game's start instant beside its card. */
function Alone({ data }: { data: CalendarData }) {
  const night = slateNight(data, date).filter((g) => one === 'all' || g.id === one);
  return (
    <>
      {night.map((g) => (
        <div key={g.id} data-testid="slate-alone" data-id={g.id} data-start={g.startIso ?? ''} style={{ marginBottom: 12 }}>
          <SlateGame data={data} game={g.game} timeZone={timeZone} notes={notes} width={notes ? width : undefined} gameLink={hoopsjunkieLink} gameMenu />
        </div>
      ))}
    </>
  );
}

function Widget({ data }: { data: CalendarData }) {
  const [stripGames] = useState(() => stripGamesOf(data, hoopsjunkieLink));
  const tooltip = useTooltip(stripGames);
  const links = useGameLinksPopup(data);
  return (
    <div className="ck-root ck-slate-widget" data-testid="slate-widget" style={{ width }} {...tooltip.handlers} onMouseOver={(e) => (tooltip.handlers.onMouseOver(e), links.handlers.onMouseOver(e))} onFocus={(e) => (tooltip.handlers.onFocus(e), links.handlers.onFocus(e))} onMouseLeave={() => (tooltip.handlers.onMouseLeave(), links.handlers.onMouseLeave())} onClick={(e) => (tooltip.handlers.onClick(e), links.handlers.onClick(e))}>
      {one ? <Alone data={data} /> : copy ? <LiveCopy data={data} /> : <SlateDay data={data} date={date} timeZone={timeZone} notes={notes} width={width} gameLink={hoopsjunkieLink} gameMenu />}
      {tooltip.node}
      {links.node}
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
loadCalendarData().then(
  (data) =>
    root.render(
      <StrictMode>
        {Array.from({ length: count }, (_, i) => (
          <Widget key={i} data={data} />
        ))}
      </StrictMode>,
    ),
  (e: Error) => root.render(<p style={{ color: '#e6e8ec', font: '14px system-ui' }}>Schedule not loaded: {e.message}</p>),
);
