# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-55 — Slate: mark a game with the eyes, stay away and more
**In short:** Each game on the Slate gets one small spot, under the switch-description button, where you mark "I'll watch this", "I watched it", "stay away" and a few more.
**Batch:** A
From the owner, 2026-12-10, with a screenshot of two Slate cards (one with the note "stay away"): "i need a cartoony
clever eyes icon on the slate that i can select to explicit say that i watched/plan to watch this game either live or
recorded i feel like theres a lot of potential here that im not seeing u can be really creative here", and "there
should be an inverse of the watch thing on the slate like a stay away button buttons like that have a lot of potential
im open to sugestions like 2h watch or 4q watch or th 1 bet on this game and those buttons probably under the switch
description button".
**Answered (2026-12-10):** "imma need a smooth design here that doesnt increase the size of the cards or the slate in
general just use that dead space under the description switcher button", and on the other marks: "these should also be
on that space so i have clashing stuff". So everything lives in that one dead space, and nothing grows.
- The spot: the dead space under the switch-description button (⇄) on each card. Measure it first; the design must fit
  it as it is. The card, the note and the Slate keep their exact sizes (a test compares before and after).
- Because several marks share one small spot, the spot holds one thing: the game's marks drawn as tiny icons, and a
  click on the spot opens a small menu that floats over the card (it takes no room) where marks are set and cleared.
  - No mark set: a single faint pair of cartoon eyes (our own drawn icon, not an emoji). That is the whole footprint.
  - Marks set: their icons, bright, side by side, at most three shown; with more, the third place is "+1".
  - Hovering the spot says the marks in words ("Will watch live · 2H only · Stay away").
- The marks in the menu (one click each, a second click clears):
  - Watch, one choice of: "Will watch live", "Will watch recorded", "Watched live", "Watched recorded". For the two
    "will watch" ones, a second choice: "Whole game · 2H only · 4Q only". Drawn as the eyes: open and outlined =
    planned, filled with a tick = watched, a small dot = recorded, "2H" / "4Q" as tiny letters on them.
  - Stay away (a crossed circle, red). It also dims the card's team names and odds a little. It does not touch the
    eyes: a game can be watched and stayed away from.
  - One bet (a target): "the one bet on this game".
- Marks are saved per game in the same place and way as the game's notes (so they follow the game everywhere: the Slate,
  the gauntlet's widget once gauntlet GT-41 is built, the notes' backup), and survive a reload.
- Counts ("eyes 3 · stay away 2 · one bet 1", a click shows only those games, a second click shows all) go inside the
  Slate's existing top bar only if they fit in its free space; they never add a row or make the Slate taller or wider.
  If they do not fit, leave them out and say so in the report.
- "Copy as image" draws the set marks, not the faint unset eyes.
- No slowdown: marks are read with the notes, no extra request. Keep the list of marks in one place in the code so
  marks are easy to add or rename.
**Tests:** unit for the mark states, the "+1" rule and the filter; e2e: the card's and the Slate's sizes equal the sizes
before with no mark, one mark and four marks; set and clear each mark from the menu, reload keeps it, hover text, stay
away dims the card, copy as image shows set marks only, the existing Slate speed tests pass.

### CK-56 — Slate notes: colour or style only the words you selected
**In short:** In a game's note, select a few words and make just those red, bold and so on.
**Batch:** A
From the owner, 2026-12-10, with a screenshot of Slate notes (one with words typed in capitals to stand out): "i should
get the option of changing the color and other forms of changing the text inside the slate ... not just the full text
but like a portion of the text that i select with the cursor and find a way of doing that for the slates of claendarkit
and footykit".
- While writing a note, selecting part of it shows a small bar above the selection: colour (a short fixed row: white,
  red, yellow, green, blue, grey), bold, italic, underline, strikethrough, highlight. Only the selected words change.
- The note keeps its fixed size and its own scroll bar. Saving on click-away stays.
- Notes written before this item open unchanged (plain text is still a valid note). The pregame, live and postgame
  spaces each keep their own styled text.
- The same styled note shows in the Slate widget on the gauntlet (gauntlet GT-41) and in "Copy as image".
- Keep it light: no heavy editor library if the styling can be done without one; the Slate speed tests must still pass.
**Tests:** unit for reading old plain notes and for saving / reading styled ones; e2e: colour two words, reload → kept,
rest untouched; each button; click-away saves; an old note still opens; copy as image shows the colours.

### CK-57 — The name is written "CalendarKit"
**In short:** Everywhere the site shows its own name it reads "CalendarKit", with the two capital letters.
**Batch:** A
From the owner, 2026-12-10, about backlogkit BL-46 ("should be written like BacklogKit low caps feels stupid"): "that
should be a standard for all apps with like first letter caps in that situation and if theres a secondary letter that
deserves caps do that too".
Today: the browser tab reads "calendarkit — NBA schedule" (`index.html`) and "calendarkit — Slate part" (`slate.html`).
- The browser tab's titles (the two files above and `pageTitle`), the header and any other text the owner reads say
  "CalendarKit".
- Nothing in addresses, file names, the repo name, package names or storage keys changes.
**Tests:** unit for the page titles; e2e: the tab title on the schedule and on the Slate starts with "CalendarKit".

### CK-58 — League calendar: no more "2 weeks"
**In short:** The league's calendar shows one week only; the "1 week / 2 weeks" switch is gone there.
**Batch:** B
From the owner, 2026-12-11, about the league's Calendar view: "i think the 2 weeks view is stupid like initially i thot
it was possible to have a full leagues calendar inside one calendar screen".
- Schedule → All teams → Calendar is always one week. The "1 week / 2 weeks" switch is removed from that screen and its
  place in the header row is left free (CK-61 uses it).
- A saved or linked "2 weeks" choice for the league opens as one week, with no error.
- The team's calendar keeps its 1 week / 2 weeks / month choice, untouched.
- Remove the code only the league's 2-weeks view used (`weeks` in `LeagueWeekView.tsx`, `flowDay` and the two-week
  spacing in `dayflow.ts`) if nothing else uses it.
**Tests:** unit for the saved "2 weeks" choice opening as one week; e2e: the switch is absent on the league's calendar and
still there, and working, on a team's calendar.

### CK-59 — League calendar: the week starts today
**In short:** The league's calendar opens on today plus the next six days, not on Sunday to Saturday.
**Batch:** B
From the owner, 2026-12-11: "im only trying to polish this week thing because looking at a weekly view and noticing a
bigger schedule of the full league helps a lot with planning". Proposed in chat (on a Friday five of the seven columns
were finished games, useless for planning) and accepted ("sure whatever").
- Opening the league's calendar, and the "Today" button, show seven columns: today first, then the next six days.
  "Today" is the site's own today (the late-night rule stays: a game that runs past midnight belongs to the day before).
- The arrows move seven days back or forward. Picking a date in the date picker puts that date in the first column.
- The range in the header reads the real days shown (for example "Dec 11 – 17, 2026"). Today's column keeps its highlight.
- A reload keeps the week that was open. Links and the back / forward arrows keep working.
- Only the league's calendar changes. The team's calendar keeps its weeks as they are.
**Tests:** unit for the seven days from a given today (also across a month's and a year's end, and with a late-night
game); e2e: the first column is today, the arrows move seven days, "Today" comes back, a picked date is the first
column, a reload keeps the week.

### CK-60 — League calendar: games you can read without squinting
**In short:** In the league's week, every game is one wide line with much bigger text, and nothing has to be squinted at.
**Batch:** B
From the owner, 2026-12-11, with a screenshot of the league's week of Dec 6 – 12 (v1.109.1): "lets fix this section of
the website that ive never used really cause its trash", and "first thing is not having to squint my eyes to look at
these fucking games".
Today (from the screenshot and the code): each game takes two lines (the teams and score, then the rest chips under each
team), uses about half of its column's width, and the text is tiny. The size comes from `weekScale` in `dayflow.ts`,
which fits the season's busiest day in the column's height, so two lines per game halve the size.
- One line per game, as wide as the column: logo, team, its chips, score, "@", score, its chips, team, logo, then the
  TV / OT mark. The chips sit beside their team, on the same line, not under it. No chip is dropped or moved to hover.
- With one line per game, the size is worked out again so the rows fill the column's width and the busiest day of the
  season still fits its column with no scroll bar, in the column or on the page (full-size window at 1920 × 1080 with
  the bookmarks bar on).
- Aim: team letters and scores at 14px or more on that window. If that can't be reached with the rules above, don't
  drop anything to get there: build the largest size that fits, and give the reached size in the report.
- The loser's letters and score stay dimmed but clearly readable (a contrast of at least 4.5 to 1 on the background).
- Days with no score keep the teams close around the "@" (no empty score gaps), as today.
- The legend under the grid grows with the same size, on one line.
- Clicks, hovers, live scores, "TV only" and copy as image keep working as today. No slowdown.
**Tests:** unit for the new size rule (busiest day fits, the width fills); e2e at 1920 × 1080: each game is one line, the
letters' and scores' measured size is 14px or more (or the reached size, written in the test), no scroll bar on a 13-game
and on the busiest day, the loser's contrast, the existing week-view and speed tests pass.

### CK-61 — League calendar: big nights and holidays stand out
**In short:** In the league's week, national TV games, Cup games, holidays and your own watch marks jump out, and a holiday says how many days away it is.
**Batch:** B
From the owner, 2026-12-11: "yeah holidays and stuff like that should be highlighted like oh look mlk day is 4 days from
now". The TV, Cup and watch-marks parts were proposed in chat for the same reason (the view is for planning the week)
and the owner did not object.
Needs CK-58 to CK-60 (same batch, built first) and reads the marks of CK-55 (Batch A, built before this batch).
- National TV games: the whole line is marked (a coloured bar at its left edge and a brighter line), not only the small
  "TV" pill. The pill and its hover stay.
- NBA Cup games: the line carries the Cup's colour the same way. The day's "Cup semifinals" / "Cup final" label stays.
- A holiday or relevant date (the list in `src/data/holidays.ts`) on screen: its whole column gets a soft highlight and
  its name in the column's header with the count from today: "MLK Day · in 4 days", "· tomorrow", "· today". A past one
  shows the name only. A click on the name opens that day's Slate (CK-36's rule).
- The next holiday or relevant date that is not on screen, when it is 14 days or fewer from today: one short note in the
  header row's free space (where the "1 week / 2 weeks" switch was), "MLK Day in 12 days". A click jumps to the week
  that starts on that day. Only the next one is shown; with none inside 14 days, nothing is shown. The header row does
  not get taller and nothing crosses its line.
- Watch marks (CK-55): a game's set marks show as their small icons at the end of its line, with the same words on
  hover. "Stay away" dims the line's teams the way it dims the card. Marks are set on the Slate only; here they are shown.
- A line can carry more than one of these at once (a Cup game on national TV that you marked) and stay one line.
**Tests:** unit for the day count (today, tomorrow, in N days, past) and for "the next one within 14 days"; e2e: a TV
line and a Cup line carry their marks, a week with a holiday shows the highlighted column and the count, the note shows
and jumps, the name opens the Slate, a marked game shows its icons, the header's height is unchanged.

### CK-62 — Matchup view: both teams' schedules at once
**In short:** Click the "@" of any game and see the two teams' schedules, one above the other on the same days, without opening each calendar.
**Batch:** C
From the owner, 2026-12-11: "i need a mode or something where i get to see 2 teams schedules of a specific game at the
same time so lets say the spurs and the celtics are playing i want to see both schedules at once without having to click
both calendars individually I UNDERSTAND THAT DEPTH OF A COMBINED CLAENDAR WILL BE SHORTER JUST TRY TO MAKE IT WORK FOR
A V1".
- The way in: a click on the "@" (or "vs") between the two teams of a game, everywhere the site shows a game (the
  league's list and calendar, the team's list and calendar, the Slate's cards, the Cup's schedule). Today the "@" does
  nothing; the other clicks stay (scores → the game's page, teams → the team's schedule). Hovering the "@" says "Both
  schedules".
- The screen: two lanes, one per team (the away team on top), over the same row of days, so a date is in the same
  column in both lanes. 14 days: the game's day with the 7 days before and the 6 after. Arrows move 7 days.
- The game that opened the view: its column is highlighted through both lanes. Other games between the same two teams
  in the 14 days get a lighter mark.
- A lane's cell is the team's calendar cell: the opponent with "vs" / "@", the score or the time, and the same marks as
  the team's calendar (B2B and its leg, 3-in-4, rest days, road trip / homestand, the opponent's fatigue). A day the team
  doesn't play is an empty cell, so rest is seen at a glance.
- At each lane's left: the team's logo, name and record; a click opens that team's schedule.
- The page has its own address (a reload and a shared link open the same two teams and game; back / forward work) and
  its own tab title ("SAS @ BOS — schedules").
- No scroll bar on the page (full-size window at 1920 × 1080 with the bookmarks bar on); the text is at least as large
  as the team's 2-weeks calendar.
- v1 stops here: it opens from a game only (no picking any two teams by hand), no month view, no list view.
**Tests:** unit for the 14 days around a game and for the days two teams share; e2e: a click on the "@" in the league's
list, the league's calendar, a team's calendar and a Slate card opens the view with the right teams, the game's column is
highlighted in both lanes, the arrows move 7 days, a reload keeps it, team clicks and score clicks go where they went
before, no scroll bar.

### CK-63 — Matchup view: the two teams' lists side by side
**In short:** The matchup view of CK-62 gets a List switch: the two teams' lists side by side, one row per day, so the same date is on the same line for both teams.
**Batch:** C
From the owner, 2026-12-11: "i want the 2 teams list mode that we just went through on the calendar mode but now on the
list mode", then, with a screenshot of a team's list: "two separate lines for both teams side by side here im fine with
some information being cut to make it work".
- Where: on the matchup view (CK-62), a "List | Calendar" switch. Calendar is CK-62's two lanes; List is this item. The
  way in is the same click on the "@". The address keeps the choice (reload, shared link, back / forward).
- The screen: one column of dates in the middle, the away team's list on its left, the home team's list on its right.
  One row per day, the same 14 days as CK-62 (the game's day, 7 before, 6 after); the arrows move 7 days.
- A team's side is that team's list row as it is today, cut to: the time, the team's own fatigue chips, the matchup
  with the score when played, the opponent's fatigue chips, the record and the streak. The road trip / homestand bar and
  label stay on that side's outer edge.
- Cut from the rows (they stay in the hover of the row): the game number (G25), the season-series chip (G1/2), the ↗
  link, the TV badge. The date is written once, in the middle column.
- A day a team doesn't play is the thin "Rest" row on its side, as in the team's list.
- The game that opened the view is one highlighted row across both sides. Other games between the same two teams in
  the 14 days get a lighter mark.
- Above each side: the team's logo, name and record; a click opens that team's schedule. Clicks inside the rows go
  where they go in the team's list.
- No scroll bar across the page and no smaller text than the team's list (full-size window at 1920 × 1080 with the
  bookmarks bar on). If a side still doesn't fit, cut the opponent's 3in4 / 4in6 / 6in9 chips first (their B2B and
  rest-days chips stay) and say so in the report.
**Tests:** e2e: the switch shows the two lists and the address keeps it over a reload; the same date is on the same
line on both sides; the opening game's row is highlighted across both; a rest day shows "Rest" on the right side only
when only that team rests; the arrows move 7 days; no sideways scroll bar at 1920 × 1080.

### CK-64 — The menu's second row in three zones: team left, date centre, view right
**In short:** The row under the main tabs is laid out like the row above it (team on the left, date in the middle, List | Calendar on the right), at the same height, with no big hole in it.
**Batch:** D
From the owner, 2026-12-11: "a better way of approaching this just redesigning that whole second line of the main menu";
on what is wrong: "it might be the dead space between the today button and the 2nd in the west ... i dont want to give
up more space for the menu"; on mock C: "i think this way works better yeah". Earlier the same day he asked for a
full-league button in the picker and had not seen the "All teams" button that is already there.
Reference: `docs/design/shots/2026-12-11-mock-C-row-three-zones.png` (team list, team calendar, league list, Slate, top
to bottom), against `2026-12-11-v-now-row.png`. The mock is a restyled screenshot: follow this text where they differ.
- Left: "All teams" and the team picker joined as one control (no gap, one outline). "All teams" has text as bright as
  the picker's, and is lit when the league is open, as today. Then "Injuries ↗" as a box in the same style, then the
  team's standing ("2nd in the West") as quiet text. Team pages only for the last two, as today.
- Centre: the date control (CK-65) and "Today". Its middle sits under the middle of the main tabs (Slate, Schedule, Cup,
  Standings) and does not move when the page changes.
- Right, against the right edge: "List | Calendar", and beside it "1 week | 2 weeks | Month" where the page has it. On
  the Slate the right side is empty.
- The selected tab in these switches is a blue tint with blue text, not a solid blue fill.
- One style for every control in the row: same height, same corners, same border.
- The "December 2026" at the right of the team's list goes (the date control already says it).
- Rules that stay: the header keeps its height (92px), nothing crosses the header's line, nothing wraps to a second
  line at 1920 × 1080, and the picker's panel is unchanged.
- Cup and Standings were not looked at in chat: leave their rows as they are, and say in the report how they look
  beside the new row.
- Add an entry to `docs/design/DESIGN_LOG.md` with a screenshot when it ships.
**Tests:** e2e at 1920 × 1080 on the team's list, the team's calendar, the league's list and the Slate: the header's
height is unchanged; the date control's centre is within 4px of the main tabs' centre and is the same on all four
pages; "List | Calendar" ends at the row's right edge; "All teams" has the picker's text colour on a team's page;
nothing in the row wraps.

### CK-65 — The date control is one box
**In short:** The arrows, the date and the calendar button become one box with a shorter date ("Sun, Dec 13"), with "Today" beside it.
**Batch:** D
**Answered (2026-12-11):** which look does the owner want? → the one in mock C (`docs/design/shots/2026-12-11-mock-C-row-three-zones.png`), picked with CK-64's layout.
From the owner, 2026-12-11, with a screenshot of the picker on "Tuesday, December 1, 2026": "this day picker has to
look better not in size necessarily but it doesnt look great".
- One box holding, in order: ‹, the date, ›, the calendar button. Thin lines between the date and the arrows; no box
  around each part. Each part does what it does today.
- A day is written short, without the year: "Sun, Dec 13". A month stays "December 2026"; other periods keep their
  text.
- "Today" is a separate box right after it, in the row's style, behaving as today.
- Same height as now. Everywhere the date control is shown (Schedule pages, the Slate, and any other page that uses
  the same control).
**Tests:** e2e: the arrows, the date and the calendar button share one outline; the league's list shows "Fri, Dec 11"
for 2026-12-11; the arrows, the calendar button and "Today" still change the day.
