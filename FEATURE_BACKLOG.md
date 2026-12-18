# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-116 — The Slate kit lets the gauntlet make the "@" open both schedules
**In short:** Nothing changes on screen here: the Slate kit the gauntlet loads gets what it needs so the "@" on a Slate on the whiteboard opens the same "Both schedules" page as here.
For gauntlet GT-69 (owner, 2026-12-18: "the @ in the calendarkits slate gauntlet should direct me to the same thing that the @ directs me to on calendarkit"). The "@" is a link only under `MatchupLinkContext` (src/slate/matchupLink.tsx), and the gauntlet loads the Slate kit at run time, so the context must be the kit's own. Export from the Slate kit (src/slate/index.ts, so kit.ts carries it): `MatchupLinkContext`, `matchupTarget`, `MATCHUP_TIP`, and a `matchupUrl(gameId, base = '/calendar/')` that gives the address this site's own "@" opens (`?view=matchup&game=<id>&layout=calendar`, as `urlOf` writes it), so the gauntlet never builds that address itself. A neutral-court "N" behaves as it does here.
**Tests:** unit: matchupUrl gives an address that readUrlState opens on that game's matchup page; the kit exports the four names.

