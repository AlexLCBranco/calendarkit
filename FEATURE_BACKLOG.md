# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-47 — The "⋯" game button also shows on the cards given to the whiteboard
**In short:** On the gauntlet whiteboard every NBA card gets the same "⋯" button (❄ when it is cold) as on calendarkit's own Slate.
From the owner, 2026-12-08, in gauntlet (GT-24, question 6): "that button should appear on both man uc im still figuring out what to put in that button". Both: calendarkit's own Slate page and the whiteboard's cards. Added here by Claude Code on his "Yes, add it".
- Today the Slate kit's cards can draw the button (`gameMenu` on `SlateDay` and `SlateGame`; the host draws the menu with `useGameLinksPopup`), but `SlateCard` turns it off on a live copy (`gameMenu && !copy`) and `SlateCopy` has no `gameMenu` to pass. The whiteboard draws its NBA Slate, and its NBA + Football Slate's note cards, with `SlateCopy`, so it gets no button.
- `SlateCopy` takes `gameMenu` (it already takes `cold`, for ❄) and its cards draw the button exactly where the Slate page's cards do. Without `gameMenu` a copy is as today: no button, no change in size. The copied image (the "Copy" picture of a Slate) stays without it.
- The card with the button is the same size as without it (it sits in the away row's empty "@" cell), so `slateCopyCardWidth` does not change.
- What is inside the button is not part of this item: the owner is still deciding it. Whatever the menu holds on calendarkit's page is what a host shows.
- The Slate kit's version goes up, so the whiteboard picks the new kit up on its own. Drawing the menu on the whiteboard is gauntlet GT-24's part, not this item's.
- Tests: a live copy with `gameMenu` has one button per game, in the same place as on the Slate page, ❄ on a cold game; a copy without it has none and the same card sizes as today.
