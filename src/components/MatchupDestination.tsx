// The matchup page (CK-62): opened by a press on the "@" of any game, it shows that game's two teams'
// schedules over the same 14 days. Its own state: the game and the first day on show (the arrows move it 7 days). The
// shell keeps the game in the address and the page in history (reload, shared link, back / forward).

import { useEffect, useMemo, useState, type RefObject } from 'react';
import { addDays, teamLabel } from '../data/model';
import { MATCHUP_DAYS, MATCHUP_STEP, matchupDays, matchupFrom } from '../data/matchup';
import { capturePixelRatio, copyElement, COPY_PIXEL_RATIO } from './copyAsImage';
import { usePageKey } from './PageKey';
import { DestinationFrame, type DestinationApi, type DestinationProps } from './destination';
import { PageRow } from './Header';
import { MatchupLanes, MatchupLists } from './MatchupView';
import { Segmented } from './Segmented';
import { PeriodNav } from './PeriodNav';
import { fmtDate, fmtRange } from './widget';

/** The page: the game that opened it and the first day on show. */
export interface MatchupPage {
  game: string;
  from: string;
}

export interface MatchupApi extends DestinationApi {
  /** The page on show (none: no game yet). */
  page: MatchupPage | undefined;
  /** A game's "@": its two teams around its day. */
  open: (gameId: string) => void;
  /** Back / forward, a reload: the page as it was. */
  restore: (page: MatchupPage | undefined) => void;
  /** What makes a new page (the game) and a step (the first day). */
  keys: () => [string, string];
}

/** "SAS @ BOS". */
export const matchupName = (away: string, home: string) => `${away} @ ${home}`;

export function MatchupDestination(p: DestinationProps & { initial?: { game: string; from?: string }; api: RefObject<MatchupApi | undefined> }) {
  const { active, data, size, now, today, timeZone, root, slots, gameLink, rendered, state, update } = p;
  // List (the two lists side by side, what the page opens on: CK-155) or Calendar (the two lanes); in the address, kept
  // for the next "@"
  const view = state.layout === 'calendar' ? 'calendar' : 'list';
  const byId = useMemo(() => new Map(data.games.map((g) => [g.gameId, g])), [data]);
  const [page, setPage] = useState<MatchupPage | undefined>(() => {
    const g = p.initial && byId.get(p.initial.game);
    return g ? { game: g.gameId, from: p.initial!.from && /^\d{4}-\d{2}-\d{2}$/.test(p.initial!.from) ? p.initial!.from : matchupFrom(g.dateEt) } : undefined;
  });
  const game = page && byId.get(page.game);
  const days = useMemo(() => (page ? matchupDays(page.from) : []), [page]);
  useEffect(() => rendered());
  usePageKey(p.pageKey, active, !game ? undefined : view === 'list' ? 'matchup-list' : 'matchup-calendar');

  const name = game ? matchupName(teamLabel(game.awayTeam), teamLabel(game.homeTeam)) : 'Matchup';
  p.api.current = {
    page,
    open: (id) => {
      const g = byId.get(id);
      if (g) setPage({ game: id, from: matchupFrom(g.dateEt) });
    },
    restore: (pg) => setPage(pg && byId.has(pg.game) ? pg : undefined),
    keys: () => [page?.game ?? '', page?.from ?? ''],
    lookingAt: () => game?.dateEt ?? today,
    label: () => `${name} · ${days.length ? fmtRange(days[0]!, days.at(-1)!) : ''}`,
    copy: (button, out) => {
      const node = root.current?.querySelector<HTMLElement>('[data-testid="matchup-lanes"], [data-testid="matchup-lists"]');
      if (!node) return Promise.reject(new Error('the matchup is not on screen yet'));
      button.dataset.captured = `${node.scrollWidth}x${node.scrollHeight}@${capturePixelRatio(node.scrollWidth, node.scrollHeight, COPY_PIXEL_RATIO)}`;
      return copyElement(node, 1, undefined, out);
    },
    selKind: undefined,
  };

  if (!active) return null;
  const step = (n: number) => page && setPage({ ...page, from: addDays(page.from, n) });
  return (
    <DestinationFrame
      slots={slots}
      what={
        <PageRow label="What" className=" ck-prow-what">
          <span className="ck-matchup-title" data-testid="matchup-title" title={game ? fmtDate(game.dateEt, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : undefined}>
            {name}
            {game && <span className="ck-matchup-when"> · {fmtDate(game.dateEt, { weekday: 'short', month: 'short', day: 'numeric' })}</span>}
          </span>
        </PageRow>
      }
      sub={
        <PageRow label="How">
          <Segmented label="Matchup view" value={view} options={[['list', 'List'], ['calendar', 'Calendar']]} onChange={(v) => update({ layout: v })} />
        </PageRow>
      }
      date={
        page && (
          <div className="ck-period-wrap ck-date-block" data-testid="date-block">
            <PeriodNav title={fmtRange(page.from, addDays(page.from, MATCHUP_DAYS - 1))} titleClass=" ck-nav-range" unit="week" onPrev={() => step(-MATCHUP_STEP)} onNext={() => step(MATCHUP_STEP)} prevDisabled={false} nextDisabled={false} />
          </div>
        )
      }
    >
      {game && view === 'list' ? (
        <MatchupLists data={data} game={game} days={days} size={size} now={now} today={today} timeZone={timeZone} gameLink={gameLink} />
      ) : game ? <MatchupLanes data={data} game={game} days={days} size={size} now={now} today={today} timeZone={timeZone} gameLink={gameLink} /> : <p className="ck-empty">This game isn’t in the schedule.</p>}
    </DestinationFrame>
  );
}
