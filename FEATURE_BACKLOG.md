# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-54 — Slate: a link to Underdog NBA's page on X
**In short:** The Slate's top line gets a small "Underdog ↗" link that opens Underdog NBA's page on X (lineups and injury news) in a new tab.
**Batch:** B
From the owner, 2026-12-10: "can i get a direct link to underdogs twitter page on the nba slate".
- One link for the whole Slate, on its top line, not one per card. The hover says "Underdog NBA on X: who is in, who
  is out, starting fives".
- The account: check its address before building. Underdog's own pages from 2022-23 name it @Underdog__NBA; Claude
  believes it was renamed @UnderdogNBA since, not verified. Use the one that opens the account today.
- Not on the copied image of the Slate.
- Say in the report whether the Slate widget on the gauntlet's whiteboard gets the link by itself (through the kit) or
  needs a gauntlet item.
**Tests:** e2e: the link is on the Slate's top line, opens in a new tab, and is not in the copy.
