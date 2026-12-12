# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-67 — Slate marks can be set on the whiteboard
**In short:** Nothing changes on the Calendar site: the whiteboard's NBA Slate gets the same clickable eyes and marks menu as the Slate page.
From the owner, 2026-12-12, for gauntlet GT-41 ("CalendarKit first"): the whiteboard draws each card's note with the
kit's live copy (`SlateCopy editNotes`, `NoteLive`), which shows the set marks as icons only (`MarksStatic`): there is
no faint eyes button and no menu, so marks can't be set on the whiteboard.
- In `NoteLive` (only there: copied images keep `MarksStatic`, set marks only), the marks spot is clickable as on the
  Slate page: faint eyes when no mark is set, the set marks' icons otherwise; a click opens the same menu, saved the same
  way (the note's `marks`). It sits where the copy shows the marks now (under the label and ⇄), and no card grows.
- The menu works inside a host that draws the Slate scaled (the whiteboard puts `transform: scale()` on the widget and
  on its own canvas, which makes `position: fixed` relative to that box): it opens next to the spot, inside the window,
  drawn at `--slate-pop-scale` (CK-66; none = 1), the same rule as the hover popups.
- Escape, a click outside and a scroll still close it. Pressing the spot or the menu never opens the note for typing.
- The Calendar site's own Slate is unchanged. The kit's API version stays the same (adding is fine).
**Tests:** e2e on the kit's live copy: the faint eyes show on a card with no marks; set and clear each mark from the
menu; a reload keeps them; inside a box with `transform: scale(0.5)` and `--slate-pop-scale: 0.5` the menu is half
size, next to the spot and fully inside the window; a copied image still shows set marks only.
