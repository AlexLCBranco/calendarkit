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

### CK-182 — Slate: a note for the whole day
**In short:** A day's Slate gets one note of its own, for words about the night and not about one game.
**Batch:** AD
**Sites:** both
**Why (owner, 2026-12-24, on the Slate of Fri, Dec 25):** "i should be able to make a general note for slate".
**Read in the code (Claude chat):** `src/slate/notes.ts`: a note belongs to a GAME (`{ [gameId]: { pre, live, post, shown } }` under `ck:notes:v1`); nothing belongs to a day.
**What:**
1. One strip between the Slate's header line and the first row of cards, the Slate's full width, one line tall when empty ("Note for the night…", grey) and growing with its text to three lines, then scrolling inside.
2. Click to type, saved like a game's note (the same delay, on blur, on leaving). One text per NBA day, no PRE / LIVE / POST.
3. Kept with the games' notes: same storage key family, in "Export notes" / "Import notes" and their merge, and in the Notes page's list under its day.
4. "Hide notes" hides it with the others. It is in the copied picture only when the cards' notes are, and only when it has text.
5. The cards keep their size and place: the strip adds its own height above them.
6. In the Slate kit, so the whiteboard's Slate widget can show the same text later; the widget itself does not change in this item (`e2e/slate-same.spec.ts` stays green).
**Tests:** unit: a day note in the export file and the merge (theirs wins when ours is empty). e2e: type a day note, reload, it is there; another day has none; "Hide notes" hides it; the first card's size is what it was.
**Estimate:** build ~40 min · suite ~5 min

### CK-183 — Options: temperature in Celsius or Fahrenheit
**In short:** Options gets "Temperature: °C / °F", and the cold mark's degrees follow it.
**Batch:** AD
**Sites:** both
**Why (owner, 2026-12-24, on the Options box):** "settings should have temperature on either celsius or fharhenheit".
**Read in the code (Claude chat):** the only temperature on the site is the Slate's cold-weather mark (CK-16): feels-like degrees at tip-off, always written in °C (`fmtTemp` in `src/data/cold.ts`). Options has "Distances: miles / km" (`DistanceSwitch.tsx`) and no word on temperature.
**What:** In Options, under Distances, the same kind of switch: "Temperature: °C · °F", °C first chosen as today, kept after a reload the way Distances is. Every place `fmtTemp` writes follows it, whole degrees ("−14 °C" is "7 °F"). The mark's rule (how cold it must be) does not move: it stays measured in °C inside. A copied picture is written in the unit chosen.
**Tests:** unit: `fmtTemp` in both units, a negative and the rounding. e2e: choose °F, a cold mark's hover reads °F; reload, still °F.
**Estimate:** build ~15 min · suite ~5 min

### CK-184 — Slate: the free cell in the last row is put to use
**In short:** When the last row of the Slate has an empty place, the day's note sits there, and a second empty place gets a small "Tonight" card.
**Batch:** AD
**Sites:** both
From I-28.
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
