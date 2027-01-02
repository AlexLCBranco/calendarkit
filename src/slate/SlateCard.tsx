// The Slate's cards (the self-contained part the gauntlet's Slate widget uses, moved here from
// SlateView.tsx). Inputs: the schedule data, a date, a time zone, a notes store — nothing from calendarkit's app shell,
// URL or page. Each card: both teams (logo, full name, record and streak going in, Fatigue component), "@" before the
// home team, the tip-off time or the final score (OT), the hoopsjunkie "↗" icon, the Cup / play-off labels and the
// national TV names; under the team rows, across the card, a note box per game (NoteBox: pregame / live / postgame; its
// space label and switch in the card's top-right corner), the grid filling the width it is given, two columns while the
// room right of the info keeps SLATE_NOTE_MIN. No timers, no requests: the
// data comes in (loadCalendarData fetches it once per page), only the logos are images.

import { memo, useCallback, useEffect, useMemo, useSyncExternalStore, type CSSProperties } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { leagueFatigue, type TeamFatigue } from '../data/fatigue';
import { tripOf, type Trip } from '../data/runs';
import { dateFormat, finalScore, hasNationalTv, leagueSeasonLines, markers, nationalTv, slateMarkerText, overtime, teamLabel, tipoff, type CalendarData, type SeasonLine } from '../data/model';
import { TEAM_BY_ID } from '../data/teams';
import { PRIVATE_SITE } from '../gate';
import { Fatigue } from './Fatigue';
import { slateCardWidth, slateColumns, slateCopyZoom, slateImageSize, slateInfoColumns, slateInfoWidth, SLATE_CARD_PAD, SLATE_COPY_MARGIN, cupExtra, SLATE_CUP_TRACK, type CupTrackKind, SLATE_ROW_GAP, SLATE_ROW_TRACKS, SLATE_STRIP, SLATE_STRIP_GAP, slateCardsColumns, SLATE_CARDS_GAP, SLATE_CARDS_PAD, SLATE_CARDS_RAIL, SLATE_CARDS_ROW_GAP, SLATE_CARDS_TRACKS } from './layout';
import { cupStandingsOf } from '../data/cup';
import { useCupFates, useCupStakes } from './cupFates';
import { cupStakesNow, type StakeChip } from '../data/cupStakes';
import { cupFatesNow, type Decided } from '../data/cupDecide';
import { CupSquare, cupSquareNow } from './CupSquare';
import { HostTag, VenueBadge } from './VenueMarker';
import { knockoutVenue, prepFor, venueArena } from '../data/knockout';
import type { GameLink } from './links';
import { NoteBox, NoteCopy, NoteLive } from './NoteBox';
import type { SlateNotes } from './notes';
import { SeriesChip } from './series';
import { leagueRematches, leagueSeries } from '../data/series';
import { fmtOdds, gameLive, gameOdds, withFinals, type DayOdds, type GameLive, type GameOdds, type SlateOdds } from './odds';
import { LiveLabel } from './live';
import { atMark, neutralProps, useMatchupAtProps } from './matchupLink';
import { GameLinkIcon, ScoreLink, seasonTip, TeamLogo, TipTime } from './parts';
import { TeamLink, teamListTip } from './teamLink';
import { CupLabel } from './cupLink';
import { BigDayLabel, BigDayMark } from './bigDay';
import { StreakChip } from './streakPopup';
import { teamAroundProps } from './teamAround';
import { slateHeaderLabel } from './header';
import { nightFacts, tonightOf } from '../data/tonight';
import { isCold } from '../data/cold';
import { ColdMark, GameMenuButton } from './gameLinks';
import type { NightCold, SlateCold } from './weather';
import { UnderdogLink } from './UnderdogLink';
import { MarksSpot, SideMarks } from './MarksSpot';
import { DayNote, DayNoteCopy } from './DayNote';

/** The day's games (TV games only when filtered), in tip-off order; [] on a day without games. */
export const slateGames = (data: CalendarData, date: string, tvOnly = false) => {
  const all = data.byDate.get(date) ?? [];
  return tvOnly ? all.filter(hasNationalTv) : all;
};

export interface SlateDayProps {
  data: CalendarData;
  /** The day shown (NBA / ET game date, YYYY-MM-DD); a day without games shows "No games." */
  date: string;
  /** IANA zone for the tip-off times; default: the browser's. */
  timeZone?: string;
  /** The games' notes; none: info-only cards. */
  notes?: SlateNotes;
  /** The width the grid fills (CSS px): with notes, two columns while each note box keeps SLATE_NOTE_MIN, else one;
   *  without, as many tight info-only cards as fit. */
  width?: number;
  tvOnly?: boolean;
  /** Each card's "↗" link (e.g. hoopsjunkieLink); none: no icon. */
  gameLink?: GameLink;
  /** Moneyline odds (liveOddsStore()); none: no request, the odds column stays empty. */
  odds?: SlateOdds;
  /** Each card's game button (its links); the host renders useGameLinksPopup. None: no button. */
  gameMenu?: boolean;
  /** The cold-weather store (liveColdStore()); none: no request, no flags. */
  cold?: SlateCold;
  /** Only these games' cards (the Slate page's marks filter); none: every game. */
  only?: (gameId: string) => boolean;
  /** CK-91, only without `notes`: each card's marks column at its right end (the game button on top, the eyes under it),
   *  read from and saved to this store. Off by default: the site's own Slate page turns it on, never a host's widget. */
  marksColumn?: SlateNotes;
  /** CK-139: each game a separate rounded card with a time rail, everything a step bigger (styles/slate-cards.css). Off by
   *  default: the site's own Slate page turns it on; a host's widget and the copied images keep the tight grid. */
  cards?: boolean;
  /** CK-182, CK-196: the day's own note, one thin line under the header line, read from and saved to this store, whether
   *  `notes` is given or not. None: no line. */
  dayNote?: SlateNotes;
}

/**
 * One day's cards: the grid (and "No games." on an empty day). It follows other tabs' notes for as long as it is shown
 * (`notes.listen`; the default store keeps one storage listener per page however many grids there are).
 */
const NO_SUB = () => () => {};
const NONE = () => undefined;
const NO_GAMES: ScheduleGame[] = [];

/** The day's odds from the store (undefined until they come, or without a store), and the night's games with the
    finals ESPN already has (gauntlet GT-5): a night is over once every game is final, either way. */
function useDayOdds(odds: SlateOdds | undefined, date: string, raw: ScheduleGame[]): { day: DayOdds | undefined; games: ScheduleGame[] } {
  const day = useSyncExternalStore(odds ? (fn) => odds.subscribe(date, fn) : NO_SUB, odds ? () => odds.get(date) : NONE);
  const games = useMemo(() => withFinals(raw, day), [raw, day]);
  const allOver = games.every((g) => g.status === 'final');
  // after the cards are on screen (an effect): load, and refresh while shown
  // live scores (CK-21): the night's games are watched, so the refresh goes every minute from 15 min before a tip-off
  useEffect(() => odds?.show(date, allOver, raw), [odds, date, allOver, raw]);
  return { day, games };
}

/**
 * What every card of a night needs beyond its own game, for the grid and for a card drawn alone (SlateGame): the
 * night's odds and live scores, its games as they stand now, its Cup track and its cold flags.
 */
function useNight(data: CalendarData, date: string, tvOnly: boolean, odds?: SlateOdds, cold?: SlateCold) {
  const nightCold = useNightCold(cold, date, data.byDate.get(date) ?? NO_GAMES);
  // The whole night decides when the refresh stops (tvOnly or not), as before; the cards are the games shown.
  const { day } = useDayOdds(odds, date, data.byDate.get(date) ?? NO_GAMES);
  const shown = useMemo(() => slateGames(data, date, tvOnly), [data, date, tvOnly]);
  const games = useMemo(() => withFinals(shown, day), [shown, day]);
  const night = isCupNight(games);
  const fates = useCupFates(data, night);
  const chips = useCupStakes(data, date, night);
  return { nightCold, day, games, fates, chips, cup: cupKind(games, fates, chips) };
}

export function SlateDay({ data, date, timeZone, notes, width = 1840, tvOnly = false, gameLink, odds, gameMenu = false, cold, only, marksColumn, cards = false, dayNote }: SlateDayProps) {
  const night = useNight(data, date, tvOnly, odds, cold);
  const { nightCold, day, fates, chips, cup } = night;
  const games = only ? night.games.filter((g) => only(g.gameId)) : night.games;
  const markCol = notes ? undefined : marksColumn;
  const cols = cards ? slateCardsColumns(width, cup, !!notes) : notes ? slateColumns(width, cup) : slateInfoColumns(width, cup, !!markCol);
  useEffect(() => (notes ?? markCol)?.listen?.(), [notes, markCol]);
  return (
    <>
      {/* A game-less day of the season is reachable and says so */}
      {night.games.length === 0 && (
        <p className="ck-empty ck-no-games" data-testid="no-games" data-day={date}>
          {tvOnly ? 'No national TV games' : 'No games'} on {dateFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`))}
          <BigDayLabel data={data} date={date} className=" ck-bigday-slate" plain />
        </p>
      )}
      <div className={`ck-slate-grid${notes ? ' ck-slate-wide' : ''}${cards ? ' ck-slate-cards' : ''}`} data-cols={cols} data-cup={cup || undefined} data-markcol={markCol ? '' : undefined} style={cards ? cardsVars(cols, cup) : slateVars(cols, cup, !!markCol)}>
        {night.games.length > 0 && <SlateHeader date={date} data={data} controls facts />}
        {night.games.length > 0 && dayNote && <DayNote store={dayNote} date={date} />}
        {games.map((g) => (
          <SlateCard key={g.gameId} data={data} game={g} timeZone={timeZone} gameLink={gameLink} notes={notes} odds={gameOdds(day, g)} live={gameLive(g, day)} cupNight={cup} fates={fates} chips={chips} gameMenu={gameMenu} cold={nightCold?.get(g.gameId)} markCol={markCol} />
        ))}
      </div>
    </>
  );
}

/** A night with Cup group games — every card gets the Cup track (layout.ts SLATE_CUP_TRACK). */
export const isCupNight = (games: readonly ScheduleGame[]) => games.some((g) => g.isCupGroupGame || isKnockout(g));
/** A Cup knockout game (quarterfinal, semifinal, Championship). */
export const isKnockout = (g: ScheduleGame) => g.isCupKnockout || g.gameType === 'cup-final';
/** The night's feels-like temperatures from the store (undefined until they come, or without one); asks once shown. */
function useNightCold(cold: SlateCold | undefined, date: string, games: ScheduleGame[]): NightCold | undefined {
  const night = useSyncExternalStore(cold ? (fn) => cold.subscribe(date, fn) : NO_SUB, cold ? () => cold.get(date) : NONE);
  useEffect(() => cold?.show(date, games), [cold, date, games]);
  return night;
}

/** The night's Cup track: none, the squares, or the squares and the IN / OUT column (a Cup team on show is decided). */
export const cupKind = (games: readonly ScheduleGame[], fates?: Decided, chips?: Map<number, StakeChip[]>): 0 | 1 | 2 | 3 => {
  if (!isCupNight(games)) return 0;
  const cupTeams = games.filter((g) => g.isCupGroupGame).flatMap((g) => [g.homeTeam.teamId, g.awayTeam.teamId]);
  if (chips && cupTeams.some((id) => chips.has(id))) return 3;
  return fates && cupTeams.some((id) => fates.fate.has(id)) ? 2 : 1;
};

/** The layout constants as CSS variables (layout.ts is the one source of the sizes). */
const T = SLATE_ROW_TRACKS;
const layoutVars = (cup: CupTrackKind) => ({
  '--ck-slate-info': `${slateInfoWidth(cup)}px`,
  '--ck-slate-card-w': `${slateCardWidth(cup)}px`,
  '--ck-slate-pad': `${SLATE_CARD_PAD}px`,
  '--ck-slate-strip': `${SLATE_STRIP}px`,
  '--ck-slate-strip-gap': `${SLATE_STRIP_GAP}px`,
  '--ck-slate-row-gap': `${SLATE_ROW_GAP}px`,
  '--ck-slate-tracks': `${T.at}px ${T.logo}px ${T.name}px ${T.rec}px ${T.streak}px ${cup ? `${SLATE_CUP_TRACK + cupExtra(cup)}px ` : ''}${T.fx}px ${T.odds}px`,
});
const VARS = [layoutVars(0), layoutVars(1), layoutVars(2), layoutVars(3)] as const;
const varsOf = (cup: CupTrackKind) => VARS[cup === true ? 1 : cup === false ? 0 : cup];
const slateVars = (cols: number, cup: CupTrackKind = false, markCol = false) => ({ ...varsOf(cup), ...(markCol ? { '--ck-slate-card-w': `${slateCardWidth(cup, true)}px` } : {}), '--ck-slate-cols': cols }) as CSSProperties;

/** CK-139's sizes, the same variables. The name track gives way first in a narrow window (SLATE_CARDS_SQUEEZE). */
const C = SLATE_CARDS_TRACKS;
const cardsVars = (cols: number, cup: CupTrackKind) =>
  ({
    '--ck-slate-pad': `${SLATE_CARDS_PAD}px`,
    '--ck-slate-strip': `${SLATE_CARDS_RAIL}px`,
    '--ck-slate-strip-gap': `${SLATE_STRIP_GAP}px`,
    '--ck-slate-row-gap': `${SLATE_CARDS_ROW_GAP}px`,
    '--ck-slate-cards-gap': `${SLATE_CARDS_GAP}px`,
    '--ck-slate-tracks': `${C.at}px ${C.logo}px minmax(0, ${C.name}px) ${C.rec}px ${C.streak}px ${cup ? `${SLATE_CUP_TRACK + cupExtra(cup)}px ` : ''}${C.fx}px ${C.odds}px`,
    '--ck-slate-cols': cols,
  }) as CSSProperties;

/**
 * The copied image (and a selection's): the cards in `cols` columns, touching (one shared 1 px line between them, CK-7),
 * SLATE_COPY_MARGIN around them, on nothing — only the cards are opaque. `cardWidth`: the on-screen card width, so cards wrap their text as on screen.
 */
/** The Cup track kind of a copied night (as SlateCopy draws it). */
export const slateCopyCup = (data: CalendarData, games: readonly ScheduleGame[]) => cupKind(games, cupFatesNow(data), games[0] && cupStakesNow(data, games[0].dateEt));

export function SlateCopy({ data, games: raw, cols, cardWidth, timeZone, notes, odds, gameLink, editNotes = false, gameMenu = false, cold, dayNote }: { /** The day's own note under the header line, when it has text (CK-182): the whole night's picture with notes */ dayNote?: SlateNotes; /** feels-like °C per game (CK-16) */ cold?: NightCold; /** A host showing the copy layout live: each card's game button, as on the Slate page (the host renders useGameLinksPopup); never passed for an image. */ gameMenu?: boolean; data: CalendarData; games: ScheduleGame[]; cols: number; cardWidth: number; timeZone?: string; notes?: SlateNotes; odds?: DayOdds; /** A host showing the copy layout live (the gauntlet's Slate widget): each card's "↗" and score links; none in images. */ gameLink?: GameLink; /** A host showing the copy layout live: a click on a note opens it for typing (NoteLive); never in images. */ editNotes?: boolean }) {
  // The finals ESPN already has (gauntlet GT-5): a game over tonight shows its score before the morning snapshot.
  const games = useMemo(() => withFinals(raw, odds), [raw, odds]);
  const cup = slateCopyCup(data, games);
  // The info drawn larger inside the card (its info column widened to match), the note box narrower
  const zoom = slateCopyZoom(cardWidth, cup, !!notes);
  // the night's facts and its note belong to the whole night, not to a selection of its games (CK-196)
  const night = games[0] && data.byDate.get(games[0].dateEt)?.length === games.length;
  // a host's Slate shown live (the whiteboard's) has the note's line, typed in there too; one game alone is a card of
  // its own (a game board's bar), never a night
  const liveNote = editNotes && night && games.length > 1 ? notes : undefined;
  return (
    <div className="ck-slate-copy" style={{ ...varsOf(cup), ...(zoom > 1 ? { '--ck-slate-info': `${slateInfoWidth(cup) * zoom}px`, '--ck-copy-zoom': zoom } : {}), width: slateImageSize(games.length, cols, { width: cardWidth, height: 0 }).width, '--ck-slate-cols': cols, '--ck-slate-card': `${cardWidth}px`, '--ck-slate-margin': `${SLATE_COPY_MARGIN}px` } as CSSProperties} data-zoom={zoom}>
      {/* the header's controls only where the copy layout is shown live (a host's widget), never in an image */}
      {games[0] && <SlateHeader date={games[0].dateEt} data={data} controls={!!(gameLink || editNotes)} facts={night} />}
      {liveNote && <DayNote key={games[0]!.dateEt} store={liveNote} date={games[0]!.dateEt} live />}
      {games[0] && dayNote && !liveNote && <DayNoteCopy store={dayNote} date={games[0].dateEt} />}
      {games.map((g) => (
        <SlateCard key={g.gameId} data={data} game={g} timeZone={timeZone} gameLink={gameLink} notes={notes} odds={gameOdds(odds, g)} live={gameLive(g, odds)} cupNight={cupKind(games, cupFatesNow(data), games[0] && cupStakesNow(data, games[0].dateEt))} fates={cupFatesNow(data)} chips={games[0] && cupStakesNow(data, games[0].dateEt)} copy editNotes={editNotes} gameMenu={gameMenu} cold={cold?.get(g.gameId)} />
      ))}
    </div>
  );
}

/** The header line across the top of the grid ("SLATE · Wed, Nov 18 · NBA"), on screen, in copies and in host widgets,
    going on with the night's facts (CK-196: "9 games · 2 on TV · 2nd night: CLE DEN"; the whole night's, whatever filter
    the cards are under); its controls (Underdog) only where it is shown live. */
function SlateHeader({ date, data, controls, facts }: { date: string; data: CalendarData; /** The header's controls (shown live); none in images */ controls?: boolean; /** The night's facts; not over a selection of its games */ facts?: boolean }) {
  const f = useMemo(() => (facts ? nightFacts(tonightOf(data, date)) : undefined), [facts, data, date]);
  return (
    <div className="ck-slate-header" data-testid="slate-header">
      <span data-testid="slate-header-label">{slateHeaderLabel(date)}</span>
      {f && (
        <span className="ck-slate-facts" data-testid="slate-facts">
          {' · '}
          <span className={f.off ? 'ck-slate-facts-games' : undefined} data-testid="slate-facts-games" data-tip={f.off}>
            {f.games}
          </span>
          {f.more.map((t) => ` · ${t}`)}
        </span>
      )}
      <BigDayLabel data={data} date={date} className=" ck-bigday-slate" plain />
      {/* @site slate-underdog private: The link to Underdog NBA on X in the Slate's header */}
      {/* Underdog NBA on X (CK-73): wherever the header has its controls, never in an image; private only (CK-122) */}
      {PRIVATE_SITE /* @site slate-underdog */ && controls && <UnderdogLink />}
    </div>
  );
}

export interface SlateGameProps {
  data: CalendarData;
  /** The game (a `slateNight` entry's `game`). */
  game: ScheduleGame;
  timeZone?: string;
  /** The game's notes; none: the info-only card. */
  notes?: SlateNotes;
  /** With notes: the card's width (CSS px); the info-only card is always its content's width (slateCardWidth). */
  width?: number;
  gameLink?: GameLink;
  /** Moneyline odds and live scores (liveOddsStore()); none: no request, the game as the snapshot has it. */
  odds?: SlateOdds;
  gameMenu?: boolean;
  cold?: SlateCold;
}

/**
 * One game's card on its own — the card SlateDay draws for it that night (the same SlateCard: live score, odds, the
 * night's Cup track), with nothing around it, for a host that lays cards out itself (a Slate mixing sports in time
 * order). Its box is the card's: slateCardWidth(cup) wide without notes.
 */
export function SlateGame({ data, game, timeZone, notes, width, gameLink, odds, gameMenu = false, cold }: SlateGameProps) {
  const { nightCold, day, games, fates, chips, cup } = useNight(data, game.dateEt, false, odds, cold);
  const now = games.find((g) => g.gameId === game.gameId) ?? game;
  useEffect(() => notes?.listen?.(), [notes]);
  return (
    <div className="ck-slate-one" data-testid="slate-one" data-cup={cup || undefined} style={{ ...varsOf(cup), width: notes && width ? width : slateCardWidth(cup) } as CSSProperties}>
      <SlateCard data={data} game={now} timeZone={timeZone} gameLink={gameLink} notes={notes} odds={gameOdds(day, now)} live={gameLive(now, day)} cupNight={cup} fates={fates} chips={chips} gameMenu={gameMenu} cold={nightCold?.get(now.gameId)} />
    </div>
  );
}

/** A game's chips under its time: the ↗ (none in a picture), the season series, TV, the Cup / play-off tags. The Spots
    page's cards have the same ones (CK-141). */
export function RailChips({ data, game, url, cold }: { data: CalendarData; game: ScheduleGame; url?: string; cold?: number }) {
  const tv = nationalTv(game);
  return (
    <span className="ck-slate-chips">
      {/* The game page is this icon, not the team names; a control, so never in a copy */}
      {url && (
        <GameLinkIcon url={url} />
      )}
      {/* @site slate-cold different: The ❄ of a very cold night: on the card's small button on the private site, beside the time on the public one */}
      {/* the public site's game button is a share icon: the cold mark sits here, by the time (CK-122) */}
      {!PRIVATE_SITE /* @site slate-cold */ && <ColdMark cold={cold} />}
      <SeriesChip s={leagueSeries(data).get(game.gameId)} gameId={game.gameId} rematch={leagueRematches(data).get(game.gameId)} />
      {tv.length > 0 && (
        <span className="ck-slate-tv-pill" data-tip={tv.join(' · ')} aria-label={`National TV: ${tv.join(', ')}`} title={tv.join(' · ')} data-testid="tv-badge">
          TV
        </span>
      )}
      {markers(game).map((m) =>
        m.kind === 'cup' || m.kind === 'cup-final' ? (
          <CupLabel key={m.kind + m.short} game={game} className={`ck-tag ck-${m.kind}`} long={m.long}>
            {slateMarkerText(m)}
          </CupLabel>
        ) : (
          <span key={m.kind + m.short} className={`ck-tag ck-${m.kind}`} title={m.long} data-tip={m.long}>
            {m.short}
          </span>
        ),
      )}
      {game.ifNecessary === 'true' && <span className="ck-tag">if nec.</span>}
    </span>
  );
}

/** One game as a card. */
export const SlateCard = memo(function SlateCard({ data, game, timeZone, gameLink, notes, odds, live, copy = false, editNotes = false, cupNight = false, fates, chips, gameMenu = false, cold, markCol }: { /** CK-91: the marks column (SlateDayProps.marksColumn); the game button moves into it */ markCol?: SlateNotes; /** Feels-like °C at tip-off (CK-16), when known */ cold?: number; data: CalendarData; game: ScheduleGame; timeZone?: string; gameLink?: GameLink; notes?: SlateNotes; odds?: GameOdds; /** The game being played (CK-21): score so far, period, clock */ live?: GameLive; copy?: boolean; /** The game button (SlateDayProps.gameMenu; SlateCopy passes it only where a host shows the copy live) */ gameMenu?: boolean; /** In the copy layout, notes open for typing on a click (SlateCopy editNotes) */ editNotes?: boolean; /** The night's Cup track (cupKind; true = 1) */ cupNight?: CupTrackKind; /** IN / OUT */ fates?: Decided; /** Tonight's stakes chips */ chips?: Map<number, StakeChip[]> }) {
  const fx = leagueFatigue(data).get(game.gameId);
  const lines = leagueSeasonLines(data).get(game.gameId);
  const result = finalScore(game, game.awayTeam.teamId);
  const ot = result && overtime(game);
  const tip = tipoff(game, timeZone);
  const tv = nationalTv(game);
  const away = teamLabel(game.awayTeam);
  const home = teamLabel(game.homeTeam);
  const url = gameLink?.(game);
  const label = `${away} at ${home}, ${tip.label}${live ? `, live ${away} ${live.away}, ${home} ${live.home}` : ''}${result ? `, final ${away} ${result.score}, ${home} ${result.oppScore}${ot ? ` (${ot})` : ''}` : ''}`;
  return (
    // A national TV game's card is outlined and tinted in the TV badge's green (nothing else uses it)
    <article className={`ck-slate-card${result ? ' ck-slate-final' : ''}${live ? ' ck-slate-live' : ''}${tv.length ? ' ck-slate-tv' : ''}${notes ? ' ck-with-note' : ''}${markCol ? ' ck-with-markcol' : ''}`} data-game-id={game.gameId} aria-label={label}>
      <div className="ck-slate-info">
        {/* The strip — tip-off time (once over: the same, small and grey, then "OT") on top, then the ↗ link, the TV pill and the
            Cup / play-off tags, wrapping inside the strip; beside the two team rows instead of a line of its own */}
        <div className="ck-slate-strip">
          {result ? (
            <span className="ck-slate-status" data-testid="slate-status">
              {/* when it started (CK-192), small, inside the line's own height; a game without a time keeps the empty line */}
              {tip.tbd ? ot || '\u00a0' : (
                <>
                  <span className="ck-slate-began" data-testid="slate-began">
                    <TipTime tip={tip} />
                  </span>
                  {ot && ` ${ot}`}
                </>
              )}
            </span>
          ) : live ? (
            <span className="ck-slate-status ck-slate-livestatus" data-testid="slate-status">
              {/* the strip has room for "Q3 4:12" after the tag; a longer clock shows the period (the full clock in the tooltip) */}
              <LiveLabel live={live} maxChars={7} />
            </span>
          ) : (
            <span className={`ck-slate-status ck-slate-time${tip.tbd ? ' ck-tbd' : ''}`} data-testid="tipoff">
              <TipTime tip={tip} />
            </span>
          )}
          <RailChips data={data} game={game} url={url} cold={cold} />
          {/* a holiday or a big NBA date: a star in the strip's corner (it takes no room from the chips) */}
          <BigDayMark data={data} date={game.dateEt} />
        </div>
        <div className="ck-slate-teams">
          <TeamRow menu={gameMenu && !markCol ? `${away} at ${home}` : undefined} cold={markCol || !PRIVATE_SITE /* @site slate-cold */ ? undefined : cold} cup={cupNight ? { data, game, live, gameLink, fates: cupNight === 2 || cupNight === 3 ? fates : undefined, chips: cupNight === 3 ? chips : undefined } : undefined} team={game.awayTeam} gameId={game.gameId} f={fx?.get(game.awayTeam.teamId)} trip={tripOf(data, game.awayTeam.teamId, game.gameId)} line={lines?.get(game.awayTeam.teamId)} url={url} score={result ? { n: result.score, win: result.win } : live && { n: live.away, win: false, live: true }} odds={odds?.away} provider={odds?.provider} />
          <TeamRow cup={cupNight ? { data, game, live, gameLink, fates: cupNight === 2 || cupNight === 3 ? fates : undefined, chips: cupNight === 3 ? chips : undefined } : undefined} team={game.homeTeam} gameId={game.gameId} f={fx?.get(game.homeTeam.teamId)} trip={tripOf(data, game.homeTeam.teamId, game.gameId)} line={lines?.get(game.homeTeam.teamId)} url={url} score={result ? { n: result.oppScore, win: !result.win } : live && { n: live.home, win: false, live: true }} odds={odds?.home} provider={odds?.provider} home neutral={game.isNeutral} />
        </div>
      </div>
      {markCol && <MarkColumn store={markCol} gameId={game.gameId} label={`${away} at ${home}`} menu={gameMenu} cold={PRIVATE_SITE /* @site slate-cold */ ? cold : undefined} />}
      {notes && (copy ? editNotes ? <NoteLive store={notes} gameId={game.gameId} label={`${away} at ${home}`} /> : <NoteCopy note={notes.get(game.gameId)} /> : <NoteBox store={notes} gameId={game.gameId} label={`${away} at ${home}`} />)}
    </article>
  );
});

/**
 * CK-91: the card's marks column (notes hidden, the site's Slate page): the game button on top with stay away / one bet
 * beside it when set, the eyes under it opening the marks menu. Follows its own game's note only.
 */
function MarkColumn({ store, gameId, label, menu, cold }: { store: SlateNotes; gameId: string; label: string; menu: boolean; cold?: number }) {
  const note = useSyncExternalStore(
    useCallback((fn: () => void) => store.subscribe(gameId, fn), [store, gameId]),
    () => store.get(gameId),
  );
  return (
    <div className="ck-slate-markcol" data-testid="mark-col">
      <span className="ck-markcol-top">
        {menu ? <GameMenuButton gameId={gameId} label={label} cold={cold} /> : <ColdMark cold={cold} />}
        <SideMarks marks={note.marks} />
      </span>
      <MarksSpot store={store} gameId={gameId} note={note} label={label} eyesOnly />
    </div>
  );
}

/**
 * "[@] [logo] Wizards 113 3-1 W2 [fatigue]": one team; the home team's row starts with the "@" (the away row keeps its
 * room). Record and streak going in: the Team List season line's rule, colours and tooltip.
 */
function TeamRow({ menu, cold, cup, team, gameId, f, trip, line, score, url, odds, provider, home = false, neutral = false }: { /** a neutral court: the home row's "@" is an "N" (CK-69) */ neutral?: boolean; /** The away row: the game button in its empty "@" cell (its label) */ menu?: string; /** feels-like °C at tip-off (the away row shows the mark) */ cold?: number; url?: string; cup?: { data: CalendarData; game: ScheduleGame; live?: GameLive; gameLink?: GameLink; fates?: Decided; chips?: Map<number, StakeChip[]> }; team: ScheduleGame['homeTeam']; gameId: string; f?: TeamFatigue; /** its road trip or homestand (CK-204) */ trip?: Trip; line?: SeasonLine; score?: { n: number; win: boolean; /** a score so far (CK-21): no winner, not dimmed */ live?: boolean }; odds?: number; provider?: string; home?: boolean }) {
  const t = TEAM_BY_ID.get(team.teamId);
  // the home row's "@": both teams' schedules under a host (CK-62)
  const atProps = useMatchupAtProps(gameId);
  const rec = line?.record;
  const streak = line?.streak;
  const tip = line && seasonTip(line) ? `${teamLabel(team)}: ${seasonTip(line)}` : undefined;
  // the team's games around this one, on hover (CK-170)
  const around = teamAroundProps(team.teamId, gameId);
  const loss = score && !score.win && !score.live ? ' ck-loss' : '';
  const out = cup?.game.isCupGroupGame && cup.fates?.fate.get(team.teamId) === 'out' ? ' ck-cup-out-row' : '';
  return (
    <span className={`ck-slate-row${loss}${out}`} data-side={home ? 'home' : 'away'}>
      <span className="ck-slate-at" aria-hidden={!home && !menu && !isCold(cold)} {...(home ? { ...atProps, ...neutralProps(neutral) } : {})}>
        {home ? atMark({ isNeutral: neutral }) : menu ? <GameMenuButton gameId={gameId} label={menu} cold={cold} /> : <ColdMark cold={cold} />}
      </span>
      <TeamLogo team={team} attrs={around} />
      {/* The name and, right after it, the final score (the game's page) */}
      <span className="ck-slate-namecell">
        <TeamLink teamId={team.teamId} className="ck-slate-name" data-tricode={teamLabel(team)} {...around}>
          {t?.name ?? teamLabel(team)}
        </TeamLink>
        <ScoreLink url={score ? url : undefined} className={`ck-slate-score${score?.win ? ' ck-score-win' : ''}${score?.live ? ' ck-score-live' : ''}`}>
          {score?.n ?? ''}
        </ScoreLink>
      </span>
      {/* the record is the team's List (every game, the rest days); the name and logo stay its Calendar */}
      <TeamLink teamId={rec ? team.teamId : 0} view="list" className="ck-slate-rec" data-tip={rec ? `${teamListTip(teamLabel(team))}${tip ? `
${tip}` : ''}` : undefined} data-testid="slate-rec">
        {rec ? `${rec.wins}-${rec.losses}` : ''}
      </TeamLink>
      <StreakChip teamId={team.teamId} gameId={gameId} streak={streak} base="ck-slate-streak" testId="slate-streak" label={tip} />
      {cup && (isKnockout(cup.game) ? <KoTrack data={cup.data} game={cup.game} teamId={team.teamId} home={home} /> : <CupTrack {...cup} teamId={team.teamId} />)}
      <Fatigue f={f} trip={trip} team={teamLabel(team)} shortChip />
      {/* The moneyline, decimal; its column is reserved, empty until (unless) the odds come */}
      {PRIVATE_SITE /* @site slate-odds */ && <span className="ck-slate-odds" data-testid="slate-odds" data-tip={odds ? `${teamLabel(team)} moneyline ${fmtOdds(odds)} (decimal${provider ? `, ${provider}` : ''}; the last line before tip-off once the game has started)` : undefined}>
        {odds ? fmtOdds(odds) : ''}
      </span>}
    </span>
  );
}

/**
 * A Cup group game's team: its 4 group games as mini squares in order (played: W / L and the margin;
 * to come: the opponent; tonight's ringed), each its game page; then its group record over its differential. A card
 * that isn't a Cup game keeps the track empty (the night's cards stay one size).
 */
function CupTrack({ data, game, live, gameLink, teamId, fates, chips }: { data: CalendarData; game: ScheduleGame; /** tonight's game being played (CK-21) */ live?: GameLive; gameLink?: GameLink; teamId: number; fates?: Decided; chips?: Map<number, StakeChip[]> }) {
  const t = game.isCupGroupGame && teamId ? cupStandingsOf(data).byTeam.get(teamId) : undefined;
  if (!t) return <span className="ck-slate-cup" data-testid="slate-cup" />;
  const diff = t.diff > 0 ? `+${t.diff}` : t.diff < 0 ? `−${-t.diff}` : '0';
  return (
    <span className="ck-slate-cup" data-testid="slate-cup" data-team={t.tricode}>
      <span className="ck-slate-cup-squares">
        {t.slots.map((s) => (
          <CupSquare key={s.gameId} g={s.gameId === game.gameId ? cupSquareNow(s, game, live) : s} margin tonight={s.gameId === game.gameId} url={gameLink?.(s.game)} />
        ))}
      </span>
      {chips ? <StakeChips chips={game.isCupGroupGame ? chips.get(teamId) : undefined} fate={fates?.fate.get(teamId)} /> : fates && <CupFateTag fate={fates.fate.get(teamId)} />}
      <span className="ck-slate-cup-rec" data-tip={`${t.tricode} in the Cup: ${t.w}-${t.l} in group play, point differential ${diff}`} aria-label={`Cup group record ${t.w}-${t.l}, differential ${diff}`}>
        <span>{`${t.w}-${t.l}`}</span>
        <span className={t.diff > 0 ? 'ck-cup-pos-text' : t.diff < 0 ? 'ck-cup-neg-text' : ''}>{diff}</span>
      </span>
    </span>
  );
}

/** "IN" (clinched a knockout spot, green) or "OUT" (can't qualify any more, muted gray); nothing while alive. */
function CupFateTag({ fate }: { fate?: 'in' | 'out' }) {
  return (
    <span className="ck-slate-cup-fate" data-testid="cup-fate" data-fate={fate ?? ''}>
      {fate === 'in' && (
        <span className="ck-cup-fate-in" title="Clinched a knockout spot (mathematically certain)">
          IN
        </span>
      )}
      {fate === 'out' && (
        <span className="ck-cup-fate-out" title="Can no longer qualify for the knockout rounds (mathematically certain)">
          OUT
        </span>
      )}
    </span>
  );
}

/**
 * The team's stakes tonight, in the B2B / 3-in-4 chips' style, two at most (each one's tooltip has
 * the details: the result needed, or the differential math); a decided team keeps its IN / OUT tag here instead.
 */
export function StakeChips({ chips, fate }: { chips?: StakeChip[]; fate?: 'in' | 'out' }) {
  if (!chips?.length) return fate ? <CupFateTag fate={fate} /> : <span className="ck-slate-cup-chips" />;
  return (
    <span className="ck-slate-cup-chips" data-testid="stake-chips">
      {chips.slice(0, 2).map((c) => (
        <span key={c.kind} className={`ck-stake ck-stake-${c.kind}`} data-tip={c.tip} data-kind={c.kind} title={c.tip}>
          {c.text}
        </span>
      ))}
    </span>
  );
}

/**
 * A knockout card's track — the venue, from the feed (knockoutVenue): "HOST" on the host team's row;
 * the Championship's "Neutral · Hinkle Fieldhouse" (city in its tooltip) on the first row (neither team gets HOST); "venue TBD"
 * while the feed hasn't set it.
 */
function KoTrack({ data, game, teamId, home }: { data: CalendarData; game: ScheduleGame; teamId: number; home: boolean }) {
  const venue = knockoutVenue(game);
  // The team's rest and (for the road team) travel before the game
  const prep = teamId ? prepFor(data, teamId, game.dateEt, venueArena(game)) : undefined;
  return (
    <span className="ck-slate-cup ck-slate-ko" data-testid="slate-ko">
      {venue.kind === 'host' && venue.teamId === teamId && teamId !== 0 && <HostTag />}
      {!home && venue.kind !== 'host' && <VenueBadge venue={venue} compact />}
      {prep && (
        <span className="ck-ko-prep" data-testid="ko-prep" data-tip={prep.tip} title={prep.tip}>
          {prep.text}
        </span>
      )}
    </span>
  );
}
