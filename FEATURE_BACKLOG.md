# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-84 — Zoomed days: the holiday label no longer covers "Same arena since…"
**In short:** In the zoomed view of a team's schedule, a day with a holiday label (like "Christmas" on 25 Dec) shows the label and the "Same arena since…" line without one covering the other.
**Batch:** L

**Why:** The Batch K session (2026-12-16) noticed this in the CK-79 zoom view and left it: in a zoomed day box that has a big-day label, the label overlaps the "Same arena since…" line. It saw it on 25 Dec ("Christmas"). Noted in `REPORTS.md` under "Batch K: CK-82, CK-83".

**What changes:**
- First reproduce it: open a team's zoom on a stretch that includes a day with a big-day label and a game whose box shows "Same arena since…" (25 Dec 2026 is the reported case). If it can't be reproduced, build nothing, add a `Blocked:` line saying what was tried, and stop.
- In a zoomed day box, the big-day label and every other line of the box (the "Same arena since…" line included) never overlap, in the one-row and the two-row zoom, and whether the zoom was opened from the Calendar (CK-79) or the List (CK-83).
- No text is removed and no text gets smaller than it is today to make room. How the room is found (where the label sits) is the builder's choice; say which in the report.
- Days without a big-day label look exactly as they do now.

**Tests:**
- An end-to-end test that opens a zoom containing a big-day-label day with a "Same arena since…" line and checks that the two boxes on screen do not intersect, at 1280 and 1920 wide, for 2 days and for 14 days. It must fail on v1.137.0.
- The same check over every big-day label the app has, so another label can't bring the overlap back.

**Estimate:** build ~15-25 min, suite as usual. This is a guess.
