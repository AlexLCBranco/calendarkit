# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

The public review (owner with Claude chat, 2026-12-20, five chats, every tab looked at on the live site v1.170.0, the owner's screen about 1900 x 870). Its working file `PUBLIC_REVIEW.md` is gone: everything decided in it is in the items below, in `GO_PUBLIC.md` and in `IDEAS.md`. Mocks were shown to the owner in chat and are not in the repo: where a spec says "from a mock", the words in the spec are what was agreed, and the builder shows the owner the result. Words in quotes are the owner's.

Build order (owner's yes, 2026-12-20): Batch A, the fixes; Batches B to E, Hoops Calendar v1 (the "prevention" steps of `GO_PUBLIC.md`); Batches F to Q, looks and features tab by tab; Batches R to T, the Cup's looks, last because the Cup is over and its tab "will barely be used at all" until the next one.

Two sites: "private" is CalendarKit at gauntlet-home.vercel.app/calendar, "public" is Hoops Calendar. `**Sites:** both` on a looks item means the change is drawn on both; until CK-120 ships there is only the private site and the item is simply built there. The gauntlet's Slate widget keeps today's look unless an item says otherwise (`e2e/slate-same.spec.ts` stays on the widget).

Rules that hold in every item below: a game is written "away @ home", never "vs" (CK-135); dates read "Sun, Dec 20" (CK-137); no "(+1)" (CK-136). An item built before those three still follows them in what it draws new.

Hoops Calendar v1 (owner, 2026-12-20: "lets build the public version of calendarkit following all the prevention steps on backlogkit it wont be public right away obviously but like a need a v1 for the public version"). CK-120 to CK-125, CK-130 and CK-131 are the "prevention" steps of `GO_PUBLIC.md` as the review changed them, nothing else: the public site's extra features (phone version, favourites, hide scores, settings, shortcuts, touch, time zones) are NOT in v1 and stay steps there. Nothing in these items changes what the owner sees at gauntlet-home.vercel.app/calendar, except the PRIVATE mark of CK-120. v1 keeps today's data (the daily NBA schedule copy): the BALLDONTLIE decision stays the owner's, open in `GO_PUBLIC.md`, and must be made before the address is shown to anyone. Owner's rule for anything not listed (2026-12-20): "if something gets me in trouble just leave it out of the public version".

Every page: the top bar.

Rules for the whole site.

Slate tab.

Schedule tab: All teams, List.

### CK-143 — All teams List: the new row
**In short:** Each row of the league list gets the Slate's time rail, lines up its records, and has nothing stranded at its right end; the note mark can be clicked again.
**Batch:** J
**Sites:** both
Owner on the row's right end: "we gotta figure out the perfect design here"; then "its fine imma test everything again once its built anyway".
- The Slate's time rail (CK-139) on each row, no extra height: the time, the series chip and the "↗" in the rail.
- Nothing at the right end of the row: today a dead gap sits between the home team's chips and "G1/3 ↗". "OT" sits beside the score (today it is drawn after the home chips, far from the score).
- One fixed row width, sized for the with-scores case, so the map's edge never moves when the first final arrives (a day with any final keeps the score slots on all its rows, `LeagueListView.tsx`).
- The record brighter than the place in the conference ("12th E" dim, "10-18" bright).
- Fixed-width record and place columns with equal-width digits: the hyphens line up (wins right-aligned to it, losses left-aligned), the place ("9th E", "13th E") right-aligned in its own column; mirrored on the away side. Today "9-18" and "5-24" beside "11-16" break the alignment.
- Bug: hovering a row puts the row's Share button exactly where the note mark ("N") is, so the note mark can never be clicked. The two never share a spot: the note mark keeps a fixed place at the right end of the row, the Share button appears on hover to its left. Check the other places a hover button and a note mark can meet (team list, calendar cells, the zoom).
- Seen on a day with finals in a 1024-wide window, not at full width: team logos missing on played rows except one. Check at full width and fix if it is real.
- Tests: e2e: the rail holds time, series and "↗"; the row's width is the same with and without scores; with a note on a game, hovering the row leaves the note mark clickable.

### CK-144 — All teams List: the selected day is a filled cell
**In short:** In the week strip above the league list the selected day is a filled cell the same size as the others, not a big outlined pill.
**Batch:** J
**Sites:** both
- Tests: e2e: the selected day's cell has the same size as its neighbours.

### CK-145 — A team's place in the standings is a link to Standings
**In short:** Clicking "12th E" on a list row, or "1st in the East" beside a team's name, opens Standings with that team highlighted.
**Batch:** J
**Sites:** both
Owner: highlighted "like its selected". Claude chat read this as a request; what a click on the place does today was NOT established (nothing found by search in `GameCard.tsx` or `Standings.tsx`): check first.
- Tests: e2e: a click on a row's place opens Standings with that team's row highlighted.

### CK-146 — All teams List: the map fills the height, its key sits under it
**In short:** The map beside the league list is as tall as the list, its key sits right under it and shows only what is on the map, and the purple underline is explained.
**Batch:** K
**Sites:** both
- The map takes the full height of the list; the hover hint and the key sit right under it. Today the map stops at half height, the key is stranded far below, labels pile up in the Northeast.
- With nothing hovered or pinned the key shows only what is on the map then: the yellow B2B dot, and the grey dot (on the map today with no key: add it). The travel-line keys (away, home, since last game, to next game, straight-line miles) appear only while a game is hovered or pinned.
- The purple line under a tricode (the team is in a compressed stretch: 3in4, 4in6, 6in9, 7in11) stays and gets explained: an entry in the wide key (`FatigueMark.tsx`: today only the narrow legend has a "3-in-4" key), the key visible on the list page, and the hover on an underlined tricode says why.
- The travel text under the map for a hovered game takes CK-147's fixes (colour only on the team tag, key numbers bold, labels off the markers), CK-135 and CK-137.
- Each travel line ends in "TZ none" or "TZ +1h" today (the clock change between the two cities, `src/data/tz.ts`), explained nowhere. Owner: nothing when the clock stays the same, "clock +1h" when it moves. The Spots page uses the same label: check it there.
- Seen once on 2026-12-20: on a first load the map's half of the page was empty for about 2 s and there in the next capture (it may have been an effect of the viewport being changed). Check that the map is there as soon as the list is.
- Tests: e2e: with nothing hovered the key has no line entries; hovering a game adds them; a leg with no clock change has no clock text.

### CK-147 — Team list map: calmer text, labels off the lines
**In short:** Under a team's map the travel text is in the normal colour with only the key numbers bold, and the map's labels no longer sit on the lines or markers.
**Batch:** K
**Sites:** both
- The travel text: the colour only on the team tag and its stripe, the text in the normal colour, only the key numbers bold (miles, days of rest). Today whole lines are saturated pink and green.
- The labels must not sit on the lines or the markers ("Boston −1°", "DET @ BOS", "BOS already here since…" on the line and the marker; "Oklahoma City" on the dashed line).
- Tests: unit for the label placement on a fixture where labels overlap today.

Faster full check (owner, 2026-12-23: "why do ganutlet and calendarkit batches take so much longer to build than other batches", then "ok" to the fixes). Read in the runner's status history: calendarkit 98 min a built batch and 65 min an item; bettracker 34 and 15, footykit 14 and 14. Build these two before the looks batches below: every later batch gets shorter.

### CK-174 — Browser tests run once; the second screen size only where size matters
**In short:** Nothing changes on screen: the final check before a push runs each browser test once instead of twice, so a batch finishes sooner.
**Batch:** A
**Why:** see the lines above. Read in the code (Claude chat): `playwright.config.ts` runs every test of `e2e/` in two projects, `desktop` (1280 x 900) and `desktop-xl`, so about 520 tests are over 1,000 runs, two at a time, in the four groups of `scripts/e2e-all.ts`. The owner always uses a full-size window (about 1900 x 870).
**What:**
- `desktop-xl` (the owner's size) keeps the whole suite.
- `desktop` (1280 x 900) runs only the tests where the size can change the result: anything that reads a size, a position, a scroll bar, a wrapped line, "fits the screen", or compares pixels. Mark them in one way only (a `@size` tag in the test's title, and the project picks by it), so a new test is in or out by its name. When in doubt a test is in.
- Go through every spec once and tag. The report says how many tests each size runs now, and names anything that only ever failed at 1280 in the past (search REPORTS.md) so it is surely tagged.
- `scripts/e2e-all.ts` GROUPS and the CI workflow that mirrors it follow (fewer or smaller groups). The parked tablet and phone projects, the speed check and `e2e/public/` are not touched.
- CLAUDE.md says the rule in two lines, so later items tag their size tests.
**Not in this item:** deleting or rewriting any test.
**Tests:** a unit or script check that fails when a spec with a size word in an expectation (`boundingBox`, `scrollWidth`, `toHaveScreenshot`, `viewport`) has no `@size` test; the full check passes at both sizes.
**Estimate:** build ~45–60 min · suite as today (the last long one)

### CK-175 — The full check is one command with a time limit that fits it
**In short:** Nothing changes on screen: the final check stops being cut off at 10 minutes and started again in pieces.
**Batch:** A
**Why:** REPORTS.md, 2026-12-22 and 2026-12-23: "one of its four parts hit the 10-minute limit ... and was run again in two halves", "two of its parts hit the 10-minute limit". The Batches rule gives every test command 10 minutes; the suite's parts do not fit when the PC is busy.
**What:**
- After CK-174, time each part of the full check alone on a quiet PC, three times: lint, types, unit, both builds with the scan, each `e2e:all` group, the speed check, `e2e:public`. Write the slowest of each in CLAUDE.md.
- One command runs the whole check in that order and gives each part its own limit, twice its slowest time (`scripts/e2e-all.ts` already gives each group a limit: build on it). A part over its limit is stopped and named; nothing is started again by itself.
- CLAUDE.md: the 10-minute rule stays for every other test command; the full check is run only through this command, once, on a clean tree. If backlogkit BL-76 has shipped, it runs through that lock.
- The report's check line ends with the minutes the whole check took ("full check 24 min"), so a check that grows is seen.
**Tests:** unit for the runner script with stand-in parts: a part over its limit is stopped, named, and the command fails; the minutes are printed.
**Estimate:** build ~30–40 min · suite ~20 min (the three timed rounds)

Schedule tab: one team.

### CK-148 — One team, List: the row closes up
**In short:** A team's list rows become one compact block with the opponent's chips next to the opponent, rest days fold into one line, and the list no longer has a scrollbar over half an empty page.
**Batch:** L
**Sites:** both
Owner: "ok to all that"; mock shown. He tests it once built.
- Today each row is three islands with voids (date, time, team on the left; the opponent's chips, "↗", series, TV in the middle; note mark, game number, record, streak at the far right) and the opponent's chips sit far from the opponent's name. New: the league list's row grammar (CK-143): a rail with the date and the time, then one compact block in fixed columns: game number, the run chip, the team's chips, the matchup as "away @ home" with each team's chips on its own side, series and "↗", TV, record and streak; nothing at the far right. What is in the row does not change.
- The Homestand / Road trip tag moves inside the row as a small chip ("Home 4/7", "Road 1/6") in its own column; the coloured stripe on the left stays. Today the tag sits on the row's top border, half outside it, cut off on the list's first row.
- Consecutive rest days become one line ("Mon 21 – Tue 22 · 2 days off"); a holiday on a rest day keeps its label on that line.
- The half-empty page: the list has its own scrollbar the full height of the page while the content stops halfway with "Load more games". No inner scrollbar when the content fits; the list's box ends with its content.
- Tests: e2e: a row's opponent chips are beside the opponent; the run chip is inside the row; two rest days in a row are one line; no inner scrollbar when the list fits.

### CK-149 — Team calendar: every game cell has its "↗"
**In short:** Every game in a team's calendar has the small "↗" button to the game's page, right after the series chip.
**Batch:** L
**Sites:** both
Owner is "fine with the design" of the month; the one fix: today "i have to click weirdly to go to that games box score".
- Place: right after the series chip on the cell's first line (time · series · "↗", the same order as the lists' rail). Month cells, and the cells or cards of the 1 week, 2 weeks and zoomed views (CK-150 keeps it).
- How the click works there today was NOT looked up: check, and keep the cell's other clicks (teams to their schedules) as the click rule says. On the public site the "↗" is the Google search (CK-122).
- Tests: e2e: a month cell with a game has the "↗" and it leads to the game's page.

### CK-150 — 1 week, 2 weeks and a zoomed stretch: game cards and rest strips
**In short:** A team's "1 week", "2 weeks" and any zoomed stretch become one view: a card per game as tall as its content, with narrow strips for the rest days between.
**Batch:** M
**Sites:** both
Owner: "1 week mode is disgusting"; "lets go with ur suggestion"; "yes for everything". Mock shown for 1 week only. He tests it once built.
- Today (1 week): seven full-height day columns, a game's information in three pieces with voids between, a whole empty column per rest day; in an 11-day zoom, 6 of the 11 cells were full-size rest-day boxes.
- New, no calendar grid: each game day is a card as tall as its content: the lists' rail (date, time, series, "↗"), TV and holiday on the rail, the run chip ("Home 4/7", "Road 1/6": today the tag is cut to "Homest…" and the 4/7 is lost), the matchup "away @ home", the opponent's line (record, streak, chips), the team's line, the series status, the "Same arena since…" line. Nothing in today's cell is lost. The note mark, watch marks and hover Share keep working on a card.
- Rest days are narrow strips between the cards ("Mon–Tue · 2 days off"; a holiday keeps its label).
- One design with three ways in: 1 week, 2 weeks, any dragged stretch up to 14 days. 2 weeks: one row per week, the cards more compact if needed. Today's 2-week page was NOT looked at by anyone and no mock was shown: show the owner the result, and what today's 2-week page has that the card lacks must be kept.
- Tests: e2e: a 1-week page has one card per game and a strip per run of rest days; a zoomed stretch uses the same cards.

### CK-151 — Stretch views: summary line, route on the map, own entry in the switch
**In short:** A team's week or stretch gets a one-line summary in its title, its route on a map under the cards, and its own entry in the "1 week · 2 weeks · Month" switch.
**Batch:** M
**Sites:** both
- A summary line in the title, plain counts only: "11 days · 5 games · 4 home, 1 away · 1 back-to-back · 851 miles · 6 days off".
- The space freed under the cards shows the stretch's route on the map; one travel area under both rows in 2 weeks. How the existing map is reused there was NOT checked; a homestand week has little to show.
- The zoomed stretch shows in the switch as its own entry ("Dec 20 – 30 ✕"); today "Month" stays highlighted while zoomed and the only way out is a small "Back to month" button.
- Tests: unit for the summary counts; e2e: a zoomed stretch has its entry in the switch and ✕ returns to the month.

### CK-152 — Picking a stretch: hint line, run tags, "Pick days"
**In short:** A team's month says how to zoom in, a click on a Homestand or Road trip tag opens that whole run, and a "Pick days" button lets you click a first and a last day.
**Batch:** N
**Sites:** both
Owner: "we just need a better way of selecting specific stretches"; "whatever u suggest man". The marquee drag stays as one more way; Shift + click already works (CK-111).
- One line under the month: "Drag over days to zoom in". Today the zoom is a drag nobody on the public site will guess.
- A click on a run tag ("Homestand · 4/7", "Road trip · 1/6") opens that whole run as a stretch.
- A "Pick days" button by the 1 week · 2 weeks · Month switch: click the first day, click the last day, the stretch opens (up to 14 days).
- Seen live: a drag that touched 11 days said "2 games selected" and then zoomed on the 11 days. The selection bar says the days it will zoom on.
- Tests: e2e: a click on a run tag opens the run's days; Pick days with two clicks opens that stretch; the bar names the days.

Schedule tab: All teams, Calendar.

### CK-153 — All teams Calendar: the week you can read
**In short:** The league week is redrawn: seven day columns, each game one line with the two teams together around the "@" in bigger text, and tiredness marked on the team's letters instead of chips.
**Batch:** O
**Sites:** both
Owner: "really really disgusting", "bigger team names with just the essentials so its readable". Direction A of two mocks. Replaces today's league week view (CK-58 to CK-61, CK-117, all shipped).
- Seven day columns; each game one line with the two tricodes together around the "@" (today the away team is at the left edge, the home team at the right edge, a void between); text about one and a half times today's; the tip-off time written once per group of games.
- No chips: tiredness on the tricode itself: 2nd night of a B2B filled yellow, 1st night outlined, a compressed stretch underlined, with the key under the grid. The essentials only: B2B and 3in4 (as CK-117). The Cup schedule already marks tiredness this way with a one-line key under it (`CupSchedule.tsx`): start from it.
- A small "TV" at the end of a national-TV line; holidays and the "in N days" labels in the day headers as today.
- The private site's dot badge has no place here: this view has no badges.
- Tests: e2e: a game is one line with both tricodes around "@"; a team on the 2nd night of a B2B has the filled mark; the key is under the grid.

### CK-154 — All teams: a third layout, Grid (teams by days)
**In short:** All teams gets a third layout, "Grid": one row per team and one column per day of the week, all 30 teams on one screen.
**Batch:** O
**Sites:** both
Direction B of the same two mocks. Owner: "not as important and meaningful as A but i think it deserves its own thing on the app somehow somewhere"; on the place, "go with ur suggestion for now": a third layout, "List · Calendar · Grid".
- One row per team, one column per day of the week, all 30 teams on one screen without scrolling at the owner's size.
- A cell is the opponent: lighter cell = home (the opponent alone), "@ XXX" = away; an empty cell is a day off. A B2B is two cells side by side (2nd night filled yellow, 1st outlined). A last column counts the team's games that week.
- Tip-off time and the rest in the hover; a click on a cell follows the site's click rule.
- Tests: e2e: 30 rows and 7 day columns; a home and an away cell read as above; the count column matches the week.

Schedule tab: the two-schedules page.

### CK-155 — Two-schedules page: List first, summary line, essentials-only Calendar
**In short:** The two-schedules page opens on its List, starts with one line comparing both teams' situation that night, and its Calendar shows only the essentials in each cell.
**Batch:** P
**Sites:** both
Seen live at 1900 wide (POR @ BOS, Dec 16 to 29). Owner: "yes".
- List is the default layout (dates down the middle, each team's game on its side); Calendar stays as the second layout. The List at 1900 wide was NOT seen by anyone: show the owner.
- A summary line at the top for the game that was opened, plain facts for both teams side by side: "POR: 2 days rest, road game 4 of 6 · BOS: 3 days rest, home game 5 of 7" (plus B2B / stretch when there is one). The page exists to compare the two situations on that night.
- Calendar, essentials only: fourteen day columns leave about 125 px a day and the cells are filled as if they had three times that (chips wrap into two-line blobs, the run tag is cut to "Home · …", a cell stacks up to eight things). New, per cell: time or score, the opponent, tiredness marked on the tricode (as CK-153); the rest (streak, rest days, the opponent's record and chips, the run, TV) in the hover.
- A fix: the date-range box in the menu is cut on both sides ("c 19, 2026 – Jan 1, 20"; the same fault CK-105 fixed on the zoom).
- The site-wide rules apply here: no "vs" (the "Both schedules (vs)" label too), no "(+1)", the short run chip of CK-148, the "↗" of CK-149, one date format.
- Tests: e2e: the page opens on List; the summary line names both teams' rest and run; a Calendar cell holds at most time or score and the opponent; the date box shows the whole range.

Standings tab.

### CK-156 — Standings: the "Games" set with last 5 and next 3 squares
**In short:** Standings opens on a new first column set, "Games", where each team's row ends in small squares for its last five and next three games.
**Batch:** Q
**Sites:** both
Owner: "i want the standings to have the footykit design of past games and future games"; then "every tab stays just add the new one and make that one the one that shows up first when that tab opens". Footykit's league table (`LeagueTablePage.tsx`, `Square`) is the model. Mock A of two.
- A new column set, first in the row of buttons and the one Standings opens on: "Games" (owner's pick of four names). Its columns: W, L, Pct, GB, L10, Strk, Diff, then "Last 5 · next 3". It is Main less Conf / Home / Road, plus the squares. Main stays as it is today with its ten columns; every other set stays.
- Each game a small square: the opponent's tricode over the score for a played game (green won, red lost) or over the date for a game to come (grey); a gap between the 5 and the 3. A home game is the opponent alone ("DEN"), an away game "@DEN" (CK-135).
- The fit at 1900 wide was estimated, not measured: confirm both conferences' tables fit side by side at the owner's size and say so in the report.
- Clicks (owner's three picks): one click on a square opens the schedule of the team whose row it is ("DEN 118-109" in the Spurs' row opens the Spurs' schedule), not the two-schedules page; a double click opens the game page: hoopsjunkie on the private site, the Google search on the public one (CK-122).
- Hover, two lines (owner: yes): a played game "Sat, Dec 19 · SAS 118, DEN 109 · home"; a game to come "Tue, Dec 22, 21:00 · SAS @ DEN"; then "Click: Spurs' schedule · double click: game page".
- The key under the tables gets one entry for the squares (green won, red lost, grey to come).
- Tests: e2e: Standings opens on Games; a row has 5 + 3 squares with the right opponents; a click opens the row team's schedule; the hover has both lines.

### CK-157 — Standings: packed columns, no "vs" in Playoff race, readable key, first click back
**In short:** Standings' short column sets sit close to the team's name, Playoff race's chips lose the "vs", the key under the tables is readable, and the back arrow's first click really goes back a day.
**Batch:** Q
**Sites:** both
- Packed columns (owner: "whatever u think is best man"): the sets with few columns (Ratings 4, Form & scoring 6, Schedule & B2B 7) are stretched over the same width as Main's 10 today. Every set's columns sit close together after the team at their natural width; the right part of a short set's table stays empty. Ratings is NOT merged into Form & scoring: "every tab stays".
- Playoff race, "Next 3": the chips say "vs NOP" and "@ BKN" today. A home game is the opponent alone ("NOP"), an away game "@ BKN".
- The key under the tables is one long line of very small text: the table's text size, two short lines (lines and marks; notes).
- The day arrows, seen live on a Sunday before any game: the page opens on "Standings · Through Sat, Dec 19 · 414 games"; one click on ◀ gives "Standings on Dec 19 · Through Sat, Dec 19", the same table, so Dec 18 takes two clicks. When today has no finished game, the first click back goes to the day before the last day shown. Owner: "ur proposal is fine".
- Nothing else changes: the Main tables, "If the season ended today" and "Playoff race" looked right at 1900 wide.
- Tests: e2e: a short set's last column is close to the team; no "vs" in Playoff race; on a day with no finished game one click back shows the day before the last day shown.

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
