# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-80 — Slate eyes: the empty spot fades back, the three states cannot be mixed up
**In short:** On a Slate card it is clear at first glance whether a game is unmarked, to watch live, to watch recorded, or already watched.
**Batch:** J
From the owner, 2026-12-15 (screenshot of two cards' mark spots, the eyes of one hardly different from the other's): "these are way too close maybe the placeholder should have less opacity is that how its called it has to be obvious at first glance which game im watching live or recorded or have watched all of those".
Today (`slate/MarksSpot.tsx`, `Eyes`): the empty spot is the same eyes drawn faint; planned = outlined, recorded = a small red dot, watched = filled with a tick.
- Empty spot: far fainter than any set mark (about a quarter of today's strength), and back to today's strength only while the card is hovered, so it never reads as a mark.
- Set marks at full strength and different in shape and colour, not only in a detail: will watch live, will watch recorded, watched live, watched recorded must each be told apart at the size they have on the card inside the gauntlet whiteboard at 100% zoom.
- The card and the Slate keep their size (CK-55 rule); the menu's small eyes follow the same drawing.
- Same look in the gauntlet widget (it uses this package).
**Tests:** unit: each state gives its own `data-` state on the mark; e2e: a card with no mark has the spot at the low opacity and full on hover; screenshot test of the four set states side by side; card height unchanged.

### CK-81 — Team calendar: every game reads "away @ home"
**In short:** In a team's calendar the cells stop switching between "GSW vs LAC" and "GSW @ MEM": the away team is always on the left of the "@".
**Batch:** J
From the owner, 2026-12-15 (screenshot: Golden State Warriors, December 2026, cells "GSW 105 vs 103 LAC" and "GSW @ MEM"): "calendar should always be team @ team no more team, vs team cause thats confusing in this calendar view section".
- Team calendar views (1 week, 2 weeks, month): the game line is always away @ home, scores beside each team as today ("LAC 103 @ 105 GSW"); no "vs" in these views. Neutral court keeps "N" in place of "@" (CK-69).
- The open team stays easy to find: its tricode is drawn stronger than the opponent's in every cell, and home / away is readable from which side it is on.
- The two bottom lines of the cell (each team's logo + fatigue chips) keep their order: open team first.
- Only the calendar views change. The team list, the Slate and the league views stay as they are.
**Tests:** unit: the line for a home game and an away game of the open team; e2e: GSW December 2026 has no "vs" in any cell and the Nov 29 cell reads LAC 103 @ 105 GSW; no cell grows, no vertical scroll.

