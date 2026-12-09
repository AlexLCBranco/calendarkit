# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-48 — The two-row menu: main sections on top, their parts under them, Slate always there
**In short:** The header becomes two tidy rows, the main sections (Slate, Schedule, Cup, Standings) on top and the open section's parts under them, at the same height as today, so the Slate is one click away from every page.
**Batch:** A

From the owner, 2026-12-09: "the slate has to be like a main menu tab at all times on calendarkit and footykit"; "there should be a main section and sub sections on the main menu not every tab put side by side on a straight line"; on a screenshot of Sofascore's two-row header: "i think this should be the baseline so no left side menus"; on the mock-up for both apps: "that looks better than the current design" and, once told it is the same 92 px as today's header, "if its the same size then im cool with it". Today the Slate is one of the Schedule's views (List / Calendar / Slate), out of reach from a team's page, the Cup and Standings. footykit's side is FK-106: the two headers must look like one site's.
- Same height as today: the pinned header stays 92 px on a full-size window (top row 36 px, second row 38 px). Not one pixel taller, and nothing under it (CK-33 still holds). A test pins the height.
- Top row: back / forward arrows and the app's name at the left; the main sections in the middle (the open one lit); the search at the right.
- Second row: the open section's sub-sections at the left (the open one lit); that page's own controls at the right (dates, views, switches), as today.
- The "you are here" trail goes: the lit section and lit sub-section say where you are. Every jump the trail's menus gave must still be one click away in the two rows.
- No menu down the left side. No section hidden behind a hover: every main section is always on screen.
- Old addresses, back / forward, page titles keep working.
- Main sections and their parts:
  - Slate: the league's Slate on the day last looked at (today when none). It leaves the List / Calendar / Slate switch.
  - Schedule: "All teams" (always on screen, CK-33) · the team picker (a picked team shows as the lit part, with its logo and full name); List / Calendar and the dates at the right.
  - Cup: the Cup's own pages as they are today (Groups, Bracket, Schedule, Simulator, History).
  - Standings: its own pages and column sets as today.
- Tests: the header is 92 px on every page; from a team's calendar, the Cup and Standings one click on "Slate" opens the Slate; the view switch no longer lists Slate.

### CK-49 — League List: every game on one line, TV as a small pill you hover
**In short:** In the League List no game takes two lines any more: a national TV game shows a small TV pill in its row, and pointing at it names the channels.
**Batch:** A

From the owner, 2026-12-09: "these cant have multiple lines so just gimme the tv thing with hoverable additional information" (MIA @ IND, whose "↗ G2/4" and "Peacock · NBC Sports Network" pill dropped to a second line).
- Every League List row is one line and the same height, TV game or not; "↗" and the season-series chip (G2/4) stay at the right end of the line on every row.
- A TV game shows a short pill (a TV icon, or "TV") in the row; hovering it lists the networks in full. The row keeps its green TV highlight.
- Copied images: the same one-line row with the short pill.
- Tests: on a night with a TV game every row has the same height; hovering the pill shows the network names.

### CK-50 — Cup bracket: a still trophy
**In short:** The trophy in the middle of the Cup bracket ("Who lifts it?") stops moving: it is a still picture.
**Batch:** A

From the owner, 2026-12-09: "take away this trophy animation on calendarkit just gimme a static version".
- `CupLiveBracket`'s trophy (`.ck-lb-trophy`, `bracket.css`) and its glow do not animate. Same for any other moving trophy (Cup history, the simulator's bracket), if one moves.
- The winner's path lighting up in its team colour is not part of this.
- Tests: the trophy element has no running animation.

### CK-51 — Hovering the "Cup" label does not open the group table
**In short:** Pointing at a game's "Cup" label no longer pops up the group standings; it only says what the game is.
**Batch:** A

From the owner, 2026-12-09: "the hover over a legue in the gauntlet and on the regular websites shouldnt give me the standings". Today CK-27 pops up the game's group table.
- The hover shows one line (NBA Cup, the group or the knockout round, what a click does). No table.
- The click is unchanged (CK-26: it opens the Cup page on that game's group or the bracket).
- Same in the Slate kit, so the whiteboard's NBA Slate follows without a gauntlet change. (footykit's side is FK-104.)
- Tests: hovering a Cup label shows no table rows.

### CK-52 — Team logos bigger, and no white circle in copied images either
**In short:** Team logos are drawn bigger everywhere, and the images you copy no longer put a white circle behind them.
**Batch:** A

From the owner, 2026-12-09: "take away the fucking white background on team logos everywhere and use the space to make the actual logos bigger" ("i meant for both calendarkit and footykit"). CK-41 already took the white circle off the screen, but it kept every logo at the size it had inside the circle ("same size and place"), and copied images still draw the circles. footykit's side is FK-100.
- Every logo grows to fill the slot the circle used to fill: League List, week view, team calendar cells, Slate cards and the Slate kit, Standings, Cup pages and brackets, pickers, pop-ups. No row, cell or card changes size.
- The thin light outline that keeps dark logos readable (`--ck-logo-outline`) stays; if it reads as a white background at the bigger size, thin it until it does not, and say so in the report.
- Copied images: no white circle, same look as on screen.
- Tests: a logo's drawn size equals its slot in each view; a copied Slate image has no light disc behind a logo.
