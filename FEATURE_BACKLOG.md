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

### CK-184 — Slate: the free cell in the last row is put to use
**In short:** When the last row of the Slate has an empty place, the day's note sits there, and a second empty place gets a small "Tonight" card.
**Batch:** AD
**Sites:** both
**Answered (2026-12-26):** The spec contradicts itself (measured 2026-12-25 on v1.222.0): the Slate has 3 columns only while notes are hidden, and 2 at most while they are shown, but point 3 hides the note cell with "Hide notes". As written, the holes on Slates of 5 and 8 games would stay empty, and the e2e tests (the note in the ninth place) could not pass. If yes, point 3 is dropped and the rest is built as written; if no, what goes in a single free place? From I-28. → Yes, drop point 3. Build the rest as written.
**Answered (2026-12-26):** With notes hidden (how the Slate opens), may the night's note still show in the free place, so that "Hide all notes" hides only the games' notes and the strip? → Yes. The night's note stays in the free place with notes hidden. "Hide all notes" hides only the games' notes and the strip.
**Why (owner, 2026-12-24, on Slates of 8 and of 5 games in 3 columns, each ending in a hole):** "can we find a way of fillingthat empty space on slates whenever its there? gimme some options". Given four options in chat, he took Claude chat's pick: "8 ok to ur suggestion" (the day's note in the free cell, and a "Tonight" card when two are free).
**What:**
1. Build after CK-182 (same batch). When the last row has a free cell, the day's note (CK-182) is drawn in it, the size of a card, instead of in its strip above the cards; the strip is then not drawn. No free cell: the strip, as CK-182 says. Same text, same saving, either place.
2. Two free cells: the note in the first, a "Tonight" card in the second: how many games, which teams are on a back-to-back (first and second night told apart, the app's yellow), how many games are on national TV, and the teams not playing tonight as tricodes. Each team opens its schedule. Counted by the functions the cards already use, never a second rule.
3. "Hide notes" hides the note cell too; the "Tonight" card stays.
4. The game cards keep their size and place. Neither box is in the copied picture, which has its own columns, and the gauntlet's Slate widget keeps today's look (`e2e/slate-same.spec.ts` stays green).
5. The public site shows the "Tonight" card without anything on its blocklist (tricodes there are already badges, not logos).
**Tests:** unit: free cells for 5, 8, 9 and 10 games in 3 columns (1, 1, 0, 2); the "Tonight" numbers on a saved night. e2e: an 8-game Slate has the note in the ninth place and no strip; a 9-game Slate has the strip; a 10-game Slate has the note and "Tonight"; the first card's size is what it was.
**Estimate:** build ~45 min · suite ~5 min

A new batch from the owner (2026-12-25, Claude chat).

### CK-185 — Streak pop-up: the scores stand beside the team names
**In short:** In the pop-up of a streak (W10), each game reads "POR 104 @ 107 BOS" like everywhere else, instead of the score at the end of the line.
**Batch:** AE
**Sites:** both
**Why (owner, 2026-12-25, in Claude chat, on Boston's 10-game streak pop-up):** "these popups should have the scores next to team names like everywhere else".
**What:**
1. Each row: away team, its score, "@", the home score, the home team (the app's rule since 2026-10-28), the winner's side in bold as elsewhere; then the day, then "W +3" or "L −5" and "OT" when there was one.
2. Columns line up down the pop-up (tricodes, scores, "@").
3. Same rows in every pop-up that lists played games this way; the gauntlet's Slate gets it with the kit.
**Tests:** unit on the row's parts for a home win, an away win and an OT game; e2e: the pop-up's first row reads "POR 104 @ 107 BOS", columns aligned @size; public e2e the same.
**Estimate:** build ~25 min · suite ~5 min

### CK-186 — A bookmark of the site opens on today
**In short:** A bookmark or saved link made while looking at today opens on today's games every day, not on the day it was saved.
**Batch:** AE
**Sites:** both
**Why (owner, 2026-12-25, in Claude chat, on the bookmark box reading "League · Dec 25 — Hoops Calendar"):** "if someone bookmarks or saves the calendarkits landing page it should always appear as today not the day that i made the bookmark fucking hoops junkie has this fucking problem i always gotta change the bookmark to update the day".
**Read in the code (Claude chat, 2026-12-25):** `urlOf` (`src/App.tsx`) always writes `date=` for the schedule views, so every address pins its day.
**What:**
1. While the day shown is today (the app's today, late games included), the address has no `date=`; an address without it opens on today, as now. Any other day keeps `date=`.
2. The same for the team views: a month or week that holds today has no `date=`.
3. The tab's title on today says "Today" instead of the date ("League · Today — Hoops Calendar"), so a bookmark's name does not go stale either.
4. "Share" still writes the date it shows: a link sent to someone is about that day.
5. A reload keeps the page, and ← → still work (`history.state`).

**Not confirmed by the owner (Claude chat chose; say so in the report):** points 3 and 4.
**Tests:** unit on `urlOf`: today has no date, another day has, a team's current month has none. e2e with the clock moved: an address saved on one day opens the next day's games the day after; Share's link keeps the date; the title on today. Public e2e: the same address rule.
**Estimate:** build ~30 min · suite ~5 min

### CK-187 — Hoops Calendar follows `main` by itself until it launches
**In short:** Nothing changes on your site: until launch day, everything built shows up on hoops-calendar.vercel.app by itself, with no "publish" step.
**Batch:** AF
**Sites:** both
**Why (owner, 2026-12-25, in Claude chat, after finding the public site still on v1.181.0 while `main` was v1.218.2):** "i wanna see the changes as they get built myself at this point both versions technically private but then eventually the public version will actually go public".
**What:**
1. A switch `AUTO_PUBLISH` (a GitHub Actions repository variable, on now). While on: after a push of code to `main` whose checks are green, the publish step (`scripts/publish-public.ts`) runs for that commit by itself, then its live check.
2. While on, the push no longer makes the hoops-calendar preview of `main` (`VERCEL_DEPLOY_HOOK_HOOPS`): the production build replaces it, so a push costs the same number of deployments as today.
3. Every safety net stays: the public build's scan (CK-124), noindex, the address given to no one. A failed scan or check publishes nothing and turns the run red.
4. Off: everything is as before this item (preview on a push, publish only when the owner says so).
5. `GO_PUBLIC.md` gets a launch-day step: "turn AUTO_PUBLISH off". CLAUDE.md's "Publish only when the owner says so" is rewritten to say both states.
6. A push of only `.md` files or only data publishes nothing new, as today.
**Tests:** unit on the deploy rules (`scripts/ignore-build.mjs` / `scripts/deploy.mjs`): with the switch on, a code push gives calendarkit + publish and no preview; off, today's answer; docs-only gives none. The workflow's own run after this item's push is the live proof: the report gives the public site's version.
**Estimate:** build ~40 min · suite ~5 min

### CK-188 — SITES.md: the list of what differs between the two sites, kept true by a check
**In short:** Nothing changes on screen: the repo gets the list BacklogKit shows of what is only on the private site, only on the public one, or different on each, and a check fails when it goes stale.
**Batch:** AF
**Sites:** both
Blocked: waits for backlogkit BL-82
**Why (owner, 2026-12-25, in Claude chat):** "i need a very clear and easy way of seeing/controlling whats different between the calendarkit private and public versions like a full section on backlogkit". He accepted a list made from the code ("yeah fine"). Read in the repos: backlogkit BL-60 already reads a `SITES.md` per repo (rotationkit has one), and calendarkit has none, so its card shows nothing.
**What:**
1. `SITES.md` in rotationkit's format: `Private:` and `Public:` address lines, `## Only on the private site`, `## Only on the public site`, and BL-82's `## Different on each site`. One plain line per thing, words the owner would use, no code words.
2. The list comes from the code: every name `src/gate.ts` hands out and every place that asks whether the build is public carries one plain line next to it; `scripts/sites.ts` writes `SITES.md` from those lines.
3. The check (inside the full check and CI) fails when a gated thing has no line or when `SITES.md` is not what the script writes. The list is fixed, never the check.
4. First run: every difference there is today, the stacked cells of the public team calendar (CK-169) among "Different on each site".
5. The public build never contains `SITES.md` or the lines (they name private things): the scan (CK-124) covers it.
**Tests:** unit: a gate name without a line fails; a changed line makes the file stale; the file parses in backlogkit's format. Public e2e / scan: none of the lines is in `dist-public/`.
**Estimate:** build ~50 min · suite ~5 min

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
