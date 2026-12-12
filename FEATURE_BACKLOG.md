# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-66 — Slate popups can be drawn smaller or bigger, for the whiteboard
**In short:** Nothing changes on the Calendar site: the Slate's hover popups can follow the size of a Slate drawn small or big on the whiteboard.
From the owner, 2026-12-12, for gauntlet GT-39 ("popups have to be dynamic with widget sizes"): on the whiteboard a
Slate drawn at half size still opens full-size popups, and the whiteboard cannot shrink them itself, because the kit
works out where a popup goes from its full size.
- Every popup of the Slate kit (the tip with its day strip, the streak popup, the season-series popup, the game-links
  window) reads, when it opens, the CSS custom property `--slate-pop-scale` from the hovered element (set on it or on
  any parent; none = 1) and is drawn at that scale.
- Where it goes is worked out from its drawn size: a scaled popup still stays inside the window (moves or flips above /
  below as today) and still sits next to what was hovered.
- On the Calendar site nothing sets the property, so nothing changes there. The kit's API version stays the same (an
  older whiteboard simply never sets it).
- The same property name as footykit FK-116, so the whiteboard sets one thing for both kits.
**Tests:** e2e or unit on the kit: with `--slate-pop-scale: 0.5` a popup is half as wide as without (within 2 %) and
next to its element; near the window's right edge it is fully visible; without the property it is unchanged.
