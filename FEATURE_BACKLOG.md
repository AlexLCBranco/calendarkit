# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-85 — Slate header: the day of the week
**In short:** The Slate's top line reads "SLATE · Wed 16-12 · NBA", with the weekday before the date.
**Batch:** M
From the owner, 2026-12-16 ("include the day of the week here").
- The header line of every Slate (the site's Slate page, the widget, the copied image) gets the short weekday of that night, in English, before the date: `SLATE · Wed 16-12 · NBA`. The weekday is the night's own day (the same day the date shows).
- Same change in the shared header function, so a combined Slate reads `SLATE · Wed 16-12 · NBA + Football`. Nothing else on the line moves or changes size.
**Tests:** unit: the header label for 2026-12-16 is "SLATE · Wed 16-12 · NBA", and with two sports. e2e: the Slate page shows it.

### CK-86 — Series pop-up: one line when both teams have the same back-to-back meeting
**In short:** The season-series pop-up says "Both: back-to-back meeting, play again Fri, Dec 18" once, not one line per team.
**Batch:** M
From the owner, 2026-12-16 (LAL – MIN pop-up showed the same sentence twice).
- When both teams' back-to-back-meeting lines say the same thing (same "also played" day and / or same "plays again" day), show one line: `Both: back-to-back meeting, play again Fri, Dec 18` (or `Both: back-to-back meeting, also played Tue, Nov 18`, or both parts joined as today).
- When only one team has it, or the two lines differ, nothing changes.
**Tests:** unit: two equal entries give one "Both:" line; one entry, and two different entries, keep today's text.

### CK-87 — Rest chip and stretch chip line up by their centres
**In short:** In the list rows and the Slate cards, the "2d" / "3d" rest box sits at the same height as the "3in4 · 3rd" pill next to it.
**Batch:** M
From the owner, 2026-12-16 (screenshot of the league list: the rest box sits lower / higher than the pills).
- Everywhere a rest chip (2d, 3d…), a B2B chip, the home / plane icons and a stretch pill (3in4, 4in6, 6in9, 7in11) share a line, their vertical centres are on one line, and so is the W/L streak text beside them. No size changes.
**Tests:** e2e: in a league-list row and on a Slate card, the centre of the rest chip and of the stretch pill differ by at most 1 px.

### CK-88 — A click keeps any hover pop-up open
**In short:** Click a chip or text that has a pop-up (3in4, the streak, G1/4, rest, B2B…) and the pop-up stays until you click somewhere else.
**Batch:** M
From the owner, 2026-12-16 ("if i click one of these texts the popup should stay on the screen until i click somewhere else … for all buttons, for all texts with a pop up like that").
- Today only the Standings cells' game lists pin on a click. Make it the rule for every hover pop-up on the site and in the Slate widget (stretch, streak, season series, rest, B2B, Cup squares, holiday labels, TV, record…): a click on the thing pins its pop-up; it then closes only on a click outside it, on Escape, or on a second click on the same thing. Hovering still opens and closes it as today when not pinned. One pop-up at a time stays the rule: pinning another closes the first.
- Where the thing is also a link (a team name goes to its schedule, a game square goes to the game), the link keeps winning: those are not pinned by the click. Rows inside a pinned pop-up stay clickable.
**Tests:** e2e: click a 3in4 pill, move the pointer away, the pop-up is still there; click elsewhere, it closes; Escape closes; clicking a second chip moves the pin; a team-name click still navigates.

### CK-89 — Remove the Quick standings button from the header
**In short:** The small table button at the top right (Quick standings) is gone; Standings stays one click away in the main tabs.
**Batch:** N
From the owner, 2026-12-16 ("this standings button on calendarkit can be deleted").
- Remove the header's Quick standings icon button and its pop-up. If nothing else opens that pop-up, remove its code too; if something else does (say so in the report), leave that way working.
- The other header buttons keep their order and close the gap.
**Tests:** e2e: no Quick standings button on any page; the Standings tab still opens Standings.

### CK-90 — Option to hide the Cup tab
**In short:** Options (the sliders button) has "Hide the Cup tab"; when on, the Cup tab leaves the main tabs.
**Batch:** N
From the owner, 2026-12-16 ("once the nba cup ends that information isnt really useful daily").
- Options gets a switch "Hide the Cup tab", off by default, remembered in the browser. The sliders button must be in the header on every page for this (today it is the Schedule's): on pages with no other option it shows this one.
- When on: the Cup tab is not in the main tabs. The Cup pages still open from "Go anywhere", from links (Cup chips, Cup squares, history) and from their address; while one is open the Cup tab shows, lit, and leaves again when you go elsewhere.
**Tests:** e2e: switch on → three tabs, kept after reload; a Cup link still opens the Cup; switch off → four tabs.

### CK-91 — Slate eyes with notes hidden, and watched games marked on the calendars
**In short:** The eyes are on every Slate card even with notes hidden, and a game you marked as watched shows a small eyes mark on the team calendar and the lists.
**Batch:** N
From the owner, 2026-12-16 ("where are the eye buttons on the slate of calendarkit … also display on the calendar in general, like yo i have watched this game"). Why they are missing: the marks sit inside the note box, and the Slate opens with notes hidden (CK-55, CK-72). Part 2 takes the "watched" half of idea I-13.
1. Slate, notes hidden: each card shows its marks spot (eyes, with stay away / one bet when set) and it opens the same marks menu. The card and the Slate keep their size exactly (owner's rule of 2026-12-10); put it in space that is already empty on the card. If no spot fits on every card (TV card, Cup card, live card) without growing it, stop and add a `Blocked:` note with a picture of the choices. With notes shown, nothing changes.
2. Calendars and lists: a game marked "watched" shows a small filled-eyes mark (the CK-80 watched look) in the team calendar cell (month, 2 weeks, 1 week, zoom), the Team list row and the League list row. "Will watch live / recorded" show the same small eyes in their own CK-80 look. Hover says which ("Watched", "Will watch recorded"). Stay away and one bet do not show there. Read-only there: marks are still set on the Slate. No row or cell grows.
**Tests:** e2e: notes hidden → eyes on a card, menu opens, mark sticks after reload, card size unchanged against the reference; mark a game watched → its team calendar cell and both list rows show the mark; unmarked games show nothing.

### CK-92 — Team calendar cells: the season-series chip (G1/4)
**In short:** Every game in a team's calendar shows its "G1/4" chip, with the same pop-up as on the Slate.
**Batch:** O
From the owner, 2026-12-16 ("i need the g1/4 button on these cells with the matchups").
- Month, 2-week and 1-week team calendar cells show the series chip on the matchup line (the zoomed cells already have it), with the usual pop-up of squares and its back-to-back-meeting look. It must fit the month cell without making the matchup text smaller and without a second line; if it cannot, put it on the open team's line at the bottom of the cell.
**Tests:** e2e: a month cell shows "G2/4" for a known game; hover opens the series pop-up; the page still has no vertical scroll.

### CK-93 — Team calendar, 1 week and 2 weeks: cells that use their height
**In short:** In the 1-week and 2-week team calendar the tall day boxes are filled like the zoomed days, with no empty lower half.
**Batch:** O
From the owner, 2026-12-16 ("the dead space at the bottom doesnt look great").
- The 1-week view (one row of 7) and the 2-week view (two rows of 7) use the zoomed-days cell (CK-79): the game block, the opponent's record and streak, the season-series game, the miles since the last game, both teams' fatigue lines. The content is spread over the box's height (matchup at the top, fatigue lines in the middle, travel line at the bottom), not stacked at the top.
- A rest day's box says where the team is and what comes next: "Rest · day 1 of 2" and, when it travels before the next game, "→ Brooklyn · 950 mi". Today, TV and holiday looks stay as they are (CK-74). Month view is not touched.
**Tests:** e2e: 1-week view, a game cell's last line of content ends in the lower third of the box; a rest day shows the "Rest · day n of m" line; no scrollbars.

### CK-94 — Two teams' schedules side by side: everything lines up
**In short:** In the view of two teams' schedules (e.g. Wizards | Heat), times, logos, team codes, scores and the "@" sit in fixed columns, row after row and mirrored on both sides.
**Batch:** O
From the owner, 2026-12-16 ("the content of these day cells doesnt look aligned").
- Each side's row has fixed slots: time · rest chip · away logo + code · away score · @ · home score · home code + logo · the other team's chips · record · streak. The "@" is at the same x in every row of a side; scores are right- and left-aligned round it; a row without a score has no hole round the "@" (owner's rule of 2026-10-30): the codes close in on it, and the "@" stays on the same x.
- Games read "away @ home" here too, never "vs" (as CK-81 did for the team calendar); the side's own team is bold and underlined.
- Labels like "Road trip · 2/3" and "Homestand · 3/3" sit inside their row's top-left corner, not across the row's border. "Rest" rows are vertically centred like game rows.
**Tests:** e2e: on a known pair, the "@" of every game row on a side has the same x (±1 px); no "vs" on the page; the road-trip label's box is inside its row's box.

### CK-95 — League list: never a left–right scrollbar
**In short:** The league's game list always fits the width of its panel; only up and down scroll.
**Batch:** P
From the owner, 2026-12-16 ("no left right handle here, shit has to fit side to side").
- At the owner's window (full-size, 1920 wide, with the map beside the list) and down to 1366 wide, every row fits its panel with no horizontal scrollbar. Fit it by tightening gaps and the empty stretch at the row's start first; if that is not enough, the least needed thing goes into the hover (first the conference rank "11th W", then the stretch pill's ordinal "· 3rd"). Text size stays.
- Rows stay one line (CK-49).
**Tests:** e2e at 1920 and 1366 wide, on a 13-game night with B2B and stretch chips on both sides: the list's scrollWidth equals its clientWidth.

### CK-96 — Team list: the date box stops chasing the scroll
**In short:** In a team's List the date box shows the month you are looking at ("‹ December 2026 ›") and no longer flips day by day while you scroll.
**Batch:** P
From the owner, 2026-12-16 ("the date picker changing as i scroll on the list is kinda weird").
- In the Team list the date control shows a month, not a day. It changes only when the top row moves into another month. ‹ › jump to the first game of the previous / next month; the calendar button picks a day and the list scrolls to it and outlines that row for a moment. "Today" scrolls to the next game, as now.
- The League list keeps its day control as it is.
**Tests:** e2e: scroll within December → the box still reads December 2026; scroll into January → January 2027; › jumps to February's first game; picking a day scrolls to its row.

### CK-97 — Past seasons' brackets: the trophy in the middle
**In short:** A past season's playoff bracket shows the trophy with the champion in its middle, like this season's bracket and the Cup's.
**Batch:** Q
From the owner, 2026-12-16.
- In Standings → a past season, the bracket's centre (the NBA Finals box) gets the same static trophy block as the current bracket and the Cup bracket (CK-50: no animation), with the champion's logo and name under it. The Finals series box stays.
**Tests:** e2e: 2025-26 shows the trophy block with NYK; every past season with a bracket has it.

### CK-98 — Past seasons' brackets: the Finals MVP
**In short:** Under the trophy of a past season's bracket: "Finals MVP: <player>".
**Batch:** Q
From the owner, 2026-12-16.
- A small static file of Finals MVPs for every season the Standings history covers (the award starts with the 1969 Finals; earlier seasons show nothing). Take the names from the NBA's own awards list and check them against Basketball-Reference; write the source and the date in the file. Never fill a season from memory: a season you cannot confirm stays empty and is named in the report.
- Shown under the champion in the trophy block (CK-97) and as a column in the "Champions and conference winners" table.
**Tests:** unit: every season from 1968-69 to the last finished one has a name or is listed as unconfirmed; e2e: a past bracket shows "Finals MVP".

### CK-99 — Standings simulator: move teams or play the games yourself
**In short:** While the season is on, "If the season ended today" gets a Simulate mode: drag teams up and down the table, or click winners of the games left, and the bracket follows.
**Batch:** R
From the owner, 2026-12-16 ("a simulator mode … change the standings myself by dragging teams or simulating games"). Builds on CK-45 (the clickable bracket) and CK-46 (saved scenarios). Table and bracket stay on screen together (owner's rule from the football simulator, 2026-11-05).
- A "Simulate" switch on the page, only while the regular season is not over. Off: the page is as today.
- Way 1, drag: in Simulate, a team row in West or East can be dragged to another place in its own conference. The table shows the new order, the play-in and first-round boxes refill from it, and a "Your order" mark shows on the table. Records are not changed by a drag.
- Way 2, play the games: a panel lists the games left, day by day from the next one, 7 days at a time with ‹ ›. Click a team to make it the winner (click again to clear). Records, GB and the order recompute at once with the site's normal tie-break rules, and the bracket follows. A quick-fill menu: "Rest of season: better record wins" and "Clear my picks". Filled games are marked as picks, never mistaken for results.
- A drag after picks keeps the picked records and only overrides the order; "Reset" clears both. Saving and loading use the scenario bar (CK-46) and keep order and picks.
- Nothing here is a forecast: no percentages, no ratings.
**Tests:** unit: picks change records and order with tie-breaks; quick-fill; a drag overrides the order only. e2e: drag the 7th seed to 5th → first-round boxes change; pick a winner → W-L changes; save, reload, load → same; Simulate off → today's page.

### CK-100 — "Spots": who is tired, rested or on a long trip tonight
**In short:** A new page next to the Slate lists every team playing that night with its rest, back-to-back night, busy stretch, road trip and miles, and counts the unusual ones at the top.
**Batch:** S
From the owner, 2026-12-16 ("a place where i get to see teams with abnormal rest and teams on the second leg of a b2b or teams on a long road trip").
- Slate section, second row: "Slate | Spots". Spots uses the Slate's day and its ‹ › / calendar / Today.
- Top line, chips with counts, each a filter (click again to clear): "2nd night of a B2B (4)" · "3+ days rest (2)" · "Rest edge 2+ days (1)" · "4th game or later of a road trip (1)" · "6in9 or 7in11 (2)" · "1,000+ miles since last game (1)". A chip with 0 is greyed.
- Under it one table, one row per team playing, the two teams of a game on neighbouring rows with a thin separator per game: time · team (logo, code, record, streak) · opponent with @ / vs · days of rest · B2B (night, HH/HA/AH/AA) · stretch (3in4 · 3rd…) · run ("Road trip 3/5", "Homestand 2/4") · miles since last game and time-zone change · rest edge against the opponent ("+2 days", green for the more rested side). Unusual values use the site's existing colours (B2B yellow, stretch purple, rest teal). Sort by tip-off time; a click on a column header sorts by it.
- No single "difficulty" number and no score (owner, 2026-11-21: shallow stats are worse than none).
- Clicks follow the site's rule: team → its calendar, the row's time → the game's page, chips have their usual pop-ups.
- A "Next 7 days" switch shows the same chips' teams day by day, as a short list per day ("Thu 17: SAS 2nd night at TOR · …"), to plan ahead.
- All from data the site already has (rest, fatigue, runs, travel); no new request.
**Tests:** unit: the six counts on a fixture night; rest edge. e2e: 2026-12-16 lists 26 teams; the "2nd night of a B2B" chip keeps CLE and SAS (DAL and IND are on their 1st night); a team click opens its calendar; no horizontal scrollbar at 1920 and 1366.

### CK-101 — Slate page: use the empty space at the right
**In short:** The empty band at the right of the Slate's three columns gets something useful instead of nothing.
**Batch:** S
From the owner, 2026-12-16 ("the dead space at the right side of the slate is kinda ugly … gimme some options"). The cards keep their size (owner, 2026-11-21) and the grid stays at the left (owner dislikes centred layouts, 2026-10-30). The space under the games fills when notes are shown; nothing is planned for it.
Blocked: waits for calendarkit CK-100. What goes in the space at the right of the Slate: A) tonight's Spots, short version (the chips with counts and the teams under each; needs CK-100), B) the map of the night's games (arenas lit, B2B travel drawn), C) both, Spots on top and the map under it, or D) leave it empty?
**Tests:** e2e at 1920 wide: the panel fills the band, the cards' size and position match the reference; at widths where the band is under 300 px the panel is not shown.

### CK-102 — Travel map: easier to read
**In short:** The game map fills its frame with the trip, says "both teams already in Boston" in one line, shows time zones and city names, and can show kilometres.
**Batch:** T
From the owner, 2026-12-16 ("could these maps be improved somehow in ur professional opinion"); Claude's list, from the WAS @ BOS screenshot.
1. Frame: the map zooms and centres on the places of this game's legs (both teams, last and next game) with a margin, so they use most of the frame. Today a short trip sits in a corner with half the map empty.
2. No trip, one line: when a team did not travel, the map shows one label at the arena, "WAS and BOS already here since Mon 14/12" (or one team), instead of a "stayed · 0 mi" line per team and leg. The table under the map keeps its rows.
3. Orientation for someone who does not know US geography: the other NBA cities as faint dots with their team code, and the four time zones as very light bands with "PT · MT · CT · ET" along the top. Both sit behind the legs and never in a copied image's way (the map is not copied).
4. Distances: Options gets "Distances: miles / km", miles by default, remembered; it changes the map, its table and every "miles since last game" on the site (zoomed cells, Spots).
5. The mileage label on a leg never covers a city label; it moves along the line when it would.
**Tests:** unit: the frame of a short and of a coast-to-coast leg; km conversion; the merged "already here" label. e2e: WAS @ BOS 2026-12-16 shows one "already here" label and "394 mi" (634 km after the switch); time-zone labels present.

### CK-103 — Share: one button for a link or a picture of exactly what is on screen
**In short:** A Share button on every page gives a link that opens the same view for anyone, or the view as a picture, in one click.
**Batch:** U
From the owner, 2026-12-16 ("the share button on calendarkit is gonna be very important … it has to be very smooth and convenient, we really gotta get this right"). Meant for the public site as much as the owner's. The page address already carries the open view, and "Copy as image" exists; this puts both behind one obvious button.
Blocked: is this first version right, yes or what changes? —
1. Header: the Copy icon becomes a "Share" button with a label. One click opens a small menu: "Copy link", "Copy picture", "Save picture". On a phone a fourth line, "Share…", opens the phone's own share sheet with the picture and the link. After a click the line turns into "Copied ✓" for two seconds; no pop-up to dismiss.
2. The link opens exactly the view: section, team, day or month, List / Calendar and span, zoomed days, the Cup page, the Standings season, the two-schedules pair, Spots and its filter. Nothing personal is ever in it (no notes, no marks, no bets, no scenario). A link to a day far in the past or future opens that day, not today.
3. One game: every game card and row gets the same menu from its ↗ spot ("Copy link to this game's night", "Copy picture of this game").
4. A selection (the box dragged over games) keeps "Copy picture" and gains "Copy link": the link opens the same view with those games outlined.
5. Pictures made by Share carry a thin strip at the bottom with the site's name and address, so a picture posted somewhere leads back. Off on the owner's own site by default (his pictures go on the whiteboard), on for the public site.
**Tests:** e2e: Copy link on six different views → opening the copied address in a fresh browser shows the same view; the link has no note text; Copy picture puts an image on the clipboard; the strip is on / off per the setting; the menu works with the keyboard.

### CK-104 — Busy-stretch pop-up: mark the national TV games
**In short:** In the pop-up of a 3in4 / 4in6 / 6in9 / 7in11 stretch or a road trip, the games on US national TV are marked.
**Batch:** V
From the owner, 2026-12-16 ("highlight the tv games somehow gimme some options, i think just for the us"). US national TV only, the same games that get the TV badge elsewhere (it marks how big the game is; the schedule data lists TV by US broadcaster, not by where the viewer is).
Blocked: how should a national TV game's square look: A) a small green "TV" tag in the square's corner (Claude's pick: same green as the TV badge, and it cannot be confused with the green / red of wins and losses), B) the broadcaster's short name under the opponent ("NBC", "ESPN", "Prime"), or C) a green line under the square?
**Tests:** e2e: a stretch with a national TV game shows the mark on that square only; with "Hide scores" on, the mark still shows.
