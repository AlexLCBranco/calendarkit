# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-110 — Team calendar: a live game shows only "LIVE" and the quarter
**In short:** In a calendar cell a game in progress reads "LIVE Q4", with no clock, so it no longer runs over the "G1/2" chip.
**Batch:** X
**What:** from the owner 2026-12-17, with a screenshot of a calendar cell (Homestand 1/5 · "LIVE Q4 4:54" printed over the "G1/2" chip · NYK 112 @ 111 NOP): "ON THESE JUST SHOW THE LIVE TEXT AND THE QUARTER NO NEED FOR THE EXACT TIME". In every calendar cell (team calendar at 1 week, 2 weeks and month, and the league calendar if it shows live games): the live badge reads "LIVE Q1" to "LIVE Q4", "LIVE HT" at halftime, "LIVE OT" / "LIVE 2OT"; no game clock. The score keeps updating as today. The badge and the series chip ("G1/2") never overlap: test with the longest badge ("LIVE 2OT") beside the longest chip. Slate cards, the lists and the floating live scores window keep the clock (he asked for the cells only).
**Tests:** unit: the badge text for each period, halftime and overtimes. e2e with a mocked live game in Q4 4:54: the cell shows "LIVE Q4" and no "4:54"; the badge's box and the series chip's box do not intersect at 1366 and 1920 px in the month and 2-week views.

### CK-111 — Shift + click selects games, the same as dragging a box
**In short:** Holding Shift and clicking games picks them one by one, and that selection can do everything a dragged box can (copy as one image and the rest), on every page that has the box.
**Batch:** Y
**What:** from the owner 2026-12-17: "clicking games on the calendar while holding shift should have the same powers as the marquee select thing everywehere". On every page where dragging a box selects games (the calendars, the lists, the Slate, Cup pages: list them in the report from the code): Shift + click on a game adds it to the selection, Shift + click on a selected game takes it out, and the selection looks and behaves exactly like one made by the box: same outline, same action bar with every action the box offers, Esc or a plain click on empty space clears it. The two mix: drag a box, then Shift + click to add or remove. A plain click without Shift keeps doing what it does today (opens the game, the team ...), and a Shift + click never follows the link under it or selects text. One piece of code for both ways, so a new box action reaches both.
**Tests:** e2e on the team calendar, the league list and the Slate: Shift + click three games shows the action bar with "3" and the same actions as a box around the same three; copying gives the same image size; Shift + click on one of them leaves 2; a Shift + click does not navigate; a box followed by a Shift + click adds to it.
