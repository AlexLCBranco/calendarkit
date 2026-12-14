# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready


### CK-76 — A copied Cup table carries its day to the gauntlet
**In short:** When you copy the NBA Cup table as a picture and paste it on the gauntlet whiteboard, the whiteboard knows which day the table is from.
From the owner, 2026-12-14, for gauntlet GT-56 (answer "(a) CalendarKit day"): his page holding only a pasted Cup table ("NBA Cup · Group play, Through Wed, Nov 25") was dated by the day it was saved, as a picture keeps no day.
- "Copy as image" of the Cup group tables (`.ck-cup-capture`, CupView's standings) puts, next to the PNG, the table's day on the clipboard: its "Through" day (`cupStandings(...).through`, e.g. `2026-11-25`), or the day shown when no group game is played yet.
- In a format only the gauntlet reads, so pasting the picture anywhere else stays exactly as today (Slack, a document, an image editor get just the picture): a web custom clipboard format, e.g. `web application/x-gauntlet-day` with `{"gauntlet":"day","v":1,"day":"2026-11-25","what":"cup"}`. If the browser refuses the extra format, the picture is still copied alone (never a failed copy).
- Export the format's name and a reader from the kit, so the gauntlet uses the same spelling.
**Tests:** e2e: copy the Cup table → the clipboard holds the PNG and the day entry with the "Through" day; a browser that rejects the custom format still gets the picture.
