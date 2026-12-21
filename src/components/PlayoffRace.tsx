// Standings › Playoff race: West and East side by side, every team against the two lines — "Straight to the playoffs"
// after 6th, "Last play-in spot" after 10th — with its games from each line, games left, last 5, next 3 and the games
// it still plays against the others in its race; the teams within RACE_GAP games of a line are lit. Under the tables,
// the tie-breakers in plain words with a real tie from the table. The numbers are src/data/playoffRace.ts.

import { atMark, neutralProps } from '../slate/matchupLink';
import type { ReactNode } from 'react';
import { dateFormat, finalScore, overtime, tipoff } from '../data/model';
import { gapText, LINE_SEED, LINE_TEXT, playoffRace, RACE_GAP, RACE_LAST, RACE_LINES, RACE_NEXT, tieExample, TIE_DRAW, TIE_MANY, TIE_STEPS, type RaceLine, type RaceTeam } from '../data/playoffRace';
import { fmtRec, type SeededTeam, type Standings } from '../data/standings';
import { LogoImg, triBadge } from '../gate';
import { TEAM_BY_ID, type Conference } from '../data/teams';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { useHoverPopup } from '../slate/hoverPopup';
import type { GameLink } from '../slate/links';
import { CellGamesList } from './StandingsGames';
import './styles/race.css';

export interface PlayoffRaceProps {
  standings: Standings;
  /** The schedule as of the table (a past date: gamesAsOf). */
  games: readonly ScheduleGame[];
  gameLink?: GameLink;
  timeZone?: string;
  /** "today", "on Dec 5": the table's day, for the tie example. */
  when: string;
  seedCell: (t: SeededTeam) => ReactNode;
  teamCell: (t: SeededTeam) => ReactNode;
}

const RACE_ATTR = 'data-race-games';
const COLS = 9;
const day = (d: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${d}T12:00:00Z`));
const LINE_HEAD: Record<RaceLine, [string, string]> = {
  playoffs: ['Top 6', `Games from the line after ${LINE_SEED.playoffs}th: “${LINE_TEXT.playoffs}”`],
  playin: ['Top 10', `Games from the line after ${LINE_SEED.playin}th: “${LINE_TEXT.playin}”`],
};

export default function PlayoffRace({ standings, games, gameLink, timeZone, when, seedCell, teamCell }: PlayoffRaceProps) {
  const race = playoffRace(standings, games);
  const byTeam = new Map([...race.West, ...race.East].map((r) => [r.team.teamId, r]));
  const pop = useHoverPopup(
    RACE_ATTR,
    (v) => {
      const r = byTeam.get(Number(v));
      return r ? <CellGamesList teamId={r.team.teamId} title={r.raceGames.length === 1 ? 'game left against its race' : 'games left against its race'} games={r.raceGames} gameLink={gameLink} timeZone={timeZone} /> : null;
    },
    { className: 'ck-series-pop ck-st-games-pop', label: 'Race games', testId: 'race-games-popup', pin: true },
  );
  const ex = tieExample(standings);
  return (
    <div className="ck-race" data-testid="playoff-race" {...pop.handlers}>
      <div className="ck-st-pair">
        {(['West', 'East'] as const).map((c) => (
          <RaceTable key={c} conf={c} rows={race[c]} gameLink={gameLink} timeZone={timeZone} seedCell={seedCell} teamCell={teamCell} />
        ))}
      </div>
      <div className="ck-race-ties" data-testid="race-tiebreak">
        <p className="ck-race-ties-head">
          <b>Two teams with the same record?</b> The NBA looks at these, in order, until one is ahead:
        </p>
        <ol data-testid="race-tie-steps">
          {TIE_STEPS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="ck-race-ties-more">
          {TIE_DRAW} {TIE_MANY}
        </p>
        <p className="ck-race-example" data-testid="race-tie-example" data-teams={ex?.teams.map((t) => t.tricode).join(',')} data-step={ex?.step}>
          <b>{when[0]!.toUpperCase() + when.slice(1)}:</b> {ex ? ex.text : 'no two teams have the same record.'}
        </p>
        <p className="ck-race-key">
          Lit: within {RACE_GAP} games of a line, the race. Race games: the games left against teams in the same race — they count double (one wins, one loses). An outlined next game is one of them.
        </p>
      </div>
      {pop.node}
    </div>
  );
}

function RaceTable({ conf, rows, gameLink, timeZone, seedCell, teamCell }: { conf: Conference; rows: RaceTeam[]; gameLink?: GameLink; timeZone?: string; seedCell: PlayoffRaceProps['seedCell']; teamCell: PlayoffRaceProps['teamCell'] }) {
  return (
    <table className="ck-st-table ck-race-table" data-conference={conf} data-testid="race-table">
      <thead>
        <tr className="ck-st-groups">
          <th colSpan={COLS} className="ck-st-conf">
            {conf}ern Conference
          </th>
        </tr>
        <tr className="ck-st-cols">
          <th className="ck-st-seed">Seed</th>
          <th className="ck-st-team">Team</th>
          <th data-tip="Record">W-L</th>
          {RACE_LINES.map((l) => (
            <th key={l} data-tip={LINE_HEAD[l][1]}>
              {LINE_HEAD[l][0]}
            </th>
          ))}
          <th data-tip="Regular-season games left">Left</th>
          <th data-tip={`Last ${RACE_LAST} results, newest at the right`}>Last {RACE_LAST}</th>
          <th data-tip={`Next ${RACE_NEXT} games`}>Next {RACE_NEXT}</th>
          <th className="ck-race-twoline" data-tip="Games left against teams in the same race: they count double">
            Race
            <br />
            games
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.flatMap((r) => {
          const t = r.team;
          const out = [
            <tr key={t.teamId} data-team={t.tricode} data-seed={t.seed} data-zone={r.zone} data-race={r.races.join(' ')} className={`ck-st-row ck-race-row ck-race-zone-${r.zone}${r.races.length ? ' ck-race-in' : ' ck-race-off'}`}>
              <td className="ck-st-seed">{seedCell(t)}</td>
              <td className="ck-st-team">
                <span className="ck-race-teamcell">
                  {teamCell(t)}
                  {r.zone === 'playin' && (
                    <span className="ck-race-playin" data-testid="race-playin">
                      Play-in
                    </span>
                  )}
                </span>
              </td>
              <td>{fmtRec(t)}</td>
              {RACE_LINES.map((l) => (
                <td key={l} data-col={l}>
                  <span className={`ck-race-gap ${r.gaps[l] > 0 ? 'ck-st-good' : r.gaps[l] < 0 ? 'ck-st-bad' : ''}${r.races.includes(l) ? '' : ' ck-race-far'}`} data-gap={r.gaps[l]} data-testid="race-gap">
                    {gapText(r.gaps[l])}
                  </span>
                </td>
              ))}
              <td data-col="left">{r.left}</td>
              <td data-col="last">
                <span className="ck-race-games">
                  {r.last.map((g) => (
                    <Result key={g.gameId} g={g} teamId={t.teamId} gameLink={gameLink} />
                  ))}
                </span>
              </td>
              <td data-col="next">
                <span className="ck-race-games">
                  {r.next.map((g) => (
                    <Next key={g.gameId} g={g} teamId={t.teamId} race={r.raceGames.includes(g)} gameLink={gameLink} timeZone={timeZone} />
                  ))}
                  {!r.next.length && '—'}
                </span>
              </td>
              <td data-col="race">
                {r.races.length ? (
                  <span className="ck-st-games" {...{ [RACE_ATTR]: String(t.teamId) }} tabIndex={0} role="button" aria-label={`${t.tricode}: games left against its race`} data-testid="race-count">
                    {r.raceGames.length}
                  </span>
                ) : (
                  <span className="ck-race-far">—</span>
                )}
              </td>
            </tr>,
          ];
          for (const l of RACE_LINES)
            if (t.seed === LINE_SEED[l])
              out.push(
                <tr key={`line-${l}`} className={`ck-race-line ck-race-line-${l}`} data-testid="race-line" data-line={l}>
                  <td colSpan={COLS}>
                    <span className="ck-race-line-text">▲ {LINE_TEXT[l]}</span>
                  </td>
                </tr>,
              );
          return out;
        })}
      </tbody>
    </table>
  );
}

function Result({ g, teamId, gameLink }: { g: ScheduleGame; teamId: number; gameLink?: GameLink }) {
  const r = finalScore(g, teamId);
  if (!r) return null;
  const home = g.homeTeam.teamId === teamId;
  const opp = TEAM_BY_ID.get(home ? g.awayTeam.teamId : g.homeTeam.teamId)?.tricode ?? '';
  const ot = overtime(g);
  const title = `${day(g.dateEt)} · ${r.win ? 'W' : 'L'} ${r.score}–${r.oppScore}${ot ? ` ${ot}` : ''} ${atMark(g, home)} ${opp}`;
  const cls = `ck-race-res ${r.win ? 'ck-race-w' : 'ck-race-l'}`;
  const url = gameLink?.(g);
  return url ? (
    <a className={cls} href={url} target="_blank" rel="noopener noreferrer" title={title} data-testid="race-last" data-game-id={g.gameId}>
      {r.win ? 'W' : 'L'}
    </a>
  ) : (
    <span className={cls} title={title} data-testid="race-last" data-game-id={g.gameId}>
      {r.win ? 'W' : 'L'}
    </span>
  );
}

function Next({ g, teamId, race, gameLink, timeZone }: { g: ScheduleGame; teamId: number; race: boolean; gameLink?: GameLink; timeZone?: string }) {
  const home = g.homeTeam.teamId === teamId;
  const oppId = home ? g.awayTeam.teamId : g.homeTeam.teamId;
  const opp = TEAM_BY_ID.get(oppId)?.tricode ?? '';
  const at = atMark(g, home);
  const title = `${day(g.dateEt)} · ${at} ${opp} · ${tipoff(g, timeZone).label}${race ? ' · a race game: counts double' : ''}`;
  const body = (
    <>
      <span className="ck-race-at" {...neutralProps(g.isNeutral)}>{at}</span>
      <LogoImg teamId={oppId} size={14} beside />
      <span {...triBadge(oppId)}>{opp}</span>
    </>
  );
  const cls = `ck-race-next${race ? ' ck-race-next-race' : ''}`;
  const url = gameLink?.(g);
  return url ? (
    <a className={cls} href={url} target="_blank" rel="noopener noreferrer" title={title} data-testid="race-next" data-game-id={g.gameId} data-race-game={race || undefined}>
      {body}
    </a>
  ) : (
    <span className={cls} title={title} data-testid="race-next" data-game-id={g.gameId} data-race-game={race || undefined}>
      {body}
    </span>
  );
}
