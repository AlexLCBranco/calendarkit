# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-77 — Team month calendar: the empty boxes show the days of the months next door
**In short:** In a team's month calendar, the empty boxes before day 1 and after the last day show the last days of the month before and the first days of the month after, with their games.
**Batch:** G
From the owner, 2026-12-14 (picture: Boston Celtics, December 2026; Sunday and Monday of the first row and Friday and Saturday of the last row are empty): "calendarkits calendar schedule mode showing the final and starting days of the next and previous month on the empty cells". He believed he had asked before; no item for it was found in this repo's lists or in the earlier chats searched.
- The grid (`TeamMonthGrid`) fills every box of its first and last week: in December 2026 that is Nov 29, Nov 30, Jan 1 and Jan 2. Each shows its day number and its game exactly like a normal box (time, matchup, score, chips, TV, Cup marks, homestand / road-trip label), but dimmed, so the shown month still reads first. The day number carries the short month on those boxes ("30 Nov", "1 Jan").
- Clicking a dimmed box's game does what a normal game click does. Clicking its empty part moves the calendar to that month.
- Homestand / road-trip counters and back-to-back bars that cross the month edge join up with the dimmed boxes instead of stopping at the edge.
- No extra rows: a month never gets taller than today. The page still fits without scrolling, and the size of the boxes of the shown month does not change. Before the season's first game and after its last, the dimmed boxes are simply empty with their number.
- "Today" in a dimmed box keeps today's outline (CK-74, CK-75). The copied image includes the dimmed boxes.
**Tests:** unit: the days a month grid shows for a month starting on Sunday, one starting on Saturday, December 2026, and the season's first and last month; e2e: December 2026 for BOS shows Nov 29, Nov 30, Jan 1, Jan 2 dimmed with the right games, the page height is unchanged against today's, and a click on an empty dimmed box moves the month.

### CK-78 — Stretch pop-up: green squares for wins, red for losses
**In short:** In the little window that shows a team's busy stretch (3in4, 4in6 ...), games already played are green if the team won and red if it lost.
**Batch:** H
From the owner, 2026-12-14 (picture: the row of squares "vs LAC · @ CLE · @ TOR · vs CHI · @ NOP · vs MIL · @ BKN", all one colour, one with the yellow outline): "put green for wins and red for losses on the games with results keep the others blue".
- A square of a finished game: green when that team won, red when it lost (the app's own win / loss colours). Games not played yet keep today's colour; rest days keep the dashed empty square; tonight's yellow outline stays.
- calendarkit has no hide-scores switch of its own, but the gauntlet's Slate widgets do: give each coloured square a `data-result="win"` / `"loss"` attribute and take the colour from it, so the gauntlet can switch the colours off while scores are hidden (gauntlet GT-59).
- Same in every place this pop-up opens (Slate, lists, calendars) and so in the gauntlet's Slate widgets after the next package update. rotationkit gets the same change as RK-19.
**Tests:** unit: colour for win / loss / not played / rest; e2e: a stretch with a win, a loss and a game to come shows green, red and today's colour, and the two played squares carry `data-result`.

### CK-79 — Zoom on any stretch of a team's schedule
**In short:** In a team's calendar, drag a box over any run of days (up to 14) and the page shows only those days as big cells with more on each game.
**Batch:** I
From the owner, 2026-12-14: "i need a feature on calendarkit where i get to marquee select games of a team and i get to view that specific stretch in more detail", then: "bigger cells with more information where i can focus on a stretch specifically that isnt round for whatever reason it essetially gives the user the option of making any stretch round but therre would obviously be a cap". The calendar only offers 1 week, 2 weeks or a month (`teamSpan`); this adds a span the owner cuts himself. Cap of 14 days: "ok". What the cells add: "gimme a v1 on the website and ill see if i need more information", so the list below is a first version, expected to change.
- **Picking:** in a team's calendar (any span), the marquee (`selection.ts`) over two or more day cells shows "Zoom on these days" next to "Copy as image". The stretch runs from the first to the last day touched, rest days included. More than 14 days: the button is greyed and says "14 days at most".
- **The zoomed view:** only those days, in order, as one neat grid that fills the page with no scrolling and no empty cell where it can be avoided: up to 7 days one row; 8 to 14 days two rows (8 → 4 + 4, 9 → 5 + 4, 10 → 5 + 5, 11 → 6 + 5, 12 → 6 + 6, 13 → 7 + 6, 14 → 7 + 7). Each cell is headed by its weekday and date ("Thu 10 Dec"), since the columns are no longer weekdays. The header says the team and the range ("BOS · 10 to 22 Dec · 13 days · 7 games") with "Back to month".
- **A game cell** shows everything a month cell shows today (time or score, matchup, chips, TV, Cup marks, homestand / road-trip label, today's outline), bigger, plus what today sits in hovers: the opponent's record and streak; the opponent's own back-to-back / busy-run chip; which game of the season series it is (G2/4); and the distance travelled since the team's previous game, if the app already has that number for its map (if it does not, leave it out and say so in the report: no new data source).
- **A rest-day cell** stays in the grid: "Rest" with which day off it is ("day 2 of 3").
- Hovers and clicks work as in the month view. Back-to-back bars and homestand / road-trip counters join across cells and rows.
- The zoomed stretch has its own address (team, first day, last day), survives a reload, works with the back / forward arrows, and "Copy as image" copies it. ← / → move the same-length window one day earlier / later.
- Speed: nothing new is fetched; the perf guard passes.
**Tests:** unit: the row split for 2 to 14 days; a stretch crossing a month edge; the day count and game count in the header. e2e: drag over 10 days of BOS → 2 rows of 5, no page scroll, a cell at least twice as wide as a month cell; a game cell shows the opponent's record and the series game; 15 days → button greyed; reload keeps the stretch; "Back to month" returns to the same month; copy as image holds all 10 cells.
