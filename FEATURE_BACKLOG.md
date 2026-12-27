# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

The public review (owner with Claude chat, 2026-12-20, five chats, every tab looked at on the live site v1.170.0, the owner's screen about 1900 x 870). Its working file `PUBLIC_REVIEW.md` is gone: everything decided in it is in the items below, in `GO_PUBLIC.md` and in `IDEAS.md`. Mocks were shown to the owner in chat and are not in the repo: where a spec says "from a mock", the words in the spec are what was agreed, and the builder shows the owner the result. Words in quotes are the owner's.

Build order (owner's yes, 2026-12-20): Batch A, the fixes; Batches B to E, Hoops Calendar v1 (the "prevention" steps of `GO_PUBLIC.md`); Batches F to Q, looks and features tab by tab; Batches R to T, the Cup's looks, last because the Cup is over and its tab "will barely be used at all" until the next one.

Two sites: "private" is CalendarKit at gauntlet-home.vercel.app/calendar, "public" is Hoops Calendar. `**Sites:** both` on a looks item means the change is drawn on both; until CK-120 ships there is only the private site and the item is simply built there. The gauntlet's Slate widget keeps today's look unless an item says otherwise (`e2e/slate-same.spec.ts` stays on the widget).

Rules that hold in every item below: a game is written "away @ home", never "A vs B" (CK-135), and where only the opponent is written on one team's row a home game is "vs NOP" and an away game "@ NYK" (CK-179, owner 2026-12-24); dates read "Sun, Dec 20" (CK-137); no "(+1)" (CK-136). An item built before those three still follows them in what it draws new.

Hoops Calendar v1 (owner, 2026-12-20: "lets build the public version of calendarkit following all the prevention steps on backlogkit it wont be public right away obviously but like a need a v1 for the public version"). CK-120 to CK-125, CK-130 and CK-131 are the "prevention" steps of `GO_PUBLIC.md` as the review changed them, nothing else: the public site's extra features (phone version, favourites, hide scores, settings, shortcuts, touch, time zones) are NOT in v1 and stay steps there. Nothing in these items changes what the owner sees at gauntlet-home.vercel.app/calendar, except the PRIVATE mark of CK-120. v1 keeps today's data (the daily NBA schedule copy): the BALLDONTLIE decision stays the owner's, open in `GO_PUBLIC.md`, and must be made before the address is shown to anyone. Owner's rule for anything not listed (2026-12-20): "if something gets me in trouble just leave it out of the public version".

Every page: the top bar.

Rules for the whole site.

Slate tab.

Schedule tab: All teams, List.

Faster full check (owner, 2026-12-23: "why do ganutlet and calendarkit batches take so much longer to build than other batches", then "ok" to the fixes). Read in the runner's status history: calendarkit 98 min a built batch and 65 min an item; bettracker 34 and 15, footykit 14 and 14. Build these two before the looks batches below: every later batch gets shorter.

Schedule tab: All teams, Calendar.

Standings tab.

The Cup's looks: last, because the Cup is over until next season.

A new batch from the owner (2026-12-22, Claude chat), after the public review's batches.

The "vs" rule, corrected (owner, 2026-12-24): "when i said cut the vs i meant on the teams individual schedule for the system cause it was displaying team a vs team b and i always want those to be displayed as team @ team but on these cases of the screenshot i want the vs". So: two teams named is "away @ home", never "A vs B" (CK-135 stays). Where only the opponent is written on one team's row, square or chip, a home game is "vs NOP" and an away game "@ NYK" (CK-179).

A new batch from the owner (2026-12-25, Claude chat).

### CK-189 — "Final" is said only on finals
**In short:** A finished regular game no longer says "Final"; the word is kept for games that are a final.
**Batch:** AG
**Sites:** both (Claude chat's choice, not asked)
**Why (owner, 2026-12-26, in Claude chat):** "NO NEED FOR 'FINAL'" (a calendar cell reading "Final · Cup Final · TV" over SAS 84, BOS 94); "final only for finals not for regular season games that ended i picked the worst possible calendar cell for the screenshot my bad".
**What:**
1. Wherever a finished game shows the status word "Final" next to its score (calendar cells, day strips, lists, Slate cards, pop-ups), drop the word: the score says it is over.
2. Overtime keeps its mark: "Final/OT" becomes "OT", "Final/2OT" becomes "2OT" (Claude chat's choice, not asked).
3. "Final" stays where it names the game: the Cup Final tag, "Finals" rounds, bracket labels. On the Cup Final's own cell the status word goes too, so "Final" is not said twice.
4. Where the word was the only thing in a slot that tip-off times share (the Slate's left strip, `src/slate/layout.ts`), leave the slot empty or put "OT" there; do not let the layout shift.
5. Tooltips and copied text (`final:` strings) may keep the word.
**Tests:** unit: the status text for a finished game, an OT game, the Cup Final. e2e: a finished day shows no "Final" on regular games; alignment of the Slate's left strip unchanged. Public e2e: same.
**Estimate:** build ~40 min · suite ~5 min

### CK-190 — Game menu: each team's last 10 games on the statmuse builder
**In short:** The small menu on a game (today only "NBA.com") gets two more links: each team's last 10 games, opened as a search on the statmuse builder.
**Batch:** AG
**Sites:** private (the builder is his own tool; Claude chat's choice, not asked)
**Why (owner, 2026-12-26, in Claude chat):** "i think two of these links hsould be search on statmuse builder the stats of each team last 10 games" (the pop-up with the single line "NBA.com ↗").
**Read in the code (Claude chat, 2026-12-26):** statmuse-builder `src/app/useUrlQuery.ts` keeps the question in the address; its exact form was not read.
**What:**
1. In `src/slate/gameLinks.tsx`'s menu, under "NBA.com": "<Away> last 10 ↗" and "<Home> last 10 ↗" (team names as the card writes them).
2. Each opens the owner's statmuse builder in a new tab with that team's last-10-games question already filled in. The builder reads its question from the address (`src/app/useUrlQuery.ts`, `searchToQuery` in the statmuse-builder repo): read that file for the exact form and write the link to match; do not guess the parameters.
3. The whiteboard's Slate and game bar get the links through the kit.
4. If the builder's address cannot carry a team's last 10 games, stop with `Blocked:` saying what it lacks (it becomes a statmuse-builder item).
**Tests:** unit: the two addresses for a game. e2e: the menu has three lines; the links' targets. Public e2e: the menu is unchanged there.
**Estimate:** build ~30 min · suite ~5 min
