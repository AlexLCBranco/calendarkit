# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-104 — Busy-stretch pop-up: mark the national TV games
**In short:** In the pop-up of a 3in4 / 4in6 / 6in9 / 7in11 stretch or a road trip, the games on US national TV are marked.
**Batch:** V
From the owner, 2026-12-16 ("highlight the tv games somehow gimme some options, i think just for the us"). US national TV only, the same games that get the TV badge elsewhere (it marks how big the game is; the schedule data lists TV by US broadcaster, not by where the viewer is).
**Answered (2026-12-16):** how should a national TV game's square look: A) a small green "TV" tag in the square's corner (Claude's pick: same green as the TV badge, and it cannot be confused with the green / red of wins and losses), B) the broadcaster's short name under the opponent ("NBC", "ESPN", "Prime"), or C) a green line under the square? → A, with the extra information in the hover, as everywhere else on the site.
- A national TV game's square gets a small green "TV" tag in its corner (the TV badge's green). The square's size, its win / loss fill and tonight's outline do not change.
- Hovering the square (or the tag) says who shows it, the same text the TV badge gives elsewhere (for example "National TV: NBC · Peacock"); a click pins it like any pop-up (CK-88).
**Tests:** e2e: a stretch with a national TV game shows the mark on that square only; with "Hide scores" on, the mark still shows; hovering it names the broadcaster.
