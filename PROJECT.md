# calendarkit — PROJECT

NBA schedule calendar: every team's schedule plus the full-league schedule, the NBA Cup and the standings. Standalone
web app (Vite + React + TypeScript), own repo (github.com/AlexLCBranco/calendarkit, public) and own Vercel project.
Its Slate cards are also a self-contained part the gauntlet whiteboard installs (see docs/slate-in-gauntlet.md).

**Read this file, not docs/HISTORY.md.** HISTORY.md is the archive of every earlier round, handoff, probe and
measurement; open it only when a question needs the backstory.

## Rules for working here
- **Comments explain why the code is the way it is. History goes in commit messages and docs/HISTORY.md, never in
  comments.** (No "round N", "item M" or "since vX.Y.Z" in comments.)
- Desktop. The private site also fits smaller windows, down to half of a 1280 px screen (CK-201); the public one every window from 360 to 2560 px, phones and touch included (CK-202; both: `docs/NARROW.md`). **On the private site phone and tablet are parked, not abandoned**: the narrow-layout code and its specs
  stay and must keep compiling, but the `tablet` / `phone` Playwright projects don't run by default, in `e2e:all` or in
  CI. Run them on purpose with `E2E_NARROW=1` (see Tests).
- Every app change bumps the version in package.json (patch fix / minor feature / major big change); CI enforces it.
- Every fix gets a test that fails on the old code.
- `timeout 300` on every long local test command, output to a file; never pipe test output into grep.
- **New tests assert behaviour and data** ("the BOS row shows B2B 2/2"), not pixel positions or exact layout, unless
  Alex says a view is locked. See Test tiers.

## Current state / handoff (2026-11-12)
- All features of rounds 1–22 are built (history: docs/HISTORY.md).
- **Maintenance round, part 1 of 3 done** (phases 1–3):
  - v1.58.2 — phase 1: history out of comments, this file shrunk (old content in docs/HISTORY.md, Slate guide in
    docs/slate-in-gauntlet.md), phone/tablet e2e parked (`E2E_NARROW=1`).
  - v1.58.3 — phase 2: ESLint (`npm run lint`, in CI). Plus two fixes the Nov 7–11 snapshots needed: list rows show at
    most two TV networks + "+N" (`TV_NAMES_MAX`), and the Team Calendar's probe cell always uses the widest tricode.
  - Phase 3 (data + scripts only, no version): `public/data/schedule.json` keeps only the fields the app reads
    (`scripts/slim-schedule.ts`, ~4.1 MB → ~0.6 MB); `tests/slim-schedule.test.ts` fails if code starts reading a
    dropped field. e2e reads team names from the raw fixture (`e2e/feedTeams.ts`).
- **Part 2 of 3 done** (phase 4, v1.58.4): `CalendarView.tsx` split with no behaviour change into a thin shell and one
  component per destination (file layout under "Where things live").
- **Part 3 of 3 done** (phases 5–8) — the maintenance round is finished:
  - Phase 5 (tests and docs only, no version): test tiers, settled vs in flux (see Test tiers); the top bar and the
    League List rows are in flux; their layout-pinning tests were deleted or relaxed, `e2e/in-flux.spec.ts` smokes them.
  - v1.59.0 — phase 6: a reload keeps the page (day / month / week / Team List row) from `history.state`; a fresh visit
    opens on today.
  - v1.60.0 — phase 7: two menu variants (rail / packed bar) behind the "Menu (trial)" switch in ⓘ; Options popover
    (TV games only, Rest days); ⓘ is a popover; the bar never hides.
  - v1.61.0 — phase 8: League List rows — tags in fixed columns on the outside, records against the logos, score slots
    per day; the legend moved into ⓘ.
- **v1.62.0** (2026-11-13): road trips / homestands in the Team views (`src/data/runs.ts`, `styles/runs.css`), side
  arrows beside the calendars, the tab title follows the page (`src/pageTitle.ts`), the Slate opens with notes hidden,
  team links open the Team Calendar.
- **v1.65.0–1.65.1** (2026-11-13): Team Calendar has no lines between cells (B2B bars and road-trip bands removed; the cells'
  labels say it); the Team List has no day strip (or active-row highlight); rest of exactly 2 days gets a quiet teal
  badge, 3+ keeps the strong one; the scope picker is the bar's most prominent control (full name from 1440 px, tricode
  below); Quick standings popup movable / resizable, remembered in `ck:stpop:v1`, "↺" resets (`floatBox.ts`).
- **v1.66.0** (2026-11-14): both maps are one **travel view** (`src/map/TravelMap.tsx`): a focused game's two
  teams, last game → this (solid) → next (dashed), miles on each line, zoom to fit; a panel per team under the map
  (last / this / next, rest = the rest chips, clock change). Hover focuses, click pins (Esc / again / empty map / another
  day unpins). Road-trip map and `trips.ts` removed; no time-zone tint.
- **Batch 2026-11-15** (spec `docs/specs/batch-2026-11-15.md`; details in docs/HISTORY.md "Batch 2026-11-15"):
  - v1.67.0 — the feed writes 2OT as "Final/OT2" now (it stopped the daily job Nov 13–14); every OT reader goes through
    `overtimeOf()` (`model.ts`). Data older than 36 h shows an orange banner at the bottom centre (never in a copy).
  - v1.68.0 — Standings column set **Extended**: W-L, 3-pt, 10-pt, .500+, <.500, OT, Close.
  - v1.69.0 — streaks (one `StreakChip`, `src/slate/streakPopup.tsx`) also in League List rows, Team Calendar cells, Cup
    groups and the simulator's tables (the Cup ones removed again in v1.72.0); not in the League week view or the Cup
    schedule's league lists (no room).
- **v1.72.0** (2026-11-16): no streaks in the Cup standings (groups, simulator tables); each team's current conference
  position ("2nd E", `conferencePositions` in `standings.ts`) beside its record in League List rows (not in the Team
  List: its busiest rows have no room). A team without a finished game shows none.
- **v1.73.0** (2026-11-16): the Team List header shows the team's position once, after its name ("2nd in the East").
  - v1.70.0 — the simulator's knockout bracket is playable and big (`CupBracket.tsx`, `src/data/cupBracket.ts`).
  - v1.71.0 — tooltip day strips: 50 × 42 squares with the matchup ("vs LAL" / "@ DEN", logo), each a hoopsjunkie
    link (the tip stays while the pointer moves onto it); series popup squares say "BOS @ DEN" with the home logo.
- **v1.91.0** (2026-11-20, CK-25): the shared layout of every app (backlogkit's NAV_PATTERN.md, same look as footykit
  FK-65) replaced both trial menus (rail and packed bar, the ⓘ switch and `ck:menu:v1` are gone) and the scope picker.
  Same version: CK-23, the Slate's "⧉ Pop out live scores" (removed in v1.165.0, CK-114; `LivePopout.tsx`: Document Picture-in-Picture, Chrome / Edge
  only, the button hidden elsewhere; the window belongs to the page, so another view keeps it; a countdown to the first
  tip-off, then one line per game from CK-21's live data); CK-24, past seasons in Standings (`NbaHistory.tsx`,
  `src/data/nbaHistory.ts`, data in `public/data/history/` from `scripts/make-nba-history.ts`, run once per new season:
  ESPN's free feeds; 2001-02 on, since before that ESPN's playoff games have gaps; game links open NBA.com's scores of
  that day — hoopsjunkie's past coverage couldn't be checked, its bot check blocks scripts). `?view=standings&season=2016`.
- **v1.92.0** (2026-11-20, CK-26 … CK-32):
  - **Cup label** (`src/slate/cupLink.tsx`, `src/data/cupPopup.ts`): every "Cup" label is a link to the Cup page — a
    group game to Groups with its group outlined (`CupState.focus`, `cg=` in the address), a knockout game to the
    Simulator's bracket — and on hover the group table (or a knockout game's two teams' way through the Cup); a click
    inside the popup pins it (`useHoverPopup` `pinInside`). Narrower than the Cup's own minimum the labels stay plain.
  - **Record link**: a team's record (Slate cards, League List rows) is a team link with `view="list"`: that team's
    List, rest days on, on the date looked at. Names, logos and tricodes still open the Calendar.
  - **Opponent line** in Team Calendar cells (`src/data/opponent.ts`, GameCard `OpponentLine`): tricode, record,
    streak, back-to-back night, 3-in-4, days off (2+); month cells the short forms. Its marks have their own classes
    (`ck-opp-b2b`, `ck-opp-tif`): `.ck-b2b-label` and `data-testid="tif"` stay the calendar's team's. A game further
    ahead than the opponent's next one shows its record as of now. The scale probe holds the line (month text 1.2 → 0.95
    at 1920 × 1080).
  - **One menu layer**: replaced by v1.93.0 (the controls are in the header).
  - **Playoff games in the season-series popup** (`series.tsx`, `nbaHistory.ts` `pastPlayoffs` / `playoffLine`): a past
    season's play-in and series games from `public/data/history/<year>.json`, under the regular-season squares in the
    playoffs' colour; "View series" opens Standings on that season with the series outlined (`showSeries`, `series=`).
  - **Holidays and big dates** (`src/data/holidays.ts` — the one list; `src/slate/bigDay.tsx`): federal holidays by
    rule, NBA dates from the feed, and `EXTRA_DAYS` by hand per season (2026-27: trade deadline, play-in, playoffs
    start; **add the Finals dates when the NBA publishes them**, and next season's block).
- **v1.93.0** (2026-11-21, CK-33; pictures and numbers in `docs/design/DESIGN_LOG.md`): **every page's controls are in
  the header's second row**, after the Where tabs — nothing with controls sits under the header's line, the header is
  92 px on every page, nothing scrolls away, the calendars fit the window (the page has no top padding any more: the
  header starts at the window's edge, `.app` in `app.css`). The team chips are gone: an **"All teams"
  button** (lit on the league view) and a **team box** (`TeamPicker.tsx`: logo + full name, tricode under 1560 px; its
  list is the six divisions in three columns, no "All teams" entry) with the team's Injuries link. The team title row is
  gone from the screen (`TeamHeader` stays in the copies and as the Cup team schedule's heading). The Team List's place
  ("1st in the West", from 1560 px) and loaded months are plain text at the row's end. Owner's rules: nothing crosses the
  header line, it never moves down, no always-on-screen team chips. Left where they were (a view's own strips, not the
  page's controls): the Slate's notes row, the League List's week strip, the Cup's nights strip and — because a busy Cup
  night's line can't fit the row — the Simulator's "Tonight in the Cup" line, now the page's first line.
- **v1.94.0** (2026-11-21, CK-22, CK-34; docs/slate-in-gauntlet.md has both for a host):
  - **"⏱ Countdown"** (removed in v1.165.0, CK-114; only `countdownName` is kept for the gauntlet until its GT-70) in the Slate's header line (`src/slate/countdown.ts`, `CountdownLink.tsx`): a link to halftime-timer
    (`?end=<ISO with offset>&name=`) on a timer ending at the night's first tip-off ("First game · BOS @ DET 20:00"), or
    at the next game not started ("Next game · …"); none left: disabled, "No more games today". The whole night counts
    (TV filter or not). No timer: the time is read when drawn and when the pointer / keyboard reaches the link. In
    `SlateDay` and in a `SlateCopy` shown live (the gauntlet widget); never in an image.
  - **One card on its own** for the gauntlet's combined Slate (GT-21): `slateNight(data, date)` (id, start instant,
    game; start order) and `<SlateGame>` — the same `SlateCard`, with the night's odds / live scores / Cup track from
    `useNight`, which `SlateDay` uses too. 509 × 78 without notes. `SLATEKIT_API` still 1 (names added only).
    `slate.html?game=all` (or a game id) shows them.
- **v1.95.0** (2026-11-22, CK-35, CK-36, CK-37):
  - The season-series popup's **past-season squares** (`PastSquare`, `series.tsx`) are links to NBA.com's games of
    that date (`pastGameUrl`), a new tab; this season's keep hoopsjunkie.
  - **Big-day labels are links** to the league Slate of their day (`BigDayLinkContext` / `bigDayLinkTarget` in
    `src/slate/bigDay.tsx`, handled by CalendarView's one click handler; `dayLinkUrl` in App.tsx, `on=` read once at
    load). Plain text in the Slate's own header (`plain`), in images, in a host's widget and under the Slate's minimum
    width. In the league week view the label sits beside the day's button (`.ck-wday-row`), in a month navigator's day
    button it is a `role="link"` span.
  - **Cup Groups fits 1920 × 900** (the owner's page area is about 1918 × 914): the height came from gaps and paddings
    (`cup.css`); rows stay 38 px, text sizes unchanged. The fit test covers 1920 × 900 too.
- **v1.96.0** (2026-11-22, CK-38 … CK-42; mocks in `docs/mocks/`): the **Team Calendar's Month range** redesigned
  (desktop; the week ranges, phones and every other view keep the classic cell — `monthCell` in TeamMonthGrid, GameCard's
  `month` prop, `styles/team-month.css`):
  - **The line above the grid** (`TeamMonthHead.tsx`): full name, record, place ("2nd West"), the month centred — four
    buttons: the team picker (`TeamPickerHandle`), Standings on this season (`openStandings`), the date picker. Record
    and place come from `leagueStandings` / `conferencePositions` (`teamStanding`), never a second computation. On
    screen only (not in a copy). It is the one thing with controls under the header's line, by the owner's spec.
  - **Cells** as four lines: time + Cup / TV chips (+ the OT mark, moved here so the matchup stays one line); the
    matchup on one line with equal gaps, 1.15 × the cell's text, no record (the opponent's is the `title` of the
    matchup and of its tricode, "TOR record: 3-3"); the calendar team's line and the opponent's, each starting with its
    logo, then its streak and chips (the opponent's in their short forms, own classes / test ids as before). Streaks on
    every game: after a finished one, the current streak on every game to come (`teamStreak` in opponent.ts).
  - **Text size** (`--ck-team-scale`): the probe is now the month cell itself (the calendar's team vs MEM, a finished
    game, every chip), measured once at zoom 1 against the *shown* month's cells: the largest scale at which the lines
    use `TEAM_MONTH_FILL` (0.85) of the cell's free height and the widest line stays `TEAM_MONTH_EDGE` (4 px) inside
    it. So a 6-week month has smaller text instead of a scrollbar, and with "Fatigue info" off the width is the limit.
    At 1920 × 855: matchup 14.8 px (5 weeks), 11.5 px (6 weeks), 17.1 px with fatigue info off.
  - **TV cells** (`.ck-cell-tv`): the Slate TV card's inset green line and tint; today's keeps its blue outline.
  - **"Fatigue info"** (Options, only on the team's month; `fatigueInfo.ts`, localStorage `ck:fatigue:v1` = "off"
    when off): hides both team lines. The one stored default besides notes.
  - **Logos have no disc** (site-wide, `.ck-logo-backing` in week-view.css and `.ck-sq-logo`): the slot and the logo
    inside it are unchanged; a light outline from stacked drop-shadows (`--ck-logo-outline`, base.css). Copies keep the
    disc (`.ck-capture`, `.ck-capturing`). The gauntlet's live Slate widget is not a copy: it gets the outline when
    its pin moves.
- **v1.99.0** (2026-12-06, CK-44): **Standings on a past date** — `standingsOn(data, date)` (standings.ts) is the same calculation over `gamesAsOf` (games after the date are still to play), worked out when the date is opened and cached per date; the date is state in StandingsDestination (not in the address: a fresh visit is today). Every column set, the cells' game lists and the streak popup follow it; the Ratings set stays today's (the legend says so). **Places moved** (`placesMoved`, the ± column): seed against the table 7 days earlier, none in the season's first 7 days. The Quick standings popup stays on today, with no arrows.
- **v1.100.0** (2026-12-06, CK-45): **"If the season ended today"** in Standings' title line (`PlayoffPicture.tsx`, `src/data/playoffPicture.ts`, `styles/playoff.css`): the play-in (7 v 8, 9 v 10, the last game) and the bracket (1 v 8, 4 v 5, 3 v 6, 2 v 7 → Finals) from the table on show — the past date too — as picks (`pickWinner`: a click advances, a second takes back, picks that no longer make sense go). While it is on, the wide tables give way to short ones (seed, team, W-L, GB: `MiniTable`, shared with the Quick standings popup) on either side of the bracket and the column sets row is hidden; fits 1920 × 900 and 1600 × 1000 (no logos in the bracket under 1800 px). Home court: the higher seed; the Finals: the better record, unmarked when level. Picks live in StandingsDestination (kept across pages, gone on a reload).
- **v1.101.0** (2026-12-06, CK-46): **saved scenarios** in both simulators (the Cup's, Standings' playoff bracket): a "Scenarios" line in the simulator's own heading line (`ScenarioBar.tsx`, `src/data/scenarios.ts`, `styles/scenarios.css`) — a chip per saved scenario (a click puts its picks on screen), "•" on the active one while the picks on screen differ, ✎ rename and × delete (a second click confirms) on the active one, Save (over the active one), "Save as…" (a name already used, any case, is replaced). Each simulator has its own list; the Cup's holds the group and knockout picks together. Stored in localStorage `ck:whatif:v1` (`{ v: 1, cup: [{ name, picks }], playoff: [...] }`; the gauntlet's backup saves every key). Only the saved scenarios are stored: the picks on screen and which scenario is active still go on a reload. The lists live in the destinations (`useScenarios`), so the active scenario lasts across pages. Never in a copy.
- **v1.103.0** (2026-12-09, CK-48): **the two-row header** (footykit FK-106's look): the main sections Slate · Schedule · Cup · Standings on the top row (`SECTIONS` in `nav.ts`, `Sections` in `Header.tsx`), the open section's parts at the second row's left (the `what` slot: All teams + the team box; the Cup's pages, now there instead of in How; the Standings seasons), the page's controls after them; the breadcrumb is gone. The Slate is its own section (still `layout=slate` in the address); the Schedule's view switch is List · Calendar. Slate from a team: its game lit, as before; from the Cup / Standings: their date looked at. Schedule comes back to the team and view it was left on. On the Slate the team box alone (no All teams): a team opens its List.
- **v1.104.0** (2026-12-09, CK-49): **League List rows are one line** (`oneLine` on GameCard: the competitions' short labels — `slateMarkerText`, "Cup", "QF", the full name in the title — and the "TV" pill with the networks in its tooltip; CSS in `layout.css`: no wrap, 6 px between the parts, 7 px side padding, the tags pushed right with the series chip and "↗" last). `LEAGUE_LIST_COLUMN` 910 → 925: every row of the season measured fits (the Cup knockout nights are the widest); the map is 299 px at 1280 (was 314). Copies use the same rows.
- **v1.108.0** (2026-12-10, CK-53): **Playoff race** — a button beside "If the season ended today" (one of the two at a time, in place of the wide tables; `PlayoffRace.tsx`, `src/data/playoffRace.ts`, `styles/race.css`): both conferences, every team, a line row after 6th ("Straight to the playoffs") and 10th ("Last play-in spot"), 7–10 marked Play-in; games from each line (games behind against the team across it), left, last 5, next 3, race games (hover lists them). In a race = within `RACE_GAP` (3) games of a line; race games = left against a team in a race this one is in too; teams in no race dimmed (owner's choices, 2026-12-10). Under the tables the tie-breakers in plain words (`TWO_TEAM_ORDER` / `MULTI_TEAM_ORDER`, shared with the engine) and a real two-team tie from the table on show. Follows the past date. Fits 1920 × 913.
- **v1.110.0** (2026-12-11, CK-55): **a game's marks on the Slate** (`src/slate/marks.ts` = the one list `MARKS`; `MarksSpot.tsx`, `styles/marks.css`): a spot under the note's ⇄ (absolutely placed, sizes unchanged; only on cards with notes shown): faint cartoon eyes when unset, else up to 3 icons ("+N" past that). A click opens a fixed menu: one watch (will / watched × live / recorded), a part (2H / 4Q) only beside a planned watch, stay away (dims names and odds via `:has`), the one bet. Saved as `marks` on the game's note (`ck:notes:v1`). The notes bar counts eyes / stay away / one bet, a click filters (`SlateDay only`); the counts drop out when they'd add a row. Copies draw the set marks only, under the label; icon colours are SVG attributes (html-to-image ignores CSS on SVG shapes).
- **v1.111.0** (2026-12-11, CK-56): **styled words in Slate notes** (`src/slate/richNote.ts`, `RichField.tsx`): the note field is an editable box (no editor library: the browser's formatting commands with inline styles), read back into segments by the drawn style of each text node; a bar over a selection (six colours, B I U S, highlight). Stored as the plain text in the slot plus `fmt` (used only while it is exactly that text). Enter = a line break, a paste is plain text. Copies draw the spans (`RichText`).
- **v1.116.0–1.117.0** (2026-12-11, CK-62, CK-63): **the matchup page** (`view=matchup&game=<id>&layout=calendar|list`; `MatchupDestination.tsx`, `MatchupView.tsx`, `src/data/matchup.ts`, `styles/matchup.css`): a plain click on any game's "@" / "vs" (`MatchupAt`, `src/slate/matchupLink.tsx`: marked only under `MatchupLinkContext`, handled by the shell's one click handler; ctrl / middle clicks stay the browser's) opens both teams over the same 14 days (7 before the game, 6 after; arrows ±7, day steps like the date arrows). Calendar: a lane per team (away on top), each cell the team's game (score in the time's place once played, own marks, the opponent's line, "Home · 2/5"), the text scaled to the largest size every cell on show fits (≥ the team's 2-weeks calendar at 1920 × 913 in a 30-game sweep). List: the two Team List rows side by side (`GameCard` `cut`: no game number, series, ↗, TV / Cup tags — they are the row's hover), dates once in the middle, 14 equal rows. Desktop only (`slateFits`). Section lit: Schedule. **Since v1.203.0 (CK-155)** it opens on the List (`layout=calendar` for the other; `matchupUrl` too), and one line over both layouts compares the two teams' night (`situationFacts` in `src/data/matchup.ts`). A Calendar cell is the time or score, "↗" and the opponent with the league week's marks on its letters (`FatigueMark` `essentials quiet`); everything else is the cell's one hover (`laneTip`). A List row is one line in fixed columns with the short run chip and "↗"; under 810 px a side it is drawn smaller (`--ck-row-zoom`).
- **v1.133.0** (2026-12-14, CK-79): **zoom on a stretch** of the Team Calendar (then `TeamZoomView.tsx` and `styles/zoom.css`, since CK-150 `TeamStretchView.tsx` and `styles/stretch.css`; `src/data/zoom.ts`): the marquee also records the day cells it touches (`SelectionStore.days`, `daysTouching`); two or more → "Zoom on these days" in the selection bar (greyed past `ZOOM_MAX_DAYS` 14). The stretch (first to last day touched) shows as 1 row (≤ 7 days) or 2 (`zoomRows`), cells headed "Thu 10 Dec", the month cell with both team lines always on, plus the opponent's record / streak, the series chip and status, the miles from the previous game's arena (`milesSincePrev`: geo.ts, the map's number); a day off says "Rest · day 2 of 3". Text: the largest `--ck-zoom-scale` every cell fits (binary search). State `zoom` in ScheduleDestination, `zm` in the snapshot, `zoom=<from>..<to>` in the address; entering / leaving is a new page, ← / → (keys and arrows) move it a day (a day step). Another team, view or span leaves it.
- **v1.157.0** (2026-12-16, CK-103): **Share** (`ShareMenu.tsx`, `share.ts`, `styles/share.css`): the header's Copy icon is a labelled "Share" button with a menu (Copy link, Copy picture = the old copy, test id `copy-view`, Save picture, "Share…" only where `canShareFiles`: a touch screen whose browser shares files; "Copied ✓" for 2 s, the menu stays until Esc / a press outside). Links: `shareUrlOf` (App.tsx) = `urlOf` with the day as `on=` (now read on every Schedule / Slate page and the matchup page; `date=` still never), the Spots filter `sf=` (in the snapshot now, kept in ScheduleDestination), the games to outline `games=` (≤ `SHARE_GAMES_MAX` 60; opened as the marquee selection). A game's menu (`GameShare` through `GameShareContext`, share.ts) replaces the row's hover copy button wherever a row has "↗" (League / Team List, Cup schedule rows): its night = the league Slate on its day with it outlined, its picture. A Slate card has no free corner (top right: ⇄ or "⋯"; 11 px under the strip with notes hidden), so its two lines end its "⋯" pop-up instead (`GameShareLines`, `useGameLinksPopup` `extra`); the card itself is unchanged. The selection bar gains "Copy link". Pictures from Share get `withStrip` (copyAsImage.ts: the site's name + address, 22 CSS px) when "Site name on pictures" is on: default `PUBLIC_SITE` (config.ts, `VITE_PUBLIC_SITE=1`), else off; a choice that differs is kept in `ck:sharestrip:v1`. e2e: `copyViewButton` (e2e/shareMenu.ts) opens the menu.
- **v1.159.0** (2026-12-17, CK-106): **note marks** (`src/slate/NoteMark.tsx`, `src/slate/noteMarks.ts`, `styles/note-marks.css`): a game with text in any note space (blank / whitespace = none) gets a small "N" with three dots (PRE / LIVE / POST, filled = text; `noteDots`) wherever it is drawn outside the Slate card: GameCard (`noteMark`, default with `watch`: team month / weeks / zoom cells, Team / League List rows, the matchup lists), the matchup lanes, the stretch day strips, series squares (both: "+" on a note-less square while hovered, `note-plus`), the streak pop-up rows, Cup schedule rows, Spots (the game's second time cell). Measured spots (`MarkPlaces`, `cardPlaces`, `markFits`: inside its box, over no text, image or icon — the watch eyes count, so they never collide); no free spot = `data-place="none"`. The Cup standings' squares have no room: their tooltip gets "Notes" + "PRE: …" lines (`noteTipLines`). One pop-up per page (`NotePopHost` in the shell; no host = no marks, so the gauntlet's Slate part shows none): hover = the game's line (score in `[data-score]` for a host that hides scores; calendarkit has no such switch) and each filled space whole; a click pins it (popupGate) and edits in place with `RichField` (same store, flush on blur / close); a pinned one has the three spaces as buttons. "+ note" / "Notes" ends every game Share menu (`NoteAddButton`). Options: "Note marks" (on; `ck:notemarks:v1` = "off" when off). Reads `localNotesStore()` only (one map per page). Never in copies (`data-capture-exclude`). Test ids `note-mark`, `note-pop`, `note-pop-slot`, `note-pop-open-<slot>`, `note-add`, `note-marks-switch`; e2e `ck106.spec.ts`, unit `tests/noteMarks.test.tsx`.
- **v1.160.0** (2026-12-17, CK-107): **the Notes page** (`?view=league&layout=notes`, the Slate section's third part: Slate · Spots · Notes; `NotesView.tsx`, the pure list `notesList.ts`, `styles/notes-page.css`): every game with text in a note space (`localNotesStore().all()`), newest first, a heading per month; the game's line (date, logos and tricodes as team links, the score in `[data-score]` once final), then each filled space whole. Filters on one line, kept in ScheduleDestination (not in the address): All teams + the team box (home or away), a month with notes, the space (All / PRE / LIVE / POST: only that space shown), a search (any case; matches marked across styled pieces, `markHits`). A text click edits in place with `RichField` (flush on blur); the game being edited stays listed whatever the filters. The date and the score open the night (`openNight`: league Slate on its day, `slateFocus` lights the card and scrolls it in; TV filter off when it would hide the game); ctrl / middle click: `nightUrl` (games= outline). Notes on games not in the loaded schedule are left out. No date block, no header team box, no marquee; the page scrolls (not `fill`). Share: Copy link only (no `on=`, no filters, no note text), no picture lines. Also "All my notes" at the foot of every note pop-up (`NotePopHost allNotes`, desktop) and Go anywhere "Notes". Title "Notes — CalendarKit". Test ids `notes-page`, `notes-count`, `notes-filters`, `notes-month`, `notes-search`, `notes-group`, `notes-game`, `notes-line`, `notes-night`, `notes-slot`, `notes-text`, `notes-hit`, `notes-empty`, `notes-to-slate`, `note-pop-all`; e2e `ck107.spec.ts` (+ a Notes view in `click-audit.spec.ts`), unit `tests/notesList.test.ts`.
- **v1.160.1** (2026-12-17, CK-108): the Slate card's ⇄ (`.ck-gnote-switch`, notes.css) is 24 px wide and stands in from the card's edge so its centre is the eye pair's under it (`--ck-eyes-inset`: 3 px on the Slate page, 0 in the copy layout / the whiteboard widget); pure CSS, so any host scale keeps it. e2e `ck108.spec.ts` (Slate page + kit live copy at scale 1 / 0.6 / 1.6); `slate-same.spec.ts` skips the note heads on screen until its REF is a build with CK-108.
- **v1.160.2** (2026-12-17, CK-109): Spots' B2B, stretch and road trip / homestand cells carry `data-tip-games` beside `data-tip-days` (they had only the days, so the tooltip's day strip had no matchups: empty squares); the run's ids come from `runTipGames` (runs.ts), now used by every run label; the B2B cell gets the Fatigue component's strip, the stretch cell its chip's text ("4in6 · 4th: …"). e2e `ck109.spec.ts` (homestand strip = the team calendar's; every strip on Spots filled).
- **v1.161.0** (2026-12-17, CK-110): a live game in a team calendar cell (GameCard's month-cell path, so the month, the 1-week / 2-week zoomed cells and the cell copies) shows "LIVE" and the period only (`livePeriod` in odds.ts: Q1–Q4, HT, OT, 2OT …; `LiveLabel clock={false}`), the clock stays in its tooltip; the cell's badge drops the list rows' 5.5em cap (team-month.css) so the series chip starts past it. The league calendar keeps its plain "LIVE" (its TV slot is 15 px); lists, Slate, live window keep the clock. Unit `live-cell.test.tsx`; e2e in `live.spec.ts` (badge text, badge vs series chip at 1366 / 1920, month and 2 weeks).
- **v1.167.0** (2026-12-19, CK-116): the Slate kit exports `MatchupLinkContext`, `matchupTarget`, `MATCHUP_TIP` and `matchupUrl(gameId, base)` (the address urlOf writes for a matchup), for gauntlet GT-69; guide in docs/slate-in-gauntlet.md, unit `tests/ck116.test.tsx`.
- **v1.168.0** (2026-12-19, CK-117, a try the owner judges live): a league week calendar line has the teams, the B2B badge and a "3in4" chip only (`hasLineMark` / `plainTif` in fatigue.ts; `Fatigue size="compact"`, used nowhere else); no rest chips, night icons, longer stretches ("4in6") or purple underline: they are in the tricode's tooltip. Own legend (`WeekLegend`). One-line scale at 1920: 0.82 → 0.96 (width-bound); `ONE_LINE_MIN_WIDTH_FONT` keeps narrower windows on the two-row line. e2e `ck117.spec.ts`.
- **v1.169.0** (2026-12-19, CK-118): "Christmas Eve" (Dec 24, holidays.ts `XMAS_EVE`; not in `HOLIDAYS`, its sentence depends on whether the day has games); `nextBigDay` skips it, so the header counts to Christmas. The List's and the Slate's "No games on …" line now carries the day's big-day label (Thanksgiving and the All-Star break too). e2e `ck118.spec.ts`.
- **v1.189.0–1.190.0** (2026-12-23, CK-139, CK-140): **the Slate page's own cards**: `SlateDay cards` (class `ck-slate-cards`, `src/slate/styles/slate-cards.css`, sizes `SLATE_CARDS_*` in `layout.ts`): separate rounded cards, the strip as a time rail, a CSS-only change over the same elements. A host's widget, `SlateGame` and every copied image keep the tight grid (`slate-same.spec.ts` pins `slate.html` and the copies; a copy's sizes no longer come from the page's cards). The side panel (CK-101) and its map are gone; the night's spots are one line above the cards (`SpotsLine` in `SlateView.tsx`), each opening the Spots page filtered by it.
- **v1.191.0** (2026-12-23, CK-141): **Spots as cards** (`SpotsView.tsx`, `styles/spots.css`): still one table, a `<tbody>` per card (borders and corners on the outer cells), as wide as the page. By time and unfiltered = a card per game (rail = a `rowspan` cell with the Slate's `RailChips`, "@" / "N" before the home team, no Opp.); any other column, or a count's filter = a card per team with Opp. (`sortSpots(…, byGame)`). The note mark is at the right end of the card's first line.
- **v1.192.0** (2026-12-23, CK-142): **the Notes page in two columns** (`NotesView.tsx`, `styles/notes-page.css`): the filters in a sticky 282 px left column (the page still does the scrolling), the notes in the rest as cards with the date in a rail (no year: the month headings have it); no notes: one line on what they are and how to write one.
- **v1.195.0** (2026-12-23, CK-146, CK-147): **the League map as tall as the list** (`mapSize` in LeagueMap.tsx, `frameOf` in TravelMap.tsx): the frame is taller than the map (the basemap's neighbours are drawn past its box, `AROUND` in scripts/make-basemap.ts); a focused game's panel takes the frame's lower end, the key never moves and the whole country never goes under the panel. The key (`LegendKeys.tsx`): dots and the list's underline always, line keys only with a game focused; the same entries in the header's Key. Labels (`placeLabels` in view.ts): lines and dots are weighted boxes (`lineBlocks`), a day label in a crowded corner stands off with a thin line to its dot. `clockText` (tz.ts): "clock +1h" or nothing, on the maps and Spots. The map's chunk is asked for with the schedule (`src/map/parts.tsx`, `earlyPart`).
- **v1.216.0** (2026-12-25, CK-172): **the travel in one plain line per team** (`src/map/travelLine.ts`: `travelLine`, `sizeWord`, `flightText`), first thing in the maps' panel (`.ck-tv-say`): "tomorrow" / "2 days ago" on the game's own day, "the next day" / "2 days before" on any other. The panel's height depends on the map's width (`panelH`; `widthFor` sizes the map with it; in a short window the League map stays 280 px wide and the panel's last lines are cut). Two teams' legs over the same stretch are paired (`pairLines`, `data-pair`): one arc in both colours, each half a line beside the middle, a distance label each.
- **v1.216.1** (2026-12-25, CK-173): the Team List's month break (`.ck-month-divider`, `.ck-month-name`, team.css) has no height: a line in the 6 px gap between two rows, the month's name on it at the far right, so a B2B's bracket and a run's stripe go through a month's end.
- **v1.216.2** (2026-12-25, CK-176): **a game without a score closes up** in one team's lists (Team List, two-schedules List): `closed` in GameCard (`scoreSlots`, no score, not live) drops the empty slots and gives the row `.ck-card-closed` (team.css), which moves both `.ck-fat` in by the room a score takes; the "@" and the columns after it stay. The League List keeps its slots.
- **v1.217.0** (2026-12-25, CK-177): **"NBA Nightly ↗" beside the date on today's Slate** (`src/private/NightlyLink.tsx`, through the gate; the address is on the public blocklist). Only while the day on show is the NBA day (`nbaToday`). `.ck-date-after` has no width while the date box is centred, so the box never moves; `placeDate` counts the link when it checks the room.
- **v1.218.0** (2026-12-25, CK-178): hovering a fatigue mark shows day squares (`src/data/dayRow.ts`: which days, days off left out beyond nine squares; `MarkTip` in `src/data/fatigue.ts`: words, days and games of a mark, spread with `markTipProps`), drawn by the shared tooltip (`src/slate/tooltip.tsx`). A host passes `stripGamesOf` to `useTooltip` to name the opponents.
- **v1.218.1** (2026-12-25, CK-179): the opponent alone is "vs NOP" / "@ NYK" / "N NOP" everywhere: `oppLabel` (text) and `oppMark` (the mark on its own); both teams written: `matchupText` / `atMark`, never "vs" (`tests/ck135.test.tsx` holds both halves).
- **v1.226.0** (2026-12-27, CK-189): **no "Final" beside a score**: the word is only a game's or a round's name ("Cup Final"). A Slate card's rail keeps the time's line with the start time, small, then "OT" (CK-192); the public stretch card keeps it empty or "OT", so the chips under it stay level with the unplayed games'; tooltips and copied text (`finalStatusText`) still say it.
- **v1.227.2–1.229.0** (2026-12-28, CK-191, CK-192, CK-194): a score is one piece: `dashScore` (`src/data/whole.ts`, a word joiner after the dash) in words, `.ck-whole` in tooltips; a new score in a sentence uses it. The Slate page's cards line up (`slate-cards.css` only, the widget and the copies keep the tight grid's places): scores end at one x, records start at one, the chips are packed from one left edge, every text on the name's baseline; the rail's star, time, series chip and TV are one centred group with the ↗ (public: the ❄ too) hanging beside the series chip without width; the game button is on the away row's middle, the eyes on the home row's. Pictures: `docs/design/ck194-before.png`, `ck194-after.png`.
- **Waiting on Alex**: whether the League List rows look right (then they can leave "in flux").

## What the app is
- **Sections** (the header's top row, CK-48): **Slate** (the league's day as cards), **Schedule** (All teams or a team by the "All teams" button and the team box; views List · Calendar, and Grid for All teams), **Cup** (Groups · Bracket ·
  Schedule · Simulator · History; every one opens with the same plain title, `.ck-cup-title` "NBA Cup · …", CK-159; Schedule's rows read teams, score, tag, ↗ in both layouts, By date in lower rows under 940 px of height so the Final fits, CK-160; one team's Cup games are the Team List's rows in a list at the left, CK-161; Groups' squares have the opponent at the team names' size from 1600 px of width and a line under the groups explaining ★ and WC, `.ck-cup-groups` in cup.css, so History's season pages keep the small ones, CK-162; History (private; its styles are in `styles/cuphistory.css`, loaded by `CupHistory.tsx` alone, so the public build never has them) opens on the Summary: a card per Cup, a click opens its year, then West beside East with a chip per year, CK-163; a year's full-page bracket and this season's are drawn by the same parts, `CupKnockout.tsx` + `styles/bracket.css`, History's with record, rest and miles as each team's `foot`; the small brackets, the Simulator's `ck-kb-*` and the strip's `ck-hb-m*`, keep their own shape, CK-164), **Standings** (West | East side by side, column sets: Games (the one it opens on, CK-156: Main without Conf / Home / Road + each team's last 5 and next 3 as squares ("vs DEN" home, "@ DEN" away), `StandingsSquares.tsx`; under 1860 px the margin in place of the score and no cities) · Main · Splits · Extended · Form & scoring · Schedule & B2B · Ratings, private; all but Games and Main at their own width beside the team, CK-157). Page history ← → with
  real browser history entries.
- **Header** (`Header.tsx`, `nav.ts`, `styles/nav.css`; two rows since CK-48): pinned at the top (`position: sticky`), 92 px on
  every page (36 + 38). Row 1: page history ← →, "calendarkit", the sections Slate · Schedule · Cup · Standings (the open one
  lit), "Go anywhere" (Ctrl+K: places, views, every team as
  Calendar and List, Cup views and seasons, column sets), then Options, Key (CK-132) and Share (CK-103), all in words. Row 2: the open section's parts at the left, then
  the page's own controls (`.ck-hrow`, test id `head-controls`), one line that never wraps: **What** = "All teams" +
  the team box (+ Injuries ↗ on a team's pages; the Slate: the box alone); the Cup's pages; Standings: the season menu
  ("Season: 2026-27 ▾", private, `src/private/SeasonMenu.tsx`, CK-158); **How** = the view switch (List · Calendar, All teams also Grid; the Cup's list switches and, on its Team
  schedule, All teams + the team box — its "All teams" opens the Cup's League list; the standings' column sets); then weeks or span and the date block (a
  month's name has a fixed width, so its arrows never move). No `<select>` anywhere. The standings' column set is in
  the address (`set=`) and page history.
- **Key** (`PageKey.tsx`, CK-132): what the open page's chips and marks mean, drawn like the marks themselves. A page
  names its key with `usePageKey`; one with nothing to explain (Notes, past seasons, the Cup's History summary) has no
  Key button. A new mark on a page gets a row in `rowsOf`.
- **Bottom line** (`SiteFooter` + `PageFacts.tsx`, on every page): time zone, "Data updated" (orange past 36 h, with an
  orange strip in the line), the public site's credits, the version at its right end. On the private site it is 16 px, in
  the page's own bottom margin.
- **Narrow widgets** (the private site's compact layout, under 560 px, parked): the same controls in
  **page rows** under the header (`.ck-prows`, test id `page-rows`), which wrap and scroll away.
- **Quick standings popup**: drag the header to move, the edges / corners to resize (min 360 × 200), kept in the
  window; place and size in localStorage `ck:stpop:v1`; "↺" resets. It never starts a selection marquee
  (`data-no-marquee`).
- **League List**: one game day at a time, week strip, map of the night's games beside it (desktop; see Maps). Rows (CK-143): the Slate's
  time rail (`rail` on GameCard: time over ↗, series chip, TV, Cup), then, centred, [away tags] [streak] [place] [record]
  logo AWAY (score) @ (score) (OT) HOME logo and the same mirrored; the right end is three fixed spots (hover Share, eyes,
  note mark; `styles/layout.css`). The tags (Fatigue components) are in
  fixed-width columns on the outside, so names, "@" and records line up down the list; its legend is the Key.
  **League Calendar**: one week (CK-153): a game is one line, AWAY @ HOME together, then the score or TV (`WEEK_LINE` in dayflow.ts,
  one scale from the cell's width and the season's busiest day); tiredness on the tricode (`FatigueMark essentials`), no chips.
  **League Grid** (CK-154, `layout=grid`, `LeagueGridView.tsx`, `styles/league-grid.css`): teams by days on the Calendar's seven days, All teams
  only, from `WEEK_MIN_WIDTH`; the 30 rows share the window's height, a whole cell is the game's link; every second row is a band (CK-180, `.ck-lgrid-alt`), seen through the empty cells. A sideways drag moves the days (CK-181, `gridDrag.ts`: `--ck-gdx` per pointer move, one render per day, one `update` with `jump` on the release; one extra day at each side while moving), so the marquee needs Shift there (`DestinationApi.selShift`); a selected game is outlined in both teams' rows, and the address has the first day on show, not today. CK-197: a played game's result on the Standings squares' green / red (from a view of 1820 px; narrower "W" / "L"), the Slate's TV / stretch / 3+ days marks (`GridMarks`), "Games" sorts (`gridSort`, not kept in the address), the game under the pointer lights its two rows (`lightGame`, written on the elements), the key is in the header's row (from 1560 px). **Slate**: a day of games as cards with a note box per game.
  **Team List**: one calendar month, records / streaks / scores, a line per stretch of days off, the travel map (1920); no day strip
  (date picker, ‹ › game, Today, load more). Rows (CK-148, `.ck-card-trow` in `styles/team.css`): the rail with date over time, then one
  grid of fixed columns, filled or not: game number, run chip ("Home 4/7"), tags, matchup, tags, series + ↗, Cup / TV, record, streak.
  The list ends with its rows, so a row near a month's end can't reach the top; the title still goes by the row asked for. **Team Calendar**: month grid or 1–2 week spans; no lines between cells; every
  game cell ends its first line with the "↗" (CK-149), and its matchup is the game link too. In every span a day's number (a strip: its
  first and last date) is the link to All teams › List on that day (CK-166, `dayLink.tsx`; one click handler in CalendarView; none in images).
  **1 week, 2 weeks and a stretch cut with the marquee** (≤ 14 days) are one view (CK-150, `TeamStretchView.tsx`, `styles/stretch.css`,
  `stretchItems` in `src/data/zoom.ts`): a card per game as tall as its content, a narrow strip per run of days off, a row per week.
  Title: the range and its counts (CK-151, `stretchSummary` / `summaryText`: the whole schedule whatever the TV filter shows; miles = the cards'
  `milesSincePrev` added up; a back-to-back counts with either night in). Under the cards the route (`src/map/StretchMap.tsx`, lazy, in the height
  the cards leave, never in a copy). A cut stretch is its own entry in the span switch (`span-zoom`), ✕ = `zoomBack`.
  Other ways in (CK-152), from the month: a run tag's click opens the whole run (up to `STRETCH_MAX_DAYS`, 21; the season's longest is 16) and
  "Pick days" takes a first and a last day (`pickDays.tsx`; `ZOOM_MAX_DAYS`, 14, as the marquee). The line under the month says which click is next.
  One text size per window (a hidden probe row of the fullest cards; `fitStretch`), rows at most 55 % of the height; at 1280 px the
  rail sits on top of the card. A strip is one `.ck-day-cell` with all its days in `data-dates` (the marquee takes them all).
- Game info everywhere: local tip-off (its full local date on hover; TBD), national TV (NBA TV excluded), Cup / play-in /
  playoff tags, final scores, back-to-backs and 3-in-4 (Fatigue component), rest badge (2 days quiet, ≥ 3 days strong),
  season-series chip and popup, streaks (`StreakChip`: one element, colours and popup everywhere), moneyline odds on the Slate.
- **Click rule**: game things (matchup, score, Cup square, series square, ↗) open the game's hoopsjunkie page in a new
  tab; team names / logos / tricodes open that team's **Team Calendar** here (`TEAM_LINK_LAYOUT`; the team box
  keeps the current layout). Nothing with a pointer cursor is dead
  (`e2e/click-audit.spec.ts`).
- **Road trips / homestands** (Team List and Team Calendar): `RUN_MIN_GAMES` (3) or more away / home games in a row
  over the whole season; a neutral site or a break of `RUN_BREAK_DAYS` (6) ends one. Team List: a band on the games' rows and a stripe down all of them (CK-171, private only: rest lines have no band, `ck-rest-tint` keeps it on the public site)
  (rose: road, periwinkle: home); both views: an always-on label on **every game** of the run with its place ("Road trip · 3/5"); its
  tooltip: game k of N, dates, cities (in a Team List row the short chip "Road 3/5"). In the
  copies; not in selection images.
  **The trip's map** (CK-168, private only): under the day squares of a road trip's pop-up, wherever the tag is (Spots' Run column too).
  `useTooltip`'s second argument draws it (`TipUnder`; `src/map/tripMap.tsx` reads `data-run` and `data-tip-games`), `src/map/RunMap.tsx`, a file
  of its own loaded with the first such pop-up, reuses the stretch map's route and label placer (`RouteLook`). The pop-up opens first with
  the map's 190 px kept free; where neither side of the tag has room the map gets lower, under 90 px it is left out.
- **A team's games around one** (CK-170, private only): a Slate card's team name or logo (`data-team-around="<team>|<game>"`) opens up to seven games in a row
  on hover (`src/slate/teamAround.tsx`, `gamesAround` in `src/data/teamAround.ts`, on `useHoverPopup`: over the away row, under the home row). Its chips
  carry no `data-tip` (`Fatigue tips={false}`): a tooltip of their own would close the pop-up. The kit exports `useTeamAroundPopup` for the gauntlet (GT-110).
- **Calendar side arrows**: League and Team Calendar, large borderless chevrons sized to the page margin beside the grid, the bar's ‹ › step; never in a
  copy. **Tab title**: "BOS schedule · Nov 2026 — calendarkit", set on every navigation and back / forward.
- **Maps** (desktop, beside the League List / Team List; never in a copy): one dot per game; nothing focused: "AWAY @
  HOME" + city where it fits (else "AWAY @ HOME", else HOME, else none — never overlapping). **Focus** = the hovered row
  or dot, else the pinned game (click a row or dot), else (Team map) the team's game today or next. For both teams:
  previous game → this (solid) → next (dashed, faded), straight-line miles on each line, "stayed · 0 mi" for the same
  arena; colours: pink = away / the selected team, green = home / the opponent. The view zooms to fit (CSS transform,
  `--k` keeps dots/labels/lines at screen size; min span ≈ 480 mi) — not for a dot hovered on the map (it would slide
  from under the pointer), only for a row hover or a pin. Panel: last / this / next with date, time, city, miles, rest
  days (`restDays`, = the rest chips; B2B badge for 1), clock change at the later tip-off (DST in between isn't counted).
  Travel worked out once per game (`travel.ts`, cached per data set); labels placed once per game and width (`view.ts`).
- **Copy as image** on every view (html-to-image, `src/components/copyAsImage.ts`), from Share (CK-103) with links.
- **Data**: `public/data/schedule.json`, a daily snapshot of the NBA's schedule feed (cdn.nba.com blocks browsers by
  CORS and headless clients by bot detection, so the site never fetches the feed itself). Live scores and the night's
  finals come from ESPN through `api/odds.ts` (CK-21, `src/slate/live.tsx`): polled every minute only while a game on
  screen is live or within 15 min of tip-off and the tab is visible.

## Where things live
- `src/App.tsx` — app shell, URL state (`?view=&layout=&team=&weeks=&span=&tv=&cup=&set=&season=…`; `date=` is written, and read on
  load for the league views since CK-128), page history, the reload keeping its page (`reloadedState`).
- `src/components/` — one file per view/component. `CalendarView.tsx` is the shell: the shared `CalendarState`, the
  pinned header with the controls' slots, "Go anywhere"'s entries, page history, team links, sizing,
  overlays; it re-exports the widgets (hosts and tests import from it). One component per destination, each owning its
  state and filling the slots (What, How, date controls, Options, the page's Key) through portals:
  `ScheduleDestination.tsx` (League + Team),
  `CupDestination.tsx`, `StandingsDestination.tsx`. All three stay mounted (their state lasts as long as the page);
  only the active one renders. `destination.tsx` = the shell ↔ destination contract and the shared selection copy;
  `calendarState.ts` = state / page types and pure helpers; `Header.tsx` = the header's parts (the sections, Go anywhere, page-row captions);
  `nav.ts` = the sections and Go anywhere's matching; `TeamPicker.tsx` = the team box, the "All teams" button, the Injuries link; `TopBar.tsx` = ← →;
  `Popover.tsx` = the header's icon-button popovers.
  Styles: `calendar.css` is an ordered list of `@import`s of `styles/*.css`.
- `src/data/` — pure derivations (`model.ts`, `cup*.ts` (`cupBracket.ts`: the simulator's playable bracket), `fatigue.ts`, `rest.ts`, `streak.ts`, `standings.ts`,
  `odds.ts`, `regulation.ts`), loading (`load.ts`).
- `src/slate/` — the Slate's self-contained part (imports only `src/slate`, `src/data`, `src/shared`, React); the
  gauntlet installs this repo as a package pinned to a commit. `slate.html` / `src/slate/demo.tsx` is its demo page.
- `src/shared/nba-schedule/` — copied byte-for-byte from rotationkit; never edit here. `npm run check-shared` (local
  only: needs gh access to the private rotationkit repo) compares it with rotationkit.
- `src/map/` — League and Team maps: `TravelMap.tsx` (shared view + panel), `travel.ts` (legs), `view.ts` (zoom, label
  placement), `LeagueMap.tsx` / `TeamMap.tsx` (thin wrappers); static basemap from `scripts/make-basemap.ts`.
- `api/odds.ts` — Vercel function proxying ESPN's public scoreboard for moneyline odds.
- `scripts/` — snapshot job, deploy checks, version check, e2e runners, perf reference builds.

## Run, test, deploy
- `npm run dev` · `npm run build` (tsc + app + slate demo + Slate kit; the private site only with `CK_PRIVATE_SITE_KEY`, else the
  public one without the Slate builds: CK-120, CLAUDE.md "Two sites") · `npm run preview` (port 4180).
- **Public site** (Hoops Calendar): `npm run build:public` → `dist-public/` · `npm run preview:public` (port 4181) ·
  `npm run e2e:public` (its own specs, `e2e/public/`). The private key for local builds lives in `.env.local` (git-ignored).
  CK-121: logos go through the gate (`LogoImg`, `triBadge`: tricode badges in `src/public/`); `api/odds.ts` answers 404 without the key.
  CK-122: a game's link and its hover words go through the gate (`appGameLink`, `GAME_LINK_TIP`…: hoopsjunkie / a Google search).
  CK-123: the bottom line (`SiteFooter`, `PAGE_FOOT`) and its settings are in `src/public/`. CK-131: the B2B badge differs per site (`B2BBadge`).
  CK-169: the team calendar's cell stacks the teams (`StackedTeams`, `src/public/StackedTeams.tsx`, none in the private gate): "@" slot, badge,
  score, then the streak and chips; what does not fit goes behind a "+1" (`chipsThatFit`). The text's size is still measured on the four-line card (`month.probe`).
  CK-188: `SITES.md` (what differs between the two sites) is made from the `@site` comments by `npm run sites` (`scripts/sites.ts`).
  CK-124: every public build scans its files (`scripts/scan-public.ts`, `scripts/public-blocklist.ts`) and fails on a hit.
- **Full check** (before a push, once per batch): `npm run full-check` (`scripts/check-all.ts`, parts and limits in
  `scripts/check-parts.ts`; CK-175).
- **Unit**: `npm test` (Vitest, jsdom; `*.tz.test.*` run under America/New_York and America/Sao_Paulo).
- **Lint**: `npm run lint` (ESLint flat config, typescript-eslint + react-hooks).
- **E2E**: `npm run e2e:all` — builds once, serves on a free port, runs the groups (desktop-xl halved by test;
  desktop, 1280 px, only the tests tagged `@size` in their title: CK-174, guard `tests/size-tags.test.ts`), merges the reports. `npx playwright test --project=desktop-xl` for one project. Specs import
  `test` from `./fixtures` (it hands a URL's `date=` to the app's test hook), except `open-today.spec.ts`.
  Parked narrow projects: `E2E_NARROW=1 npx playwright test --project=tablet --project=phone`.
- **Test tiers.** Every view is either *settled* or *in flux*:
  - **Settled** (everything not listed below): full e2e as before — behaviour, data and the layout checks they have.
  - **In flux**: one smoke test each in `e2e/in-flux.spec.ts` (loads, shows the right games for a fixed date, no
    console errors) and **no layout or position assertions** anywhere (e2e or unit). Unit tests of the logic behind
    them (fatigue, Cup rules, streaks, standings) are not affected. Currently in flux: **the League List rows** (and the legend's place). A view leaves the list when Alex says it is settled or locked;
    then it gets its full e2e back.
- **The header's controls row** (CK-33): `e2e/ck33.spec.ts` — the owner's window (1912 × 913) on the Lakers' month
  (92 px header, no chips, nothing with controls under the line, day boxes ≥ 145 px, no page scroll, All teams, the team
  box) and every page at 1912 and 1280 (controls in the row, on one line, inside the window).
- **The shared layout** (header) is settled by NAV_PATTERN.md: `e2e/nav.spec.ts` checks it as its §6 asks
  (header on every main page, every section / part / What / How option, address round-trips, layout shift, names,
  390 px) and saves a screenshot of every main page to `test-output/nav-shots/`; the < 100 ms click is in the perf guard.
- **Perf guard**: `npm run perf` (alone on the machine; compares main-thread time against a reference build run in the
  same session, `scripts/perf-ref.ts`; frame baselines per OS in `e2e/perf-baseline.json`).
- **Live**: `npm run e2e:live -- https://gauntlet-home.vercel.app` (move, smoke, version against the deployed site).
- **CI** (`.github/workflows/ci.yml`, on `main` and `claude/**`): `unit` (version check, lint, tests, build), `e2e` ×3
  (desktop-xl ½ ½, desktop), `perf`, and on `main` pushes `live` (waits for the deploy, then live e2e + data
  freshness).
- **Deploy**: push to `main` → Vercel project `calendarkit` (calendarkit-brown.vercel.app), served to users at
  **https://gauntlet-home.vercel.app/calendar/** through the gauntlet's rewrite (one origin with the whiteboard, so
  shared localStorage). The old address redirects after handing its notes over. `/version.json` is no-cache; the
  version shows bottom-right with commit and build time in its tooltip.
- **Data job** (`.github/workflows/schedule-update.yml`, daily 11:00 UTC; GitHub often starts it hours late):
  `scripts/update-schedule.ts` downloads the feed, stores the fields the app reads plus the regulation scores of
  finished Cup group games (from boxscores), commits, then `scripts/verify-deploy.ts` waits until the live file is the
  committed one (optional Vercel deploy hook after 10 min). `data-freshness.yml` (every 4 h) alarms when the live data
  is > 1 day behind or the snapshot > 2 days old. Bot commits run no CI (GITHUB_TOKEN pushes trigger nothing); the job's
  own `npm test` is their test run.
- **Hoops Calendar** (the public site, CK-125): Vercel project `hoops-calendar`, same repo, production branch
  `public-release`, https://hoops-calendar.vercel.app. Why a branch and not Vercel's Promote button (owner's pick,
  2026-12-21): Vercel builds whole commits of `main`, so a scores update would have carried unapproved code, or needed a
  Vercel token in GitHub.
  - Publish (`publish-public.yml`, `scripts/publish-public.ts`): the chosen commit of `main` with `main`'s latest data goes on
    top of the branch. Two states, the repository variable `AUTO_PUBLISH` (CK-187):
    - `on` (until launch day): CI's last job, `publish`, does it for every push of code to `main` whose other jobs are all
      green; no preview is made. Never for an older commit than the site has.
    - anything else: by hand only (GitHub → Actions → "Publish Hoops Calendar"), and a push of code to `main` makes a
      preview in that Vercel project (behind the owner's Vercel login) to look at first.
  - Scores: the daily job's `public` job copies only the two daily data files to the branch.
  - After each deploy: `wait-live.ts` (the commit is live), then `check-public.ts` (one page load: starts, right version,
    noindex, blocklist). `data-freshness.yml` watches both sites.
  - Back to an older version: publish an older commit by hand, v1.181.0 or newer (keeps today's scores); turn `AUTO_PUBLISH` off
    first, or the next push of code puts the newest version back. Faster: Instant Rollback in Vercel, to the
    previous deploy only (free plan); Vercel then stops putting new deploys live, daily scores included, until a
    deployment is promoted there.
  - `scripts/ignore-build.mjs` decides which project builds which push.

## Decisions still in force
**Data and rules**
- Games shown: module `gameType` `regular`, `cup-final`, `play-in`, `playoffs`; preseason / all-star dropped.
- Game date is always the feed's ET date (`dateEt`); local time only formats tip-off. "Over" = tip-off + 3 h (TBD:
  12:00 UTC the next day). Default league day = earliest date with a game not over (after the season: the last).
- Back-to-back = also played the previous *calendar* day. Travel only when the arena metros differ (LA and NY shared).
- Rest = difference of ET game dates (B2B 1, one empty day 2); ≥ 2 (`REST_MARK_DAYS`) flags both games around the
  break, 2 days in a quiet badge, ≥ 3 (`REST_FLAG_DAYS`) in the strong one; a game shows its bigger tier. The rest badge takes
  no width (sits in the B2B or 3-in-4 track, else a corner tick): a fifth track broke the desktop fits.
- Records and streaks: a final game's line is *after* it, a game to come *going in*. Regular season only (Cup group and
  knockout count; the Cup Final doesn't).
- National TV = `nationalBroadcasters` only, NBA TV left out (NBA.com's own filter excludes it). Shown as an
  importance marker, not where-to-watch.
- Overtime is read only through `overtimeOf()`: the feed writes "Final/OT", "Final/2OT" and "Final/OT2".
- Cup standings use NBA.com's rules; an OT game counts its regulation points (stored in the snapshot as
  `calendarkit.regulation`) and 0 differential for the OT margin. The simulator and stakes chips use the same engine
  (`cupEngine.ts`).
- Team logos are local files (`public/logos/`), on the dark background with a light outline (a light disc only in copied images); never the NBA CDN at runtime.
- Playoff round is read from the gameId (`playoffRound()`) until rotationkit's module provides it.

**Behaviour**
- A fresh visit (new tab, typed address, bookmark) opens on the league day its URL names (`date=` or `on=`, CK-128,
  the owner chose that bookmarks open on their day too), else on today. A reload of
  the same tab keeps its page (day, month / week, Team List row, scroll) from the tab's history entry (`history.state`,
  written on every change and a moment after scrolling stops); "Show rest days" still resets. Midnight with the tab
  open moves today along. The address names no day while the page shows today (`addressDay`, `showsToday` in `calendarState.ts`, CK-186; a
  team page: while its month or weeks hold today), so a bookmark made then opens on the day it is opened, and the tab's
  title says "Today". Share's links always name the day (`on=`).
  The public site differs (CK-193): it reads and writes a league day as `on=` alone and ignores `date=` (bookmarks saved before
  CK-186 pin their day with it), and a tab left on "today" and reloaded or restored on a later day moves to the new today.
- Defaults are never stored (rest days on, Hide all notes **on** — the Slate opens with notes hidden —, TV filter) until a settings page exists; the exception is "Fatigue info" (CK-42 asked for it to be remembered). Slate notes are
  stored (content): localStorage `ck:notes:v1`, per game, three slots (pre / live / post), the slot switched only by the
  person — format and rules in docs/slate-in-gauntlet.md. A day has one note of its own (CK-182, `src/slate/DayNote.tsx`, the thin line under the
  Slate's header line, notes shown or hidden; it grows only while typed in, CK-196): the same store under its date, on disk in `ck:notes:days:v1` (never in the games' key, whose older readers
  drop everything at an id that is no game), `days` in the export file, a card on the Notes page; in the whole night's picture only, not a selection's.
  The last row's free places stay empty (CK-196 took CK-184's two boxes away): the night's facts are in the header line (`src/data/tonight.ts`).
- A pop-up that lists games writes each one with `GameLine` (`src/slate/GameLine.tsx`, CK-185: "POR 104 @ 107 BOS", the winner bold, fixed places),
  then the day and `resultText` ("W +3"): the streak pop-up, the games behind a Standings cell and the Playoff race.
- No countdown on game rows (no minute tick in the widget clock; it moves at midnight and on waking). The one countdown
  is the Slate *page*'s "First tip-off in 2h 14m" (CK-14): `useMinuteTick` in clock.ts, ticking only while it shows,
  never in the Slate part or a copy.
- Slate cards (v1.80–1.85): the season-series chip is drawn inverted for a back-to-back meeting (`leagueRematches`);
  the score follows the name (one track); a header line "SLATE · Wed, Nov 18 · NBA" (`slateHeaderLabel`, shared pattern
  with footykit), going on with the whole night's facts "9 games · 2 on TV · 2nd night: CLE DEN" (`nightFacts`, CK-196; not over a selection); a game button (a small down arrow in a box, CK-119) in the away row's empty "@" cell (CK-165, private only: that
  game on Hoop Rotations once it is over, and on NBA.com, then each team's last 10 games on the StatMuse builder, CK-190, `lastTenUrl`; no StatsHub, whose game pages need its own number), "❄" instead when the arena city feels ≤ −10 °C at tip-off (Open-Meteo through `liveColdStore()`,
  like the odds; e2e and unit tests never call it). Temperatures are kept and compared in °C and written in the unit of
  Options → Temperature (CK-183, `src/slate/tempUnit.ts`: this mark and the maps' weather). The gauntlet gets the button and the flag only once it passes
  `gameMenu` / `cold` and renders `useGameLinksPopup`; `SlateCopy` (what the whiteboard draws) takes `gameMenu` too
  (v1.102.0, CK-47), the copied image never passes it.
- Season-series popup: ◀ season ▶ back two seasons from `public/data/past-seasons.json` (scripts/make-past-seasons.ts,
  ESPN, run once per new season), loaded on the first switch only.
- Standings cells W-L / W / L, Remaining and B2B legs list their games (`cellGames`), hover; a click pins
  (`useHoverPopup` `pin`).
- League List score slots per day: a day with any final score keeps empty score slots on its unplayed rows too (every
  row in the same columns); a day with none stays tight around the "@" ("CHA @ WAS"). One team's lists do not: a row without
  a score closes up around its "@", which stays in the played rows' column (CK-176).
- List rows (League / Team List, Cup schedule) open the game from the "↗" icon; calendar cells and week lines keep the
  matchup as the link.
- Compact week-view chip shows the stretch only ("7in11"): two full chips don't fit a 1280 × 900 day cell.
- Slate copies follow the largest-cards rule; with notes the info is zoomed (CSS `zoom`, ≤ ×1.35) inside the card width.
- The rotationkit "Rotations ↗" action on list rows and cards is off: `ROTATIONS_ON_CARDS` in
  `src/private/rotationkit.ts` (the only step; tests follow it). The address is set there too (CK-165).
- **Right-click** (CK-167, private only): `src/private/RightClick.tsx` listens on the document; the menu itself (`RightClickMenu.tsx`) loads
  on the first right-button press. `rightClickThing.ts` finds what is under the pointer from the page's own marks (`data-game-id`, `data-date`,
  `data-team-link`, `.ck-run-label`, `data-note-mark`…), the innermost wins, else the page: something new on a page gets its menu by carrying one of
  these; a square without a game id of its own carries `data-menu-game`. What the lines do comes from CalendarView (`rightClickHost.ts`). The
  browser's menu stays for Shift, touch and a text field being typed in.

**Engineering**
- Widget API: components take `data` + `size` (+ optional `now` / `timeZone`), raise events, never touch the URL.
- At rest the Slate part starts no timer and no animation frame (tested; it may be on a board many times).
- `e2e/slate-same.spec.ts` pins the Slate pixel for pixel to a reference build (`REF`); move `REF` only when the Slate
  is meant to change.
- Vitest 5 (rotationkit uses 3: 3 has open audit advisories).

## Open questions
- **"Rotations ↗" on list rows and cards**: the address is known now; the owner has not said whether to show it there.
- **rotationkit module gap**: `deriveGame` has no playoff round / series number; asked for upstream.
- **Repo growth** from daily snapshot commits; revisit if it becomes a problem (Vercel Blob or a data branch).
- **Team Calendar month view at 1280 × 900** stays at scale 0.8.
- **Today mid-scroll**: clicking Today inside a fast wheel burst can let Chrome's wheel animation carry on (only a
  script can do it; the e2e waits for the scroll to settle).
