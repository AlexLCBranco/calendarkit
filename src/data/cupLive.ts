// The real knockout bracket (Cup › Bracket): the eight teams, their seeds and group records, every game's night,
// arena and result — from the schedule feed and the real group results only, nothing picked. Pure.
// The matchups are the feed's once it has them (it names the quarterfinal teams when group play is over); before that
// the quarterfinals are the engine's seeds "if group play ended today" and marked `projected`. A semifinal / the Final
// gets its teams from the round before (a final result in the feed, or a live final from ESPN passed in `knockout`).

import { computeCup, semifinal, type EngineLine, type Seed } from './cupEngine';
import { cupGroupsOf, isCountedCupGame, LAST_SEASON_WINS, realResults } from './cup';
import { cupRound, type CalendarData } from './model';
import { TEAM_BY_ID, type Conference } from './teams';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { BracketKey } from './cupBracket';

export interface LiveSide {
  teamId: number;
  seed?: Seed;
  /** The team's group-play line (W-L, point differential). */
  line?: Pick<EngineLine, 'w' | 'l' | 'diff'>;
}

export interface LiveMatch {
  key: BracketKey;
  round: 'QF' | 'SF' | 'F';
  conference?: Conference;
  /** Top and bottom (QF: the higher seed first; SF: QF 1's winner, QF 2's; Final: West, East); undefined until known. */
  a?: LiveSide;
  b?: LiveSide;
  /** The home team; undefined for the Final (neutral) or until known. */
  host?: number;
  /** The feed's game for this match (the Final's always; a semifinal's once its teams are set). */
  game?: ScheduleGame;
  winner?: number;
  /** Final score, a's then b's. */
  score?: [number, number];
  /** The quarterfinal comes from the standings today, not yet from the feed. */
  projected?: boolean;
}

export interface LiveBracket {
  matches: Record<BracketKey, LiveMatch>;
  champion?: number;
  /** Every group game is final: the seeds are settled. */
  groupsDone: boolean;
}

const confOf = (id: number) => TEAM_BY_ID.get(id)?.conference;
const has = (g: ScheduleGame, a: number, b: number) => (g.homeTeam.teamId === a && g.awayTeam.teamId === b) || (g.homeTeam.teamId === b && g.awayTeam.teamId === a);
const scoreOf = (g: ScheduleGame, id: number) => (g.homeTeam.teamId === id ? g.homeTeam.score : g.awayTeam.score);

/**
 * The bracket as it stands. `knockout`: the feed's knockout games (QF, SF, Final), possibly with live finals from
 * ESPN in place of the snapshot's (default: the snapshot's).
 */
export function liveBracket(data: CalendarData, knockout: readonly ScheduleGame[] = data.games.filter((g) => { const r = cupRound(g); return r === 'qf' || r === 'sf' || r === 'final'; })): LiveBracket {
  const res = computeCup(cupGroupsOf(data.games), realResults(data.games.filter(isCountedCupGame), data.regulation), LAST_SEASON_WINS);
  const lines = new Map(res.groups.flatMap((g) => g.teams.map((t) => [t.teamId, t] as const)));
  const groupsDone = data.games.filter((g) => g.isCupGroupGame).every((g) => g.status === 'final');
  const side = (id: number | undefined): LiveSide | undefined => {
    if (id === undefined) return undefined;
    const c = confOf(id);
    const l = lines.get(id);
    return { teamId: id, seed: c ? res.seeds[c]?.find((s) => s.teamId === id) : undefined, line: l && { w: l.w, l: l.l, diff: l.diff } };
  };
  const seedNo = (id: number) => side(id)?.seed?.seed ?? 9;
  const round = (r: 'qf' | 'sf' | 'final') => knockout.filter((g) => cupRound(g) === r);
  const decide = (m: LiveMatch) => {
    if (m.a && m.b && !m.game) m.game = knockout.find((g) => has(g, m.a!.teamId, m.b!.teamId));
    const g = m.game;
    if (g && m.a && m.b && g.status === 'final' && has(g, m.a.teamId, m.b.teamId)) {
      m.score = [scoreOf(g, m.a.teamId), scoreOf(g, m.b.teamId)];
      if (m.score[0] !== m.score[1]) m.winner = m.score[0] > m.score[1] ? m.a.teamId : m.b.teamId;
    }
    return m;
  };
  const matches = {} as Record<BracketKey, LiveMatch>;
  const finalists: (number | undefined)[] = [];
  for (const c of ['West', 'East'] as const) {
    const feed = round('qf')
      .filter((g) => g.homeTeam.teamId && g.awayTeam.teamId && confOf(g.homeTeam.teamId) === c)
      // QF 1 is the 1 seed's game, whoever the feed has at home
      .sort((x, y) => Math.min(seedNo(x.homeTeam.teamId), seedNo(x.awayTeam.teamId)) - Math.min(seedNo(y.homeTeam.teamId), seedNo(y.awayTeam.teamId)));
    const qf = ([1, 2] as const).map((n) => {
      const key = `QF-${c}-${n}` as const;
      if (feed.length === 2) {
        const g = feed[n - 1]!;
        const [hi, lo] = seedNo(g.homeTeam.teamId) <= seedNo(g.awayTeam.teamId) ? [g.homeTeam.teamId, g.awayTeam.teamId] : [g.awayTeam.teamId, g.homeTeam.teamId];
        return decide({ key, round: 'QF', conference: c, a: side(hi), b: side(lo), host: g.homeTeam.teamId, game: g });
      }
      const q = res.quarterfinals.find((x) => x.conference === c && x.high.seed === n);
      return decide({ key, round: 'QF', conference: c, a: side(q?.high.teamId), b: side(q?.low.teamId), host: q?.host, projected: true });
    });
    const [w1, w2] = qf.map((m) => m.winner);
    let host: number | undefined;
    if (w1 !== undefined && w2 !== undefined) {
      const g = round('sf').find((x) => has(x, w1, w2));
      host = g ? g.homeTeam.teamId : semifinal(res.seeds[c] ?? [], w1, w2).host;
    }
    const sf = decide({ key: `SF-${c}`, round: 'SF', conference: c, a: side(w1), b: side(w2), host });
    matches[qf[0]!.key] = qf[0]!;
    matches[qf[1]!.key] = qf[1]!;
    matches[sf.key] = sf;
    finalists.push(sf.winner);
  }
  const fGame = round('final')[0];
  const f = decide({ key: 'F', round: 'F', a: side(finalists[0]), b: side(finalists[1]), game: fGame });
  matches.F = f;
  return { matches, champion: f.winner, groupsDone };
}

/** The knockout's nights per round from the feed (the dates of its games). */
export function roundDates(knockout: readonly ScheduleGame[]): Record<'QF' | 'SF' | 'F', string[]> {
  const ds = (r: 'qf' | 'sf' | 'final') => [...new Set(knockout.filter((g) => cupRound(g) === r).map((g) => g.dateEt))].sort();
  return { QF: ds('qf'), SF: ds('sf'), F: ds('final') };
}

/** "2d 5h", "5h 12m", "12m", "now": the time left until `at`. */
export function countdown(at: number, now: number): string {
  const ms = at - now;
  if (ms <= 0) return 'now';
  const m = Math.floor(ms / 60_000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m % 60}m`;
  return `${Math.max(1, m)}m`;
}
