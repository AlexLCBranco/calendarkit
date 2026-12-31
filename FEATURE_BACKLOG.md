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

### CK-199 — Stretch chips: the number of the game in the corner, on the Slate and on both sites
**In short:** A 3in4 / 4in6 / 6in9 / 7in11 chip carries, in its top-right corner, which game of the stretch this one is.
**Batch:** A
**Sites:** both
**Why (owner, 2026-12-31, note 20, "i want these numbers indicating the current game thats on the top right cornner on the slate and for both versions of calendarkit for those too"):** the picture was one chip, "7in11", with a small round mark holding a number at its top-right corner. On the Slate the same chips carry a plain dot there.
**What:**
1. Find where a stretch chip already draws that numbered corner mark (the picture is from one of the owner's screens; if no view of this repo draws it, say so in the report and build it from this spec).
2. Every place a stretch chip is drawn gets the same mark: Slate cards, the lists, the calendars, the two-schedules view, the pop-ups' headers. The number is the game's place in the stretch (the 3rd game of a 4in6 shows 3). The gauntlet's Slate widget gets it with the next pin.
3. The chip's size, its pop-up and its hover do not change; the mark replaces the plain dot where there is one.
4. Both sites.
**Chosen in Claude chat, not yet confirmed by the owner:** the reading of the note (a number in the corner mark, everywhere the chip shows); the picture alone does not say which screen it came from.
**Tests:** unit: the game's number inside its stretch. e2e: a Slate card's chip shows the number on the private and the public build.
**Estimate:** build ~30 min · suite as the repo's full check

### CK-200 — Hoops Calendar: the B2B badge at the private site's size
**In short:** The public site's "B2B 1/2" / "B2B 2/2" badge takes the size of the private site's badge.
**Batch:** A
**Sites:** public only
**Why (owner, 2026-12-31, note 23, "these public hoops calendar b2b labels are way too big make them like on the private version lets see how they look"):** the picture showed a Hoops Calendar cell with a large yellow pill "B2B 2/2 · AA ✈" beside small chips ("4d", "+1").
**What:**
1. Where: the public badge of CK-131.
2. It gets the private badge's height, text size and padding. The words stay the public ones ("B2B 1/2" outlined, "B2B 2/2" filled) and "· AA ✈" stays.
3. If the words do not fit the private badge's box in a calendar cell, the badge may be wider, never taller.
4. The private site and the gauntlet do not change. The report shows a before and after picture, since he wants to "see how they look".
**Tests:** e2e (public config): the badge's height equals the private badge's height on the same cell.
**Estimate:** build ~15 min · suite as the repo's full check

### CK-201 — Narrow windows and split screen: the whole site, and the rules for the other sites
**In short:** Every tab of CalendarKit and Hoops Calendar stays usable in a half-screen window, and the rules used are written down for the owner's other sites.
**Batch:** B
**Sites:** both
**Why (owner, 2026-12-31, notes 21 and 22, "we gotta fix the view of all our websites on smaller screens and split screens man its fucking terrible", "focus on calendarkit for those cause smaller screens really fuck with it we gotta find the right balance"):** the site was drawn for his full window (about 1900 × 870); he now uses it beside other windows. This is not the phone version (a step of `GO_PUBLIC.md`): it is a desktop window made narrow.
**What:**
1. Widths to hold: 1280, 960 (half of his screen) and 720 px, at 870 and at 600 px high.
2. At each: no sideways scroll of the page, no text over other text, the header never more than two lines, every control reachable.
3. The balance, in this order: first the page loses empty space; then secondary things go behind their hover or a "more" button (records, streaks, the second chip of a team); then columns drop (three Slate columns → two → one; the two-schedules view stacks). A team's name, the time, the score and the B2B mark never go.
4. Tab by tab: Slate, Schedule (list, calendar, zoomed days, two schedules), Standings, Cup, Spots, Notes.
5. A Playwright walk opens every tab at the widths above and fails on sideways overflow or overlapping boxes, in the full check, so he does not test it by hand.
6. Write `docs/NARROW.md`: the widths, the order above, and what each tab drops at each width. The other repos' narrow-window items read it.
7. The report shows one picture per tab at 960 px.
**Chosen in Claude chat, not yet confirmed by the owner:** the three widths, the two heights and the order in which things give way ("the right balance" is his to correct from the pictures).
**Tests:** e2e: the overflow walk, private and public configs.
**Estimate:** build ~150 min · suite as the repo's full check
