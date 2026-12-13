# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-69 — Neutral-court games: "N" where the "@" is
**In short:** On a game played on a neutral court, the "@" between the two teams becomes an "N", because it is nobody's home court.
**Batch:** E
From the owner, 2026-12-13 (picture: Slate card Spurs @ Celtics, chip "Neutral · Hinkle Fieldhouse"): "the n for neutral should go where the @ is cause its nobodys home court".
- Everywhere the app writes "@" or "vs" for a game that is on a neutral court (Slate card first, then lists, calendars, popups, the copied image), write "N" in that same spot, same size and place, so nothing moves.
- The "Neutral · <arena>" chip stays. The tooltip on the "N" says "Neutral court: nobody is at home".
- The Slate widget in gauntlet gets it through the package.
**Tests:** unit: a neutral game gives "N", a normal one "@" / "vs"; e2e: a neutral Cup game's Slate card shows "N" and no "@".

### CK-72 — Slate card: bigger eyes, starting a little above the note
**In short:** The eyes mark on a Slate card is a little bigger and sits a little higher, starting just above the note box.
**Batch:** E
From the owner, 2026-12-13 (picture: the eyes mark under the "PRE" chip and the swap button): "eyes gotta bea little bigger and start from a little over the description".
- The eyes mark (`MarksSpot`, 18px today): about 24px. Its top edge starts a few pixels above the top of the note box, not level with it. The card's height and the other marks' places do not change.
- Same in the gauntlet widget and in the copied image. footykit has its own copy: footykit FK-127.
**Tests:** e2e: the eyes mark is at least 22px wide and its top is above the note box's top; card height unchanged against a card without the mark.

### CK-73 — Underdog NBA link inside the Slate itself
**In short:** The Underdog NBA link is part of the Slate, so it also shows on the Slate widget on the whiteboard.
**Batch:** E
From the owner, 2026-12-13: "underdog twitter link on the slate directly so it appears on the gauntlet".
- Today the link (`UNDERDOG_URL`, CK-54) is drawn by the site's page (`SlateView`), so the gauntlet widget does not have it. Move it into the Slate kit's own header so every place that shows a Slate has it, in the same spot. One link per Slate, not one per card.
- Not in the copied image. Opens in a new tab. The combined NBA + football Slate in gauntlet shows it on the NBA part.
**Tests:** e2e: the kit's demo page (the widget build) shows the link with the right address; the site still shows it once, not twice.

### CK-70 — Past seasons in the season-series popup open the game's own page
**In short:** Clicking a game from a past season in the season-series popup opens that game's page, not the page of every game played that day.
**Batch:** F
From the owner, 2026-12-13 (picture: ATL – POR, 2025-26, two meetings): "the past seasons feature directs me to that days slate page on league pass i need to be directed to the actual game page".
- Find the address of one game's own page for past seasons (the NBA game id is in the schedule data) and use it for every past-season square. Check it by hand on 5 real past games from 2 seasons before shipping, and write the checked rule next to the code, as was done for the hoopsjunkie links.
- If no address for a single game can be built for some season, stop and report; do not keep the day page silently.
**Tests:** unit: the address rule on the 5 checked games; e2e: a past-season square's link is a single-game address.

### CK-71 — The name "CalendarKit" is a link to the start page
**In short:** Clicking the name "CalendarKit" at the top takes you to the page the app opens on.
**Batch:** F
From the owner, 2026-12-13 (picture: the "← →" arrows and the name): "this name should be clickable and direct me to the default calendarkit page".
- The name in the header is a link to the default page (the league schedule, today), from every page. No underline on hover; the pointer changes. It counts as a step for the ← / → arrows.
**Tests:** e2e: from Standings and from a team calendar, clicking the name lands on the default page; ← goes back.

### CK-74 — Team calendar: today stands out more than a TV game
**In short:** In a team's calendar, today's box is the one you see first; TV games are still marked, but quieter.
**Batch:** F
From the owner, 2026-12-13 (picture: Cavaliers, December 2026): "at first glance the tv game cells are more highlighted then the today cells i dont know if the solution is highlighting the today cells more or highlighting the today cells less".
Claude's pick, he judges it live: both.
- TV games: drop the filled teal background and the thick teal border. Keep the "TV" chip and add only a thin teal line on the cell's left edge.
- Today: a 2px bright outline plus the day number in a filled chip, also when today has no game. Nothing else on the page may be brighter than today's outline.
- Same rule in the 1-week and 2-week views.
**Tests:** e2e: today's cell has the outline and the filled day number with and without a game; a TV cell has no filled background.

### CK-75 — "Today" changes at 6 in the morning, not at midnight
**In short:** The app keeps treating last night as "today" until 6:00 in the morning, so the day does not jump while NBA games are still being played.
**Batch:** F
From the owner, 2026-12-13 (picture: 00:20 on 13 Dec, box 13 already marked as today while CLE – GSW of the 12th was live): "calendar should only switch the date if the nba day is over so lets say like 6 am my time".
- One function for "today" used by the whole app: before 06:00 local time it is yesterday's date. Today's outline, the day the app opens on, the "Today" button and the Slate's default day all use it.
- The gauntlet Slate widget's "today" too (through the package).
**Tests:** unit: 05:59 gives yesterday, 06:00 gives today, across a month end; e2e with the clock set to 00:20: yesterday's cell is today.
