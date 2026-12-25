// Cup › Bracket: the real knockout bracket, live. West quarterfinals → semifinal → the Final ← East semifinal ←
// quarterfinals, the trophy in the middle. Every game says its night and local tip-off, its arena (HOST on the home
// team), a countdown until tip-off, then LIVE with the score so far (CK-21's live scores), then the final; the winner
// lights up in its team colour and so does its line to the next round. Nothing picked: the bracket is
// src/data/cupLive.ts (the feed's matchups and results; before the feed has them, today's seeds, marked projected),
// drawn by CupKnockout.tsx (a past Cup's too, CK-164).

import { atMark, NEUTRAL_MARK, neutralProps } from '../slate/matchupLink';
import { useEffect, useMemo, useState } from 'react';
import { countdown, liveBracket, roundDates, type LiveMatch, type LiveSide } from '../data/cupLive';
import { BRACKET_KEYS, type BracketKey } from '../data/cupBracket';
import { prizeLines } from '../data/cupPrize';
import type { GameLive } from '../data/odds';
import { cupRound, tipoff, type CalendarData } from '../data/model';
import { TEAM_BY_ID } from '../data/teams';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { GameLink } from '../slate/links';
import { LiveLabel, useLive } from '../slate/live';
import { TipTime } from '../slate/parts';
import { fmtDay, KO_ROUND, KoBracket, KoCard, tri, type KoResults, type KoTeam } from './CupKnockout';
import { useFillWindow } from './useFillWindow';

export interface CupLiveBracketProps {
  data: CalendarData;
  gameLink?: GameLink;
  timeZone?: string;
}

const isKo = (g: ScheduleGame) => {
  const r = cupRound(g);
  return r === 'qf' || r === 'sf' || r === 'final';
};

export default function CupLiveBracket({ data, gameLink, timeZone }: CupLiveBracketProps) {
  const ko = useMemo(() => data.games.filter(isKo), [data]);
  const now = useClock();
  // each knockout game as it stands now (live score; ESPN's final before the morning snapshot has it)
  const [lives, setLives] = useState<ReadonlyMap<string, { game: ScheduleGame; live?: GameLive }>>(() => new Map());
  const games = useMemo(() => ko.map((g) => lives.get(g.gameId)?.game ?? g), [ko, lives]);
  const b = useMemo(() => liveBracket(data, games), [data, games]);
  const dates = useMemo(() => roundDates(ko), [ko]);
  const prize = prizeLines(Number(data.seasonYear.slice(0, 4)));
  const fill = useFillWindow(true);
  const liveOf = (m: LiveMatch) => (m.game ? lives.get(m.game.gameId)?.live : undefined);
  // the next game to tip off: gold
  const next = useMemo(() => Object.values(b.matches).filter((m) => m.game?.startTimeUtc && m.a && m.b && !m.winner && Date.parse(m.game.startTimeUtc) > now).sort((x, y) => Date.parse(x.game!.startTimeUtc!) - Date.parse(y.game!.startTimeUtc!))[0], [b, now]);
  const results = useMemo(() => Object.fromEntries(BRACKET_KEYS.map((k) => [k, { winner: b.matches[k].winner, live: !!(b.matches[k].game && lives.get(b.matches[k].game!.gameId)?.live) }])) as KoResults, [b, lives]);
  const m = b.matches;
  const match = (k: BracketKey) => <Match m={m[k]} live={liveOf(m[k])} now={now} next={next?.key === k} waiting={WAITING[k]} gameLink={gameLink} timeZone={timeZone} />;
  const champ = b.champion;
  const fGame = m.F.game;
  const projected = Object.values(m).some((x) => x.projected);
  return (
    <section className="ck-lb-page" ref={fill} aria-label="NBA Cup knockout bracket" data-testid="cup-bracket">
      <header className="ck-lb-head">
        <h2 className="ck-cup-title">NBA Cup · Knockout bracket</h2>
        <span className="ck-lb-status" data-testid="lb-status">
          {champ ? `${TEAM_BY_ID.get(champ)?.name ?? tri(champ)} win the Cup` : next ? (
            <>
              Next up:{' '}
              <b>
                {tri(next.game!.awayTeam.teamId)} <span {...neutralProps(next.round === 'F' || next.game!.isNeutral)}>{next.round === 'F' ? NEUTRAL_MARK : atMark(next.game)}</span> {tri(next.game!.homeTeam.teamId)}
              </b>{' '}
              in{' '}
              <b className="ck-lb-countdown" data-testid="lb-next-countdown">
                {countdown(Date.parse(next.game!.startTimeUtc!), now)}
              </b>
            </>
          ) : (
            'Knockout rounds under way'
          )}
        </span>
        {projected && (
          <span className="ck-lb-projected" data-testid="lb-projected" title="The schedule doesn't have the quarterfinal teams yet: these are the seeds if group play ended today">
            Projected from today's group standings
          </span>
        )}
      </header>
      <KoBracket
        results={results}
        dates={dates}
        prize={prize}
        match={match}
        champion={champ}
        champText={
          champ ? (
            `${data.seasonYear.slice(0, 4)} NBA Cup champions`
          ) : (
            <>
              <span className="ck-lb-champ-q">Who lifts it?</span>
              {fGame?.startTimeUtc && (
                <span className="ck-lb-champ-what" data-testid="lb-final-countdown">
                  Crowned in {countdown(Date.parse(fGame.startTimeUtc), now)}
                </span>
              )}
            </>
          )
        }
      />
      {ko.map((g) => (
        <LiveProbe key={g.gameId} g={g} now={now} onChange={setLives} />
      ))}
    </section>
  );
}

/** Watches one knockout game's live score (no output): what it learns goes into the bracket's map. */
function LiveProbe({ g, now, onChange }: { g: ScheduleGame; now: number; onChange: (f: (m: ReadonlyMap<string, { game: ScheduleGame; live?: GameLive }>) => ReadonlyMap<string, { game: ScheduleGame; live?: GameLive }>) => void }) {
  const lg = useLive(g, now);
  useEffect(() => {
    onChange((m) => {
      const old = m.get(g.gameId);
      if (old?.game === lg.game && old?.live === lg.live) return m;
      if (!old && lg.game === g && !lg.live) return m;
      return new Map(m).set(g.gameId, lg);
    });
  }, [g, lg, onChange]);
  return null;
}

/** The time now, a tick every 30 s (the countdowns; which games are worth watching live). */
function useClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** What a game says where its teams aren't known yet. */
const WAITING: Partial<Record<BracketKey, [string, string]>> = {
  'SF-West': ['West QF 1 winner', 'West QF 2 winner'],
  'SF-East': ['East QF 1 winner', 'East QF 2 winner'],
  F: ['West champion', 'East champion'],
};

function Match({ m, live, now, next, waiting, gameLink, timeZone }: { m: LiveMatch; live?: GameLive; now: number; next: boolean; waiting?: [string, string]; gameLink?: GameLink; timeZone?: string }) {
  const g = m.game;
  const set = !!m.a && !!m.b;
  const state = m.winner !== undefined ? 'final' : live ? 'live' : set ? 'upcoming' : 'tbd';
  const t = g && tipoff(g, timeZone);
  const liveScore = (s: LiveSide) => (live && g ? (g.homeTeam.teamId === s.teamId ? live.home : live.away) : undefined);
  const status =
    state === 'final' ? (
      <span className="ck-lb-final">{g?.statusText && /final/i.test(g.statusText) ? g.statusText : 'Final'}</span>
    ) : state === 'live' && live ? (
      <LiveLabel live={live} />
    ) : g?.startTimeUtc && set ? (
      <span className="ck-lb-countdown" data-testid="lb-countdown">
        in {countdown(Date.parse(g.startTimeUtc), now)}
      </span>
    ) : null;
  const venue = m.round === 'F' ? (g?.arenaName ? `Neutral · ${g.arenaName}${g.arenaCity ? `, ${g.arenaCity}` : ''}` : 'Neutral site') : g?.arenaName && set ? `${g.arenaName}${g.arenaCity ? `, ${g.arenaCity}` : ''}` : m.host !== undefined ? `At ${tri(m.host)}` : 'Venue TBD';
  const team = (s: LiveSide | undefined, i: 0 | 1): KoTeam | undefined => {
    if (!s) return undefined;
    const score = m.score?.[i] ?? liveScore(s);
    return { teamId: s.teamId, seed: s.seed?.seed, wildCard: s.seed?.wildCard, group: s.seed?.group, line: s.line, score, lead: !!live && score !== undefined && score > (liveScore(i ? m.a! : m.b!) ?? Infinity) };
  };
  return (
    <KoCard
      id={m.key}
      state={state}
      teams={[team(m.a, 0), team(m.b, 1)]}
      waiting={waiting}
      winner={m.winner}
      host={m.host}
      next={next}
      projected={m.projected}
      url={g && set && gameLink ? gameLink(g) : undefined}
      gameId={g && set ? g.gameId : undefined}
      when={
        <>
          {KO_ROUND[m.round]}
          {g && ` · ${fmtDay(g.dateEt)}`}
          {t && !t.tbd && <> · <TipTime tip={t} /></>}
        </>
      }
      status={status}
      venue={venue}
    />
  );
}
