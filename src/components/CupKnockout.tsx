// The Cup's full-page knockout bracket as drawn on Cup › Bracket (CupLiveBracket.tsx) and, for a past Cup, on Cup ›
// History (CK-164): West quarterfinals → semifinal → the Final ← East semifinal ← quarterfinals, the trophy in the
// middle, the winner lit up in its team colour with its line to the next round. Only the drawing: who plays, the scores
// and the words come in. The small brackets (the Simulator's, History's "Knockout rounds" strip) have a shape of their own.

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { BracketKey } from '../data/cupBracket';
import type { prizeLines } from '../data/cupPrize';
import { dateFormat } from '../data/model';
import { TEAM_COLOR } from '../data/teamColors';
import { TEAM_BY_ID } from '../data/teams';
import { triBadge } from '../gate';
import { TeamLink } from '../slate/teamLink';
import { HostTag } from '../slate/VenueMarker';
import { PrizeLine } from './CupBracket';
import { Logo, signed } from './CupGroupParts';
import './styles/bracket.css';

export const tri = (id: number) => TEAM_BY_ID.get(id)?.tricode ?? '?';
const colorOf = (id?: number) => (id === undefined ? undefined : TEAM_COLOR[tri(id)]);
export const fmtDay = (d: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${d}T12:00:00Z`));
const fmtSpan = (ds: string[]) => (!ds.length ? 'TBD' : ds.length === 1 ? fmtDay(ds[0]!) : `${fmtDay(ds[0]!)} – ${fmtDay(ds.at(-1)!)}`);
export const KO_ROUND = { QF: 'Quarterfinal', SF: 'Semifinal', F: 'Championship' } as const;

/** Where each game's winner goes: the lines of the bracket. */
const LINES: [BracketKey, BracketKey | 'champ', 'right' | 'left' | 'up'][] = [
  ['QF-West-1', 'SF-West', 'right'],
  ['QF-West-2', 'SF-West', 'right'],
  ['QF-East-1', 'SF-East', 'left'],
  ['QF-East-2', 'SF-East', 'left'],
  ['SF-West', 'F', 'right'],
  ['SF-East', 'F', 'left'],
  ['F', 'champ', 'up'],
];

/** What a bracket line needs of its game: who won it, or that it is being played. */
export type KoResults = Readonly<Record<BracketKey, { winner?: number; live?: boolean }>>;

export interface KoBracketProps {
  /** Must keep its identity while nothing changed: the lines are measured again on a new one. */
  results: KoResults;
  dates: Record<'QF' | 'SF' | 'F', string[]>;
  prize: ReturnType<typeof prizeLines>;
  /** One game's card (`KoCard`). */
  match: (key: BracketKey) => ReactNode;
  champion?: number;
  /** Under the champion's name; without a champion, the box's words. */
  champText: ReactNode;
}

export function KoBracket({ results, dates, prize, match, champion, champText }: KoBracketProps) {
  const grid = useRef<HTMLDivElement>(null);
  const lines = useBracketLines(grid, results);
  const col = (label: string, when: string[], children: ReactNode, line: string | undefined, cls = '') => (
    <div className={`ck-lb-col${cls}`}>
      <div className="ck-lb-colhead">
        <span className="ck-lb-round">{label}</span>
        <span className="ck-lb-when">{fmtSpan(when)}</span>
      </div>
      <div className="ck-lb-games">{children}</div>
      {line && prize && <PrizeLine text={line} source={prize.source} />}
    </div>
  );
  return (
    <div className="ck-lb-grid" ref={grid}>
      <svg className="ck-lb-lines" aria-hidden="true" data-testid="lb-lines">
        {lines.map((l) => (
          <path key={l.from} d={l.d} data-testid="lb-line" data-from={l.from} data-team={l.team} className={l.team ? 'ck-lb-line-won' : l.live ? 'ck-lb-line-live' : 'ck-lb-line-open'} style={l.color ? ({ '--ck-team': l.color } as CSSProperties) : undefined} />
        ))}
      </svg>
      {col('West · Quarterfinals', dates.QF, <>{match('QF-West-1')}{match('QF-West-2')}</>, prize?.qf)}
      {col('West · Semifinal', dates.SF, match('SF-West'), prize?.sf)}
      <div className="ck-lb-col ck-lb-center">
        <div className={`ck-lb-champ${champion ? ' ck-lb-champ-set' : ''}`} data-testid="lb-champion" data-team={champion ? tri(champion) : undefined} style={champion ? ({ '--ck-team': colorOf(champion) } as CSSProperties) : undefined}>
          <span className="ck-lb-trophy" aria-hidden="true">
            🏆
          </span>
          {champion ? (
            <>
              <Logo teamId={champion} size={56} />
              <TeamLink teamId={champion} className="ck-lb-champ-name">
                <span className="ck-lb-champ-city">{TEAM_BY_ID.get(champion)?.city ?? ''}</span>
                {TEAM_BY_ID.get(champion)?.name ?? tri(champion)}
              </TeamLink>
              <span className="ck-lb-champ-what">{champText}</span>
            </>
          ) : (
            champText
          )}
        </div>
        <div className="ck-lb-colhead ck-lb-colhead-final">
          <span className="ck-lb-round">Final</span>
          <span className="ck-lb-when">{fmtSpan(dates.F)}</span>
        </div>
        <div className="ck-lb-games ck-lb-games-final">{match('F')}</div>
        {prize && <PrizeLine text={prize.final} source={prize.source} />}
      </div>
      {col('East · Semifinal', dates.SF, match('SF-East'), prize?.sf, ' ck-lb-east')}
      {col('East · Quarterfinals', dates.QF, <>{match('QF-East-1')}{match('QF-East-2')}</>, prize?.qf, ' ck-lb-east')}
    </div>
  );
}

/** A team in a knockout game. */
export interface KoTeam {
  teamId: number;
  seed?: number;
  wildCard?: boolean;
  /** Its group ("West Group A") and its record and point differential there. */
  group?: string;
  line?: { w: number; l: number; diff: number };
  score?: number;
  /** Ahead in a game being played. */
  lead?: boolean;
  /** A line of its own under the team. */
  foot?: ReactNode;
}

export interface KoCardProps {
  id: BracketKey;
  state: 'tbd' | 'upcoming' | 'live' | 'final';
  teams: [KoTeam | undefined, KoTeam | undefined];
  /** What stands where a team isn't known yet. */
  waiting?: [string, string];
  winner?: number;
  host?: number;
  next?: boolean;
  projected?: boolean;
  /** The game's page. */
  url?: string;
  /** The game itself, once its teams are known (its right-click menu, CK-167). */
  gameId?: string;
  when: ReactNode;
  status: ReactNode;
  venue: string;
}

/** One knockout game: when and how it stands, its two teams, where. */
export function KoCard({ id, state, teams, waiting, winner, host, next, projected, url, gameId, when, status, venue }: KoCardProps) {
  const row = (s: KoTeam | undefined, i: 0 | 1) => {
    if (!s)
      return (
        <div className="ck-lb-team ck-lb-open" data-testid="lb-team">
          <span className="ck-lb-wait">{waiting?.[i] ?? 'TBD'}</span>
        </div>
      );
    const won = winner === s.teamId;
    const lost = winner !== undefined && !won;
    return (
      <div className={`ck-lb-team${won ? ' ck-lb-won' : ''}${lost ? ' ck-lb-lost' : ''}${s.lead ? ' ck-lb-lead' : ''}`} data-testid="lb-team" data-team={tri(s.teamId)} style={{ '--ck-team': colorOf(s.teamId) ?? '#3a3f4a' } as CSSProperties}>
        <div className="ck-lb-row">
          <span className="ck-lb-seed" data-testid="lb-seed" title={s.seed ? `Seed ${s.seed} in the ${TEAM_BY_ID.get(s.teamId)?.conference}` : undefined}>
            {s.seed ?? ''}
          </span>
          <Logo teamId={s.teamId} size={40} beside />
          <span className="ck-lb-name">
            <TeamLink teamId={s.teamId} className="ck-lb-tri" {...triBadge(s.teamId)}>
              {tri(s.teamId)}
            </TeamLink>
            {s.line && (
              <span className="ck-lb-line" data-testid="lb-group" title="Group play: record and point differential">
                {s.group ? `${s.group.replace(/^(West|East) Group /, '$1 ')} · ` : ''}
                {s.line.w}-{s.line.l} {signed(s.line.diff)}
              </span>
            )}
          </span>
          {host === s.teamId && <HostTag />}
          {s.wildCard && <span className="ck-cup-wc">WC</span>}
          {s.score !== undefined && <span className="ck-lb-score">{s.score}</span>}
        </div>
        {s.foot}
      </div>
    );
  };
  const head = (
    <>
      <span className="ck-lb-gwhen" data-testid="lb-when">
        {when}
      </span>
      <span className="ck-lb-gstate">
        {next && state === 'upcoming' && <span className="ck-lb-next">NEXT</span>}
        {status}
        {url && ' ↗'}
      </span>
    </>
  );
  return (
    <div className={`ck-lb-game ck-lb-${state}${next ? ' ck-lb-isnext' : ''}${projected ? ' ck-lb-proj' : ''}`} data-testid="lb-match" data-menu-game={gameId} data-key={id} data-state={state} data-winner={winner !== undefined ? tri(winner) : undefined} data-host={host !== undefined ? tri(host) : undefined} style={winner !== undefined ? ({ '--ck-win': colorOf(winner) } as CSSProperties) : undefined}>
      {url ? (
        <a className="ck-lb-ghead" href={url} target="_blank" rel="noopener noreferrer" title="Open the game's page">
          {head}
        </a>
      ) : (
        <div className="ck-lb-ghead">{head}</div>
      )}
      {row(teams[0], 0)}
      {row(teams[1], 1)}
      <div className="ck-lb-venue" data-testid="lb-venue">
        {venue}
      </div>
    </div>
  );
}

interface Line {
  from: BracketKey;
  d: string;
  team?: string;
  color?: string;
  live: boolean;
}

/** The bracket's lines, measured from the boxes on screen (again on resize): each game to the one its winner goes to. */
function useBracketLines(grid: React.RefObject<HTMLDivElement | null>, results: KoResults): Line[] {
  const [lines, setLines] = useState<Line[]>([]);
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const draw = () => {
      const box = el.getBoundingClientRect();
      const rect = (sel: string) => {
        const r = el.querySelector(sel)?.getBoundingClientRect();
        return r && { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, cy: r.top - box.top + r.height / 2, cx: r.left - box.left + r.width / 2 };
      };
      const out: Line[] = [];
      for (const [from, to, dir] of LINES) {
        const a = rect(`[data-key="${from}"]`);
        const z = rect(to === 'champ' ? '[data-testid="lb-champion"]' : `[data-key="${to}"]`);
        if (!a || !z) continue;
        let d: string;
        if (dir === 'up') d = `M ${a.cx} ${a.t} V ${z.b}`;
        else {
          const x1 = dir === 'right' ? a.r : a.l;
          const x2 = dir === 'right' ? z.l : z.r;
          const xm = (x1 + x2) / 2;
          d = `M ${x1} ${a.cy} H ${xm} V ${z.cy} H ${x2}`;
        }
        const { winner, live } = results[from];
        out.push({ from, d, team: winner !== undefined ? tri(winner) : undefined, color: colorOf(winner), live: !!live });
      }
      setLines((old) => (old.length === out.length && old.every((l, i) => l.d === out[i]!.d && l.team === out[i]!.team && l.live === out[i]!.live) ? old : out));
    };
    draw();
    if (typeof ResizeObserver === 'undefined') return; // jsdom
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [grid, results]);
  return lines;
}
