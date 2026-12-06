# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1, CK-2, ... (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-44 — Standings on any past date, with places-moved arrows
**In short:** Standings gets ◀ ▶ to see the table as it stood on any earlier day of this season, and a small arrow beside each team showing how many places it moved in the last week.
**Batch:** A
**What:** port of footykit's FK-43 (table after round N) and FK-57 (position change arrows). Today Standings (`src/components/Standings.tsx`, `src/data/standings.ts`) shows only today, plus finished seasons in History. Standings are already worked out from the loaded schedule with no other fetch, so a past date is the same calculation over the games finished by that date. Add ◀ ▶ (a day at a time) and a date picker beside the title, "Standings on Nov 20", with Today to come back; every column set and the hover lists (CK-18) follow the date. Add a narrow column beside the seed: green ▲2, red ▼1, grey – for places moved against the table 7 days before the date shown (hover: "Was 7th on Nov 13"). West and East stay side by side on one page, no scroll bar added. The header's Quick standings popup stays on today. The site must not get slower: compute a date only when it is opened.
**Tests:** unit: the table for a past date equals a table built from only the games finished by then, on the recorded snapshot; arrows equal the seed difference against 7 days earlier; none in the first 7 days of the season. e2e: ◀ changes the title's date and the records; Today returns; an arrow's hover names the old place and date.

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
