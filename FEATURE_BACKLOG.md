# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-82 — The selection box can start outside the games
**In short:** Dragging a box to select games works when the drag starts in the empty space beside, above or under the list, not only on the list itself.
**Batch:** K
From the owner, 2026-12-15 (screenshot of a Team List): "the marquee feature has to work outside of the list here cause the marquee usually starts away from the list".
Today `useMarqueeSelection` (`src/components/selection.ts`) only hears a press on the box that holds the rows, so a drag that starts in the page's empty margin does nothing.
- A drag may start anywhere in the page below the header: the margins left and right of the content, the gaps between rows, the space under the last row and under "Load more games". The box selects every game it touches, as now.
- In every view that has the selection (team list, team calendar, league list, league week, Slate, Cup schedule).
- A press on a button, link, field, note or scroll bar is never the start of a box. A plain click on empty space still clears the selection.
- No slower: nothing is re-drawn while the box moves except the box and the lit rows.
**Tests:** e2e: start a drag 40 px left of the list and end it inside: the games touched are selected; start under the last row and drag up: same; start on "Load more games": no box; the "n games selected" bar counts right.

### CK-83 — "Zoom on these days" from the Team List too
**In short:** After selecting games in a team's List, the bar offers "Zoom on these days", as the Calendar already does.
**Batch:** K
From the owner, 2026-12-15 (screenshot: Team List, 7 games selected, the bar shows only copy and ×): "wheres the new view stretch feature". CK-79 (v1.133.0) put the zoom on the Team Calendar only; he looked for it in the List.
- The Team List's "n games selected" bar gets the same "Zoom on these days" button, on the same rule (2 to 14 days from the first to the last selected game; outside that the button is greyed with the reason in its tooltip).
- It opens the same zoom view (CK-79) for those days; "Back" returns to the List with the same month and scroll place, not to the Calendar.
**Tests:** e2e: in a Team List select games 9 days apart, press the button: the zoom view shows those days; Back lands on the List; a 20-day selection greys the button.
