# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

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
