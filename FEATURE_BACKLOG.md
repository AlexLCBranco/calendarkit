# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-117 — League week calendar: only B2B and 3-in-4 on a game's line
**In short:** In Schedule › Calendar for all teams, each game's line shows only the teams, the yellow B2B mark and the 3-in-4 mark; days of rest and the home and plane pictures are gone from the line.
**Batch:** A
Owner, 2026-12-19, on the week of Dec 18–24 ("this section of calendarkit is still trash maybe less information ... just the essentials just the b2b and the 3in4 thing no days rest and no plane/house images lets see how that looks"). It is a try: he judges it on the live site.
- src/components/LeagueWeekView.tsx only. Kept on a line, per team: the B2B chip (1st night and 2nd night looks as today) and the 3-in-4 chip. Taken off the line: the days-of-rest chips ("2d", "3d", "4d", since last game and until next), the home and plane pictures, and the longer stretch chips ("4in6", "6in9", "7in11"). Claude chat read "the 3in4 thing" as 3-in-4 only; the report says so, so the owner can ask for the longer ones back.
- Everything taken off stays in the line's hover, worded as today. TV, the live score, the note mark, the watch mark, selection and clicks are unchanged.
- The legend under the calendar lists only what is still drawn.
- Use the room: bigger team text and logos if the lines allow it without a day needing a scroll bar on the 15-game day (Dec 23) at the owner's full-size window. No other view changes (team calendar, lists, Slate keep their chips).
**Tests:** e2e on the Dec 18–24, 2026 week: no rest chip, no home or plane picture and no 4in6/6in9/7in11 chip in the week view; B2B and 3in4 chips still there; the hover still names rest days and home/away; the legend has no line for a mark that is not drawn; the team calendar still shows its chips.

### CK-118 — "Christmas Eve" is marked on Dec 24
**In short:** Dec 24 carries a "Christmas Eve" label wherever days are labelled, saying it is a day with no NBA games.
**Batch:** A
Owner, 2026-12-19: the empty Thu 24 column of the league week calendar "should have the christmas eve label its a day with no games". src/data/holidays.ts: add Christmas Eve (Dec 24 every year) as a date that matters, not as a federal holiday, with the sentence "Christmas Eve: the NBA plays no games tonight, everybody is at home". It shows everywhere a day's label shows (week view day head, team calendars, lists, Slate, CK-36 click to that day's Slate). If the feed ever has a game on Dec 24, the label stays and the sentence drops "plays no games". The header's countdown chip ("Christmas in 7 days") keeps counting to Christmas, never to Christmas Eve.
**Tests:** unit: bigDayOf gives "Christmas Eve" for Dec 24 in 2026 and 2027, with the no-games sentence when the day has no games; the countdown still targets Dec 25. e2e: the Thu 24 column of the Dec 18–24, 2026 week shows the label.

### CK-119 — The game menu button is a small chevron, not three dots
**In short:** The "⋯" button on a Slate card (the one that opens Player props and the injury links) becomes a small down arrow in a thin box; what it opens does not change.
**Batch:** B
Owner, 2026-12-19: "the 3 dots look bad"; he picked option A of five drawn in Claude chat. `GameMenuButton` (src/slate/gameLinks.tsx) and `.ck-game-menu` (src/slate/styles/slate.css), everywhere the button is drawn (the card's "@" cell, the marks column's top line, the kit the gauntlet loads).
- Idle: a chevron pointing down (an inline SVG, stroke in the muted text colour), centred in a box about 22×20px with a 1px border in the border colour and 6px corners. Hover and focus as today.
- Cold at tip-off (CK-16): the "❄" still replaces the icon, in the same box, with today's colour and tooltip.
- Keep the class, `data-game-links`, `data-testid` and the accessible name; no card or row grows; still never in a copied picture.
- For the gauntlet (GT-76): the chevron is the button's own child element, so a host can put a count before it with CSS (`::before`) and the box grows to the left of the logo without moving anything.
**Tests:** e2e: the button shows the chevron and no "⋯"; a cold game shows "❄"; the pop-up opens as before; a Slate card's width and height are the same as before the change. Unit: the kit still exports the button with `data-game-links`.
