// The Slate's self-contained part: one day of NBA games as cards with a note box each — what calendarkit's
// League → Slate shows and the gauntlet's Slate widget puts on the whiteboard. Inputs: the schedule data
// (loadCalendarData), a date, a time zone and a notes store (localNotesStore by default); nothing from calendarkit's app
// shell. Styles: ./slate.css. docs/slate-in-gauntlet.md is the guide.

export { calendarDataFromRaw, loadCalendarData, refreshCalendarData, SCHEDULE_CHECK_MS } from '../data/load';
export type { CalendarData } from '../data/model';
export { SCHEDULE_DATA_URL } from '../data/address';
export { SlateCard, SlateCopy, SlateDay, SlateGame, slateGames, type SlateDayProps, type SlateGameProps } from './SlateCard';
// A night as a list (id, start instant, game) for a host that lays the cards out itself; SlateGame draws one of them
export { slateNight, type SlateNightGame } from './night';
// "Today" as calendarkit has it (still yesterday before 06:00 local): the day a new Slate widget starts on
export { DAY_TURNS_AT, nbaToday } from '../data/model';
export { UnderdogLink, UNDERDOG_TIP } from './UnderdogLink';
// The Countdown button is gone (CK-114); the gauntlet's own button still names NBA games with this until its GT-70 ships
export { countdownName, type CountdownTarget } from './countdown';
export { gameLinkUrl, hoopsjunkieLink, UNDERDOG_URL, type GameLink } from './links';
// "SLATE · Wed, Nov 18 · NBA" — the header line's text; a combined Slate passes every sport ("NBA + Football")
export { slateHeaderLabel } from './header';
export {
  createNotesStore,
  DAY_NOTES_KEY,
  EMPTY_NOTE,
  localNotesStore,
  mergeNotes,
  NOTES_KEY,
  parseNotes,
  SAVE_DELAY_MS,
  SLOTS,
  type GameNote,
  type NotesMap,
  type NotesStore,
  type Slot,
  type SlateNotes,
} from './notes';
// The day's own note (CK-182): a line for a host that wants it (SlateDay `dayNote`; SlateCopy with `editNotes` has it), or on its own
export { DayNote } from './DayNote';
// Styled notes (CK-56): a slot's styled words, and the six colours
export { NOTE_COLORS, segsFor, type NoteFmt, type Seg, type SegStyle } from './richNote';
export { slateColumns, slateCopyCardWidth, slateCopyColumns, slateImageSize, slateInfoColumns, slateNoteWidth, slatePixelRatio, SLATE_CARD_WIDTH, SLATE_COPY_GAP, SLATE_COPY_MARGIN, SLATE_INFO_WIDTH, SLATE_NOTE_MIN } from './layout';
export { useTooltip, type StripGame, type StripGames } from './tooltip';
// The CSS custom property a host sets to draw the popups smaller or bigger (CK-66; footykit FK-116 uses the same name)
export { POP_SCALE_VAR } from './popScale';
// The day strips' matchups for useTooltip (opponent, home / away, its page), as CalendarView gives them
export { stripGamesOf } from './stripGames';
// Team links: a host provides TeamLinkContext (calendarkit's CalendarView; the gauntlet's widget with teamCalendarUrl)
export { TeamLinkContext, teamLinkTarget, teamCalendarUrl, teamListTip, type TeamLinks, type TeamLinkView } from './teamLink';
// The Cup label: a host provides CupLinkContext (with cupPageUrl) and renders useCupPopup's node; cupLinkTarget finds a clicked label
export { CupLinkContext, cupLinkTarget, cupPageUrl, useCupPopup, CUP_LINK_TIP, type CupLinks } from './cupLink';
// The "@" between the teams: a host provides MatchupLinkContext (true); matchupTarget finds a clicked one's game, matchupUrl its page
export { MatchupLinkContext, MATCHUP_TIP, matchupTarget, matchupUrl } from './matchupLink';
export { cupFocusOf, type CupFocus } from '../data/cupPopup';
// The streak popup and the series popup, for a host that wants them on its cards
export { useStreakPopup } from './streakPopup';
export { useSeriesPopup } from './series';
// A team's seven games around this one, on its name or logo (CK-170; private only), for a host that wants it on its cards
export { useTeamAroundPopup } from './teamAround';
// A card's game button (SlateDay gameMenu) and its pop-up: that game on Hoop Rotations (once over) and NBA.com, each team's last 10 games (CK-165, CK-190; private only)
export { gameLinks } from '../gate';
export { injuryUrl, useGameLinksPopup } from './gameLinks';
// Cold-weather flags (Open-Meteo): pass liveColdStore() to SlateDay cold and useGameLinksPopup
export { createColdStore, liveColdStore, type NightCold, type SlateCold } from './weather';
export { COLD_ATTRIBUTION, COLD_FEELS_LIKE_C } from '../data/cold';
export { createOddsStore, fmtOdds, liveOddsStore, oddsKey, ODDS_URL, withFinal, withFinals, type DayOdds, type GameFinal, type GameOdds, type SlateOdds } from './odds';
