# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-83 — "Zoom on these days" from the Team List too
**In short:** After selecting games in a team's List, the bar offers "Zoom on these days", as the Calendar already does.
**Batch:** K
From the owner, 2026-12-15 (screenshot: Team List, 7 games selected, the bar shows only copy and ×): "wheres the new view stretch feature". CK-79 (v1.133.0) put the zoom on the Team Calendar only; he looked for it in the List.
- The Team List's "n games selected" bar gets the same "Zoom on these days" button, on the same rule (2 to 14 days from the first to the last selected game; outside that the button is greyed with the reason in its tooltip).
- It opens the same zoom view (CK-79) for those days; "Back" returns to the List with the same month and scroll place, not to the Calendar.
**Tests:** e2e: in a Team List select games 9 days apart, press the button: the zoom view shows those days; Back lands on the List; a 20-day selection greys the button.
