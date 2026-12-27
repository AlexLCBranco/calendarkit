# Using Slate in the gauntlet

For the gauntlet's Slate widget. Self-contained: an assistant in the gauntlet repo can
follow it without reading calendarkit's code. Code: `src/slate/` in this repo (entry `src/slate/index.ts`, styles
`src/slate/slate.css`); a working example page: **https://gauntlet-home.vercel.app/calendar/slate.html**
(`src/slate/demo.tsx`; `?date=YYYY-MM-DD&width=<px>&n=<widgets>`). **How the gauntlet gets the code (decided, Alex
2026-10-31): option A** — a package pinned to a calendarkit commit, like Boardkit and Linkkit
(`"calendarkit": "https://codeload.github.com/AlexLCBranco/calendarkit/tar.gz/<commit>"`); a card change reaches the
gauntlet when the pin moves. Don't copy the code. The repo is public (2026-10-31), so the tarball downloads without a token
(checked: HTTP 200 for a commit's tarball, signed out).

**One origin.** calendarkit is served at gauntlet-home.vercel.app/calendar/ through the gauntlet's own `vercel.json`
rewrites (`/calendar`, `/calendar/`, `/calendar/:path+` → calendarkit-brown.vercel.app/calendar/…). So the whiteboard,
/boardkit, /linkkit and /calendar share one origin: one localStorage, `storage` events between all their tabs, no CORS.

**Inputs** (`SlateDay` props; nothing else is read — no URL, no app state, no page layout, no clock):
- `data: CalendarData` — from `loadCalendarData()` (fetches `/calendar/data/schedule.json` once per page, cached in
  memory; every widget of the page shares the one promise). Parse errors reject; call it again to retry.
- `date: string` — the NBA game date, `YYYY-MM-DD` (US Eastern date, the feed's `gameDateEst`). A date without games
  renders "No games."
- `timeZone?: string` — IANA zone for the tip-off times (default: the browser's). The time's hover gives the full
  local date and time ("Mon Dec 21, 00:30"); a game after local midnight has no other mark (CK-136).
- `notes?: SlateNotes` — the notes store (below). Leave it out for info-only cards (no note boxes).
- `dayNote?: SlateNotes` (CK-182; `SlateDay`, and `SlateCopy` where it is the text only) — the same store: a strip under the header line with the
  day's own note. Leave it out for no strip (the widget today). The store has it under its date (`get('2026-12-25').pre`); on disk
  it is `localStorage["ck:notes:days:v1"]`, `{ [date]: { text, fmt? } }`, beside the games' key. A backup of the notes needs both keys.
- `fillRow?: SlateNotes` (CK-184, `SlateDay`) — the same store: the last row's first free place holds the day's own note (then no strip), a
  second one the "Tonight" card (`src/slate/TonightCard.tsx`). Leave it out and they stay empty (the widget today).
- `width?: number` — the CSS width the grid fills (default 1840); decides one or two columns.
- `gameLink?: GameLink` — pass `hoopsjunkieLink` for the "↗" icon after each time (opens the game's hoopsjunkie.io
  page in a new tab); leave it out for no icon.
- `tvOnly?: boolean` — only national-TV games (calendarkit's TV filter).
- `odds?: SlateOdds` — moneyline odds per team (decimal). Pass `liveOddsStore()` (fetches
  `/calendar/api/odds?date=` once a Slate shows a date, refreshes every 10 min while shown unless the night is over, one
  store per page); leave it out for no odds — then the part makes no request and starts no timer for odds (the odds
  column stays reserved and empty). The same answer carries live scores (CK-21): a game being played shows the score so far
  and a red "LIVE Q3 4:12" in its status, then its final. The store asks every minute while a game is live; call
  `odds.show(date, allOver, games)` with the night's games (SlateDay does) to start that 15 min before each tip-off.

**The notes store** (`SlateNotes`, what a note box needs):
`get(gameId) → { pre, live, post, shown }` (must return the same object until that game's note changes — React's
`useSyncExternalStore`; `EMPTY_NOTE` for none), `set(gameId, patch, now?)` (saved after 400 ms of no typing, at once
with `now`), `flush()` (a box calls it on blur), `subscribe(gameId | '*', fn) → unsubscribe`, optional `listen() →
undo` (a grid calls it while shown). **Pass `localNotesStore()`** — the default, the same one calendarkit uses: one
store per page shared by every widget (a note typed in one widget shows in the others at once), localStorage
`ck:notes:v1`, following other tabs (calendarkit's included) through the `storage` event with **one listener per page**,
however many widgets. Never write a second store on the same key.

**Notes design (final — don't re-decide; layout redone in v1.64.0):** each card = the game's info on top + a note box
under the team rows across the card's full width, the PRE / LIVE / POST label and ⇄ in the card's top-right corner beside
the odds; on screen the box grows up to 5 lines, then scrolls inside (its own scrollbar; the wheel scrolls the page
until the note is clicked into); copies (`SlateCopy`, also the gauntlet widget) show the whole note, never capped (calendarkit's images draw
their cards `slateCopyCardWidth` wide: the enlarged info + the label, ~737 px on a regular night);
always shown (an empty box is the space Alex writes or draws over on the whiteboard). Three slots, PRE / LIVE / POST,
switched with ⇄ (PRE → LIVE → POST → PRE); the slot on show is saved with the note; **nothing switches it but Alex**
(not tip-off, not the game ending). A note belongs to the **game** (its gameId), not to a widget, board or view: the same
note shows and is editable everywhere that game appears. Format, `localStorage["ck:notes:v1"]`:
`{ "<10-digit NBA gameId>": { "pre": string, "live": string, "post": string, "shown": "pre" | "live" | "post", "marks"?: string[], "fmt"?: { "pre"?: Seg[], "live"?: Seg[], "post"?: Seg[] } } }`
(`marks`, CK-55: the game's marks, ids from `MARKS` in `src/slate/marks.ts`; a reader that doesn't know the field
must keep it when it saves the note, or the marks are lost; `fmt`, CK-56: a slot's styled words, `Seg` = a plain string
or `[text, { c?: "white"|"red"|"yellow"|"green"|"blue"|"grey", b?, i?, u?, s?, h?: 1 }]` (`src/slate/richNote.ts`), used
only while its texts put together are exactly that slot's text — a writer that changes the text without it makes the slot
plain again, never wrongly styled; the note field is an editable box, `RichField`, in NoteBox and NoteLive); a game whose note is empty, on PRE and without marks is removed; the key is removed when no note is left. A save writes only the games
changed in that tab onto what is stored then (another tab's notes on other games survive); last edit wins; a tab's own
unsaved typing is never replaced by another tab's save. Notes live in that browser on that PC only (Options › Export / Import notes in
calendarkit is the backup).

**What it renders:** `<SlateDay>` = "No games." on an empty day, else `<div class="ck-slate-grid">` of
`<article class="ck-slate-card" data-game-id>` in tip-off order. Card: a narrow strip on the left (start time or
"Final" + OT; then the ↗ icon, the green "TV" pill with the networks in its tooltip, the short Cup / play-off labels), beside
the away row and the home row ("@" before the home team): logo (28 px), team name, record and streak going in, the Fatigue
component (B2B badge with the leg dot, the two nights as house / plane, the 3-in-4 chip as the stretch only, "7in11"),
score (winner bright), moneyline odds (decimal). National TV games: green outline and tint. Then the note box (under the
rows, full width; its label and ⇄ in the card's top-right corner). Wrap
the grid in an element with class `ck-root` (the colours and font are variables on it) and `ck-slate-widget` (no
background: nothing is drawn between or around the cards, only the cards are opaque); import `src/slate/slate.css` once
(calendarkit's widget stylesheet, every rule scoped to `.ck-*`, no html/body rules; 35.7 KB, 7.6 KB gz). Tooltips
(records, streaks, fatigue — with the day strip): `useTooltip(stripGamesOf(data, gameLink))` (without the lookup the squares are empty, and since CK-178 a back-to-back's or a break's games are only in the squares) gives `handlers` to spread on the wrapper and a
`node` to render inside it (as slate.html does). The season-series popup's squares are links of their own (this season: the host's `gameLink`; an earlier season: NBA.com's games of that date, nothing to pass). `useTeamAroundPopup(data, { gameLink, timeZone })` (CK-170) opens a team's seven games around the card's game from its name or logo: the same `handlers` and `node`, and `close` for a host that navigates in place. The tooltip, `useStreakPopup` and `useSeriesPopup` are one popup at a time across every widget on the page, and each
closes within 100 ms of the pointer leaving its element (an 80 ms grace, `POPUP_GRACE_MS`, for the trip into a popup's links; CK-6). `SlateCopy` is the copied image's layout; with `editNotes` (a host showing it live: the gauntlet widget, its GT-4) a click on a note opens it for typing in calendarkit's field, with ⇄, saved to the game's note as typed and at once when the field is left (`NoteLive`); without it (images): no controls, the note box as
static text) if the widget ever copies.

**Size:** a card = the info (`SLATE_INFO_WIDTH`) + the room right of it (the note's label and ⇄), the note box under both; 8 px padding and a 1 px border; **a tight grid (CK-7): the cards touch and share their border, one 1 px divider line between them, square corners** (`SLATE_GRID_GAP` = −1); 78 px tall. Info-only
cards (no store) are `SLATE_CARD_WIDTH` (509 px) wide, as many per row as fit the width (`slateInfoColumns`: 3 in 1840 px).
With notes: **Two columns while each note box keeps 300 px (`SLATE_NOTE_MIN`), i.e. a
width ≥ 1588 px; else one column, cards as wide as the width.** (Measured in calendarkit: 1920 window → 2 columns, cards
914 px, note box 426 px; 1280 → 1 column, card 1233 px, box 745 px.) On screen a long note grows its box up to 5 lines, then scrolls inside; in copies it grows its card
whole (the font never shrinks). The widget's height = rows × (card height − 1) + 1 + the grid's 8 px top / 16 px bottom padding — it grows
with the day's games and the notes; scaling by the corners (phase 2) should scale this whole layout (a CSS transform),
not change `width`, so the columns stay put. Copies (calendarkit) are the same tight grid (`SLATE_COPY_GAP` = −1, the shared border) with `SLATE_COPY_MARGIN` = 12 px
around them, transparent (`slateImageSize`); their columns follow the largest-cards rule (`slateCopyColumns`). No virtualization: a day is
at most 15 games.

**Pinned date (decided):** a widget stores its own date. Inserting one defaults to today: `nbaToday(Date.now())` from the kit,
calendarkit's own "today" (the viewer's local date, still yesterday before 06:00, CK-75); after that it stays on that date until Alex changes it with ← / → — it never follows "today" by
itself (sketches around the games must stay with that night). In calendarkit ← / → go to the previous / next day with
games (`nearestDay` / `listDays` in LeagueListView.tsx); phase 3 decides what the widget's arrows do and how they share
the keys with the whiteboard's nudge.

**Data:** `https://gauntlet-home.vercel.app/calendar/data/schedule.json` (from a gauntlet page: `/calendar/data/schedule.json`,
same origin, no CORS — e2e `move.spec.ts` fetches it from a gauntlet page). The NBA's own schedule feed (cdn.nba.com),
snapshotted daily at 11:00 UTC by this repo's GitHub Action (`.github/workflows/schedule-update.yml`; GitHub may start it
hours late), committed to `public/data/schedule.json`, deployed by Vercel; the action then waits until the live file is
the committed one (`scripts/verify-deploy.ts`, polling the address above). Final scores therefore appear the morning
after — but since v1.76.0 (gauntlet GT-5) the odds answer also carries the night's final scores as ESPN has them
(`finals`, refreshed every 2 min while a game is on), and the cards show them at once (`withFinals`). ~0.6 MB (only the fields the app reads; the raw feed is ~4 MB), ~18 KB brotli; `Cache-Control: public, max-age=60, stale-while-revalidate=300`.
(A long stale-while-revalidate served day-old data through the rewrite.)

**Must know:**
- At rest the part starts no timer and asks for no animation frame, and its only requests are the snapshot (once per
  page) and the 30 team logos (`/calendar/logos/<TRI>.svg`, images); the font is `/calendar/fonts/…`. Typing starts only
  the 400 ms save debounce. Tested (unit `slatepart.test.tsx`, e2e `slate-part.spec.ts`) — keep it so: the widget may be
  on a board many times.
- Everything it needs is under `/calendar/`: logos, font, data. Don't serve copies of them from the gauntlet.
- `src/slate/` imports only `src/slate`, `src/data`, `src/shared` and React (unit test). calendarkit's Slate is built from
  it, so a card change in calendarkit is a change here — one source of truth.
- `ck:notes:handoff:v1` (old origin only) and the `#ck-handoff=` fragment are the one-time move from the old address; ignore them.

**Run-time kit (v1.76.0, gauntlet GT-5):** `npm run build` also builds `src/slate/kit.ts` on its own into
`/calendar/slatekit/` (`vite.slatekit.config.ts`): one ES module, its stylesheet, and `manifest.json` (`{ api, version,
js, css }`, no-cache). The gauntlet's whiteboard loads it at run time, so a change to the Slate here reaches its widgets
with this site's deploy (an open whiteboard checks every 5 min and when its tab comes back), no new pin there. React
is not in the kit: it reads the page's from `globalThis.__calendarkitHost`. `SLATEKIT_API` (kit.ts) is raised only
when a name the gauntlet uses is removed or changed (tests/slatekit.test.ts lists them); the gauntlet then keeps its
pinned copy until it is updated. A page that stays open picks up a newer schedule snapshot with
`refreshCalendarData` (every `SCHEDULE_CHECK_MS`).

## One card on its own, and the night as a list (v1.94.0, CK-34)

For a host that lays the cards out itself (gauntlet GT-21, the combined Slate: NBA and football games in time order):

- `slateNight(data, date, tvOnly?)` → `{ id, start, startIso, game }[]` in start-time order: `id` is the NBA game id
  (the card's `data-game-id`, the notes' key), `start` the tip-off as an exact instant (ms since the epoch),
  `startIso` the same as ISO 8601 UTC; both undefined while the time is TBD (those games come last).
- `<SlateGame data game={entry.game} timeZone gameLink odds notes width gameMenu cold />` draws that game's card alone:
  the same `SlateCard` the whole-night Slate is built from (one card code), with its live score and odds when `odds` is
  the page's `liveOddsStore()`. Without `notes` its box is the info-only card, **509 × 78** (`slateCardWidth()`); on a
  Cup night it has the night's Cup track like every card of that night (`slateCardWidth(slateCopyCup(data, games))`).
  With `notes` it is `width` wide with the note box under the rows. No header line: the host draws its own
  (`slateHeaderLabel(date, ['NBA', 'Football'])`).
- Wrap the cards in `ck-root ck-slate-widget` and the popups' handlers as for `SlateDay`.
- `SLATEKIT_API` stays 1: names were added, none changed.
- Try it: `/calendar/slate.html?date=2026-11-02&notes=0&game=all` (or `&game=<gameId>`).

## The game button in the copy layout (v1.102.0, CK-47)

`SlateCopy` takes `gameMenu` like `SlateDay` and `SlateGame`: each card gets the game button (a small down arrow in a 22 × 20 px box since v1.170.0, CK-119) in the away row's empty "@"
cell (inside the info block, so it is drawn at the copy's zoom with the rest of the row), "❄" instead on a game its
`cold` map (`NightCold`: feels-like °C by game id) marks cold. The cards keep their size (`slateCopyCardWidth` is
unchanged). Without `gameMenu`: no button, as before (a cold game keeps its plain "❄" mark); never pass it for an image.
The host draws the menu: `const links = useGameLinksPopup(data, { cold })`, its `handlers` on the wrapper, `links.node`
inside it. `SLATEKIT_API` stays 1. Try it: `/calendar/slate.html?date=2026-11-16&copy=1&menu=1`.

A count before the arrow (gauntlet GT-76): the arrow is the button's own child (`svg.ck-game-menu-icon`), so
`.ck-game-menu[…]::before { content: "3" }` draws the count left of it. The box grows to the left, its right edge stays
1 px from the logo and no card, row or logo moves. It grows over the strip's first line: there is free room after
the time ("00:30 (+1)" had none, until CK-136 took the "(+1)" away).

## Countdown to the first game (v1.94.0, CK-22; removed in v1.165.0, CK-114)

The header's "⏱ Countdown" link is gone (kept as IDEAS.md I-18): `CountdownLink`, `countdownTarget`, `countdownUrl` and
`HALFTIME_TIMER_URL` are no longer exported. `countdownName` (and its `CountdownTarget` type) stays only while the
gauntlet's own Countdown button names NBA games with it; drop it once gauntlet GT-70 has shipped.

## Underdog NBA link (v1.125.0, CK-73)

The same header line (wherever it has its controls: `SlateDay`, a live `SlateCopy`; never an image) ends with
"Underdog ↗", Underdog NBA on X in a new tab, once per Slate. A host with its own header (the combined NBA + football
Slate built from `SlateGame` cards) places `<UnderdogLink />` on its NBA part. `SLATEKIT_API` stays 1 (a name added).

## A copied Cup table's day (v1.130.0, CK-76)

"Copy as image" of the Cup's group tables puts, in the same clipboard item as the PNG, a web custom format
`GAUNTLET_DAY_TYPE` (`web application/x-gauntlet-day`) holding `{"gauntlet":"day","v":1,"day":"2026-11-25","what":"cup"}`:
the table's "Through" day, or the day shown before any group game. Other apps see only the picture. The gauntlet reads
it with `readGauntletDay(await navigator.clipboard.read())` (a paste event's DataTransfer doesn't carry web custom
formats); `parseGauntletDay` / `gauntletDayText` are the same spelling in both directions. A browser that refuses
the format still copies the picture alone. `SLATEKIT_API` stays 1 (names added).

## Neutral courts and the eyes (v1.123.0–1.124.0, CK-69, CK-72)

A neutral-court game's "@" is an "N" (tooltip "Neutral court: nobody is at home") on every card, live or copied. A
card's eyes are 24px and sit just above the note box's right end. Nothing for the host to do.

## Cup labels, record links and big days (v1.92.0)

The Slate cards now carry three more things; each works only when the host asks for it:

- **Cup label → the Cup page.** Wrap the cards in `CupLinkContext.Provider` with `{ href: (focus) => cupPageUrl(focus, calendarkitBase) }`
  and the "Cup" labels become links (open them in a new tab from the host's click handler: `cupLinkTarget(event.target)`
  gives the label and its game id; `cupFocusOf(game)` the target). Without a provider the label is the plain tag it was.
- **Cup label hover → the group.** `const cup = useCupPopup(data, { linked: true })`: spread `cup.handlers` on the
  wrapper (with the other popups' handlers) and render `cup.node`.
- **Record → the team's List.** The record is a team link with `view === 'list'`: `TeamLinks.href(teamId, view)` gets
  the view (`teamCalendarUrl(teamId, date, base, view)` builds the address), and `teamLinkTarget` returns it. Its
  tooltip's first line is "All BOS games".
- **"@" → both teams' schedules (v1.167.0, CK-116).** Wrap the cards in `<MatchupLinkContext.Provider value>` (the kit's
  own context) and each "@" gets the pointer, the hover look and the tooltip `MATCHUP_TIP` ("Both schedules"). It is not an `<a>`: in
  the host's click handler `matchupTarget(event.target)` gives the game id and `matchupUrl(gameId, calendarkitBase)` the
  address to open (on its List since v1.203.0). A neutral court's "N" opens the same page. Without a provider the mark is plain text.
- **Holidays and big NBA dates** need nothing: the header line gets the day's label and each card a star, from the
  schedule data already passed in.
