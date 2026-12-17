// CK-101: the small map in the Slate page's right-hand panel — the night's arenas lit (yellow: a team on a back-to-back),
// and each back-to-back team's trip since last night drawn (pink: the away side tonight, green: the home side). Hover a
// dot for the game. No panel, no legend lines, no focus: the League List's map (LeagueMap) has those. Own chunk (the
// basemap), loaded only when the panel has room for it; never copied (TravelMap is data-capture-exclude).

import { useMemo } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { CalendarData } from '../data/model';
import { mapGames } from './LeagueMap';
import { placed, TravelMap, type FocusLine } from './TravelMap';
import { gameTravel } from './travel';

/** The night's back-to-back trips: per team on the 2nd night, last night's arena → tonight's (same arena: no line). */
export function b2bLines(data: CalendarData, games: readonly ScheduleGame[]): FocusLine[] {
  const out: FocusLine[] = [];
  for (const g of games) {
    const tv = gameTravel(data, g);
    if (!placed(tv.loc)) continue;
    for (const t of tv.teams) {
      const p = t.prev;
      if (!p || p.rest !== 1 || p.stays || !placed(p.loc)) continue;
      out.push({ key: `${g.gameId}:${t.teamId}`, color: t.side === 'away' ? 'a' : 'b', kind: 'prev', from: p.loc, to: tv.loc, miles: p.miles });
    }
  }
  return out;
}

export default function SlateMap({ data, games, width, timeZone }: { data: CalendarData; games: readonly ScheduleGame[]; width: number; timeZone?: string }) {
  const dots = useMemo(() => mapGames(data, games), [data, games]);
  const lines = useMemo(() => b2bLines(data, games), [data, games]);
  return (
    <div className="ck-slate-side-map" data-testid="slate-side-map" data-b2b-lines={lines.length}>
      <TravelMap data={data} width={width} pinned={false} dots={dots} dayLines={lines} bare timeZone={timeZone} testId="slate-map" label="Where tonight's games are played" legend={null} idle={null} />
      <div className="ck-slate-side-key">
        <span className="ck-map-pin ck-map-key-b2b" aria-hidden="true" /> B2B · lines: trips since last night · hover a dot for the game
      </div>
    </div>
  );
}
