# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-113 — Watch mark: "Live highlights" (the game is on, but only half watched)
**In short:** The Watch box gets "Will watch live highlights" and "Watched live highlights", for a game that is on the screen while you only look up now and then.
**Batch:** Z

From the owner, 2026-12-18, "a key one": "'live highlights' game is on the screen but im not really paying attention i just look at it randomly or when the commentator goes a little louder".

What to build: a third way of watching beside live and recorded, in the `watch` group: `will-hl` "Will watch live highlights" and `watched-hl` "Watched live highlights". Like the others, only one watch mark at a time, and a part (CK-112) can sit beside the planned one. On the card the eyes must be told apart at a glance from full live watching and from recorded: half-closed eyes in the live colour (planned = outline, watched = filled with the tick, as today). The hover says what it means in plain words: "Live highlights: the game is on, you look up now and then". The gauntlet Slate kit shows the same marks if it shows today's.

Tests (automatic): both marks set, clear and replace the other watch marks; the card shows the half-closed eyes and the hover words; a part can be added to the planned one and is cleared when it becomes watched; stored marks from before still read.
**Estimate:** build ~15–20 min · suite ~5 min
