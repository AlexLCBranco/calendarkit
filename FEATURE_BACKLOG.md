# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-55 — Slate: mark a game with the eyes, stay away and more
**In short:** Each game on the Slate gets one small spot, under the switch-description button, where you mark "I'll watch this", "I watched it", "stay away" and a few more.
**Batch:** A
From the owner, 2026-12-10, with a screenshot of two Slate cards (one with the note "stay away"): "i need a cartoony
clever eyes icon on the slate that i can select to explicit say that i watched/plan to watch this game either live or
recorded i feel like theres a lot of potential here that im not seeing u can be really creative here", and "there
should be an inverse of the watch thing on the slate like a stay away button buttons like that have a lot of potential
im open to sugestions like 2h watch or 4q watch or th 1 bet on this game and those buttons probably under the switch
description button".
**Answered (2026-12-10):** "imma need a smooth design here that doesnt increase the size of the cards or the slate in
general just use that dead space under the description switcher button", and on the other marks: "these should also be
on that space so i have clashing stuff". So everything lives in that one dead space, and nothing grows.
- The spot: the dead space under the switch-description button (⇄) on each card. Measure it first; the design must fit
  it as it is. The card, the note and the Slate keep their exact sizes (a test compares before and after).
- Because several marks share one small spot, the spot holds one thing: the game's marks drawn as tiny icons, and a
  click on the spot opens a small menu that floats over the card (it takes no room) where marks are set and cleared.
  - No mark set: a single faint pair of cartoon eyes (our own drawn icon, not an emoji). That is the whole footprint.
  - Marks set: their icons, bright, side by side, at most three shown; with more, the third place is "+1".
  - Hovering the spot says the marks in words ("Will watch live · 2H only · Stay away").
- The marks in the menu (one click each, a second click clears):
  - Watch, one choice of: "Will watch live", "Will watch recorded", "Watched live", "Watched recorded". For the two
    "will watch" ones, a second choice: "Whole game · 2H only · 4Q only". Drawn as the eyes: open and outlined =
    planned, filled with a tick = watched, a small dot = recorded, "2H" / "4Q" as tiny letters on them.
  - Stay away (a crossed circle, red). It also dims the card's team names and odds a little. It does not touch the
    eyes: a game can be watched and stayed away from.
  - One bet (a target): "the one bet on this game".
- Marks are saved per game in the same place and way as the game's notes (so they follow the game everywhere: the Slate,
  the gauntlet's widget once gauntlet GT-41 is built, the notes' backup), and survive a reload.
- Counts ("eyes 3 · stay away 2 · one bet 1", a click shows only those games, a second click shows all) go inside the
  Slate's existing top bar only if they fit in its free space; they never add a row or make the Slate taller or wider.
  If they do not fit, leave them out and say so in the report.
- "Copy as image" draws the set marks, not the faint unset eyes.
- No slowdown: marks are read with the notes, no extra request. Keep the list of marks in one place in the code so
  marks are easy to add or rename.
**Tests:** unit for the mark states, the "+1" rule and the filter; e2e: the card's and the Slate's sizes equal the sizes
before with no mark, one mark and four marks; set and clear each mark from the menu, reload keeps it, hover text, stay
away dims the card, copy as image shows set marks only, the existing Slate speed tests pass.

### CK-56 — Slate notes: colour or style only the words you selected
**In short:** In a game's note, select a few words and make just those red, bold and so on.
**Batch:** A
From the owner, 2026-12-10, with a screenshot of Slate notes (one with words typed in capitals to stand out): "i should
get the option of changing the color and other forms of changing the text inside the slate ... not just the full text
but like a portion of the text that i select with the cursor and find a way of doing that for the slates of claendarkit
and footykit".
- While writing a note, selecting part of it shows a small bar above the selection: colour (a short fixed row: white,
  red, yellow, green, blue, grey), bold, italic, underline, strikethrough, highlight. Only the selected words change.
- The note keeps its fixed size and its own scroll bar. Saving on click-away stays.
- Notes written before this item open unchanged (plain text is still a valid note). The pregame, live and postgame
  spaces each keep their own styled text.
- The same styled note shows in the Slate widget on the gauntlet (gauntlet GT-41) and in "Copy as image".
- Keep it light: no heavy editor library if the styling can be done without one; the Slate speed tests must still pass.
**Tests:** unit for reading old plain notes and for saving / reading styled ones; e2e: colour two words, reload → kept,
rest untouched; each button; click-away saves; an old note still opens; copy as image shows the colours.

### CK-57 — The name is written "CalendarKit"
**In short:** Everywhere the site shows its own name it reads "CalendarKit", with the two capital letters.
**Batch:** A
From the owner, 2026-12-10, about backlogkit BL-46 ("should be written like BacklogKit low caps feels stupid"): "that
should be a standard for all apps with like first letter caps in that situation and if theres a secondary letter that
deserves caps do that too".
Today: the browser tab reads "calendarkit — NBA schedule" (`index.html`) and "calendarkit — Slate part" (`slate.html`).
- The browser tab's titles (the two files above and `pageTitle`), the header and any other text the owner reads say
  "CalendarKit".
- Nothing in addresses, file names, the repo name, package names or storage keys changes.
**Tests:** unit for the page titles; e2e: the tab title on the schedule and on the Slate starts with "CalendarKit".
