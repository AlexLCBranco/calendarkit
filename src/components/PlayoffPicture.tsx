// Standings › "If the season ended today": the play-in and the playoff bracket filled from the table on show — West's
// play-in and rounds → the Finals ← East's — between the two conference tables, so table and bracket are on one screen.
// Click a team to send it through (again: take it back); only picks, no scores. The bracket itself is
// src/data/playoffPicture.ts.

import type { ReactNode } from 'react';
import { pickWinner, playoffPicture, type PlayoffKey, type PlayoffMatch, type PlayoffPicks, type PlayoffSide } from '../data/playoffPicture';
import type { Standings } from '../data/standings';
import { TEAM_BY_ID, teamLogo, type Conference } from '../data/teams';
import './styles/playoff.css';

export interface PlayoffPictureProps {
  standings: Standings;
  picks: PlayoffPicks;
  onPicks: (picks: PlayoffPicks) => void;
  /** The saved scenarios line, given the bracket picks on screen; none: no scenarios line. */
  scenarios?: (picks: PlayoffPicks) => ReactNode;
  /** The standings simulator (CK-99), while the regular season is on: its switch, its panel of games left (in place of
      the play-in rules while on), and whether anything is simulated (Reset clears it too). */
  sim?: { on: boolean; onOn: (on: boolean) => void; panel: ReactNode; changed: boolean; onReset: () => void };
  /** A conference's table, beside its half of the bracket; `out`: the teams the play-in picks sent home. */
  table: (conf: Conference, out: ReadonlySet<number>, inAs: ReadonlyMap<number, number>) => ReactNode;
}

const PLAY_IN_LABELS = { '78': '7 v 8 · the winner is seed 7', '910': '9 v 10 · the loser is out', '8': 'Last game · the winner is seed 8' } as const;

export default function PlayoffPicture({ standings, picks, onPicks, scenarios, sim, table }: PlayoffPictureProps) {
  const p = playoffPicture(standings, picks);
  const m = p.matches;
  const click = (key: PlayoffKey, teamId: number) => onPicks(pickWinner(standings, p.picks, key, teamId));
  const match = (key: PlayoffKey, wait: [string, string], label?: string) => <Match key={key} m={m[key]} wait={wait} label={label} onPick={click} />;
  const col = (title: string, children: ReactNode, cls = '') => (
    <div className={`ck-po-col${cls}`}>
      <span className="ck-po-round">{title}</span>
      <div className="ck-po-games">{children}</div>
    </div>
  );
  const side = (c: Conference) => {
    const cols = [
      col('Play-in', <>{match(`PI-${c}-78`, ['7th', '8th'], PLAY_IN_LABELS['78'])}{match(`PI-${c}-910`, ['9th', '10th'], PLAY_IN_LABELS['910'])}{match(`PI-${c}-8`, ['7/8 loser', '9/10 winner'], PLAY_IN_LABELS['8'])}</>, ' ck-po-col-playin'),
      col('First round', <>{match(`R1-${c}-1`, ['Seed 1', 'Seed 8'])}{match(`R1-${c}-2`, ['Seed 4', 'Seed 5'])}{match(`R1-${c}-3`, ['Seed 3', 'Seed 6'])}{match(`R1-${c}-4`, ['Seed 2', 'Seed 7'])}</>),
      col('Semifinals', <>{match(`R2-${c}-1`, ['1/8 winner', '4/5 winner'])}{match(`R2-${c}-2`, ['3/6 winner', '2/7 winner'])}</>),
      col(`${c} finals`, match(`CF-${c}`, ['Semi winner', 'Semi winner'])),
    ];
    return c === 'West' ? cols : cols.reverse();
  };
  const tables = (c: Conference) => {
    const inAs = new Map<number, number>();
    for (const s of p.seeds[c].slice(6)) if (s) inAs.set(s.teamId, s.seed);
    return (
      <div className="ck-po-table" data-testid="po-table" data-conference={c}>
        {table(c, new Set(p.out[c]), inAs)}
      </div>
    );
  };
  const champ = p.champion;
  const champTeam = champ ? TEAM_BY_ID.get(champ) : undefined;
  return (
    <div className={`ck-po${sim?.on ? ' ck-po-sim' : ''}`} data-testid="playoff-picture" data-picks={p.picks.size} data-sim={sim?.on || undefined}>
      {tables('West')}
      <div className="ck-po-mid">
        <div className="ck-po-top">
          {sim && (
            <button type="button" className="ck-today ck-po-simtoggle" role="switch" aria-checked={sim.on} data-testid="sim-toggle" data-capture-exclude="true" title={sim.on ? 'Back to the real table' : 'Change the table yourself: drag teams, or pick the winners of the games left'} onClick={() => sim.onOn(!sim.on)}>
              Simulate
            </button>
          )}
          <span className="ck-po-hint">{sim?.on ? 'Drag teams in the tables, or pick winners below · click a team in the bracket to send it through' : 'Click a team to send it through; click it again to take it back · H = home court'}</span>
          {scenarios?.(p.picks)}
          <button type="button" className="ck-today ck-po-reset" data-testid="po-reset" data-capture-exclude="true" title={sim?.on ? 'Clear the bracket picks, the game picks and the dragged order' : 'Clear the bracket picks'} disabled={!p.picks.size && !(sim?.on && sim.changed)} onClick={() => (onPicks(new Map()), sim?.on && sim.onReset())}>
            Reset
          </button>
        </div>
        <div className="ck-po-grid" data-testid="po-bracket">
          {side('West').map((c, i) => <div key={`w${i}`} className="ck-po-cell">{c}</div>)}
          <div className="ck-po-cell">
            {col(
              'NBA Finals',
              <>
                {match('F', ['West champ', 'East champ'])}
                <div className={`ck-po-champ${champ ? ' ck-po-champ-set' : ''}`} data-testid="po-champion" data-team={champTeam?.tricode}>
                  <span aria-hidden="true">🏆</span>
                  {champTeam ? (
                    <>
                      <img src={teamLogo(champTeam.id)} alt="" width={30} height={30} />
                      <span className="ck-po-champ-name">
                        <span className="ck-po-champ-city">{champTeam.city}</span>
                        {champTeam.name}
                      </span>
                    </>
                  ) : (
                    <span className="ck-po-champ-none">Champion</span>
                  )}
                </div>
              </>,
              ' ck-po-col-final',
            )}
          </div>
          {side('East').map((c, i) => <div key={`e${i}`} className="ck-po-cell ck-po-east">{c}</div>)}
        </div>
        {sim?.on ? sim.panel : (
        <div className="ck-po-rules" data-testid="po-rules">
          <b>How the play-in works.</b> Teams 1 to 6 are in the playoffs. Teams 11 to 15 are out. Teams 7 to 10 play for the last two places:
          <ol>
            <li>Team 7 plays team 8. The winner is in, as seed 7.</li>
            <li>Team 9 plays team 10. The loser goes home.</li>
            <li>The loser of game 1 plays the winner of game 2. The winner is in, as seed 8. The loser goes home.</li>
          </ol>
        </div>
        )}
      </div>
      {tables('East')}
    </div>
  );
}

function Match({ m, wait, label, onPick }: { m: PlayoffMatch; wait: [string, string]; label?: string; onPick: (key: PlayoffKey, teamId: number) => void }) {
  const ready = !!m.a && !!m.b;
  const row = (s: PlayoffSide | undefined, i: 0 | 1) => {
    if (!s)
      return (
        <div className="ck-po-team ck-po-open" data-testid="po-team">
          <span className="ck-po-wait">{wait[i]}</span>
        </div>
      );
    const won = m.winner === s.teamId;
    const lost = m.winner !== undefined && !won;
    const logo = teamLogo(s.teamId);
    const body = (
      <>
        <span className="ck-po-seed">{s.seed}</span>
        {logo && <img src={logo} alt="" width={20} height={20} />}
        <span className="ck-po-tri">{s.tricode}</span>
        {m.home === s.teamId && (
          <span className="ck-po-home" title="Home court" data-testid="po-home">
            H
          </span>
        )}
      </>
    );
    const cls = `ck-po-team${won ? ' ck-po-won' : ''}${lost ? ' ck-po-lost' : ''}`;
    return ready ? (
      <button type="button" className={cls} data-testid="po-team" data-team={s.tricode} aria-pressed={won} title={won ? `Take back: ${s.tricode} goes through` : `${s.tricode} wins and goes through`} onClick={() => onPick(m.key, s.teamId)}>
        {body}
      </button>
    ) : (
      <div className={cls} data-testid="po-team" data-team={s.tricode}>
        {body}
      </div>
    );
  };
  return (
    <div className="ck-po-match" data-testid="po-match" data-key={m.key} data-winner={m.winner ? TEAM_BY_ID.get(m.winner)?.tricode : undefined} data-home={m.home ? TEAM_BY_ID.get(m.home)?.tricode : undefined}>
      {label && <span className="ck-po-label">{label}</span>}
      {row(m.a, 0)}
      {row(m.b, 1)}
    </div>
  );
}
