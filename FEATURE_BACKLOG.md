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
