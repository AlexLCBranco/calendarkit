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

### CK-193 — Hoops Calendar opens on today
**In short:** The public site opens on today's games again; it is stuck on 25 December.
**Batch:** A
**Sites:** public only
**Why (owner, 2026-12-28):** "the hoops calendar public should also open on whatever todays day is its currently stuck on december 25".
**What:**
1. Find out first why https://hoops-calendar.vercel.app opens on 25 December on 28 December, and write the cause in the report: the page's own "today" (it must be the viewer's day by the app's rule, a game after midnight belonging to the night before), or the public site's data or build having stopped on the 25th (the `publish` job, the daily data job that adds the scores to `public-release`, `AUTO_PUBLISH`).
2. Fix the cause, so the public site opens on today on every tab that has a day, as the private one does.
3. A check that would have caught it: the public browser tests (`e2e/public/`) open the site with the clock set three days after the build and expect that later day; and if the cause was stale data, the data-freshness workflow watches the public site too and goes red when its newest day is more than a day behind.
4. Only what the owner must do himself (a switch only he turns) goes to him, in one plain sentence.
**Tests:** e2e public: clock three days after the build → the page shows that day.
**Estimate:** build ~40 min · suite ~27 min

### CK-191 — "CLE leads 2–0" never breaks in the middle
**In short:** The season series line always stays whole: "2–0" is never split over two lines.
**Batch:** B
**Sites:** both
**Why (owner, 2026-12-28, picture of a small box reading "CLE leads 2–" with "0" on the next line):** "cmon man 2- 0 is crazy".
**What:**
1. Where: the series' words (`src/data/series.ts`, `src/slate/series.tsx`, `src/components/GameCard.tsx`, the pop-ups). The score part ("2–0", "1–1", "3–1") can never break: it is one piece. In a place too narrow for the whole sentence the line breaks only between words ("CLE leads" / "2–0"), or the box gets the room.
2. The same for every score written with a dash in a tight place (records "12-19", "W 112-104").
3. The owner did not say which screen the picture is from. Look for it at his size (1920 wide) on the Slate, the game card's series chip and its pop-up, the calendar's day boxes and the gauntlet's Slate widget; the fix is in the words themselves, so every place gets it.
**Tests:** unit: the text holds a non-breaking score. e2e @size: the series chip in its narrowest place has "2–0" on one line.
**Estimate:** build ~20 min · suite ~27 min

### CK-192 — A finished game still shows when it started
**In short:** After a game ends its card shows the start time again, small, where it is empty today.
**Batch:** B
**Sites:** both
**Why (owner, 2026-12-28, picture of a finished card: "Raptors 84 · 12-19 L3 · 3d" over "@ Magic 94 · 16-14 W1 · B2B · 6in9", an empty stretch, then the odds 2.50 and 1.56 and "PRE"):** "once games end show the start times again it shouldnt be empty like this".
**What:**
1. Where: `src/components/GameCard.tsx` (the Slate's card, and the gauntlet's widget that draws the same card). A finished game keeps its start time in the place it had before the game, smaller and grey ("21:30"), beside "Final" if that is written there.
2. A live game keeps what it shows today.
3. No card changes size: the time goes in room that is already there.
**Tests:** e2e: a finished game's card shows its start time; a live one is unchanged; the card's size is the same as before.
**Estimate:** build ~20 min · suite ~27 min

### CK-194 — The Slate card lines up
**In short:** On a Slate card the two teams' lines sit on the same columns: logo, name, score, record, streak, chips.
**Batch:** B
**Sites:** both
**Why (owner, 2026-12-28, picture of the card "SAS Spurs 93 · 27-6 W4 · 2d" over "@ NYK Knicks 91 · 15-16 L4 · 2d", with the star, "G1/2", "TV" and the share icon around it):** "everything here looks not aligned".
**What:**
1. Where: `src/components/GameCard.tsx` and its styles. The away and the home line use the same columns, so each thing sits exactly under the same thing: the "@" has its own narrow column (empty on the away line), then the logo, the name, the score (right-aligned, so 93 and 104 end together), the record, the streak, then the chips from one left edge.
2. Left side: the star, the series chip ("G1/2") and "TV" are centred on one vertical line, and as a group centred on the card's height. Right side: the share icon and the note mark sit on the card's top and bottom lines, the same distance from the edge.
3. Every text of a line shares one baseline; chips are centred on it.
4. The card's size does not change (the owner's rule for the NBA cards). Show the owner a before and after picture in the report.
**Chosen in Claude chat, not yet confirmed by the owner:** what "aligned" means here (steps 1 to 3); he gave only the picture.
**Tests:** e2e @size: on a card, the left edges of the two logos, names, records and first chips are equal, and the scores' right edges are equal.
**Estimate:** build ~45 min · suite ~27 min

### CK-195 — The trip in words, beside the team's map
**In short:** Next to a team's travel map there is a short list that says each trip in words, with dates and miles.
**Batch:** C
**Sites:** both
**Why (owner, 2026-12-28, picture of Toronto's two weeks, Dec 27 to Jan 9: the map with Orlando → Toronto 1,050 mi and Toronto ↔ Cleveland 189 mi, empty room at both sides of it):** "the map here is cool but i need actual words here explaining the travel".
**What:**
1. Where: the team's Schedule, Calendar view, where the map is drawn. In the empty room at the map's left, a list "The trip", in order, one line per stretch, from the same data the map and the day boxes use:
   - "Sat 26 Dec: played in Orlando."
   - "Sun 27 Dec: flies Orlando → Toronto, 1,050 mi."
   - "Mon 28 Dec to Sun 3 Jan: home, 4 games, no travel."
   - "Mon 4 Jan: flies Toronto → Cleveland, 189 mi. Plays there Tue 5 Jan."
   - "Wed 6 Jan: flies Cleveland → Toronto, 189 mi."
   - "Thu 7 and Fri 8 Jan: home, 2 games on back-to-back nights."
   - Last line, the total: "3 flights, 1,428 miles in 14 days."
2. Pointing at a line lights its leg on the map, and pointing at a leg lights its line.
3. Home stands of several games are one line; a road trip names each city in order. The day a flight is written on is the day the app already gives it in the day boxes ("→ Toronto 1,050 mi").
4. The map keeps its size; a window too narrow for both puts the list under the map.
**Tests:** unit: the lines for Toronto's two weeks from a fixture, the total equal to the header's "1,428 miles". e2e @size: hover a line → its leg is lit.
**Estimate:** build ~60 min · suite ~27 min

From the owner's batch of 2026-12-28, evening (Claude chat, 18 items with pictures).

### CK-196 — The Slate without its two extra boxes
**In short:** The Slate loses the "Note for the night" box and the "Tonight" box: the note becomes a thin line over the games and the night's facts go in the header line.
**Batch:** D
**Sites:** both (each part only on the site that has it today)
**Why (owner, 2026-12-28, picture of a four-game Slate with the two boxes in the last row):** "these 2 extra cells here aint it i think the note thing should be over the slate as like a small line and the dead space is better than this thing". On the header facts: "yeah valuable information there like that". "im starting to think that we just gonna have to have some dead space sometimes".
**What:**
1. The two cells go from the grid (`src/slate/DayNote.tsx`, `src/slate/TonightCard.tsx`). The last row's free cells stay empty.
2. The note of the night is one thin line over the first row of games, the grid's full width: greyed "Note for the night…" while empty, his text when written. It grows downward only while he types in it and goes back to one line (the rest in its hover) when he leaves it. Same store, same text as today (CK-182), so the Notes page and the gauntlet's Slate keep it.
3. The header line that says "SLATE · Tue, Dec 29 · NBA" goes on with the night's facts: "9 games · 2 on TV · 2nd night: CLE DEN GSW MIN". The "Not playing" teams are the hover of "9 games".
4. The gauntlet's Slate widget gets the same, since it draws this code.
**Tests:** unit: the header facts for a night with and without TV games and second nights. e2e @size: no extra cell on a 4-game and a 9-game night; the note line saves and shows on the Notes page; the header says the facts.
**Estimate:** build ~45 min · suite ~27 min

### CK-197 — The Grid page: eight fixes
**In short:** The Grid of all teams' weeks stops cutting its texts, shows results and marks in its cells, can be sorted by games, and lights the opponent's row when you point at a game.
**Batch:** E
**Sites:** both
**Why (owner, 2026-12-28, picture of the Grid, Dec 28 to Jan 3):** "i feel like this page has a lot of no brainer fixes man lets talk it through". He took all eight: "sure all of those are fine".
**What:**
1. The date range box is never cut ("c 28, 2026 – Jan 3, 20" today): it reads "Dec 28 – Jan 3" (the year only when the week crosses into another) and has the room it needs.
2. Day headings are never cut ("6 g…", "New Year's Day · in …"): the day and date on the first line, the number of games under it, a holiday's chip on a line of its own.
3. A finished game's cell says how it went: "W 112–104 vs CLE" in green, "L 98–110 @ BOS" in red, as the Standings squares colour them.
4. A game to come keeps "vs CLE" / "@ BOS"; its start time is in the hover.
5. The Slate's marks in the cell, small, after the opponent: national TV, the 3-in-4 stretch chip, the long-rest chip. Back-to-backs stay the yellow fill and outline of today. Same rules and pop-ups as the Slate's.
6. The key ("home game · away game · 1st night · 2nd night") moves from the bottom of the page to the top, beside List / Calendar / Grid.
7. The "Games" heading sorts: one click most games first, a second fewest first, a third back to A to Z. A small arrow says which.
8. Pointing at a game lights that row and the opponent's row; the rest dims a little. Nothing moves.
The 30 rows must still fit his window (1900 × 870) with no page scroll bar.
**Chosen in Claude chat, not yet confirmed by the owner:** the start time in the hover, not in the cell (cell and marks together would crowd one line).
**Tests:** unit: a cell's words for won, lost, to come; the sort. e2e @size: nothing is cut in the head at 1920; 30 rows without a scroll bar; the hover lights two rows; the marks match the Slate's for one night.
**Estimate:** build ~90 min · suite ~27 min

### CK-198 — A Standings square opens the schedule on that game
**In short:** Clicking a game's square in the Standings opens the team's schedule with that very game ringed.
**Batch:** F
**Sites:** both
**Why (owner, 2026-12-28, picture of the West's "Last 5 · next 3" squares):** "clicking a game here should highlight that game on the calendar at least".
**What:** `src/components/StandingsSquares.tsx`: one click already opens the row's team's schedule. It now opens it on the Calendar view at that game's month, the game scrolled into view and ringed for about three seconds (the soft ring the app uses for a picked day), and ← brings him back to the Standings where he was. The double click (the game's page) stays.
**Tests:** e2e: a click on a past and on a coming square lands on the Calendar with that game ringed; ← returns to the Standings at the same scroll.
**Estimate:** build ~25 min · suite ~27 min
