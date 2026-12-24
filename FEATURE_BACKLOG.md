# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

The public review (owner with Claude chat, 2026-12-20, five chats, every tab looked at on the live site v1.170.0, the owner's screen about 1900 x 870). Its working file `PUBLIC_REVIEW.md` is gone: everything decided in it is in the items below, in `GO_PUBLIC.md` and in `IDEAS.md`. Mocks were shown to the owner in chat and are not in the repo: where a spec says "from a mock", the words in the spec are what was agreed, and the builder shows the owner the result. Words in quotes are the owner's.

Build order (owner's yes, 2026-12-20): Batch A, the fixes; Batches B to E, Hoops Calendar v1 (the "prevention" steps of `GO_PUBLIC.md`); Batches F to Q, looks and features tab by tab; Batches R to T, the Cup's looks, last because the Cup is over and its tab "will barely be used at all" until the next one.

Two sites: "private" is CalendarKit at gauntlet-home.vercel.app/calendar, "public" is Hoops Calendar. `**Sites:** both` on a looks item means the change is drawn on both; until CK-120 ships there is only the private site and the item is simply built there. The gauntlet's Slate widget keeps today's look unless an item says otherwise (`e2e/slate-same.spec.ts` stays on the widget).

Rules that hold in every item below: a game is written "away @ home", never "A vs B" (CK-135), and where only the opponent is written on one team's row a home game is "vs NOP" and an away game "@ NYK" (CK-179, owner 2026-12-24); dates read "Sun, Dec 20" (CK-137); no "(+1)" (CK-136). An item built before those three still follows them in what it draws new.

Hoops Calendar v1 (owner, 2026-12-20: "lets build the public version of calendarkit following all the prevention steps on backlogkit it wont be public right away obviously but like a need a v1 for the public version"). CK-120 to CK-125, CK-130 and CK-131 are the "prevention" steps of `GO_PUBLIC.md` as the review changed them, nothing else: the public site's extra features (phone version, favourites, hide scores, settings, shortcuts, touch, time zones) are NOT in v1 and stay steps there. Nothing in these items changes what the owner sees at gauntlet-home.vercel.app/calendar, except the PRIVATE mark of CK-120. v1 keeps today's data (the daily NBA schedule copy): the BALLDONTLIE decision stays the owner's, open in `GO_PUBLIC.md`, and must be made before the address is shown to anyone. Owner's rule for anything not listed (2026-12-20): "if something gets me in trouble just leave it out of the public version".

Every page: the top bar.

Rules for the whole site.

Slate tab.

Schedule tab: All teams, List.

Faster full check (owner, 2026-12-23: "why do ganutlet and calendarkit batches take so much longer to build than other batches", then "ok" to the fixes). Read in the runner's status history: calendarkit 98 min a built batch and 65 min an item; bettracker 34 and 15, footykit 14 and 14. Build these two before the looks batches below: every later batch gets shorter.

Schedule tab: All teams, Calendar.

Standings tab.

### CK-156 — Standings: the "Games" set with last 5 and next 3 squares
**In short:** Standings opens on a new first column set, "Games", where each team's row ends in small squares for its last five and next three games.
**Batch:** Q
**Sites:** both
Owner: "i want the standings to have the footykit design of past games and future games"; then "every tab stays just add the new one and make that one the one that shows up first when that tab opens". Footykit's league table (`LeagueTablePage.tsx`, `Square`) is the model. Mock A of two.
- A new column set, first in the row of buttons and the one Standings opens on: "Games" (owner's pick of four names). Its columns: W, L, Pct, GB, L10, Strk, Diff, then "Last 5 · next 3". It is Main less Conf / Home / Road, plus the squares. Main stays as it is today with its ten columns; every other set stays.
- Each game a small square: the opponent's tricode over the score for a played game (green won, red lost) or over the date for a game to come (grey); a gap between the 5 and the 3. A home game is "vs DEN", an away game "@ DEN" (CK-179; changed 2026-12-24, was the opponent alone).
- The fit at 1900 wide was estimated, not measured: confirm both conferences' tables fit side by side at the owner's size and say so in the report.
- Clicks (owner's three picks): one click on a square opens the schedule of the team whose row it is ("DEN 118-109" in the Spurs' row opens the Spurs' schedule), not the two-schedules page; a double click opens the game page: hoopsjunkie on the private site, the Google search on the public one (CK-122).
- Hover, two lines (owner: yes): a played game "Sat, Dec 19 · SAS 118, DEN 109 · home"; a game to come "Tue, Dec 22, 21:00 · SAS @ DEN"; then "Click: Spurs' schedule · double click: game page".
- The key under the tables gets one entry for the squares (green won, red lost, grey to come).
- Tests: e2e: Standings opens on Games; a row has 5 + 3 squares with the right opponents; a click opens the row team's schedule; the hover has both lines.

### CK-157 — Standings: packed columns, readable key, first click back
**In short:** Standings' short column sets sit close to the team's name, the key under the tables is readable, and the back arrow's first click really goes back a day.
**Batch:** Q
**Sites:** both
- Packed columns (owner: "whatever u think is best man"): the sets with few columns (Ratings 4, Form & scoring 6, Schedule & B2B 7) are stretched over the same width as Main's 10 today. Every set's columns sit close together after the team at their natural width; the right part of a short set's table stays empty. Ratings is NOT merged into Form & scoring: "every tab stays".
- Playoff race, "Next 3": the chips say "vs NOP" and "@ BKN" today and stay so (owner, 2026-12-24: the "vs" was only meant to go where two teams are written, CK-179; this line asked for the opposite until that day).
- The key under the tables is one long line of very small text: the table's text size, two short lines (lines and marks; notes).
- The day arrows, seen live on a Sunday before any game: the page opens on "Standings · Through Sat, Dec 19 · 414 games"; one click on ◀ gives "Standings on Dec 19 · Through Sat, Dec 19", the same table, so Dec 18 takes two clicks. When today has no finished game, the first click back goes to the day before the last day shown. Owner: "ur proposal is fine".
- Nothing else changes: the Main tables, "If the season ended today" and "Playoff race" looked right at 1900 wide.
- Tests: e2e: a short set's last column is close to the team; on a day with no finished game one click back shows the day before the last day shown.

### CK-158 — Standings: one Season menu instead of 26 chips
**In short:** The row of 26 season chips in Standings becomes one "Season: 2026-27 ▾" menu.
**Batch:** Q
**Sites:** private only
Private only: past seasons are out of the public build (CK-121). From a mock of two; owner: "proposed one is better" (not recent seasons as chips plus "More ▾").
- Today the chips stop at 2011-12 on the tables page because the column-set switch takes the right end, and run off the right edge on "If the season ended today" and "Playoff race" with nothing saying there is more.
- Tests: e2e: the menu lists every season and picking one opens it.

The Cup's looks: last, because the Cup is over until next season.

### CK-159 — Cup: one title style, and a tidy Bracket
**In short:** Every Cup sub-tab gets the same plain "NBA Cup · …" title, and on the Bracket the cards start right under their round headings with each prize line under its own round.
**Batch:** R
**Sites:** both
Owner: "yes to all 5", no mock shown: show him the result.
- Titles: today "NBA Cup · Group play" (plain), "NBA CUP KNOCKOUT BRACKET" (big, yellow, capitals), "NBA Cup history", a "SIMULATION" badge, and no title on Schedule. Every sub-tab gets the plain "NBA Cup · …" title that Groups has, Schedule included.
- Bracket: today the cards float in the middle of a tall box (an empty band of about a quarter of the screen between the round headings and the first cards), the prize lines ("QF loss $60,499 / player") are stranded at the very bottom, the "West · Semifinal" headings are far above their cards. The cards start right under the round headings; each prize line sits under its own round's cards.
- The losing team's row is dimmed until it is hard to read ("DAL 122", "MEM 91"): dim it less.
- Tests: e2e: each sub-tab's title starts with "NBA Cup ·"; a prize line is inside its round's column.

### CK-160 — Cup Schedule, By group and By date: same score side, Final on screen
**In short:** In the Cup's schedule the score sits on the same side of the teams in both views and close to them, the Final fits on screen, and the key explains the "H" badge and the bold team.
**Batch:** R
**Sites:** both
Owner: "yes to all 5", no mock shown: show him the result.
- The score is left of the teams in By date and right of them in By group: one side in both, the builder's to propose, close to the matchup (By group has a void between each matchup and its score today).
- By date: the Final stays on screen without scrolling at the owner's size (today the columns have uneven heights and the page scrolls for one row); the group tag and "↗" close to the matchup.
- By group: the key explains the blue "H" badge and the bold team. The knockout column's empty space (three small boxes) was not given a fix.
- The date strip on top of By date repeats the box headings: noted, no fix decided.
- Tests: e2e: the score is on the same side in both views; the key has the "H" entry.

### CK-161 — Cup Schedule, one team: the team list's row, at the left
**In short:** A team's Cup games use the same compact row as its regular list, in a list at the left of the page.
**Batch:** S
**Sites:** both
Today: the three-island row in a narrow centred column with most of the page empty. From a mock of two, owner: the list alone at the left; the side panel (group table and knockout path) is an idea (`IDEAS.md` I-22).
- The row of CK-148, with "away @ home", the "Sun, Dec 20" date format and the star explained in the Key (CK-132).
- Tests: e2e: a Cup team row has the rail and the matchup as "away @ home".

### CK-162 — Cup Groups: bigger names, smaller box, a key line
**In short:** On the Cup's Groups page the opponent names in the game squares are readable, the "Who advances" box is as tall as its text, and one line explains the star and "WC".
**Batch:** S
**Sites:** both
The strongest screen of the tab; nothing to rebuild. Owner: all three. Not reopened live when decided.
- The opponent names in the game squares at the table's text size.
- The "Who advances" box as tall as its text (half empty today).
- One line under the groups explaining the star and "WC": take the meaning from the code (the star is on the first of each group).
- Tests: e2e: the key line is on the page.

### CK-163 — Cup History: the Summary as cards
**In short:** Cup › History's summary becomes one card per Cup on top and the West and East tables side by side with a chip per year.
**Batch:** T
**Sites:** private only
Private only: Cup History is out of the public build (CK-121). Today: two plain tables in very small text stretched over the full width with wide voids, the lower 60% of the page empty. Owner on two mocks: "both are way better than the current version", no preference; Claude chat picked A.
- One card per Cup on top (champion, the Final; a click opens that year), then West and East side by side with a chip per year (W, F, SF, QF), bigger text, left-aligned.
- Tests: e2e: one card per past Cup; a click on a card opens that year.

### CK-164 — Cup History: the full-page bracket takes this season's design
**In short:** A past Cup's full-page bracket looks like this season's Bracket.
**Batch:** T
**Sites:** private only
Private only: Cup History is out of the public build (CK-121). Two designs exist for the same thing: this season's Bracket (team-colour glossy rows, group and record line) and History's (flat cards, the winner outlined in yellow, record, rest days and miles per team). Owner: "i like this seasons but the smaller ones have to fit a limited space so different shapes kinda make sense".
- History's full-page bracket takes this season's design (with CK-159's fixes). What History's cards show that this season's do not (rest days and miles per team) is kept.
- The small brackets (the Simulator's, the "Knockout rounds" strip on a year's Groups page) keep a compact shape of their own.
- Tests: e2e: a past Cup's bracket uses the same card component as this season's.

A new batch from the owner (2026-12-22, Claude chat), after the public review's batches.

### CK-165 — A game's menu: Hoop Rotations, StatsHub, NBA.com
**In short:** The little menu on a Slate game drops its four links and gets three links to that very game: Hoop Rotations, StatsHub and NBA.com.
**Batch:** U
**Sites:** private only
Owner, 2026-12-22, about the pop-up of `src/slate/gameLinks.tsx` ("Player props", the two teams' injuries, "Official NBA injury report"): "scrap all these items here lets put new ones: hoop rotations link to that game, statshub link to that game (dont know if its possible), nba.com link to that game".
- Out: all four links of `gameLinks()`. The cold line and the public site's Share lines stay as they are.
- In, in this order:
  - "Hoop Rotations ↗": that game's page (rotationkit: `/?game=<gameId>`; its address is in `src/private/rotationkit.ts`). A game that has not tipped off has no rotations: use the rule the card's existing "Rotations" action uses for when to offer it.
  - "StatsHub ↗": that game's page on StatsHub. NOT checked by Claude chat: which site the owner means exactly and whether a game's address can be built from what the schedule gives. Check first. If it cannot be built, leave this link out, build the other two, and say so in the report (never a link to a general page pretending to be the game).
  - "NBA.com ↗": that game's page on NBA.com, built the way the season-series pop-up builds it for past seasons (CK-70).
- The button's hover text and aria-label ("Player props · injuries") follow the new list.
- The gauntlet's Slate widget shows the same menu: gauntlet GT-103 takes this build.
- Tests: unit: `gameLinks` gives the three labels in order with the game's id in each address; a game not yet started has no Hoop Rotations link; the public build still shows only the Share lines.

### CK-166 — Team calendar: a click on the day's number opens the whole league's list for that day
**In short:** In a team's calendar, clicking the day number of a cell (the "23") opens All teams › List on that day.
**Batch:** U
**Sites:** both
Owner, 2026-12-22: "if i click the day of the cell in this case the 23 i would be directed to that days list mode for the full league".
- The day number in every cell of a team's Month, 1 week, 2 weeks and stretch views is a link: All teams, List, that date. Rest days too.
- Only the number is the link: the rest of the cell keeps its clicks (teams, score, "↗", the run tag). Hover: underline and "All games on Wed, Dec 23".
- Back (the ← arrow) returns to the team's calendar where it was.
- Tests: e2e: on a team's month, click "23": the page is All teams › List on Dec 23; ← returns to the team's month.

### CK-167 — Right-click works everywhere
**In short:** A right-click on anything on the site (a game, a team, a day, a note, the page) opens that thing's own short menu.
**Batch:** V
**Sites:** private only
Owner, 2026-12-22: "right click has to work everywhere on calendarkit lets make a list on what should be in it". The list below is Claude chat's proposal; owner, 2026-12-22: "ok to ur suggestions". Today the site has no right-click of its own (the browser's menu opens).
- One menu piece for the whole site; it opens at the pointer, closes on a click away, Escape, a scroll or a page change; never two at once. Shift + right-click gives the browser's own menu.
- A game (Slate card, list row, calendar cell, standings or Cup square): Open in Hoops Junkie · Hoop Rotations · NBA.com (CK-165's links) · Both teams' schedules (the two-schedules page) · Copy as image · Copy the game as text · Watch marks (eyes: live / later / seen, stay away) · Add or edit the note.
- A team (name, logo, tricode, a standings row): Open its Calendar · Open its List · Standings on this team · Open in a new tab.
- A day (day number, a date in a list, a holiday label): All games that day (List) · Slate of that day · Copy the day as image.
- A run tag (Homestand / Road trip): Open the run as a stretch (CK-152) · Show it on the map.
- A note: Edit · Copy text · Delete.
- Empty page: Back · Forward · Today · Copy this view as image.
- An entry only shows where it does something (no Hoop Rotations before tip-off; private-only entries never on the public site).
- Tests: e2e per kind of thing: the menu opens at the pointer with its entries, each entry does what a left-click path already does, the browser's menu does not open; closes on click away, Escape, scroll and page change.

### CK-168 — A road trip's pop-up shows its route on a small map
**In short:** The pop-up of a Road trip tag gets a small map with the trip drawn on it and the miles of each leg.
**Batch:** W
**Sites:** private only
From I-25. Owner, 2026-12-22: "i think showing the map with the roadtrip somewhere makes sense i just dont know how or where gimme some suggestions"; to chat's pick (a small map inside the run pop-up, on top of the stretch route CK-151 and CK-152 already plan): "ok".
- The pop-up of a run tag ("Road trip · game 1 of 3 · Wed, Dec 23 – Sun, Dec 27 · Orlando → Atlanta → Miami", `src/data/runs.ts`, `RunLabel`) gets a small map beside or under its cells: the cities of the trip as dots with their tricodes, the legs as lines in order from the city the team leaves, the miles on each leg (or km, by the site's distance switch), the game the pop-up was opened from marked.
- Reuse the site's map drawing and its distances; nothing new is fetched. The pop-up must open as fast as today.
- A Homestand's pop-up gets no map (nothing travels).
- The pop-up never leaves the screen: near an edge it flips, as today.
- Tests: e2e: hover a Road trip tag: the pop-up holds a map with one dot per city of the trip and one line per leg, each with a distance; a Homestand's pop-up has no map.

### CK-169 — Public site: calendar cells with the two teams stacked, the "@" in its own column
**In short:** On Hoops Calendar a game cell shows the away team on one line and the home team under it, with the "@" alone in a first column so the two logos and names line up.
**Batch:** X
**Sites:** public only
From I-26. Owner, 2026-12-22, after a sketch in chat at the cell's real width: "ok lets build it on the public version but like names have to be aligned so the @ is placed like alone in a column", with a picture of the sketch where "UTA" (no "@") started left of "NYK" (after "@").
- A team's calendar cell (Month, and the week and stretch cells that use the same card), public build only; the private site keeps today's cell. Three lines instead of four:
  - line 1: time (or "Final"), then the chips that sit there today (season series, OT, TV);
  - line 2: away team: empty "@" slot · logo · tricode · score (once played) · its streak and chips;
  - line 3: home team: "@" · logo · tricode · score · its streak and chips.
- Columns, the same on both lines: the "@" slot has one fixed width (empty on the away line), so the two logos sit under each other, the two tricodes start at the same place, and the two scores are right-aligned in one column. Chips start after the score column, at the same place on both lines.
- The open team's tricode keeps its underline (CK-81). A neutral-court game has "N" in the slot (CK-69). The two separate logo lines of today's cell go away: their streak and chips are now on the team's own line.
- The text size of the names does not shrink. Measured in the sketch: a played game's line with a streak and two long chips ("L4 · 2/2 · AA · 3in4 · 3rd") is wider than a 262px cell. Chat's rule, NOT confirmed by the owner: chips that do not fit are left out of the line, last one first, and a small "+1" at the line's end shows them on hover; nothing wraps to a fourth line and nothing is cut by the cell's edge. Show the owner the fullest cell of the season in the report.
- Tests: e2e (public): in a game cell the two logos share a left edge, the two tricodes share a left edge, the "@" is left of the home logo and nothing is at that place on the away line; no cell has more than three lines; no chip crosses the cell's edge on the month with the season's fullest cell; the private build's cell is unchanged.

### CK-170 — Hover a team's name: its seven games around this one
**In short:** Hovering a team's name on a game shows a strip of that team's seven games, this game in the middle.
**Batch:** Y
**Why (owner, 2026-12-22, on the gauntlet's game bar):** "hovering over something here should get me the schedule of the team in like a week setting of today being the middle game im not sure which thing should have that power of it deserves a new thing for that what u think". Claude chat's answer, which he said "ok" to: no new widget, the team's name gets it.
**What:**
- On the Slate's cards (here and, through the package, on the whiteboard and the game bar): hovering a team's name or logo opens a pop-up with seven games of that team in one row: the three before this game, this game in the middle with a frame, the three after. At the start or end of the season, fewer.
- Each game: date, "vs" or "@" and the opponent's logo and tricode, the score with W or L in the usual colours for a played game or the start time for a coming one, and the team's fatigue chips for that game (B2B, 3in4 and so on, as on the cards). Rest days between games show as the thin gaps the streak pop-up uses.
- A click on a game in the strip opens what a game's click opens everywhere else. The click on the name itself still opens the team's calendar. If the name already has a pop-up, the strip is that pop-up's first line.
- No new download: it reads the schedule the page already has.
**Tests:** unit: the seven games for a mid-season game, for game 2 of the season and for the last game. e2e: hover the name on a Slate card, seven games, the middle one framed; the pop-up stays inside the window.
**Estimate:** build ~30–45 min · suite ~5 min

### CK-171 — Team list: every "Rest" line looks the same
**In short:** All rest lines in a team's list have one look, inside a road trip or a homestand too.
**Batch:** Y
**Why (owner, 2026-12-22, on the Clippers' list around the 6-game road trip):** "every rest line should look the same".
**What:** In One team · List, a "Rest" line inside a road trip or homestand has a tinted band that the others do not. Every rest line gets the plain look (same background, height and text). The trip or homestand is told only by the line at the left edge and the "Road trip · 3/6" tag on the game rows.
**Tests:** e2e: a rest line inside a road trip and one outside have the same background colour and height; the left line still runs through the trip.
**Estimate:** build ~10–15 min · suite ~5 min

### CK-172 — Game map: the travel said in one plain line per team
**In short:** Above the map's small print, one sentence per team answers "how far do they travel around this game", with a rough flight time.
**Batch:** Z
**Sites:** both
**Why (owner, 2026-12-23, on DET @ OKC with DET playing in Atlanta the next night):** "the thing im trying to figure out with this map is like will the pistons have to travel a lot between games on this back to back ... i would assume that its a lot of travel and im kinda confused reading this map".
**What:**
- First thing under the map, one line per team, the team's colour only on its tag: "DET · came 1,493 mi from Boston (2 days ago) · after the game flies 755 mi to Atlanta, about 2 h, plays there tomorrow 21:00 (B2B), clock +1 h". A team staying put: "OKC · already here: at home since Dec 14". The detailed lines stay under it.
- The flight time is a rough figure from the straight-line miles (say so once in the key: "flight times are estimates"); under 150 miles say "short trip" and give no flight time.
- A word for the size, so no US geography is needed: under 500 mi "short", 500–1,200 "medium", over 1,200 "long", over 2,000 "coast to coast".
- When two legs run over the same stretch (here DET's next game and OKC's last game are both Atlanta, drawn as two lines with two "755 mi" labels on top of each other): one line in both colours side by side, one label per team placed apart.
- CK-147 already moves labels off the lines and calms the text under the map: build on it, do not redo it.
**Tests:** unit: the sentence for a back-to-back with travel, for a team at home, for a short trip; the size word at each limit; two legs between the same two cities give labels that do not overlap. e2e: the DET @ OKC game of Dec 22 shows both sentences.
**Estimate:** build ~40–50 min · suite ~5 min

### CK-173 — Team list: a month break that cannot be read as a day off
**In short:** The month's name between two months is a thin label, not a full row, so two games on back-to-back days still look back to back.
**Batch:** Z
**Sites:** both
**Why (owner, 2026-12-23, on "JANUARY 2027" sitting between Thu, Dec 31 "Rest" and the Jan 1 game):** "i think the month breaks here have to be different im gonna mistake b2bs with rest days at first glance".
**What:** In One team · List the month break stops being a row of a day's height. It becomes a thin line across the list with the month's name small at the far right (or a narrow tab on the left rail), with no height of its own beyond a few pixels, so the day rows on both sides touch like any two days. It must not look like a "Rest" line (CK-171) in colour, height or wording. When the last day of a month and the first of the next are both game days, the B2B chip is still on the second one as today. Built after CK-148 and CK-171 if they are still waiting: same rows.
**Tests:** e2e: the break's height is under a third of a day row's; Dec 31 and Jan 1 rows are closer than a row's height apart; a B2B across the month end keeps its chip.
**Estimate:** build ~15 min · suite ~5 min

### CK-176 — Games not played yet: the two teams sit right beside the "@"
**In short:** In a list of one team's games, a game with no score has no empty gap between the team names and the "@".
**Batch:** AA
**Sites:** both
**Why (owner, 2026-12-24, on a team's list where played games read "DAL 124 @ 118 BKN" and the next ones "SAS        @        BKN"):** "the team abbreaviations should be closer to the scores or the @ when theres no games there shouldnt be dead space between them here it looks ugly". Same rule he gave on 2026-10-30 for days with no score.
**Read in the code (Claude chat):** `TeamListView.tsx` keeps the score slots on every row as soon as one shown row has a score ("every row keeps the score slots"), which is what leaves the gap. The team's week pop-up (CK-170) and any other list built on the same row follow.
**What:** A row with no score closes up: abbreviation, "@", abbreviation with the normal small space, centred on the same "@" column as the played rows, so the "@" still lines up down the list. Logos and rest chips move in with their team. Played rows do not change. Known cost, accepted by the ask: the abbreviations of played and unplayed rows no longer start at the same x.
**Tests:** e2e on a saved schedule with played and unplayed rows: on an unplayed row the gap between an abbreviation and the "@" is the same as between a score and the "@" on a played row; every "@" has the same x.
**Estimate:** build ~20 min · suite ~5 min

### CK-177 — Today's Slate: a link to NBA Nightly
**In short:** On today's Slate a small "NBA Nightly" link opens that site, which he uses to follow the night's games.
**Batch:** AA
**Sites:** private only
**Why (owner, 2026-12-24):** "nba nightly is more for rounds so probably goes well with slates and bettracker when it shows the todays games". The site: https://nba-nightly.vercel.app/.
**Read (Claude chat, 2026-12-24):** every link seen on that site opens its front page ("Tonight") with a view switch; no address for another day or for one game was seen, so it cannot go in a game's menu (CK-165) and cannot follow the Slate's date.
**What:** In the Slate's header, beside the date, only when the Slate shows today's NBA day: a link "NBA Nightly ↗" (new tab). Other days show nothing. Private code (`src/private/`, through the gate), and the address goes on `scripts/public-blocklist.ts`. It is not in the copied image. The gauntlet's Slate widget keeps today's look (no link there) unless the owner asks.
**Tests:** e2e: today's Slate has the link with that address; another day has none; the public build has neither the link nor the address (the scan).
**Estimate:** build ~15 min · suite ~5 min

The "vs" rule, corrected (owner, 2026-12-24): "when i said cut the vs i meant on the teams individual schedule for the system cause it was displaying team a vs team b and i always want those to be displayed as team @ team but on these cases of the screenshot i want the vs". So: two teams named is "away @ home", never "A vs B" (CK-135 stays). Where only the opponent is written on one team's row, square or chip, a home game is "vs NOP" and an away game "@ NYK" (CK-179).

### CK-178 — Hovering a B2B mark: day squares, not sentences
**In short:** The pop-up on a B2B mark draws the games as day squares, like the 3-in-4 one, so the previous and next game are seen, not read.
**Batch:** AB
**Sites:** both
**Why (owner, 2026-12-24, on the pop-up "WAS — 1/2 · HA (1st night of a back-to-back) · Dec 26 POR @ WAS (home) → Dec 27 WAS @ CLE (away) · Travels Washington → Cleveland · 3 days off, last played Wed, Dec 23, CLE @ WAS · Record going in: 11-20"):** "hovering b2b labels should always give me pop ups with game squares i dont wanna have to read the next or previous matchup on these cases".
**Read in the code (Claude chat):** the pop-up's lines are built in `src/data/fatigue.ts` (`tip`): for a back-to-back, a sentence with the two games; for a break, `restLines` ("3 days off, last played …"). `src/slate/tooltip.tsx` already draws one square per day for a 3-in-4 and for a road trip or homestand (`mergedDays`, `runTipDays`). A back-to-back and a break get words only.
**What:**
1. A pop-up that names another game of the team draws a row of day squares instead of the sentence: from the game before tonight's to the game after it when the pop-up speaks of them (the other night of the back-to-back, the "last played" game, the "plays again" game), every day between as its own square, a day off an empty square. So "3 days off" is three empty squares, not a number to read.
2. A square is what the 3-in-4 squares are: the opponent with "vs" or "@" (CK-179) over the day ("Dec 26"), tonight's outlined, a played game with its score in the win or loss colour. The two nights of the back-to-back carry the app's B2B yellow.
3. A back-to-back inside a 3-in-4 or a run: ONE row over all the days, never two rows of the same days.
4. What stays in words: the first line ("WAS — 1/2 · HA (1st night of a back-to-back)"), "Travels Washington → Cleveland", and the record. The sentences with dates and matchups go.
5. Never more than nine squares: a longer gap shows the nearest days and "… 6 days off" in the middle.
6. Everywhere the mark is hovered: Slate cards, the lists, calendar cells, the Grid, the two-schedules page, and the opponent's mark. The pop-up is the Slate kit's, so the whiteboard gets it when the gauntlet takes the new kit; the cards themselves do not change (`e2e/slate-same.spec.ts` stays green).
**Tests:** unit: the squares for a B2B first night after three days off (Dec 23 game, 24 and 25 empty, 26 and 27 the pair); a B2B inside a 3-in-4 gives one row; a 12-day gap is cut to nine. e2e: hover a B2B mark on the Slate and on the Grid: the squares show, the "Dec 26 POR @ WAS (home) →" sentence does not.
**Estimate:** build ~45 min · suite ~5 min

### CK-179 — "vs" is back where only the opponent is written
**In short:** On one team's row, square or chip a home game reads "vs NOP" again and an away game "@ NYK"; "A @ B" stays wherever both teams are written.
**Batch:** AB
**Sites:** both
**Why (owner, 2026-12-24):** on a team's day squares reading "NOP · @ NYK · @ POR": "show vs for home games here". On the Grid: "show vs for home games here too when i said cut the vs i meant on the teams individual schedule for the system cause it was displaying team a vs team b and i always want those to be displayed as team @ team but on these cases of the screenshot i want the vs am i making sense".
**Read in the code (Claude chat):** CK-135 (v1.185.0, "no vs anywhere") took the "vs" out of both cases. `oppLabel` (`src/data/model.ts`) now gives the opponent alone for a home game ("NOP"), "@ NYK" away, "N NOP" on a neutral court; the Grid's cells and its key ("BOS home game against BOS") and the pop-ups' day squares use it or the same rule.
**What:**
1. Opponent alone, on one team's row: home "vs NOP", away "@ NYK", neutral "N NOP" as today. Places known: the pop-ups' day squares (3-in-4, road trip, homestand, CK-178), the All teams Grid's cells and its key ("vs BOS home game"), Standings' Playoff race "Next 3" chips, Standings' Games squares when CK-156 is built. Go through every caller of `oppLabel` and every place an opponent stands alone and list in the report where it changed.
2. Both teams written ("DAL 124 @ 118 BKN", "SAS @ BKN", titles, hovers, copied pictures' captions): unchanged, never "vs".
3. In the Grid "vs BOS" is centred like "@ BOS" and the row height and text size do not change; confirm at 1900 wide that the longest cell still fits and say so.
**Tests:** unit: `oppLabel` home, away, neutral. e2e: a home cell in the Grid reads "vs …", the key too; a home square in a 3-in-4 pop-up reads "vs …"; a team list row still reads "A @ B" with no "vs" in it.
**Estimate:** build ~25 min · suite ~5 min

### CK-180 — Grid: every second row a shade lighter
**In short:** In the All teams Grid every second team's row has a slightly lighter band, as in Excel, so a row in the middle can be followed across.
**Batch:** AC
**Sites:** both
**Why (owner, 2026-12-24, on the Grid):** "u know on excel when they have slightly different colors on even and uneven rows so i get to follow rows better i think we should have something similar here cause middleish teams get lost in the shuffle on grid view".
**Read in the code (Claude chat):** `LeagueGridView.tsx` and `styles/league-grid.css`: 30 rows of one colour, 2 px apart; only the row under the pointer is lit.
**What:** Every second row (the 2nd, the 4th, the 6th and so on, by position) has a band a shade lighter than the page, from the logo to the "Games" number, behind the empty cells too. Game cells keep their own colours (plain, first night, second night, TV); the band is only what shows between and behind them. The row under the pointer stays clearly stronger than the band. The copied picture has the bands too.
**Tests:** e2e: rows 1 and 3 have the same background, row 2 another; a second-night cell has the same yellow on an odd and an even row; the hovered row differs from both.
**Estimate:** build ~15 min · suite ~5 min

### CK-181 — Grid: drag sideways to move the days one at a time
**In short:** Press anywhere on the Grid and drag left or right: the days slide one column at a time, so you can pull yesterday back in or look a few days ahead.
**Batch:** AC
**Sites:** both
**Why (owner, 2026-12-24, on the Grid):** "i should be able to click and drag around to move the days one by 1 cause sometimes i wanna see the dyas that already happened it varies".
**Read in the code (Claude chat):** the Grid draws seven days from one start day (`leagueWeek(start)`, `state.date`); the start moves only with the arrows and the date picker.
**What:**
1. Press on the Grid and drag sideways: the columns follow the pointer; on release they settle on whole days. Dragging right brings earlier days in from the left. Any start day is allowed, not only the week's first.
2. One drag is one step of ← → and one address change, made on release.
3. A press that moves less than 5 px is still a click (a cell opens its game, a day's head opens that day, a team its schedule).
4. The cursor is a hand over the Grid's empty parts and while dragging.
5. The drag-a-box selection (marquee) on the Grid then needs Shift held, only on this page; the Share menu's words for it say so. Every other page keeps its marquee as it is.
6. The arrows keep today's step. The season's first and last day stop the drag.

Claude chat's choice, not the owner's words: Shift for the marquee on this page, so that a plain drag can move the days. Say so in the report.
**Tests:** e2e: drag right by two columns' width, the first column is two days earlier and the address has that day; ← undoes it in one step; a click on a cell still opens the game; Shift + drag draws the selection box.
**Estimate:** build ~45 min · suite ~5 min

### CK-182 — Slate: a note for the whole day
**In short:** A day's Slate gets one note of its own, for words about the night and not about one game.
**Batch:** AD
**Sites:** both
**Why (owner, 2026-12-24, on the Slate of Fri, Dec 25):** "i should be able to make a general note for slate".
**Read in the code (Claude chat):** `src/slate/notes.ts`: a note belongs to a GAME (`{ [gameId]: { pre, live, post, shown } }` under `ck:notes:v1`); nothing belongs to a day.
**What:**
1. One strip between the Slate's header line and the first row of cards, the Slate's full width, one line tall when empty ("Note for the night…", grey) and growing with its text to three lines, then scrolling inside.
2. Click to type, saved like a game's note (the same delay, on blur, on leaving). One text per NBA day, no PRE / LIVE / POST.
3. Kept with the games' notes: same storage key family, in "Export notes" / "Import notes" and their merge, and in the Notes page's list under its day.
4. "Hide notes" hides it with the others. It is in the copied picture only when the cards' notes are, and only when it has text.
5. The cards keep their size and place: the strip adds its own height above them.
6. In the Slate kit, so the whiteboard's Slate widget can show the same text later; the widget itself does not change in this item (`e2e/slate-same.spec.ts` stays green).
**Tests:** unit: a day note in the export file and the merge (theirs wins when ours is empty). e2e: type a day note, reload, it is there; another day has none; "Hide notes" hides it; the first card's size is what it was.
**Estimate:** build ~40 min · suite ~5 min

### CK-183 — Options: temperature in Celsius or Fahrenheit
**In short:** Options gets "Temperature: °C / °F", and the cold mark's degrees follow it.
**Batch:** AD
**Sites:** both
**Why (owner, 2026-12-24, on the Options box):** "settings should have temperature on either celsius or fharhenheit".
**Read in the code (Claude chat):** the only temperature on the site is the Slate's cold-weather mark (CK-16): feels-like degrees at tip-off, always written in °C (`fmtTemp` in `src/data/cold.ts`). Options has "Distances: miles / km" (`DistanceSwitch.tsx`) and no word on temperature.
**What:** In Options, under Distances, the same kind of switch: "Temperature: °C · °F", °C first chosen as today, kept after a reload the way Distances is. Every place `fmtTemp` writes follows it, whole degrees ("−14 °C" is "7 °F"). The mark's rule (how cold it must be) does not move: it stays measured in °C inside. A copied picture is written in the unit chosen.
**Tests:** unit: `fmtTemp` in both units, a negative and the rounding. e2e: choose °F, a cold mark's hover reads °F; reload, still °F.
**Estimate:** build ~15 min · suite ~5 min

### CK-184 — Slate: the free cell in the last row is put to use
**In short:** When the last row of the Slate has an empty place, the day's note sits there, and a second empty place gets a small "Tonight" card.
**Batch:** AD
**Sites:** both
From I-28.
**Why (owner, 2026-12-24, on Slates of 8 and of 5 games in 3 columns, each ending in a hole):** "can we find a way of fillingthat empty space on slates whenever its there? gimme some options". Given four options in chat, he took Claude chat's pick: "8 ok to ur suggestion" (the day's note in the free cell, and a "Tonight" card when two are free).
**What:**
1. Build after CK-182 (same batch). When the last row has a free cell, the day's note (CK-182) is drawn in it, the size of a card, instead of in its strip above the cards; the strip is then not drawn. No free cell: the strip, as CK-182 says. Same text, same saving, either place.
2. Two free cells: the note in the first, a "Tonight" card in the second: how many games, which teams are on a back-to-back (first and second night told apart, the app's yellow), how many games are on national TV, and the teams not playing tonight as tricodes. Each team opens its schedule. Counted by the functions the cards already use, never a second rule.
3. "Hide notes" hides the note cell too; the "Tonight" card stays.
4. The game cards keep their size and place. Neither box is in the copied picture, which has its own columns, and the gauntlet's Slate widget keeps today's look (`e2e/slate-same.spec.ts` stays green).
5. The public site shows the "Tonight" card without anything on its blocklist (tricodes there are already badges, not logos).
**Tests:** unit: free cells for 5, 8, 9 and 10 games in 3 columns (1, 1, 0, 2); the "Tonight" numbers on a saved night. e2e: an 8-game Slate has the note in the ninth place and no strip; a 9-game Slate has the strip; a 10-game Slate has the note and "Tonight"; the first card's size is what it was.
**Estimate:** build ~45 min · suite ~5 min
