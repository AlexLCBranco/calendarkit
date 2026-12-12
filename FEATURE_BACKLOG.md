# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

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
