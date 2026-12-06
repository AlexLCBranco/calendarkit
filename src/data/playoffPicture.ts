// "If the season ended today": the play-in and the playoff bracket filled from a standings table, as a game of picks.
// Pure. Per conference seeds 1–6 are in; 7–10 play the play-in: 7 v 8 (the winner is the 7th seed), 9 v 10 (the loser
// is out), then the loser of 7 v 8 against the winner of 9 v 10 for the 8th seed. The bracket: 1 v 8, 4 v 5, 3 v 6,
// 2 v 7, the winners of the first two and of the last two meet, then the conference finals and the Finals. A pick
// advances a team; a pick whose team is no longer in its game (an earlier pick changed, or the table did) is dropped —
// only those. Picks only, no scores.
//
// Home court: the higher seed, in the play-in too (7 hosts 8, 9 hosts 10, the loser of 7 v 8 hosts the last game). In
// the Finals the better record has it; level records are left unmarked (the NBA breaks that tie head-to-head, which a
// standings table alone doesn't hold).

import type { SeededTeam, Standings } from './standings';
import type { Conference } from './teams';

export type PlayoffRound = 'PI' | 'R1' | 'R2' | 'CF' | 'F';
export type PlayoffKey =
  | `PI-${Conference}-${'78' | '910' | '8'}`
  | `R1-${Conference}-${1 | 2 | 3 | 4}`
  | `R2-${Conference}-${1 | 2}`
  | `CF-${Conference}`
  | 'F';

const CONFS = ['West', 'East'] as const;
export const PLAYOFF_KEYS: readonly PlayoffKey[] = [
  ...CONFS.flatMap((c): PlayoffKey[] => [`PI-${c}-78`, `PI-${c}-910`, `PI-${c}-8`, `R1-${c}-1`, `R1-${c}-2`, `R1-${c}-3`, `R1-${c}-4`, `R2-${c}-1`, `R2-${c}-2`, `CF-${c}`]),
  'F',
];
/** The first round, top to bottom: the seeds that meet (so the winners of 1 v 8 and 4 v 5 meet next). */
export const FIRST_ROUND: readonly (readonly [number, number])[] = [[1, 8], [4, 5], [3, 6], [2, 7]];

/** game → the team picked to win it. */
export type PlayoffPicks = ReadonlyMap<PlayoffKey, number>;

export interface PlayoffSide {
  teamId: number;
  tricode: string;
  /** Its playoff seed: 1–6 from the table, 7 and 8 from the play-in; in a play-in game, its place in the table. */
  seed: number;
  conference: Conference;
  pct: number;
}

export interface PlayoffMatch {
  key: PlayoffKey;
  round: PlayoffRound;
  /** Undefined for the Finals. */
  conference?: Conference;
  /** Top and bottom; undefined until the games before it are picked. */
  a?: PlayoffSide;
  b?: PlayoffSide;
  /** The team with home court; undefined until both are known (or level records in the Finals). */
  home?: number;
  winner?: number;
  loser?: number;
}

export interface PlayoffPicture {
  matches: Record<PlayoffKey, PlayoffMatch>;
  /** Per conference the playoff seeds 1–8 (index 0 = 1st); 7 and 8 undefined until the play-in is picked. */
  seeds: Record<Conference, (PlayoffSide | undefined)[]>;
  /** Per conference the teams the play-in sent home (the loser of 9 v 10, the loser of the last game). */
  out: Record<Conference, number[]>;
  champion?: number;
  /** The picks still in their games (the input minus the ones that no longer make sense). */
  picks: PlayoffPicks;
}

const side = (t: SeededTeam, seed = t.seed): PlayoffSide => ({ teamId: t.teamId, tricode: t.tricode, seed, conference: t.conference, pct: t.pct });

export function playoffPicture(standings: Pick<Standings, Conference>, picks: PlayoffPicks = new Map()): PlayoffPicture {
  const kept = new Map<PlayoffKey, number>();
  const matches = {} as Record<PlayoffKey, PlayoffMatch>;
  const decide = (m: PlayoffMatch) => {
    if (m.a && m.b) {
      const p = picks.get(m.key);
      if (p === m.a.teamId || p === m.b.teamId) {
        kept.set(m.key, p);
        m.winner = p;
        m.loser = p === m.a.teamId ? m.b.teamId : m.a.teamId;
      }
      // the Finals: the better record; a conference game: the higher seed
      if (m.round === 'F') m.home = m.a.pct === m.b.pct ? undefined : m.a.pct > m.b.pct ? m.a.teamId : m.b.teamId;
      else m.home = (m.a.seed <= m.b.seed ? m.a : m.b).teamId;
    }
    matches[m.key] = m;
    return m;
  };
  const of = (m: PlayoffMatch, id?: number) => (id === undefined ? undefined : m.a?.teamId === id ? m.a : m.b);
  const seeds = {} as PlayoffPicture['seeds'];
  const out = {} as PlayoffPicture['out'];
  const finalists: (PlayoffSide | undefined)[] = [];
  for (const c of CONFS) {
    const table = standings[c];
    const at = (n: number) => side(table[n - 1]!);
    const g78 = decide({ key: `PI-${c}-78`, round: 'PI', conference: c, a: at(7), b: at(8) });
    const g910 = decide({ key: `PI-${c}-910`, round: 'PI', conference: c, a: at(9), b: at(10) });
    // the loser of 7 v 8 on top: it hosts
    const last = decide({ key: `PI-${c}-8`, round: 'PI', conference: c, a: of(g78, g78.loser), b: of(g910, g910.winner) });
    const seventh = of(g78, g78.winner);
    const eighth = of(last, last.winner);
    const s = (seeds[c] = [1, 2, 3, 4, 5, 6].map(at) as (PlayoffSide | undefined)[]);
    s.push(seventh && { ...seventh, seed: 7 }, eighth && { ...eighth, seed: 8 });
    out[c] = [g910.loser, last.loser].filter((x): x is number => x !== undefined);
    const r1 = FIRST_ROUND.map(([hi, lo], i) => decide({ key: `R1-${c}-${(i + 1) as 1 | 2 | 3 | 4}`, round: 'R1', conference: c, a: s[hi - 1], b: s[lo - 1] }));
    const r2 = ([1, 2] as const).map((n) => {
      const [x, y] = [r1[n * 2 - 2]!, r1[n * 2 - 1]!];
      return decide({ key: `R2-${c}-${n}`, round: 'R2', conference: c, a: of(x, x.winner), b: of(y, y.winner) });
    });
    const cf = decide({ key: `CF-${c}`, round: 'CF', conference: c, a: of(r2[0]!, r2[0]!.winner), b: of(r2[1]!, r2[1]!.winner) });
    finalists.push(of(cf, cf.winner));
  }
  const f = decide({ key: 'F', round: 'F', a: finalists[0], b: finalists[1] });
  return { matches, seeds, out, champion: f.winner, picks: kept };
}

/**
 * The picks after a click on a team: it wins its game, or — picked already — the pick is taken back. Whatever no longer
 * makes sense after that is cleared.
 */
export function pickWinner(standings: Pick<Standings, Conference>, picks: PlayoffPicks, key: PlayoffKey, teamId: number): PlayoffPicks {
  const next = new Map(picks);
  if (next.get(key) === teamId) next.delete(key);
  else next.set(key, teamId);
  return playoffPicture(standings, next).picks;
}
