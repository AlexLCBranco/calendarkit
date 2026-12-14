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

## Held (needs the owner's "go"; never built from "build the backlog")

### CK-79 — Drag a box over a team's games to study that stretch
**In short:** In a team's schedule, drag a box over a run of games and open a panel that breaks that stretch down.
From the owner, 2026-12-14: "i need a feature on calendarkit where i get to marquee select games of a team and i get to view that specific stretch in more detail this will be a complicated feature i think i dont know it should really work exactly yet".
Held: he does not know yet how it should work. What follows is Claude's proposal, to be changed by him before any "go".
- The marquee that exists today (drag a box, copy the games as one image) gets a second button on a team's list and calendar: "Look at this stretch".
- It opens a panel for the chosen games, from first to last day: how many games in how many days; home / away count; back-to-backs and 3in4-style runs inside it; rest days between each pair of games; miles travelled and the route on the map; each opponent's record, streak and whether the opponent is on a back-to-back; national TV and Cup games; and, for games already played, the team's record and points for / against in the stretch.
- The stretch has its own address, so it can be opened again, and "copy as image" works on the panel.
**Open questions for the owner:** which of these numbers matter, and what is missing? Should two teams' stretches be compared side by side?
