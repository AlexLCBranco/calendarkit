# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-53 — Playoff race: who is in, who is in the play-in, who is out
**In short:** A new "Playoff race" page shows, for each conference, the teams fighting around the 6th-place line and the 10th-place line and how far each one is.
**Batch:** A
From I-8
From the owner, 2026-12-10: "calendarkit i-8 playoff race would be cool somehow". The idea, as suggested on 2026-12-05
after footykit's relegation race (FK-72):
- West and East side by side, always on one page (owner's rule for standings), no scrolling to see the end.
- Two lines in each conference, named in plain words: after 6th "Straight to the playoffs", after 10th "Last play-in
  spot". 7th to 10th are marked "Play-in".
- For each team near a line: its record, how many games it is from each line, games left, last 5, next 3, and the
  games it still plays against the other teams in the race (those are the ones that count double).
- Tie-breakers in words a 5-year-old reads, in order, with a real example from today's table when two teams are level.
- Everything clickable as everywhere: a team opens its calendar, a game opens its game page.
- It lives under Standings in the two-row menu (CK-48), next to the bracket from today's standings (CK-45).
- "somehow": the owner gave no layout. Reuse the Standings page's look; if a choice is unclear, ask, do not guess.
**Tests:** unit for the gaps, the lines and the tie-breaker order against a fixed table; e2e: the page fits one screen
at 1920×1080 with the bookmarks bar, both conferences show, team and game clicks go where they should.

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
