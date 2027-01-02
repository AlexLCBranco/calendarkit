// One game. Self-contained widget: inputs are the game, a few precomputed facts and a size; it never opens URLs.
// "Open" actions are raised through onOpenGame(gameId) and the host decides what that means.

import { Fragment, useContext, type KeyboardEvent, type ReactNode } from 'react';
import { GameShareContext } from './share';
import { SeriesChip } from '../slate/series';
import type { Rematch, SeriesGame } from '../data/series';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import type { ConfPosition } from '../data/standings';
import { finalScore, isOver, markers, nationalTv, slateMarkerText, overtime, perspective, teamLabel, tipoff, type B2BPair, type SeasonLine, type TeamRecord } from '../data/model';
import { mergedChip, mergedDays, mergedLabel, mergedTip, stretchMark, type ThreeInFour } from '../data/scheduleTags';
import type { OpponentSituation } from '../data/opponent';
import { MATCHUP_TIP, PRIVATE_SITE, StackedTeams, triBadge } from '../gate';
import { GameLinkIcon, seasonTip, TeamLogo, TipTime } from '../slate/parts';
import { PLACE_LINK_TIP, TeamLink, teamListTip } from '../slate/teamLink';
import { CupLabel } from '../slate/cupLink';
import { CopyButton } from './CopyButton';
import { FatigueMark } from './FatigueMark';
import { Fatigue } from './Fatigue';
import { markTipProps, type MarkTip, type TeamFatigue } from '../data/fatigue';
import './calendar.css';
import { StreakChip } from '../slate/streakPopup';
import type { RunKind, Trip } from '../data/runs';
import { LiveLabel, liveFrom, useLive } from '../slate/live';
import { atMark, MatchupAt, oppMark } from '../slate/matchupLink';
import { WatchMark } from './WatchMark';
import { cardPlaces, NoteMark } from '../slate/NoteMark';

/** A road trip / homestand game's label ("Road trip · 3/5"); its tooltip names that game's place, the dates and the cities. `onOpen`: a click opens the whole run (CK-152). */
export function RunLabel({ kind, text, tip, days, games, onOpen }: { kind: RunKind; text: string; tip: string; days: string; /** the run's game ids (the strip's matchups) */ games?: string; onOpen?: () => void }) {
  const open = onOpen && {
    role: 'button',
    'data-tip-act': true,
    onClick: onOpen,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      onOpen();
    },
  };
  return (
    <span {...open} className="ck-run-label" data-run={kind} data-tip={tip} data-tip-days={days} data-tip-games={games} data-testid="run-label" tabIndex={0} aria-label={tip.replace(/\n/g, ', ')}>
      {text}
    </span>
  );
}

/** The selected team's side of a back-to-back, as shown on one of its two nights. */
export interface B2BNight {
  pair: B2BPair;
  night: 1 | 2;
  /** The label's pop-up: the team's fatigue in that game. */
  tip?: MarkTip;
}

export interface GameCardProps {
  /** CK-91: the game's watch mark from the Slate (small eyes in the corner, read-only), when one is set. */
  watch?: boolean;
  /** CK-106: the game's note mark (an N with three dots; hover reads the note, a click edits it); default: with `watch`. */
  noteMark?: boolean;
  game: ScheduleGame;
  /** Team view: show the game from this team's side (its marks, result and colours). League view: omit. */
  teamId?: number;
  /** Team view: both teams with their logos, away @ home ("LAC 103 @ 105 GSW", CK-81 / CK-135), the open team keeping its
      ck-self look on whichever side it is; otherwise only the opponent ("CHI" at home, "@ CHI" away). */
  bothTeams?: boolean;
  /** League view: each team's schedule fatigue in this game (marks on its tricode + tooltip; leagueFatigue). */
  fatigue?: ReadonlyMap<number, TeamFatigue>;
  /**
   * League List (desktop): each team's Fatigue component beside its logo, mirrored around the matchup
   * ("[away fatigue] [logo] AWAY … HOME [logo] [home fatigue]"); the tricode marks then drop their plane (the
   * component's plane means "away").
   */
  fatigueSlots?: boolean;
  /** With fatigueSlots: a team's road trip or homestand, its count on the component's plane or house (CK-204). */
  tripOf?: (teamId: number) => Trip | undefined;
  /**
   * Fixed slots: keep empty score slots on a game without a score, so its tricodes, "@" and records stand where a
   * played row's do (League List: on a day that has any final score).
   * One team's lists (with `fatigueColumns`): other rows have scores, so this one, without, closes up around the "@" in
   * the same place: tricodes, logos and fatigue move in, every other column stays (CK-176).
   */
  scoreSlots?: boolean;
  /**
   * League List: the Slate's time rail at the row's left end (the time, under it the "↗", the series chip, TV and the
   * competition), the matchup centred in the rest; the right end holds only the note mark, the eyes and, on hover, Share.
   * Team List (with `fatigueColumns`): the rail holds the date and the time; the rest is one block of fixed columns (game
   * number, run chip, the matchup with each team's chips on its own side, series and "↗", Cup and TV, record, streak).
   */
  rail?: boolean;
  /** With `rail`: an overtime slot after the home score on this row (the day has an overtime game), so the columns line up. */
  otSlot?: boolean;
  /** Team List with `fatigueColumns`: both teams' fatigue (leagueFatigue) for the two Fatigue columns. */
  teamFatigue?: ReadonlyMap<number, TeamFatigue>;
  /** Team view: the selected team's back-to-back nights on this game ("1/2 · HA", "2/2 · HA"). */
  b2b?: B2BNight[];
  /** Team view: B2B labels without the home/away code ("1/2"), for cells too narrow for "1/2 · HA". */
  shortB2B?: boolean;
  /** Team view: the pop-up when the opponent is on the 2nd night of a back-to-back (yellow dot on its tricode). */
  opponentB2B?: MarkTip;
  /** Team view (calendar cells): the selected team's 3-in-4 stretch for this game, as the merged chip "4in6 · 2nd". */
  tif?: ThreeInFour;
  /** National TV as one "TV" pill with the network names in its tooltip (calendar cells), instead of the names. */
  tvPill?: boolean;
  /** CK-49: a League List row kept to one line: the competitions' short labels ("Cup", "Cup QF", "R2"; the full name in
   * the tooltip) and the short TV pill (the networks in its hover). */
  oneLine?: boolean;
  /**
   * Team list (desktop): schedule fatigue in two fixed-width columns — the team's Fatigue component between the time
   * and the team, the opponent's right after the opponent (from `teamFatigue`) — instead of the B2B labels among the tags.
   */
  fatigueColumns?: boolean;
  /** Team list: the nights whose left-edge bracket is drawn (default: every night in `b2b`); a selection image draws
   *  it only when both nights are in the image. */
  bracketNights?: (1 | 2)[];
  /** Current time (ms). Decides whether the game is over (rotationkit action). */
  now: number;
  /** IANA zone for tip-off; default: the browser's local zone. */
  timeZone?: string;
  size?: 'compact' | 'regular';
  /** Raised when the user asks to open the game (only offered once the game is over). */
  onOpenGame?: (gameId: string) => void;
  /** Team logos (local files, on the light backing) before the tricodes. */
  logos?: boolean;
  /** Date shown first on the row (team list), e.g. "Sun, Nov 15". */
  dateLabel?: string;
  /** Marks the row the list opened at (team list: next game not over). */
  next?: boolean;
  /** Team list: regular-season game number and record going in (right side), and the final score by the names. */
  season?: SeasonLine;
  /** Final score beside each tricode once the game is final (always on with `season`). */
  scores?: boolean;
  /** Copy-as-image button on hover (lists, phone detail card). */
  copyable?: boolean;
  /** League List: each team's record going into the game, beside it on the outside ("3-1 [logo] BOS … DET [logo] 2-2"). */
  records?: ReadonlyMap<number, TeamRecord>;
  /** Each team's current conference position (conferencePositions): beside its record (League List rows). Not in the Team List: its rows have no room (two TV pills or a Cup tag fill them). */
  positions?: ReadonlyMap<number, ConfPosition>;
  /**
   * Both teams' season lines for this game (leagueSeasonLines): their streaks. League rows: each team's streak outside
   * its record; team cells (no season block): the selected team's streak in the tags.
   */
  lines?: ReadonlyMap<number, SeasonLine>;
  /** Team List: the row's date (data-row-date), which the week strip follows while scrolling. */
  rowDate?: string;
  /** The game page URL, opened in a new tab: by the matchup (teams + scores), or the "↗" with `linkIcon` (team calendar cells: both); no link when it returns undefined. */
  gameLink?: GameLink;
  /**
   * League List, Team List rows: the game page as the Slate's separate "↗" icon (first among the tags) instead
   * of the matchup; the teams are then team links only.
   */
  linkIcon?: boolean;
  /** Cup schedule: the Cup tag's text instead of "NBA Cup" ("West A", "Quarterfinal"). */
  cupTag?: string;
  /** The game's season series — the "G2/4" chip first among the tags (League List, Team List). */
  series?: SeriesGame;
  /** The game's back-to-back meetings (leagueRematches): they mark the series chip (in a team view, the open team's only). */
  rematch?: Rematch[];
  /** Views too tight for the chip (Team Calendar cells) — the series as the card's tooltip. */
  seriesTip?: string;
  /** Team List: the row's part of a road trip / homestand band (RunMark), with the game's label. */
  run?: RunMark;
  /**
   * Team Calendar cells: the opponent's own line under the team's labels — its tricode, record, streak, back-to-back
   * night, 3-in-4 stretch and days off (opponentSituation). `oppShort` (month cells): the record and the tired / rested
   * marks in their short forms, the rest in the tooltips.
   */
  opp?: OpponentSituation;
  oppShort?: boolean;
  /** List rows: the star of a holiday or a big NBA date (BigDayMark), last among the tags. */
  bigDay?: ReactNode;
  /**
   * Team Calendar, Month range (desktop): the cell as four lines — time with the game's Cup / TV chips, series chip and "↗", the matchup
   * with its scores on one evenly spaced line, then a line per team that starts with its logo (streak, tired / rested
   * chips). `fatigue` off leaves the two team lines out; `streak`: the calendar team's (its current one on a game to come).
   */
  month?: MonthCell;
  /**
   * The matchup page's lists (CK-63): the row cut to the time, the fatigue columns, the matchup with its score, the
   * record and the streak; what is cut (the game number, the season series, TV and Cup tags) is this hover text.
   */
  cut?: string;
}

export interface MonthCell {
  fatigue: boolean;
  streak?: SeasonLine['streak'];
  /** The hidden card that sets the text's size (probeCard): always the four lines, so the public site's stacked cell (CK-169) keeps the names' size. */
  probe?: boolean;
  /** The stretch views' card (1 week, 2 weeks, a zoomed stretch; CK-150) instead of the four lines. */
  stretch?: StretchParts;
}

/**
 * A stretch view's card: a rail with the day, the time, the series chip and "↗", the Cup / TV chips and the holiday;
 * beside it the run chip, the matchup, a line per team (the opponent's starts with its tricode and record), the series'
 * status and the miles since the previous game. These are the parts the host draws.
 */
export interface StretchParts {
  day: ReactNode;
  bigDay?: ReactNode;
  run?: ReactNode;
  /** The season series in words ("MEM leads 3–0"). */
  status?: ReactNode;
  /** "631 mi since CLE". */
  trip?: ReactNode;
}

/** A Team List row's place in a road trip or homestand: the band's stripe joins the rows; `label` on each game row. */
export interface RunMark {
  kind: RunKind;
  pos: 'first' | 'mid' | 'last' | 'only';
  label?: { text: string; /** in the row's own column (Team List): "Road 3/5" */ short: string; tip: string; days: string; games?: string };
}

/** The host's game-page URL for a game (hoopsjunkie, config.ts gameLinkUrl), or undefined (no link: undecided teams). */
export type { GameLink } from '../slate/links';
import type { GameLink } from '../slate/links';

/**
 * The matchup as a real link to the game's page : an `<a>` in a new tab, so
 * middle- and ctrl-click work and it adds no hover-only element. Looks like text until hovered (pointer, underline);
 * never link-styled in images (`.ck-capturing`). Not draggable, so a press on it can start a marquee selection
 * (selection.ts swallows the click that ends a drag). Without a URL it is a plain `<span>` with the same class.
 */
export function MatchLink({ game, gameLink, className, title, children }: { game: ScheduleGame; gameLink?: GameLink; className: string; /** instead of the game page's hint */ title?: string; children: ReactNode }) {
  const url = gameLink?.(game);
  return url ? (
    <a className={`${className} ck-mlink`} href={url} target="_blank" rel="noopener noreferrer" draggable={false} title={title ?? MATCHUP_TIP} data-testid="game-link" onClick={(e) => e.stopPropagation()}>
      {children}
    </a>
  ) : (
    <span className={className} title={title}>
      {children}
    </span>
  );
}

// The logo, the tip-off time and the season tooltip live with the Slate's part (src/slate/parts.tsx)
export { seasonTip, TeamLogo, TipTime } from '../slate/parts';
import { ScoreLink } from '../slate/parts';

/** The labels' night: "1/2"; on the public site "B2B 1/2" (the badge test, CK-131). */
const legText = (night: 1 | 2) => `${PRIVATE_SITE /* @site back-to-back-badge */ ? '' : 'B2B '}${night}/2`;

/** Small plane: the team changes city between the two nights of a back-to-back. */
export const PlaneIcon = () => (
  <svg className="ck-plane" data-testid="plane" viewBox="0 0 16 16" width="10" height="10" aria-hidden="true">
    <path fill="currentColor" transform="rotate(45 8 8)" d="M8 0c.6 0 1 .5 1 1.2v4.3l6 3.5v1.5L9 8.7v3.6l1.8 1.3V15L8 14.2 5.2 15v-1.4L7 12.3V8.7L1 10.5V9l6-3.5V1.2C7 .5 7.4 0 8 0Z" />
  </svg>
);

/**
 * "1/2 · HA" (outlined on night 1, solid on night 2), with the plane on a city change; tooltip: the night, the travel, the days around it.
 * `short`: "1/2" only (phone calendar cells, where the full label doesn't fit; the tooltip and detail card have it).
 */
export function B2BLabel({ night, short = false }: { night: B2BNight; short?: boolean }) {
  const { pair } = night;
  return (
    <span
      className={`ck-b2b-label ck-b2b-n${night.night}`}
      data-b2b-night={night.night}
      {...markTipProps(night.tip)}
      aria-label={night.tip?.tip}
      role="img"
      tabIndex={0}
    >
      {legText(night.night)}{short ? '' : ` · ${pair.code}`}
      {pair.travels && <PlaneIcon />}
    </span>
  );
}

/**
 * The merged 3-in-4 chip "4in6 · 2nd" (the same chip as the Fatigue component; was "3in4·2nd" with a line
 * per set): purple, the 3rd game on stronger. Tooltip: the stretch in words and its day strip.
 */
export function TifChip({ tif }: { tif: ThreeInFour }) {
  const m = tif.merged;
  const tip = `${mergedChip(m)}: ${mergedTip(m)}`;
  return (
    <span
      className={`ck-tif ck-tif-pos-${Math.min(3, m.position)}`}
      data-testid="tif"
      {...stretchMark(m)}
      data-position={m.position}
      data-sets={tif.sets.length}
      data-tip={tip}
      data-tip-days={mergedDays(m)}
      data-tip-games={m.ids.join(' ')}
      aria-label={tip}
      role="img"
      tabIndex={0}
    >
      {mergedChip(m)}
    </span>
  );
}

/** Yellow dot over a tricode: that team is on the 2nd night of a back-to-back. */
/**
 * Network names a list row's TV tag spells out; more → "+N", every name in its tooltip. Two names is the widest the rows
 * were laid out for ("Peacock · NBC Sports Network"); a Christmas game can list five, which wrapped its row.
 */
export const TV_NAMES_MAX = 2;

export const B2BDot = ({ tip }: { tip: MarkTip }) => <span className="ck-b2b-mark" {...markTipProps(tip)} aria-label={tip.tip} role="img" tabIndex={0} />;

/**
 * The opponent's line in a Team Calendar cell: "CHA 5-8 L2 [2/2 · HA] [4in6 · 2nd] [3d]". It starts with the opponent's
 * tricode on a tinted strip, so its labels can't be read as the calendar's team's (whose labels stay on the line above).
 */
export function OpponentLine({ o, gameId, final, short }: { o: OpponentSituation; gameId: string; final: boolean; short: boolean }) {
  const rec = o.record ? `${o.record.wins}-${o.record.losses}` : '';
  const when = o.now ? 'now' : final ? 'after the game' : 'going in';
  const said = [rec && `record ${rec} ${when}`, o.streak && `${o.streak.kind}${o.streak.n}`, o.b2b && `back-to-back night ${o.b2b.night} (${o.b2b.pair.code})`, o.tif && mergedChip(o.tif.merged), o.rest && `${o.rest.days} days off`].filter(Boolean).join(', ');
  return (
    <span className={`ck-oppline${short ? ' ck-oppline-short' : ''}`} data-testid="opp-line" data-team={o.tricode} {...markTipProps(o)} aria-label={`Opponent ${o.tricode}${said ? `: ${said}` : ''}`}>
      <span className="ck-oppline-team">{o.tricode}</span>
      {rec && (
        <span className="ck-oppline-rec" data-testid="opp-rec" title={`${o.tricode} record ${when}`}>
          {rec}
        </span>
      )}
      {!short && o.streak && <StreakChip base="ck-streak ck-cstreak" teamId={o.teamId} gameId={gameId} streak={o.streak} testId="opp-streak" />}
      {/* the opponent's marks have their own classes and test ids: ".ck-b2b-label" and "tif" stay the calendar's team's */}
      {o.b2b && (
        <span className={`ck-opp-b2b${o.b2b.night === 2 ? ' ck-opp-b2b-n2' : ''}`} data-testid="opp-b2b" data-night={o.b2b.night} data-code={o.b2b.pair.code} {...markTipProps(o)}>
          {legText(o.b2b.night)}{short ? '' : ` · ${o.b2b.pair.code}`}
          {o.b2b.pair.travels && <PlaneIcon />}
        </span>
      )}
      {o.tif && (
        <span className={`ck-opp-tif${o.tif.merged.position >= 3 ? ' ck-opp-tif-3' : ''}`} data-testid="opp-tif" {...stretchMark(o.tif.merged)} data-tip={`${o.tricode}: ${mergedChip(o.tif.merged)}: ${mergedTip(o.tif.merged)}`} data-tip-days={mergedDays(o.tif.merged)} data-tip-games={o.tif.merged.ids.join(' ')}>
          {short ? mergedLabel(o.tif.merged) : mergedChip(o.tif.merged)}
        </span>
      )}
      {o.rest && (
        <span className={`ck-opp-rest${o.rest.tier === 'short' ? ' ck-opp-rest-short' : ''}`} data-testid="opp-rest" data-days={o.rest.days} {...markTipProps(o, `${o.tricode}: ${o.rest.tip}`)}>
          {o.rest.days}d
        </span>
      )}
    </span>
  );
}

/** Pieces that stay together where a stretch card's line wraps; as they are in a month cell. */
const Part = ({ on, className, children }: { on: boolean; className: string; children: ReactNode }) => (on ? <span className={className}>{children}</span> : <>{children}</>);

/** A team's own line in a month cell: its logo first (what tells the two lines apart), then its streak and chips. */
function MonthLine({ team, testId, tip, label, children }: { team: ScheduleGame['homeTeam']; testId: string; tip?: Partial<MarkTip>; label?: string; children: ReactNode }) {
  return (
    <span className="ck-mc-line" data-testid={testId} data-team={teamLabel(team)} {...markTipProps(tip)} aria-label={label}>
      <TeamLogo team={team} />
      {children}
    </span>
  );
}

export function GameCard({ game: snapshotGame, teamId, bothTeams, fatigue, fatigueSlots = false, tripOf, scoreSlots = false, rail = false, otSlot = false, teamFatigue, b2b = [], shortB2B, opponentB2B, tif, tvPill = false, oneLine = false, fatigueColumns = false, bracketNights, now, timeZone, size = 'regular', onOpenGame, logos, dateLabel, next, season, scores = !!season, copyable, records, positions, lines, rowDate, gameLink: gameLinkProp, linkIcon = false, cupTag, series, rematch, seriesTip, run, opp, oppShort = false, bigDay, month, cut, watch = false, noteMark = watch }: GameCardProps) {
  // live scores (CK-21): the game final once ESPN has it finished; `live` while it is being played
  const { game, live } = useLive(snapshotGame, now);
  const iconUrl = linkIcon ? gameLinkProp?.(game) : undefined;
  const shareGame = useContext(GameShareContext);
  // the matchup is the game link only without the icon (calendar cells; week lines use MatchLink themselves)
  const gameLink = linkIcon ? undefined : gameLinkProp;
  const tip = tipoff(game, timeZone);
  const tv = nationalTv(game);
  const marks = markers(game);
  const side = teamId ? perspective(game, teamId) : undefined;
  const canOpen = !!onOpenGame && isOver(game, now);
  const away = teamLabel(game.awayTeam);
  const home = teamLabel(game.homeTeam);
  // final score from the shown side: the selected team (team views) or the away team (league views)
  const result = scores ? finalScore(game, teamId ?? game.awayTeam.teamId) : undefined;
  // a game being played: its score so far in the final score's places (no winner yet)
  const liveScore = live && liveFrom(game, live, teamId ?? game.awayTeam.teamId);
  const shown = result ?? (scores ? liveScore : undefined);
  // Fixed slots (desktop/tablet League List, desktop Team List with its fatigue columns): every tricode, score and
  // "@" in a fixed-width slot, so the tricodes, logos and "@" sit at one x on every row. A deliberate
  // trade-off: a row without a score has no score slots — "CHA @ WAS", the tricodes against the "@" — so on a day mixing
  // played and unplayed games the columns no longer line up between the two kinds (they still do within each).
  // Elsewhere (phones, calendar cells) the parts take their natural width.
  const slots = size === 'regular' && !!logos && (side ? fatigueColumns : true);
  // one team's lists never keep an empty slot: a row without a score closes up (CK-176)
  const closed = slots && !!side && scoreSlots && !shown;
  const emptySlots = scoreSlots && !side;
  // the spaces keep textContent readable ("BOS 113 @ 121 DET"); inline-flex drops them
  const score = (n: number | undefined, win: boolean) =>
    n !== undefined ? (
      <ScoreLink url={iconUrl} className={`ck-score${win ? ' ck-score-win' : ''}${result ? '' : ' ck-score-live'}`}>
        {n}
      </ScoreLink>
    ) : (
      slots && (!!shown || emptySlots) && <span className="ck-score-slot" aria-hidden="true" />
    );
  const ot = result && overtime(game);
  const otMark = ot && (
    <>
      {' '}
      <span className="ck-ot" title="Overtime">{ot}</span>
    </>
  );
  const loss = (first: boolean) => (result && result.win !== first ? ' ck-loss' : '');

  // league records (after the game once final; else going in), on the outside of each logo (an empty slot when unknown)
  const recOf = (t: ScheduleGame['homeTeam']) => records?.get(t.teamId);
  const recText = (r?: TeamRecord) => (r ? `${r.wins}-${r.losses}` : '');
  const rec = (t: ScheduleGame['homeTeam'], home = false) =>
    records && (
      <TeamLink teamId={recOf(t) ? t.teamId : 0} view="list" className={`ck-rec${home ? ' ck-rec-home' : ''}`} title={recOf(t) ? `${teamListTip(teamLabel(t))} · record ${result ? 'after the game' : 'going in'}` : undefined} data-testid="row-rec">
        {/* two equal slots around the hyphen, so the hyphens line up down the list */}
        {recOf(t) && (
          <>
            <span className="ck-rec-w">{recOf(t)!.wins}</span>-<span className="ck-rec-l">{recOf(t)!.losses}</span>
          </>
        )}
      </TeamLink>
    );
  // the current conference position, between the record and the streak (an empty slot when unknown, so rows line up)
  const pos = (teamId: number, home = false) => {
    const p = positions?.get(teamId);
    return (
      positions && (
        // the place opens Standings with the team highlighted (CK-145)
        <TeamLink teamId={p ? teamId : 0} view="standings" className={`ck-pos${home ? ' ck-pos-home' : ''}`} title={p && `${p.tip}: ${PLACE_LINK_TIP}`} data-testid="row-pos" data-team-id={teamId}>
          {p?.text ?? ''}
        </TeamLink>
      )
    );
  };
  // "[logo] BOS 113 @ 121 DET [logo]": the away team, its score, "@", the other score,
  // the other team, logos on the outside. Each side wraps as one unit in narrow cells.
  // the open team on the right when it is at home (away @ home everywhere: CK-81, CK-135)
  const swap = !!side && side.home;
  const [first, second] = side ? (swap ? [side.opponent, side.team] : [side.team, side.opponent]) : [game.awayTeam, game.homeTeam];
  // the scores in the line's order (shown is from the open team's side) and who won each
  const [firstScore, secondScore] = swap ? [shown?.oppScore, shown?.score] : [shown?.score, shown?.oppScore];
  const firstWon = !!result && result.win !== swap;
  const secondWon = !!result && !firstWon;
  const teamCls = (open: boolean) => (side ? (open ? ' ck-self' : ' ck-opp') : '');
  const fx = !side && fatigueSlots && !!fatigue;
  // No dot on the opponent's tricode where its Fatigue component is shown (desktop Team List columns), as
  // no yellow tricode boxes beside the component; elsewhere it is the only mark of the opponent's 2nd night
  const mc = !!month && !!side;
  const oppDot = !fatigueColumns && !opp && !mc && opponentB2B;
  // month cells: the opponent's record is no longer printed; it is the hover text of the matchup and of its tricode
  const oppRecord = mc ? opp?.record : undefined;
  const oppRec = oppRecord ? `${opp!.tricode} record: ${oppRecord.wins}-${oppRecord.losses}` : undefined;
  // the public site's tricode badge, where the private one has a logo beside the tricode
  const badge = (t: ScheduleGame['homeTeam']) => (logos ? triBadge(t.teamId) : {});
  const matchup =
    side && !bothTeams ? (
      <span className="ck-matchup">
        <MatchLink game={game} gameLink={gameLink} className="ck-side">
          <MatchupAt gameId={game.gameId} className="ck-vsat" neutral={game.isNeutral}>{oppMark(game, side.home)}</MatchupAt> {logos && <TeamLogo team={side.opponent} beside />}
          <TeamLink teamId={side.opponent.teamId} className={`ck-team ck-opp${loss(false)}`} {...badge(side.opponent)}>
            {teamLabel(side.opponent)}
            {oppDot && <B2BDot tip={oppDot} />}
          </TeamLink>
          {shown && ' '}
          {shown && score(shown.oppScore, !!result && !result.win)}
          {otMark}
        </MatchLink>
      </span>
    ) : (
      <span className={`ck-matchup ck-mirror${side ? '' : ' ck-league'}${slots ? ' ck-slots' : ''}${slots && !shown && !emptySlots ? ' ck-noscore' : ''}${fx ? ' ck-fx-cols' : ''}`}>
        {/* League List with the Fatigue components: [tags] [record] matchup [record] [tags] — the tags in fixed-width
            columns on the outside, the records against the logos, so names, "@" and records line up down the list */}
        {fx && <Fatigue f={fatigue!.get(first.teamId)} trip={tripOf?.(first.teamId)} team={teamLabel(first)} badge="right" />}
        {!side && lines && <StreakChip base="ck-streak ck-lstreak" teamId={first.teamId} gameId={game.gameId} streak={lines.get(first.teamId)?.streak} testId="row-streak" />}
        {!side && lines && ' '}
        {!side && positions && <>{pos(first.teamId)} </>}
        {!side && rec(first)}
        {(records || fx) && ' '}
        <MatchLink game={game} gameLink={gameLink} className="ck-teams" title={oppRec}>
          <span className="ck-side">
            {logos && <TeamLogo team={first} beside />}
            <TeamLink teamId={first.teamId} className={`ck-team${teamCls(!swap)}${loss(!swap)}`} title={swap ? oppRec : undefined} data-opp-rec={swap && oppRecord ? `${oppRecord.wins}-${oppRecord.losses}` : undefined} {...badge(first)}>
              {fatigue ? <FatigueMark f={fatigue.get(first.teamId)} component={fx}>{teamLabel(first)}</FatigueMark> : teamLabel(first)}
              {swap && oppDot && <B2BDot tip={oppDot} />}
            </TeamLink>
            {(shown || emptySlots) && ' '}
            {score(firstScore, firstWon)}
          </span>{' '}
          <span className="ck-side">
            <MatchupAt gameId={game.gameId} className="ck-vsat" neutral={game.isNeutral}>{atMark(game)}</MatchupAt>{' '}
            {score(secondScore, secondWon)}
            {rail && (ot ? otMark : otSlot && !closed && <span className="ck-ot-slot" aria-hidden="true" />)}
            {(shown || emptySlots) && ' '}
            <TeamLink teamId={second.teamId} className={`ck-team${teamCls(swap)}${loss(swap)}`} title={swap ? undefined : oppRec} data-opp-rec={!swap && oppRecord ? `${oppRecord.wins}-${oppRecord.losses}` : undefined} {...badge(second)}>
              {fatigue ? <FatigueMark f={fatigue.get(second.teamId)} component={fx}>{teamLabel(second)}</FatigueMark> : teamLabel(second)}
              {side && !swap && oppDot && <B2BDot tip={oppDot} />}
            </TeamLink>{' '}
            {logos && <TeamLogo team={second} beside />}
          </span>
        </MatchLink>
        {(records || fx) && ' '}
        {!side && rec(second, true)}
        {!side && positions && <> {pos(second.teamId, true)}</>}
        {!side && lines && ' '}
        {!side && lines && <StreakChip base="ck-streak ck-lstreak ck-lstreak-home" teamId={second.teamId} gameId={game.gameId} streak={lines.get(second.teamId)?.streak} testId="row-streak" />}
        {fx && <Fatigue f={fatigue!.get(second.teamId)} trip={tripOf?.(second.teamId)} team={teamLabel(second)} />}
        {/* month cells: on the time line, so the matchup stays one line at the largest size */}
        {!mc && !rail && otMark}
      </span>
    );

  const streak = season?.streak;
  const seasonText = season ? seasonTip(season) : '';
  const liveText = liveScore ? `, live ${liveScore.score}–${liveScore.oppScore}` : '';
  const label = side
    ? `${away} at ${home}, ${tip.label}${result ? `, ${teamLabel(side.team)} ${result.win ? 'won' : 'lost'} ${result.score}–${result.oppScore}${ot ? ` (${ot})` : ''}` : ''}${liveText}${seasonText ? `, ${seasonText}` : ''}`
    : `${away} at ${home}, ${tip.label}${liveText}${result ? `, final ${away} ${result.score}, ${home} ${result.oppScore}${ot ? ` (${ot})` : ''}` : ''}${recOf(game.awayTeam) && recOf(game.homeTeam) ? `, records ${result ? 'after the game' : 'going in'} ${away} ${recText(recOf(game.awayTeam))}, ${home} ${recText(recOf(game.homeTeam))}` : ''}`;
  const nights = bracketNights ?? b2b.map((n) => n.night);
  const bracket = side && nights.length ? nights.join(' ') : undefined;
  const cols = fatigueColumns && !!side;
  const teamRail = rail && cols;
  const b2bLabels = side && b2b.map((n) => <B2BLabel key={n.night} night={n} short={shortB2B} />);
  const tifChip = side && tif && <TifChip tif={tif} />;

  const gameChips = (
    <>
      {marks.map((m) =>
        m.kind === 'cup' || m.kind === 'cup-final' ? (
          <CupLabel key={m.kind + m.short} game={game} className={`ck-tag ck-${m.kind}`} long={m.long}>
            {/* the fatigue columns leave no room for "NBA Cup West Quarterfinal" on the row's line: a knockout game is
                "Cup QF" there (the full name in the tooltip); a group game keeps "NBA Cup". A League List row (oneLine, CK-49):
                the Slate's label ("Cup", "QF") */}
            {oneLine ? slateMarkerText(m) : size === 'compact' || (cols && !cupTag && m.long !== 'NBA Cup') ? m.short : cupTag ?? m.long}
          </CupLabel>
        ) : (
          <span key={m.kind + m.short} className={`ck-tag ck-${m.kind}`} title={m.long}>
            {size === 'compact' || oneLine ? m.short : m.long}
          </span>
        ),
      )}
      {game.ifNecessary === 'true' && <span className="ck-tag">if nec.</span>}
      {tv.length > 0 && (tvPill || oneLine) && (
        <span className="ck-tag ck-tv ck-tv-short" data-tip={tv.join(' · ')} aria-label={`US national TV: ${tv.join(', ')}`} role="img" tabIndex={0} data-testid="tv-badge">
          TV
        </span>
      )}
    </>
  );
  const timeEl = live ? (
    // a game being played: the red LIVE label in the tip-off's place (the time no longer matters, the row keeps its columns)
    <span className="ck-time ck-time-live" data-testid="tipoff">
      {/* a calendar cell (CK-110): "LIVE Q4", no clock, so it stays clear of the series chip beside it */}
      <LiveLabel live={live} detail={size !== 'compact' || !!logos} clock={!mc} score={!scores && liveScore ? `${liveScore.score}–${liveScore.oppScore}` : undefined} />
    </span>
  ) : (
    <span className={`ck-time${tip.tbd ? ' ck-tbd' : ''}`} data-testid="tipoff">
      <TipTime tip={tip} />
    </span>
  );

  if (mc) {
    const pageUrl = gameLinkProp?.(game);
    const o = month.fatigue ? opp : undefined;
    const ownLine = month.fatigue && (!!month.streak || b2b.length > 0 || !!tif);
    const oppLine = !!o && (!!o.streak || !!o.b2b || !!o.tif || !!o.rest);
    const when = o?.now ? 'now' : result ? 'after the game' : 'going in';
    const st = month.stretch;
    const said = o && [o.record && `record ${o.record.wins}-${o.record.losses} ${when}`, o.streak && `${o.streak.kind}${o.streak.n}`, o.b2b && `back-to-back night ${o.b2b.night} (${o.b2b.pair.code})`, o.tif && mergedChip(o.tif.merged), o.rest && `${o.rest.days} days off`].filter(Boolean).join(', ');
    // the opponent's marks have their own classes and test ids: ".ck-b2b-label" and "tif" stay the calendar's team's
    const oppB2B = o?.b2b && (
      <span className={`ck-opp-b2b${o.b2b.night === 2 ? ' ck-opp-b2b-n2' : ''}`} data-testid="opp-b2b" data-night={o.b2b.night} data-code={o.b2b.pair.code} {...markTipProps(o)}>
        {legText(o.b2b.night)}
        {o.b2b.pair.travels && <PlaneIcon />}
      </span>
    );
    const oppTif = o?.tif && (
      <span className={`ck-opp-tif${o.tif.merged.position >= 3 ? ' ck-opp-tif-3' : ''}`} data-testid="opp-tif" {...stretchMark(o.tif.merged)} data-tip={`${o.tricode}: ${mergedChip(o.tif.merged)}: ${mergedTip(o.tif.merged)}`} data-tip-days={mergedDays(o.tif.merged)} data-tip-games={o.tif.merged.ids.join(' ')}>
        {mergedLabel(o.tif.merged)}
      </span>
    );
    const oppRest = o?.rest && (
      <span className={`ck-opp-rest${o.rest.tier === 'short' ? ' ck-opp-rest-short' : ''}`} data-testid="opp-rest" data-days={o.rest.days} {...markTipProps(o, `${o.tricode}: ${o.rest.tip}`)}>
        {o.rest.days}d
      </span>
    );
    const ownRow = ownLine && (
      <MonthLine team={side.team} testId="team-line">
        {month.streak && <StreakChip base="ck-streak ck-cstreak" teamId={side.team.teamId} gameId={game.gameId} streak={month.streak} testId="cell-streak" />}
        <Part on={!!st} className="ck-sc-chips">
          {b2bLabels}
          {tifChip}
        </Part>
      </MonthLine>
    );
    const oppRow = (oppLine || (!!st && !!o)) && o && (
      <MonthLine team={side.opponent} testId="opp-line" tip={o} label={`Opponent ${o.tricode}${said ? `: ${said}` : ''}`}>
        <Part on={!!st} className="ck-sc-who">
        {st && (
          <span className="ck-sc-rec" data-testid="opp-rec" data-record={o.record ? `${o.record.wins}-${o.record.losses}` : undefined}>
            <b>{o.tricode}</b> {o.record ? `${o.record.wins}-${o.record.losses}` : 'no record yet'}
          </span>
        )}
        {o.streak && <StreakChip base="ck-streak ck-cstreak" teamId={o.teamId} gameId={game.gameId} streak={o.streak} testId="opp-streak" />}
        {st && o.record && <span className="ck-sc-muted">{o.now ? 'now' : result ? 'after' : 'going in'}</span>}
        </Part>
        <Part on={!!st} className="ck-sc-chips">
        {oppB2B}
        {oppTif}
        {oppRest}
        </Part>
      </MonthLine>
    );
    // the public site's cell (CK-169): away over home, each team's streak and chips on its own line
    const stacked = StackedTeams && !month.probe && (
      <StackedTeams
        link={(children, cls) => (
          <MatchLink game={game} gameLink={gameLink} className={cls} title={oppRec}>
            {children}
          </MatchLink>
        )}
        lines={[first, second].map((t, i) => {
          const own = t === side.team;
          const chips = own
            ? month.fatigue
              ? [
                  month.streak && { text: `${month.streak.kind}${month.streak.n}`, node: <StreakChip base="ck-streak ck-cstreak" teamId={t.teamId} gameId={game.gameId} streak={month.streak} testId="cell-streak" /> },
                  ...b2b.map((n) => ({ text: `${legText(n.night)} · ${n.pair.code}`, tip: `${n.night === 1 ? '1st' : '2nd'} night of a back-to-back`, node: <B2BLabel night={n} /> })),
                  tif && { text: mergedChip(tif.merged), tip: mergedTip(tif.merged), node: tifChip },
                ]
              : []
            : o
              ? [
                  o.streak && { text: `${o.streak.kind}${o.streak.n}`, node: <StreakChip base="ck-streak ck-cstreak" teamId={o.teamId} gameId={game.gameId} streak={o.streak} testId="opp-streak" /> },
                  o.b2b && { text: legText(o.b2b.night), tip: `${o.b2b.night === 1 ? '1st' : '2nd'} night of a back-to-back`, node: oppB2B },
                  o.tif && { text: mergedLabel(o.tif.merged), tip: mergedTip(o.tif.merged), node: oppTif },
                  o.rest && { text: `${o.rest.days}d`, tip: o.rest.tip, node: oppRest },
                  // the stretch cards print the opponent's record: last, so it is the first thing left out
                  st && o.record && {
                    text: `${o.record.wins}-${o.record.losses}`,
                    tip: `${o.tricode} record ${when}`,
                    node: (
                      <span className="ck-two-rec" data-testid="opp-rec" data-record={`${o.record.wins}-${o.record.losses}`}>
                        {o.record.wins}-{o.record.losses} <span className="ck-sc-muted">{o.now ? 'now' : result ? 'after' : 'going in'}</span>
                      </span>
                    ),
                  },
                ]
              : [];
          return {
            mark: i === 1 && (
              <MatchupAt gameId={game.gameId} className="ck-vsat" neutral={game.isNeutral}>
                {atMark(game)}
              </MatchupAt>
            ),
            name: (
              <TeamLink teamId={t.teamId} className={`ck-team${teamCls(own)}${loss(own)}`} title={own ? undefined : oppRec} data-opp-rec={!own && oppRecord ? `${oppRecord.wins}-${oppRecord.losses}` : undefined} {...badge(t)}>
                {teamLabel(t)}
              </TeamLink>
            ),
            score: i === 0 ? score(firstScore, firstWon) : score(secondScore, secondWon),
            chips: chips.filter((c) => !!c),
            team: teamLabel(t),
            testId: own ? 'team-line' : 'opp-line',
            tip: own ? undefined : o,
          };
        })}
      />
    );
    // a finished game says only "OT" there (the score says it is over). A stretch card keeps the line, empty, so its chips
    // stay level with the cards beside it
    const over = !!stacked && !!result;
    const whenEl = !over ? (
      timeEl
    ) : (ot || st) && (
      <span className="ck-time" data-testid="tipoff" title={tip.full}>
        {ot || '\u00a0'}
      </span>
    );
    const otAfter = !over && otMark;
    const seriesEl = <SeriesChip s={series} gameId={game.gameId} rematch={rematch} focus={teamId} />;
    return (
      <article className={`ck-card ck-card-${size} ck-mcell${st ? ' ck-scard' : ''}${logos ? ' ck-card-logos' : ''}${result ? ' ck-card-final' : ''}${live ? ' ck-card-live' : ''}`} data-game-id={game.gameId} data-b2b={bracket} data-tip={seriesTip} data-fatigue={month.fatigue ? 'on' : 'off'} aria-label={label}>
        {st ? (
          <>
            <span className="ck-srail" data-testid="row-rail">
              {st.day}
              {whenEl}
              <span className="ck-srail-line">
                {seriesEl}
                {pageUrl && <GameLinkIcon url={pageUrl} />}
              </span>
              <span className="ck-srail-line">
                {gameChips}
                {otAfter}
              </span>
              {st.bigDay}
            </span>
            <span className="ck-sbody">
              {st.run}
              {stacked || (
                <>
                  {matchup}
                  {oppRow}
                  {ownRow}
                </>
              )}
              {st.status}
              {st.trip}
            </span>
          </>
        ) : (
          <>
            <span className="ck-mc-top">
              {whenEl}
              {gameChips}
              {otAfter}
              {/* the season-series chip (CK-92): on the time line, the one with room to spare. On the matchup line (no room
                  on a played game) or on the team line (the fullest one is already the widest line) it would make the
                  text smaller */}
              {seriesEl}
              {/* the game's page (CK-149), after the series chip as in the lists' rail; the matchup stays its link too */}
              {pageUrl && <GameLinkIcon url={pageUrl} />}
            </span>
            {stacked || (
              <>
                {matchup}
                {ownRow}
                {oppRow}
              </>
            )}
          </>
        )}
        {PRIVATE_SITE /* @site game-rotations */ && canOpen && (
          <button type="button" className="ck-open" onClick={() => onOpenGame!(game.gameId)} data-testid="open-game" title="Open rotations in rotationkit">
            Rotations ↗
          </button>
        )}
        {watch && <WatchMark gameId={game.gameId} />}
        {noteMark && <NoteMark game={game} places={cardPlaces} />}
      </article>
    );
  }

  const tvNames = tv.length > 0 && !(tvPill || oneLine) && !cut && (
    <span
      className="ck-tag ck-tv"
      title={tv.length > TV_NAMES_MAX ? undefined : 'US national TV'}
      data-tip={tv.length > TV_NAMES_MAX ? `US national TV: ${tv.join(' · ')}` : undefined}
      aria-label={tv.length > TV_NAMES_MAX ? `US national TV: ${tv.join(', ')}` : undefined}
      role={tv.length > TV_NAMES_MAX ? 'img' : undefined}
      tabIndex={tv.length > TV_NAMES_MAX ? 0 : undefined}
      data-testid="tv-badge"
    >
      {tv.slice(0, TV_NAMES_MAX).map((n, i) => (
        <Fragment key={n}>
          {i > 0 && <span className="ck-tv-sep"> · </span>}
          <span className="ck-tv-name">{n}</span>
        </Fragment>
      ))}
      {tv.length > TV_NAMES_MAX && <span className="ck-tv-more"> +{tv.length - TV_NAMES_MAX}</span>}
    </span>
  );
  const seriesChip = <SeriesChip s={series} gameId={game.gameId} rematch={rematch} focus={side ? teamId : undefined} />;
  const tags = teamRail ? (
    <>
      <span className="ck-row-links">
        {seriesChip}
        {iconUrl && <GameLinkIcon url={iconUrl} />}
      </span>
      <span className="ck-tags">
        {gameChips}
        {tvNames}
      </span>
    </>
  ) : (
    <span className="ck-tags">
      {iconUrl && <GameLinkIcon url={iconUrl} />}
      {side && lines && !season && lines.get(side.team.teamId)?.streak && <StreakChip base="ck-streak ck-cstreak" teamId={side.team.teamId} gameId={game.gameId} streak={lines.get(side.team.teamId)?.streak} testId="cell-streak" />}
      {seriesChip}
      {!cols && b2bLabels}
      {!cols && tifChip}
      {!cut && gameChips}
      {tvNames}
      {bigDay}
    </span>
  );

  return (
    <article
      className={`ck-card ck-card-${size}${rail ? ' ck-card-rail' : ''}${teamRail ? ' ck-card-trow' : ''}${cols ? ' ck-card-cols' : ''}${closed ? ` ck-card-closed${otSlot ? ' ck-closed-ot' : ''}` : ''}${logos ? ' ck-card-logos' : ''}${next ? ' ck-card-next' : ''}${result ? ' ck-card-final' : ''}${live ? ' ck-card-live' : ''}`}
      data-game-id={game.gameId}
      data-row-date={rowDate}
      data-next={next || undefined}
      data-b2b={bracket}
      data-tip={seriesTip}
      data-run={run?.kind}
      data-run-pos={run?.pos}
      data-cut={cut ? '' : undefined}
      title={cut || undefined}
      aria-label={dateLabel ? `${dateLabel}, ${label}` : label}
    >
      {/* first, so the season block stays the last part; positioned in the corner */}
      {/* CK-103: a row with the "↗" gets the game's Share menu in the copy button's place (its picture is one of its lines) */}
      {copyable && (iconUrl && !cut && shareGame ? shareGame(game) : PRIVATE_SITE /* @site copy-pictures */ && <CopyButton hover label="Copy game as image" of=".ck-card" testId="copy-game" />)}
      {teamRail ? (
        <>
          <span className="ck-rail" data-testid="row-rail">
            {dateLabel && <span className="ck-date">{dateLabel}</span>}
            {timeEl}
            {bigDay}
          </span>
          {/* every column is there on every row, empty or not, so the next ones never move */}
          <span className="ck-gnum" data-tip={season?.game ? seasonText : undefined}>{season?.game ? `G${season.game}` : ''}</span>
          <span className="ck-row-run">{run?.label && <RunLabel kind={run.kind} text={run.label.short} tip={run.label.tip} days={run.label.days} games={run.label.games} />}</span>
        </>
      ) : (
        <>
          {run?.label && <RunLabel kind={run.kind} text={run.label.text} tip={run.label.tip} days={run.label.days} games={run.label.games} />}
          {dateLabel && <span className="ck-date">{dateLabel}</span>}
          {rail ? (
            <span className="ck-rail" data-testid="row-rail">
              {timeEl}
              {tags}
            </span>
          ) : (
            timeEl
          )}
        </>
      )}
      {cols && (
        // each team's fatigue on its own side of the away @ home line (CK-135)
        <span className="ck-fat" data-testid={swap ? 'fatigue-opp' : 'fatigue-team'}>
          <Fatigue f={teamFatigue?.get(first.teamId)} team={teamLabel(first)} badge="right" focusable />
        </span>
      )}
      {matchup}
      {cols && (
        <span className="ck-fat" data-testid={swap ? 'fatigue-team' : 'fatigue-opp'}>
          <Fatigue f={teamFatigue?.get(second.teamId)} team={teamLabel(second)} focusable />
        </span>
      )}
      {(!rail || teamRail) && tags}
      {side && opp && <OpponentLine o={opp} gameId={game.gameId} final={!!result} short={oppShort} />}
      {season?.game && (
        <span className="ck-season" data-tip={seasonText} data-testid="season">
          {/* CK-91: the watch mark just left of the season block (the row's right end is the streak) */}
          {watch && !teamRail && <WatchMark gameId={game.gameId} />}
          {noteMark && !teamRail && <NoteMark game={game} places={cardPlaces} />}
          {!cut && !teamRail && <span className="ck-gnum">G{season.game}</span>}
          <span className="ck-record">{season.record ? `${season.record.wins}-${season.record.losses}` : ''}</span>
          <StreakChip teamId={teamId ?? 0} gameId={game.gameId} streak={teamId ? streak : undefined} />
        </span>
      )}
      {PRIVATE_SITE /* @site game-rotations */ && canOpen && (
        <button type="button" className="ck-open" onClick={() => onOpenGame!(game.gameId)} data-testid="open-game" title="Open rotations in rotationkit">
          Rotations ↗
        </button>
      )}
      {watch && (teamRail || !season?.game) && <WatchMark gameId={game.gameId} />}
      {noteMark && (teamRail || !season?.game) && <NoteMark game={game} places={cardPlaces} />}
    </article>
  );
}
