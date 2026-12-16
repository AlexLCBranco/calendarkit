# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-101 — Slate page: use the empty space at the right
**In short:** The empty band at the right of the Slate's three columns gets something useful instead of nothing.
**Batch:** S
From the owner, 2026-12-16 ("the dead space at the right side of the slate is kinda ugly … gimme some options"). The cards keep their size (owner, 2026-11-21) and the grid stays at the left (owner dislikes centred layouts, 2026-10-30). The space under the games fills when notes are shown; nothing is planned for it.
**Unblocked (2026-12-16):** calendarkit CK-100 shipped (v1.148.0)
**Answered (2026-12-16):** What goes in the space at the right of the Slate: A) tonight's Spots, short version (the chips with counts and the teams under each; needs CK-100), B) the map of the night's games (arenas lit, B2B travel drawn), C) both, Spots on top and the map under it, or D) leave it empty? → C, both, "for now" (the owner said the map does not make sense to him yet; he will judge it on the site).
- The panel fills the band from the Slate's first row down, on the site's Slate page only (not the widget, not the copied image). Top: Spots, short: the same six count chips as the Spots page, each with its teams' codes under it (a chip with 0 is greyed, no teams); a click on a chip outlines that chip's cards on the Slate, a second click clears; "All Spots ›" opens the Spots page on that day. Under it: the map of the night's games, as wide as the band, the night's arenas lit and the B2B travel drawn, hover a dot for the game.
- The band's width changes: about 360 px with notes shown, about 180 px with notes hidden once CK-91's wider cards are in. The panel must work at both. Under 170 px, or when Spots and the map together are taller than the room, the map is dropped first; under 140 px the panel is not shown.
- The cards keep their size and place; the page gets no new scrollbar.
**Tests:** e2e at 1920 wide: the panel fills the band, the cards' size and position match the reference; with notes hidden (narrow band) the panel still shows and nothing overlaps; a chip click outlines its cards; under 140 px the panel is not shown.

### CK-103 — Share: one button for a link or a picture of exactly what is on screen
**In short:** A Share button on every page gives a link that opens the same view for anyone, or the view as a picture, in one click.
**Batch:** U
From the owner, 2026-12-16 ("the share button on calendarkit is gonna be very important … it has to be very smooth and convenient, we really gotta get this right"). Meant for the public site as much as the owner's. The page address already carries the open view, and "Copy as image" exists; this puts both behind one obvious button.
**Answered (2026-12-16):** is this first version right, yes or what changes? → Yes, build it as written. The owner does not know yet what he wants from sharing, only that the feature has to exist; this is a first version he will change after using it.
1. Header: the Copy icon becomes a "Share" button with a label. One click opens a small menu: "Copy link", "Copy picture", "Save picture". On a phone a fourth line, "Share…", opens the phone's own share sheet with the picture and the link. After a click the line turns into "Copied ✓" for two seconds; no pop-up to dismiss.
2. The link opens exactly the view: section, team, day or month, List / Calendar and span, zoomed days, the Cup page, the Standings season, the two-schedules pair, Spots and its filter. Nothing personal is ever in it (no notes, no marks, no bets, no scenario). A link to a day far in the past or future opens that day, not today.
3. One game: every game card and row gets the same menu from its ↗ spot ("Copy link to this game's night", "Copy picture of this game").
4. A selection (the box dragged over games) keeps "Copy picture" and gains "Copy link": the link opens the same view with those games outlined.
5. Pictures made by Share carry a thin strip at the bottom with the site's name and address, so a picture posted somewhere leads back. Off on the owner's own site by default (his pictures go on the whiteboard), on for the public site.
**Tests:** e2e: Copy link on six different views → opening the copied address in a fresh browser shows the same view; the link has no note text; Copy picture puts an image on the clipboard; the strip is on / off per the setting; the menu works with the keyboard.

### CK-104 — Busy-stretch pop-up: mark the national TV games
**In short:** In the pop-up of a 3in4 / 4in6 / 6in9 / 7in11 stretch or a road trip, the games on US national TV are marked.
**Batch:** V
From the owner, 2026-12-16 ("highlight the tv games somehow gimme some options, i think just for the us"). US national TV only, the same games that get the TV badge elsewhere (it marks how big the game is; the schedule data lists TV by US broadcaster, not by where the viewer is).
**Answered (2026-12-16):** how should a national TV game's square look: A) a small green "TV" tag in the square's corner (Claude's pick: same green as the TV badge, and it cannot be confused with the green / red of wins and losses), B) the broadcaster's short name under the opponent ("NBC", "ESPN", "Prime"), or C) a green line under the square? → A, with the extra information in the hover, as everywhere else on the site.
- A national TV game's square gets a small green "TV" tag in its corner (the TV badge's green). The square's size, its win / loss fill and tonight's outline do not change.
- Hovering the square (or the tag) says who shows it, the same text the TV badge gives elsewhere (for example "National TV: NBC · Peacock"); a click pins it like any pop-up (CK-88).
**Tests:** e2e: a stretch with a national TV game shows the mark on that square only; with "Hide scores" on, the mark still shows; hovering it names the broadcaster.
