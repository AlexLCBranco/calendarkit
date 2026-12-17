# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-105 — Zoom on a stretch: the date box shows the whole range
**In short:** With a stretch of a team's schedule zoomed (CK-79), the date between the ‹ › arrows shows the full range ("Dec 21, 2026 – Jan 3, 2027"), no longer cut on both sides.
**Batch:** W
**What:** bug, from the owner 2026-12-17 with a screenshot ("needs more space here in the new stretch section its glitched"): the box between ‹ and › reads "c 21, 2026 – Jan 3, 20", the text cut at both ends. The date control (CK-65) was sized for one day or one month and the range is longer. Reproduce first on a 14-day zoom that crosses a year (Dec 21 – Jan 3). Fix: the box grows to fit the range, inside the menu's second line (CK-64: three zones, same height, nothing crosses the header line, the line does not get taller). If the full text cannot fit at 1366 px wide, shorten the text, never clip it: drop the first year when both years are the same ("Dec 8 – Dec 21, 2026"), then short form ("Dec 21 '26 – Jan 3 '27"). The arrows stay right beside the text on both sides.
**Tests:** e2e: zoom on 2, 7 and 14 days, one range inside a month, one across two months, one across two years, at 1366 and 1920 px wide: the label's scrollWidth is not larger than its clientWidth, it has no ellipsis, and the menu line's height is the same as without a zoom.

### CK-106 — A small note mark on every game that has a note, anywhere a game is shown
**In short:** Any game you wrote a note on gets a small "N" mark wherever that game appears (team calendar, lists, zoom, pop-ups, Spots); hover it to read your PRE / LIVE / POST notes, click to pin and edit.
**Batch:** W
**What:** from the owner 2026-12-17 ("i need the option of seeing my notes on whatever way a game is being displayed, could be a small n for notes ... i just want to see my notes from a game in november with the same pre live and post thing, be creative"). Today the notes (PRE / LIVE / POST, one text each per game) only show on the Slate. Build one shared mark component, used everywhere a game is drawn outside the Slate card itself:
- Where: team Calendar cells (month, weeks), team List rows, league List rows, the zoom (CK-79), the two-schedules views (CK-62, CK-63), the season-series pop-up squares, the busy-stretch / road-trip pop-up squares, the streak pop-up's games, the Cup group squares and Cup schedule, the Spots page. If a place has no room for the mark, the game's hover there gets a "Notes" line instead; list every place handled in the report.
- The mark: a small "N" in a soft box, shown only when the game has text in at least one of the three spaces. A game with no note shows nothing (no empty mark; cells stay clean). It never makes a cell, row or square bigger. The mark shows which spaces are filled without a hover: three tiny dots under or beside the N (PRE, LIVE, POST), a filled dot for a space with text.
- Hover: a pop-up with the game's line on top (date, "BOS 113 @ 121 DET", score if final) and the filled spaces under it, each with its label (PRE / LIVE / POST), in that order, whole text, scrolling inside the pop-up if very long. Empty spaces are not listed.
- Click: pins the pop-up (CK-88 rule) and the texts become editable in place, with the same save rule as the Slate (click away saves). A pinned pop-up also has the three labels as buttons so an empty space can be written there. The text is the same one the Slate and the gauntlet's Slate widget show (one store, src/components/notes.ts): an edit in one place shows in the others.
- Adding a first note from these views: the game's existing hover / pop-up gets a small "+ note" at its end, which opens the same pinned pop-up. No always-visible "+" on games without notes.
- A setting "Note marks: on / off", on by default, next to "Hide scores"; with "Hide scores" on, the pop-up's top line hides the score like everywhere else.
- Speed: reading which games have notes must be one lookup built once per page, not one storage read per game; no visible slowdown on the month view or the league list.
- Copied pictures (copy as image) do not include the marks.
**Tests:** unit: the mark's three dots for every mix of filled spaces; a game with only blank text has no mark. e2e: write a PRE and a POST note on the Slate for one game, then the mark shows on that game in each place listed above; hover shows PRE and POST and not LIVE; click, edit POST, click away, the Slate shows the new text; "+ note" on a game without notes creates one; setting off hides every mark; a team month's cell heights are identical with and without marks.

### CK-107 — "Notes" page: every game you wrote on, in one list
**In short:** A new "Notes" page lists every game that has a note, newest first, with the PRE / LIVE / POST text right there, so a note from a November game is two clicks away.
**Batch:** W
**What:** proposed by Claude chat on the owner's "be creative" (2026-12-17), built on CK-106's lookup. A page reached from the main menu's second level (not a new first-level tab: the owner wants the menu small) and from a "All my notes" link at the foot of every CK-106 pop-up.
- One block per game, newest first, grouped by month with the month name as a heading: the game's line (date, teams with logos, score if final and not hidden), then the filled spaces with their labels, whole text, no box with its own scrollbar here (the page scrolls up and down only, CK-95).
- Filters on one line: team (the normal team picker; a team shows its games home and away), month, and which space (All / PRE / LIVE / POST). A search box finds a word inside the notes and highlights it.
- Clicks follow the site's rules: team names and logos open that team's schedule, the game line opens that day's Slate with the game's card in view, texts are editable in place (click away saves).
- A count on top ("43 games with notes"). No notes at all: one plain line saying notes are written on the Slate, with a link there.
- Not in copied pictures; nothing here leaves the browser.
**Tests:** unit: grouping and newest-first order; the three filters and the search, alone and together. e2e: notes on three games in two months and two teams, the page lists them in order; team filter, space filter and search each narrow it; editing a text here shows on the Slate; the page never scrolls sideways at 1366 px.

### CK-108 — Slate card: the ⇄ and the eyes line up
**In short:** The two small marks at the edge of a Slate card (the ⇄ and the eyes under it) sit exactly one above the other, same size, on every card.
**Batch:** X
**What:** bug, from the owner 2026-12-17, with a small screenshot of a card's corner (a faint mark with the eyes under it, off to one side): "fix the alignment on these". Reproduce on the Slate page and inside the gauntlet's Slate widget (the owner works there), on a card with the eyes unmarked, marked "will watch", marked "recorded" (with the REC dot) and "watched" (with the tick): in every state the eyes are centred under the ⇄ (same centre x, 1 px tolerance), the gap between them is the same on every card, and the REC dot and the tick do not push the eyes sideways. Also check a highlighted card (a Spots click outlines it) and a card with notes shown. If the cause is the widget's scale in the gauntlet, fix it in the package here so both places get it.
**Tests:** e2e: for the four states, the centre x of the ⇄ and of the eyes differ by at most 1 px on every card of a 9-game night; the same at widget scale 0.6 and 1.6 (the scale used by the gauntlet embed test).

### CK-109 — Spots: the stretch pop-up shows the games in its squares
**In short:** On the Spots page, the pop-up of a stretch, road trip or homestand shows each game in its square (opponent, home or away, score or time), as the same pop-up does elsewhere.
**Batch:** X
**What:** bug, from the owner 2026-12-17, with a screenshot of Spots (Wed Dec 16, the pop-up "Homestand · game 3 of 3 · Sun, Dec 13 – Wed, Dec 16" showing four squares, three filled purple and empty, one dashed for the day off): "games are not appearing in here on the new section". Claude chat's reading, to confirm by reproducing: the squares carry no game. Compare with the same pop-up on a team's calendar and on a Slate card for the same team and day; on Spots every square of a game day must show what those show (opponent with "vs"/"@", the score with W/L once played or the time before, the current game outlined), a day off stays an empty dashed square, and a click on a square opens that game (hoopsjunkie, the usual rule). Check all the pop-ups on Spots while there (B2B, 3in4 / 6in9 / 7in11, road trip, homestand, rest, miles) and fix any that differ from their twin elsewhere. If the reproduction shows something else is missing than the squares' content, fix that and say in the report what it was.
**Tests:** e2e: on a fixed date, the homestand pop-up on Spots has the same text in each square as the homestand pop-up on that team's calendar; no game-day square is empty; a click on a square has the game's link.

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
