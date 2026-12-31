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

### CK-201 — Smaller screens and split screen on the owner's own site, and the rules for his other sites
**In short:** Every tab of the private CalendarKit stays usable on a smaller monitor and in a half-screen window, and the rules used are written down for the owner's other sites.
**Batch:** B
**Why (owner, 2026-12-31, notes 21 and 22, "we gotta fix the view of all our websites on smaller screens and split screens man its fucking terrible", "focus on calendarkit for those cause smaller screens really fuck with it we gotta find the right balance", then "i started using a smaller monitor and our fucking shit loses a lot of value" and "for private stuff its just for me i had to use a smaller one and it sucks"):** the site was drawn for his full window (about 1900 x 870). He now also works on a smaller monitor, and beside other windows. A private site only has to fit the screens he uses; the public site has its own item (CK-202).
**What:**
1. Window sizes to hold. His smaller monitor (owner, 2026-12-31, a picture of Windows' display settings): 1280 x 1024 at 100% scale, so a full browser window there is about 1280 wide and 890 high (measure the real inner size with the taskbar and the browser's bars; do not trust this estimate). That size comes first and must look right, not only pass: it is narrower than his big window (about 1900 x 870) but a little taller, so use the height. The walk also covers 1536 and 1366 wide, half of the big screen (960) and half of the small one (640), at heights 890, 870 and 650.
2. At each: no sideways scroll of the page, no text over other text, the header never more than two lines, every control reachable. At 650 high, a page that fits his big window without scrolling may scroll down, never sideways.
3. The balance, in this order: first the page loses empty space; then secondary things go behind their hover or a "more" button (records, streaks, the second chip of a team); then columns drop (three Slate columns, then two, then one; the two-schedules view stacks). A team's name, the time, the score and the B2B mark never go.
4. Tab by tab: Slate, Schedule (list, calendar, zoomed days, two schedules), Standings, Cup, Spots, Notes.
5. A Playwright walk opens every tab at the sizes above and fails on sideways overflow or overlapping boxes, in the full check, so he does not test it by hand.
6. Write `docs/NARROW.md`: the sizes, the order above, what each tab drops at each width, and the owner's standing rule of 2026-12-31, word for word: "a public version of any of his sites must work on every screen size, because it is public; a private site only has to fit the screens he uses". The other repos' items read this file.
7. The report shows one picture per tab at 1280 x 890 and one at 960 wide.
**Chosen in Claude chat, not yet confirmed by the owner:** the extra sizes in step 1 beyond his 1280 x 1024 monitor, and the order in which things give way ("the right balance" is his to correct from the pictures).
**Tests:** e2e: the overflow walk, private config.
**Estimate:** build ~150 min · suite as the repo's full check

### CK-202 — Hoops Calendar works on every screen size
**In short:** The public site is usable at any window size, from a phone to a wide monitor.
**Batch:** C
**Sites:** public only
**Why (owner, 2026-12-31, "calendarkit public version should target all screens cause its public and that should be a standing rule for public versions of our websites"):** until now the public site followed the private one's layout, drawn for one big window.
**What:**
1. After CK-201 (its `docs/NARROW.md` and its walk are the base).
2. Every public tab holds from 360 px wide up to 2560, with no fixed breakpoints left untested: the walk runs at 360, 390, 430, 600, 768, 1024, 1280, 1366, 1536, 1920 and 2560 wide, at heights 640 and 870.
3. Same bar as CK-201: no sideways scroll, no text over other text, every control reachable; plus, under 768 wide, anything that only shows on hover also opens on a tap (pop-ups pin on tap, CK-88) and every tap target is at least 40 px.
4. This is the "phone version" step of `GO_PUBLIC.md` brought forward for layout only: the reduced phone feature set written there still decides what a phone shows; this item makes whatever is shown fit. Tick or reword that step in `GO_PUBLIC.md` to say so.
5. Nothing changes on the private site.
6. The report shows each tab at 390, 768 and 1366 wide.
**Chosen in Claude chat, not yet confirmed by the owner:** "all screens" read as 360 px to 2560 px, phones included; the list of widths; the 40 px tap target.
**Tests:** e2e (public config): the overflow walk at every width above.
**Estimate:** build ~180 min · suite as the repo's full check
