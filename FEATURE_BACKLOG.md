# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-70 — Past seasons in the season-series popup open the game's own page
**In short:** Clicking a game from a past season in the season-series popup opens that game's page, not the page of every game played that day.
**Batch:** F
From the owner, 2026-12-13 (picture: ATL – POR, 2025-26, two meetings): "the past seasons feature directs me to that days slate page on league pass i need to be directed to the actual game page".
- Find the address of one game's own page for past seasons (the NBA game id is in the schedule data) and use it for every past-season square. Check it by hand on 5 real past games from 2 seasons before shipping, and write the checked rule next to the code, as was done for the hoopsjunkie links.
- If no address for a single game can be built for some season, stop and report; do not keep the day page silently.
**Tests:** unit: the address rule on the 5 checked games; e2e: a past-season square's link is a single-game address.

