// Cup › Bracket: the real knockout bracket, live. West quarterfinals → semifinal → the Final ← East semifinal ←
// quarterfinals, the trophy in the middle. Every game says its night and local tip-off, its arena (HOST on the home
// team), a countdown until tip-off, then LIVE with the score so far (CK-21's live scores), then the final; the winner
// lights up in its team colour and so does its line to the next round. Nothing picked: the bracket is
// src/data/cupLive.ts (the feed's matchups and results; before the feed has them, today's seeds, marked projected).

import { atMark, NEUTRAL_MARK, neutralProps } from '../slate/matchupLink';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { countdown, liveBracket, roundDates, type LiveMatch, type LiveSide } from '../data/cupLive';
import type { BracketKey } from '../data/cupBracket';
import { prizeLines } from '../data/cupPrize';
import type { GameLive } from '../data/odds';
import { cupRound, dateFormat, tipoff, type CalendarData } from '../data/model';
import { TEAM_BY_ID } from '../data/teams';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { GameLink } from '../slate/links';
import { LiveLabel, useLive } from '../slate/live';
import { TipTime } from '../slate/parts';
import { TeamLink } from '../slate/teamLink';
import { HostTag } from '../slate/VenueMarker';
import { triBadge } from '../gate';
import { TEAM_COLOR } from '../data/teamColors';
import { Logo, signed } from './CupGroupParts';
import { PrizeLine } from './CupBracket';
import { useFillWindow } from './useFillWindow';
import './styles/bracket.css';

const tri = (id: number) => TEAM_BY_ID.get(id)?.tricode ?? '?';
const colorOf = (id?: number) => (id === undefined ? undefined : TEAM_COLOR[tri(id)]);
const fmtDay = (d: string) => dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${d}T12:00:00Z`));
const fmtSpan = (ds: string[]) => (!ds.length ? 'TBD' : ds.length === 1 ? fmtDay(ds[0]!) : `${fmtDay(ds[0]!)} – ${fmtDay(ds.at(-1)!)}`);
const ROUND = { QF: 'Quarterfinal', SF: 'Semifinal', F: 'Championship' } as const;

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
  const grid = useRef<HTMLDivElement>(null);
  const liveOf = (m: LiveMatch) => (m.game ? lives.get(m.game.gameId)?.live : undefined);
  // the next game to tip off: gold
  const next = useMemo(() => Object.values(b.matches).filter((m) => m.game?.startTimeUtc && m.a && m.b && !m.winner && Date.parse(m.game.startTimeUtc) > now).sort((x, y) => Date.parse(x.game!.startTimeUtc!) - Date.parse(y.game!.startTimeUtc!))[0], [b, now]);
  const lines = useBracketLines(grid, b, lives);
  const m = b.matches;
  const match = (k: BracketKey, from?: [string, string]) => <Match m={m[k]} live={liveOf(m[k])} now={now} next={next?.key === k} from={from} gameLink={gameLink} timeZone={timeZone} />;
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
  const champ = b.champion;
  const fGame = m.F.game;
  const projected = Object.values(m).some((x) => x.projected);
  return (
    <section className="ck-lb-page" ref={fill} aria-label="NBA Cup knockout bracket" data-testid="cup-bracket">
      <header className="ck-lb-head">
        <h2 className="ck-lb-title">
          <span className="ck-lb-title-cup">NBA Cup</span> Knockout bracket
        </h2>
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
      <div className="ck-lb-grid" ref={grid}>
        <svg className="ck-lb-lines" aria-hidden="true" data-testid="lb-lines">
          {lines.map((l) => (
            <path key={l.from} d={l.d} data-testid="lb-line" data-from={l.from} data-team={l.team} className={l.team ? 'ck-lb-line-won' : l.live ? 'ck-lb-line-live' : 'ck-lb-line-open'} style={l.color ? ({ '--ck-team': l.color } as CSSProperties) : undefined} />
          ))}
        </svg>
        {col('West · Quarterfinals', dates.QF, <>{match('QF-West-1')}{match('QF-West-2')}</>, prize?.qf)}
        {col('West · Semifinal', dates.SF, match('SF-West', ['West QF 1 winner', 'West QF 2 winner']), prize?.sf)}
        <div className="ck-lb-col ck-lb-center">
          <div className={`ck-lb-champ${champ ? ' ck-lb-champ-set' : ''}`} data-testid="lb-champion" data-team={champ ? tri(champ) : undefined} style={champ ? ({ '--ck-team': colorOf(champ) } as CSSProperties) : undefined}>
            <span className="ck-lb-trophy" aria-hidden="true">
              🏆
            </span>
            {champ ? (
              <>
                <Logo teamId={champ} size={56} />
                <TeamLink teamId={champ} className="ck-lb-champ-name">
                  <span className="ck-lb-champ-city">{TEAM_BY_ID.get(champ)?.city ?? ''}</span>
                  {TEAM_BY_ID.get(champ)?.name ?? tri(champ)}
                </TeamLink>
                <span className="ck-lb-champ-what">{data.seasonYear.slice(0, 4)} NBA Cup champions</span>
              </>
            ) : (
              <>
                <span className="ck-lb-champ-q">Who lifts it?</span>
                {fGame?.startTimeUtc && (
                  <span className="ck-lb-champ-what" data-testid="lb-final-countdown">
                    Crowned in {countdown(Date.parse(fGame.startTimeUtc), now)}
                  </span>
                )}
              </>
            )}
          </div>
          <div className="ck-lb-colhead ck-lb-colhead-final">
            <span className="ck-lb-round">Final</span>
            <span className="ck-lb-when">{fmtSpan(dates.F)}</span>
          </div>
          <div className="ck-lb-games ck-lb-games-final">{match('F', ['West champion', 'East champion'])}</div>
          {prize && <PrizeLine text={prize.final} source={prize.source} />}
        </div>
        {col('East · Semifinal', dates.SF, match('SF-East', ['East QF 1 winner', 'East QF 2 winner']), prize?.sf, ' ck-lb-east')}
        {col('East · Quarterfinals', dates.QF, <>{match('QF-East-1')}{match('QF-East-2')}</>, prize?.qf, ' ck-lb-east')}
      </div>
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

type MatchState = 'tbd' | 'upcoming' | 'live' | 'final';

function Match({ m, live, now, next, from, gameLink, timeZone }: { m: LiveMatch; live?: GameLive; now: number; next: boolean; from?: [string, string]; gameLink?: GameLink; timeZone?: string }) {
  const g = m.game;
  const set = !!m.a && !!m.b;
  const state: MatchState = m.winner !== undefined ? 'final' : live ? 'live' : set ? 'upcoming' : 'tbd';
  const url = g && set && gameLink ? gameLink(g) : undefined;
  const t = g && tipoff(g, timeZone);
  const when = (
    <>
      {ROUND[m.round]}
      {g && ` · ${fmtDay(g.dateEt)}`}
      {t && !t.tbd && <> · <TipTime tip={t} /></>}
    </>
  );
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
  const row = (s: LiveSide | undefined, i: 0 | 1) => {
    if (!s)
      return (
        <div className="ck-lb-team ck-lb-open" data-testid="lb-team">
          <span className="ck-lb-wait">{from?.[i] ?? 'TBD'}</span>
        </div>
      );
    const won = m.winner === s.teamId;
    const lost = m.winner !== undefined && !won;
    const score = m.score?.[i] ?? liveScore(s);
    const lead = live && score !== undefined && score > (liveScore(i ? m.a! : m.b!) ?? Infinity);
    return (
      <div className={`ck-lb-team${won ? ' ck-lb-won' : ''}${lost ? ' ck-lb-lost' : ''}${lead ? ' ck-lb-lead' : ''}`} data-testid="lb-team" data-team={tri(s.teamId)} style={{ '--ck-team': colorOf(s.teamId) ?? '#3a3f4a' } as CSSProperties}>
        <span className="ck-lb-seed" title={s.seed ? `Seed ${s.seed.seed} in the ${TEAM_BY_ID.get(s.teamId)?.conference}` : undefined}>
          {s.seed?.seed ?? ''}
        </span>
        <Logo teamId={s.teamId} size={40} beside />
        <span className="ck-lb-name">
          <TeamLink teamId={s.teamId} className="ck-lb-tri" {...triBadge(s.teamId)}>
            {tri(s.teamId)}
          </TeamLink>
          {s.line && (
            <span className="ck-lb-line" data-testid="lb-group" title="Group play: record and point differential">
              {s.seed?.group ? `${s.seed.group.replace(/^(West|East) Group /, '$1 ')} · ` : ''}
              {s.line.w}-{s.line.l} {signed(s.line.diff)}
            </span>
          )}
        </span>
        {m.host === s.teamId && <HostTag />}
        {s.seed?.wildCard && <span className="ck-cup-wc">WC</span>}
        {score !== undefined && <span className="ck-lb-score">{score}</span>}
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
    <div className={`ck-lb-game ck-lb-${state}${next ? ' ck-lb-isnext' : ''}${m.projected ? ' ck-lb-proj' : ''}`} data-testid="lb-match" data-key={m.key} data-state={state} data-winner={m.winner !== undefined ? tri(m.winner) : undefined} data-host={m.host !== undefined ? tri(m.host) : undefined} style={m.winner !== undefined ? ({ '--ck-win': colorOf(m.winner) } as CSSProperties) : undefined}>
      {url ? (
        <a className="ck-lb-ghead" href={url} target="_blank" rel="noopener noreferrer" title="Open the game's page">
          {head}
        </a>
      ) : (
        <div className="ck-lb-ghead">{head}</div>
      )}
      {row(m.a, 0)}
      {row(m.b, 1)}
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
function useBracketLines(grid: React.RefObject<HTMLDivElement | null>, b: ReturnType<typeof liveBracket>, lives: ReadonlyMap<string, { live?: GameLive }>): Line[] {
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
        const m = b.matches[from];
        const w = m.winner;
        out.push({ from, d, team: w !== undefined ? tri(w) : undefined, color: colorOf(w), live: !!(m.game && lives.get(m.game.gameId)?.live) });
      }
      setLines((old) => (old.length === out.length && old.every((l, i) => l.d === out[i]!.d && l.team === out[i]!.team && l.live === out[i]!.live) ? old : out));
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [grid, b, lives]);
  return lines;
}
