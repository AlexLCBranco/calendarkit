# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1, CK-2, ... (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### CK-46 — Saved scenarios in the simulators
**In short:** In a simulator you can save the picks on screen under a name and switch between saved scenarios in one click, to compare them.
**Batch:** B
**What:** port of footykit's v0.15.0 (UCL what-if saved scenarios, `fk:whatif:v1`). The owner runs several simulations to compare bracket sides, and today the Cup simulator (`src/components/CupSimulator.tsx`) holds one set of picks. Add: save the current picks under a name, a list of saved scenarios to switch in one click, rename and delete, and a "•" mark when the picks on screen differ from the saved scenario. Kept in the browser's storage, covered by the notes backup. Applies to the Cup simulator, and to CK-45's bracket once that is built.
**Tests:** unit: save, load, rename and delete round-trip the picks exactly. e2e: make picks, save as "A", change picks, save as "B", switch between them and the tables and bracket follow; a reload keeps both; "•" shows after an unsaved change.
