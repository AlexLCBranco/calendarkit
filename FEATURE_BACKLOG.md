# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1, CK-2, ... (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-45 — Playoff bracket from today's standings, clickable
**In short:** Standings gets an "If the season ended today" button that fills the play-in and the playoff bracket from the current table, and you click teams to send them through to the champion.
**Batch:** A
**What:** port of footykit's FK-56 ("Start knockouts from current standings") onto calendarkit's own bracket parts (the Cup simulator's playable bracket, CK-2, and the playoff bracket layout in `src/components/NbaHistory.tsx`). Seeds 1–6 go straight in and 7–10 go to the play-in, per conference, from `leagueStandings`. Play-in: 7 v 8, winner is the 7th seed; 9 v 10, loser is out; loser of 7 v 8 plays the winner of 9 v 10 for the 8th seed. Then the bracket West → Finals ← East: click a team to advance it, click again to clear, picks later in the bracket that no longer make sense are cleared. Higher seed marked as having home court. The play-in rules are written on the page in plain words (a 5-year-old must understand them). Table and bracket visible together on one screen. Only picks, no scores. CK-44 is above this item and is built first: the bracket starts from the date Standings is showing.
**Tests:** unit: seeds and play-in pairings from a recorded snapshot match its standings; each play-in outcome puts the right teams at 7 and 8; clearing an early pick clears the picks that depended on it. e2e: open it, play both play-ins and a full bracket to a champion; reset empties it; the page fits 1920 × 900 with no scroll bar.

### CK-46 — Saved scenarios in the simulators
**In short:** In a simulator you can save the picks on screen under a name and switch between saved scenarios in one click, to compare them.
**Batch:** B
**What:** port of footykit's v0.15.0 (UCL what-if saved scenarios, `fk:whatif:v1`). The owner runs several simulations to compare bracket sides, and today the Cup simulator (`src/components/CupSimulator.tsx`) holds one set of picks. Add: save the current picks under a name, a list of saved scenarios to switch in one click, rename and delete, and a "•" mark when the picks on screen differ from the saved scenario. Kept in the browser's storage, covered by the notes backup. Applies to the Cup simulator, and to CK-45's bracket once that is built.
**Tests:** unit: save, load, rename and delete round-trip the picks exactly. e2e: make picks, save as "A", change picks, save as "B", switch between them and the tables and bracket follow; a reload keeps both; "•" shows after an unsaved change.
