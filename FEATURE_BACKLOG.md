# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-55 — Slate: mark a game with the eyes, stay away and more
**In short:** Each game on the Slate gets small buttons to say "I'll watch this", "I watched it", "stay away" and a few more, and the marks stay on the game.
**Batch:** A
From the owner, 2026-12-10, with a screenshot of two Slate cards (one with the note "stay away"): "i need a cartoony
clever eyes icon on the slate that i can select to explicit say that i watched/plan to watch this game either live or
recorded i feel like theres a lot of potential here that im not seeing u can be really creative here", and "there
should be an inverse of the watch thing on the slate like a stay away button buttons like that have a lot of potential
im open to sugestions like 2h watch or 4q watch or th 1 bet on this game and those buttons probably under the switch
description button".
- A column of small mark buttons on each Slate card, under the switch-description button (⇄). Three buttons:
  - Eyes (a drawn, cartoon pair of eyes, our own icon, not an emoji). A click opens a tiny menu: "Will watch live",
    "Will watch recorded", "Watched live", "Watched recorded", and for the "will watch" ones a second choice "whole game ·
    2H only · 4Q only"; "Clear" removes it. The eyes look different per state so it reads at a glance: open and
    outlined = planned, filled with a tick = watched, a small "REC" dot = recorded, "2H" / "4Q" written under them.
  - Stay away (a crossed circle). On: the card's team names and odds dim a little and the icon turns red. It does not
    touch the eyes: a game can be watched and stayed away from.
  - One bet (a target). On: marks "the one bet on this game".
- An unset button is faint, a set one is bright; every button has a hover text.
- Marks are saved per game in the same place and way as the game's notes (so they follow the game everywhere: Slate,
  the gauntlet's widget once gauntlet GT-41 is built, the backup of notes), and survive a reload.
- The Slate's top bar shows a count per mark in use ("eyes 3 · stay away 2 · one bet 1"); a click on a count shows only
  those games, a second click shows all again.
- "Copy as image" draws the set marks (not the faint unset ones).
- Card size does not change (owner's rule): the buttons use the space under ⇄. No slowdown: marks are read with the
  notes, no extra request.
- This is a first design the owner will judge live; keep the list of marks in one place in the code so marks are easy
  to add or rename.
**Tests:** unit for the mark states and the filter; e2e: set each mark, reload keeps it, the menu's every choice, the
count and its filter, stay away dims the card, copy as image shows set marks only, the card's size equals the size
before, the existing Slate speed tests pass.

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
