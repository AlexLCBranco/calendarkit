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

A new batch from the owner (2026-12-28, Claude chat, 24 numbered notes with pictures of his live apps; the calendarkit ones are below). His words are in quotes. Pictures are not in the repo.

From the owner's batch of 2026-12-28, evening (Claude chat, 18 items with pictures).

Re-batched in Claude chat (owner's "sure", 2026-12-28, after Batch A took 58 min for one item: about 50 of them are the full check, GitHub's run and the publish, paid once per batch). Fewer, fuller batches: B is CK-191, CK-192, CK-194 and CK-196 (all on the Slate card and the Slate); C is CK-197 alone (eight fixes); D is CK-195 (from the owner's first batch of the day, moved down here) and CK-198. The old letters E and F are gone. From now on a small item joins a batch; only a large item or a live bug is a batch of its own.

A batch from the owner (2026-12-31, Claude chat, 24 numbered notes with pictures of his live apps; the calendarkit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### CK-200 — Hoops Calendar: the B2B badge at the private site's size
**In short:** The public site's "B2B 1/2" / "B2B 2/2" badge takes the size of the private site's badge.
**Batch:** A
**Answered (2027-01-01):** It already has the private badge's text size (11 px), padding and height (in the same cell of the month: 18.8 px, the private one 19.3); it only looks bigger because it is wider, 97 px against 74, and that is the word "B2B" (picture: `docs/design/ck200-now.png`). Pick one: (a) drop "B2B" in the calendar cells, so it says "2/2 · AH ✈" exactly like the private site; (b) keep the words and drop "· AH" there (it stays in the hover); (c) keep all the words in smaller text, about 8.5 px instead of 11, to be as wide as the private one? → (b). Keep 'B2B 2/2' and the plane, drop '· AH' in the cells, keep it in the hover, and make sure a tap shows it on phones.
**Answered (2027-01-01):** what should make the public badge smaller? → (b). Keep 'B2B 2/2' and the plane, drop '· AH' in the cells, keep it in the hover, and make sure a tap shows it on phones.
**Sites:** public only
**Why (owner, 2026-12-31, note 23, "these public hoops calendar b2b labels are way too big make them like on the private version lets see how they look"):** the picture showed a Hoops Calendar cell with a large yellow pill "B2B 2/2 · AA ✈" beside small chips ("4d", "+1").
**What:**
1. Where: the public badge of CK-131.
2. It gets the private badge's height, text size and padding. The words stay the public ones ("B2B 1/2" outlined, "B2B 2/2" filled) and "· AA ✈" stays.
3. If the words do not fit the private badge's box in a calendar cell, the badge may be wider, never taller.
4. The private site and the gauntlet do not change. The report shows a before and after picture, since he wants to "see how they look".
**Tests:** e2e (public config): the badge's height equals the private badge's height on the same cell.
**Estimate:** build ~15 min · suite as the repo's full check

A batch from the owner (2027-01-01, Claude chat, 22 numbered notes with pictures of his live apps; the calendarkit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### CK-203 — The daily data arrives in the morning
**In short:** Yesterday's results and the standings are on the site by about 09:00 in São Paulo, not in the afternoon.
**Batch:** B
**Answered (2027-01-02):** parts 1 and 3 are live since 2027-01-01 (three timers, 09:07, 10:37 and 12:07 UTC, and the alarm); part 2, the second start that does not wait for GitHub's timer, needs a key only you can make, so which one? (a) a new key for this repo alone: github.com/settings/personal-access-tokens/new, repository access "Only select repositories" → calendarkit, permission Actions "Read and write"; then Vercel → project calendarkit → Settings → Environment Variables → name `GH_DISPATCH_TOKEN`, that key, Production. A free daily Vercel cron of this project then starts the job at about 09:30 UTC. (b) no new key: BacklogKit's own project already has one that may write to your repos (`GITHUB_WRITE_TOKEN`), so the daily cron lives there and starts this job; it needs a small item in backlogkit. (c) wait a few days and see if the three timers are enough. → (c) Wait. Keep the three timers and the alarm as they are and do not build part 2 now. If the alarm fires even once, come back and do (a): a new key for calendarkit alone, stored as GH_DISPATCH_TOKEN. Never (b).
**Sites:** both
**Why (owner, 2027-01-01, 16:00, note 15, "bro its almost 4pm why can i get updated team standings by now"):** the picture showed the day's list for Jan 1 with no record and no streak beside SAS, ORL, LAC and MIL, the teams that had played the night before. Read on 2027-01-01 in the runs of `schedule-update.yml`: its timer is 11:00 UTC, but GitHub started it at 18:40 UTC that day and between 17:14 and 21:18 UTC on the five days before. A team's record is left empty from its first game that is not final in the snapshot (`teamSeason`), which is why those four were blank.
**What:**
1. GitHub's own timer is not to be trusted alone. The workflow keeps it, moved off the full hour (GitHub delays runs at :00 most), and set three times, about 09:07, 10:37 and 12:07 UTC. A run that finds nothing new commits nothing, as today, so it costs no deployment.
2. A second start that does not depend on GitHub's timer: something free that calls the workflow's `workflow_dispatch` at about 09:30 UTC. Look at what the owner already has before adding a service (a Vercel cron inside the free plan, or the Cloudflare Workers free plan he uses for SelfChat). The token it needs is the owner's to make: if one is needed, stop and write what to make and where it goes in this item's `Blocked:` line.
3. `data-freshness.yml` goes red when the newest snapshot is older than 12:00 UTC of the day.
4. The report says when each of the three timers really started over the following days, if it can be read by then.
**Chosen in Claude chat, not yet confirmed by the owner:** the three times, and the second start.
**Tests:** the workflow's dry run on a push still passes; unit test of the freshness rule.
**Estimate:** build ~40 min · suite ~10 min

### CK-205 — Popups open beside the Slate, after a pause
**In short:** A hover popup never covers the card or row under the mouse, opens only after the mouse rests, and only from the chip that owns it.
**Batch:** B
**Sites:** both
**Why (owner, 2027-01-01, note 17, "i like that the popup appears away from the slate so i can hover around stuff freely theres a lot of situations where the poop up covers everything and i get popups that im not interested in being on the way of stuff theres a lot of cases where this happens on a bunch of these websites"; he said "record" to the three rules below):** the picture showed bettracker's Games list with the series popup opening to the left of it, clear of the list.
**What:**
1. First read every hover popup of the site (`src/slate/hoverPopup.tsx`, `popupGate.ts`, the tooltips) and list, in the report, which already follow each rule. Build only what is missing.
2. Place: a popup opens beside the Slate or list it belongs to, in free space. It never covers the card or row under the mouse or the ones next to it.
3. Pause: a popup opens after the mouse has rested on its chip for about 300 ms. Crossing a card opens nothing.
4. Trigger: only the chip opens its popup, never the card's empty space, a team's name or a score.
5. The same rule is in bettracker BT-371, footykit FK-165 and gauntlet GT-172: use the same numbers.
**Tests:** e2e: moving the mouse across a row of cards in under a second opens no popup; resting on a chip opens one that does not meet the hovered card's box.
**Estimate:** build ~60 min · suite ~10 min

### CK-206 — The Slate's eyes and bettracker's watched games are one thing
**In short:** A game marked watched in bettracker shows as watched on the Slate, and a watched mark on the Slate reaches bettracker.
**Batch:** B
**Unblocked (2027-01-01):** bettracker BT-372 shipped (v0.415.0)
**Sites:** private only
**Why (owner, 2027-01-01, note 22, "if i click the watch button here is that information getting displayed on the slate on the gauntlet and vice versa"):** read on 2027-01-01: they are not shared. The Slate's marks are saved in the browser with the game's note (`src/slate/marks.ts`, `notes.ts`); bettracker's eye saves to its own database.
**What:**
1. Where: the marks of the Slate, private site only (`PRIVATE_SITE`).
2. Loading a day asks bettracker (BT-372's door) which of its games are watched or not watched. A game bettracker calls watched shows the Slate's "watched" eyes, unless the Slate already has a finer watched mark (recorded, a half), which stays.
3. Setting or taking off a watched mark on the Slate tells bettracker. Planned, stay away and the one bet stay on the Slate alone.
4. bettracker not answering changes nothing on screen and never slows the Slate: the marks of the browser show at once and the answer is laid over them when it comes.
**Tests:** unit: how bettracker's answer and the Slate's own marks are merged. e2e with a made-up answer: the eyes show watched.
**Estimate:** build ~45 min · suite ~10 min

### CK-207 — Slate: a link to databallr's matchups
**In short:** A game's links on the Slate gain one to databallr's Matchup Matrix, who guarded whom.
**Batch:** B
**Sites:** private only
**Why (owner, 2027-01-01, note 11, "incorporate databallr to everything thats relevant lets talk about it really cool website"; in the chat he said "im fine with ur suggestions": links first, its data later as an idea):** databallr (https://databallr.com, free) has tools the owner wants one click away. Read on 2027-01-01: its home page and llms.txt list only tool addresses (`/wowy`, `/StatLineShift`, `/last-games`, `/matchups`, `/dashboard`, `/live`), no address that opens a tool on one player, pair or game. So step 1 of this item is to find out, in a browser, whether a tool's address changes when a player (or pair, or game) is picked. Where it does, the link opens the tool already on him; where it does not, the link opens the tool and its hover text says "pick the player there". Never guess an address pattern.
**Addresses read in a browser (2027-01-02, Claude chat), so "step 1" is done for these:** player ids are the NBA's; a name is lower case with dashes and no apostrophe (`deaaron-fox`). Stat Line Shift: `https://databallr.com/StatLineShift/<TEAM>/<year>/<year>/<player id>,<teammate id>/regular` (NBA code in capitals, a season by its end year: `NYK/2027/2027/1626157,1628973/regular` is Towns with and without Brunson; the first id is the player whose line is shown; one id alone opens on him, `-` opens on the team). WOWY: `https://databallr.com/wowy?team=NYK&from=2027&to=2027` (on the team; an address with players picked was not read). Last X Games: `https://databallr.com/last-games/<player id>/<first-last>` (always opens on his last 5; `?games=10` was ignored). A player's table: `https://databallr.com/stats/player/<first-last>/<player id>`. Dashboard: no address on one player was read. Matchup Matrix is one player against another, not two teams: `https://databallr.com/matchups/<id>/<first-last>/<id>/<first-last>/<from year>/<to year>`; no address for two teams was found. A day: `https://databallr.com/live/<YYYY-MM-DD>`. A game: `/live/<date>/game/<its own game id>` with `?tab=lineups`, `pre-game`, `play-by-play`, `shots`, `flow`, `team`, and `?beyond=1` for the box score with potential assists: its game ids are not the NBA's (21718407 for SAS at WAS, 2027-01-01), so only the day can be linked.
So the link of step 2 cannot open on the two teams: by the rule above it opens the tool and its hover says "pick the players there". CK-209 adds the day's page, which is on the game's night.
**What:**
1. Where: the game's links on a Slate card (`src/slate/gameLinks.tsx`).
2. One more link, "databallr", to the Matchup Matrix for the two teams.
3. It reaches the gauntlet's Slate widget through the package.
**Tests:** unit: the link of a game. e2e: the card has it.
**Estimate:** build ~20 min · suite ~10 min

### CK-208 — Slate: a link to the league's transactions
**In short:** The Slate's top line gains "Transactions ↗" beside "Underdog ↗": every trade, signing and waiver that really happened, newest first.
**Batch:** B
**Sites:** private only
**Why (owner, 2027-01-01, Claude chat, "whats the best place to find nba trades and transactions not news of shit possibly happening just the news of when something actually happens", then "i want a direct link to it displayed somewhere"; asked whether it goes on the Slate or in the StatMuse builder he said "both"; the other half is statmuse-builder SM-54):** Underdog is his news feed and he reloads it from the Slate; this is the same habit for moves that are done, with no rumours. The page is Spotrac's, https://spotrac.com/nba/transactions (address checked on 2027-01-01 by a web search; free). He said on 2026-12-29 that he likes Spotrac's transactions section a lot.
**What:**
1. Where: the Slate's own header line, right after "Underdog ↗" (`src/slate/UnderdogLink.tsx`, `src/slate/links.ts`), private site only, like Underdog.
2. "Transactions ↗" opens https://spotrac.com/nba/transactions in a new tab. Hover text: "Trades and signings that are done".
3. Same as Underdog: once per Slate, never in the copied image, and it reaches the gauntlet's Slate widget through the package.
4. Do not open Spotrac to test it: it turned statmuse-builder's test browser away (SM-43). The test reads the link's address only.
5. Public site: nothing. The name goes on the public blocklist as Underdog's did.
**Chosen in Claude chat, not yet confirmed by the owner:** the label "Transactions ↗" and the hover text.
**Tests:** unit: the link's address. e2e: the Slate's header has it on the private site and not on the public one.
**Estimate:** build ~15 min · suite ~10 min

### CK-209 — Slate: links to Hoops Nightly, databallr's day and Rotowire
**In short:** A game's links on the Slate gain three: the game's page on Hoops Nightly, that day on databallr, and Rotowire's lineups.
**Batch:** B
**Sites:** private only
**Why (owner, 2027-01-02, Claude chat, after a night of reading databallr and other sites in a browser: "yeah we gotta incorporate this fucking thing as much as possible", then of the list of links: "im cool with the list u made write it up"):** three free sites, each with something the Slate does not show. Hoops Nightly's game page: expected starters, who is out with return dates, each team's game before and after, the season series, rest and travel. databallr's day: before the game both injury reports and the lines of 12 books, after it lineups by quarter and the box score with potential assists. Rotowire's lineups: expected or confirmed starters, "May Not Play" with Out and Questionable, referees.
**What:**
1. Where: the game's links on a Slate card (`src/slate/gameLinks.tsx`), after CK-207's link.
2. "HN": `https://hoopsnightly.com/games/<YYYY-MM-DD>-<away>-at-<home>`, the game's date in the US, its own three-letter codes in lower case. Read in a browser: `2027-01-01-sas-at-was`, `2026-12-31-nyk-at-phx`. Its codes for the other 26 teams were not read: step 1 reads them off `https://hoopsnightly.com/scores`. A team whose code is not sure gets `https://hoopsnightly.com/scores` and the hover says "pick the game there". Never guess a code. Hover: "Hoops Nightly: starters, who is out, rest and travel".
3. "DB": `https://databallr.com/live/<YYYY-MM-DD>` (read: `/live/2027-01-02`). Hover: "databallr, this day: injuries and lines before the game, lineups and potential assists after. Pick the game there."
4. "RW": `https://www.rotowire.com/basketball/nba-lineups.php` on today's Slate and the same address with `?date=tomorrow` on tomorrow's. Rotowire has no other day, so no other Slate has this link. Hover: "Rotowire: expected starters, who may not play, referees".
5. They reach the gauntlet's Slate widget through the package. The card grows no taller (CK-196's rule).
6. The three names go on the public build's blocklist.
**Tests:** unit: the three links of a game; Rotowire only today and tomorrow; a code not sure gives the scores page. e2e: the card has them.
**Estimate:** build ~30 min · suite ~10 min

### CK-210 — A team's schedule: a link to its injuries on Hoops Nightly
**In short:** On one team's schedule, a small "Injuries ↗" beside the team's name opens that team's injury list on Hoops Nightly.
**Batch:** B
**Sites:** private only
**Why (owner, 2027-01-02, Claude chat, after a night of reading databallr and other sites in a browser: "yeah we gotta incorporate this fucking thing as much as possible", then of the list of links: "im cool with the list u made write it up"):** Hoops Nightly's team injury page says who is out, since when, the return date and the latest changes ("previously out"), checked every 15 minutes, with no scrolling to the team as on CBS.
**What:**
1. Where: the Schedule tab with one team picked, beside the team's name.
2. `https://hoopsnightly.com/teams/<nickname>/injuries`. Read in a browser: `knicks`, `hawks`. The other 28 nicknames were not read: step 1 reads them off `https://hoopsnightly.com/teams`. A team not sure gets `https://hoopsnightly.com/injuries` and the hover says "pick the team there".
3. Hover: "Hoops Nightly: who is out and what changed".
**Tests:** unit: the link of a team. e2e: it is there on a team's schedule and not on All teams.
**Estimate:** build ~20 min · suite ~10 min

A batch from the owner (2027-01-02, Claude chat, 31 numbered notes with pictures of his live apps; the calendarkit ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### CK-211 — Slate: no star on the cards when the header already names the day
**In short:** On a big day the Slate's header says "New Year's Day" once, and the yellow star above every game's time is gone.
**Batch:** C
**Sites:** both
**Why (owner, 2027-01-02, note 2, "no need for these starts everywhere the new years day/whatever holiday or date label at the header should be enough"):** the picture showed the Slate of Fri Jan 1: the header with the yellow "New Year's Day" chip, and a small yellow star above the time of each of the six cards.
**What:**
1. On the Slate (its cards and its strip), the star (`BigDayMark`, `src/slate/bigDay.tsx`) is not drawn while the Slate's header shows that day's label.
2. Views where the day's label is not on screen keep the star as it is (the league calendar, a team's list and cards).
3. The page key keeps its star row only where a star can still show.
4. It reaches the gauntlet's Slate widget through the package.
**Tests:** e2e: a big day's Slate has the header's label and no star on a card; a team's list of that day still has it. @size not needed.
**Estimate:** build ~15 min · suite ~10 min

### CK-212 — Slate: the road trip or homestand count sits on the plane or house that was already there
**In short:** A team on a road trip or a homestand has one icon, not two: its usual plane or house with a small "3/5" on the corner, and only from three games in a row.
**Batch:** C
**Sites:** both
**Why (owner, 2027-01-02, note 23, "this new homestand thing aint it man i still want the information obviously but not like this im also open to a redesign of the slate in size but ill need really close to reality visuals if we gonna change this area here i look at it 10000 times a day"; shown three drawings on a Slate card he answered "23. a"):** the picture showed CK-204 on a card (Cavaliers @ Hornets): a second, pink plane with "1/2" under it squeezed between the B2B badge and the plane that was already there, and a blue house with "3/3" on the other line. Two planes side by side read as one thing, and a mark from two games in a row is on most cards. The card's size does not change.
**What:**
1. Take CK-204's own mark (the second plane or house with the fraction under it) off the Slate card and the League List.
2. The icon that was there before CK-204 (the plane or house of the team's night) carries the count as a small badge on its top-right corner, the way a busy-stretch chip carries its number: "3/5" = third game of five. CK-204's colours: the road trip's for a trip, the homestand's for a homestand.
3. Only from three away or home games in a row. Two in a row shows no badge.
4. CK-204's pop-up (the whole trip, a square per game) opens from that icon, by CK-205's rules.
5. The card's line is as wide as before CK-204: nothing else on the line moves.
6. It reaches the gauntlet's Slate widget through the package.
**Tests:** unit: a run of two gives no badge, a run of three gives 1/3, 2/3, 3/3. e2e: a card of a team on a trip has one icon with the badge and no second icon; its hover opens the trip. @size: the line's width.
**Estimate:** build ~40 min · suite ~10 min

### CK-214 — Slate: my own links on a game and on a whole day
**In short:** A game's small menu gains "+ Add link": a link you paste there stays on that game, or on every game of that day.
**Batch:** C
**Sites:** private only
**Why (owner, 2027-01-02, note 15, "i should get the option of manually adding links here for individual games or for that whole days slate so it shows up for every team of that day"):** the picture showed a card's game menu with its three fixed links: "NBA.com ↗", "Knicks last 10 ↗", "Nuggets last 10 ↗".
**What:**
1. Where: the game's menu of a Slate card (`src/slate/gameLinks.tsx`, private: `src/private/gameMenuLinks.ts`), under the fixed links.
2. "+ Add link" opens two boxes (address, and a name that may stay empty) and a choice: "This game" or "Every game of this day". Enter or a click away saves.
3. A link of the game shows in that game's menu only. A link of the day shows in the menu of every game of that day, under a thin line, and is the same link everywhere: changing it in one menu changes it in all.
4. Each of your links has a small "×" to remove it and opens in a new tab. Only addresses that start with http or https are taken; anything else says "That is not a web address".
5. Saved where the Slate's notes are saved, so they are in the backup and the gauntlet's Slate widget shows them too.
**Chosen in Claude chat, not yet confirmed by the owner:** saved in the browser with the notes (not in a database); an empty name shows the site's name ("databallr.com").
**Tests:** unit: the links of a game are its own plus the day's. e2e: add a link to one game, it is on that game only; add one to the day, it is in every game's menu; remove it. Not on the public build.
**Estimate:** build ~50 min · suite ~10 min

### CK-213 — Season series: which earlier meetings I watched, in the pop-up and under the time
**In short:** The season series pop-up says "WATCHED" or "NOT WATCHED" on every game already played, and under a game's time on the Slate there is one small box per meeting, yellow for the ones you watched.
**Batch:** D
Blocked: waits for calendarkit CK-206, bettracker BT-377
**Sites:** private only
**Why (owner, 2027-01-02, note 30, "i want the eyes thing in here i gotta know right away if i watched these games maybe something displayed that i watched some of these games alsways displayed on the slate in that second image section and maybe that area should get redesigned around that gimme visuals for all those decisions"; of the first drawings, small eyes and dots: "im not feeling no options on neither one here"; of the second round: "30 p1 with the p2 line but aligned (img 1) / s2"):** the pictures showed the pop-up "CLE – CHA · 3 meetings" (three squares: Nov 9 played, Jan 2 tonight, Apr 4 to come) and the "↗ G2/3" chip under a card's time. The watched marks are bettracker's (CK-206).
**What, in the pop-up (`src/slate/series.tsx`):**
1. Every meeting already played has a band across the bottom of its square, in words: yellow "WATCHED", grey "NOT WATCHED", and a dashed "WATCHED?" when it was never answered. A click on the band goes to the next of the three and saves it in bettracker, as CK-206 does for the eyes.
2. Above the squares, one line: "You watched 1 of 1 so far: Nov 9", the count and the dates in yellow; "You watched 0 of 1 so far" in grey. Nothing when no meeting was played yet. The picture he sent with "but aligned" was this line alone.
3. Games to come and tonight's game have no band.
**What, on the Slate card (the spot under the time):**
4. "↗ G2/3" becomes plain text with the same link, and under it one small box per meeting of the series, in order: yellow with a tick = watched, grey with a cross = played and not watched, a blue outline with its number = tonight's, empty with its number = still to come.
5. A box opens the series pop-up (step 1 is where a mark is set).
6. The meetings and their days come from the series rule (`src/data/series.ts`); which were watched comes from bettracker in one request for all the earlier meetings of the day's games (BT-377). bettracker not answering never slows the Slate: the boxes of played games then show as not answered.
7. It reaches the gauntlet's Slate widget through the package. The public site keeps the chip as it is.
**Chosen in Claude chat, not yet confirmed by the owner:** "aligned" is read as: the line starts on the same left edge as the pop-up's title and the first square. A played game never answered is a dashed box with "?" on the Slate (it was not in the drawing). The time's column keeps its width; a series of four fits as four 20 px boxes.
**Tests:** unit: the boxes of a series from the meetings and a made-up answer. e2e with a made-up answer: the band's three states by clicks; the line's words; the boxes under the time. @size: the time's column does not grow.
**Estimate:** build ~90 min · suite ~10 min
