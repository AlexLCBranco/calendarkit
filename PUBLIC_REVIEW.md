# Public version review — calendarkit → Hoops Calendar

A working file, kept by Claude chat. Started 2026-12-20. Not a backlog: nothing here is built from directly.
The owner is going through the whole app, tab by tab, on the live site, over several chats. For each thing he
wants, Claude chat says: fine / fine with a change / out. Two lists are kept. When the review ends, list 1 is
written into `FEATURE_BACKLOG.md` (CK-120 to CK-125 and new items) and `GO_PUBLIC.md`, list 2 into
`FEATURE_BACKLOG.md` / `IDEAS.md`, with a numbered receipt, and this file is deleted.

How to continue in a new chat: read this file, `GO_PUBLIC.md` and CK-120 to CK-125 in `FEATURE_BACKLOG.md` on
`main`; open the live site (gauntlet-home.vercel.app/calendar) at the tab named under "Where we are"; go on from
there. The owner wants the live site looked at, not only the code. Vercel requests are a budget: a few page loads
per tab, no polling.

## Where we are

One chat per tab (owner, 2026-12-20). Order: Slate (done) → Schedule (All teams and one team, List and Calendar,
the two-schedules page) → Cup (every part) → Standings → last chat: what is on every page (top bar, Go anywhere,
Options, Share, the map), the items marked "last chat" below, and the final write-up with the receipt.

- Done 2026-12-20: the plan (build order, the holes below), a sweep of every outside address and data file in the
  code, and the whole Slate tab on the live site (v1.170.0): Slate, Spots, Notes.
- Done 2026-12-20 (second chat): the Schedule tab on the live site (v1.170.0), in a 1024-wide window, NOT the owner's
  full-size one: All teams List and Calendar, one team (BOS) Calendar and List, the two-schedules page (POR @ BOS)
  Calendar and List. Not opened: the 1w / 2w team views, a zoomed stretch, the hover popups, the date picker.
- Same chat, with the owner on his own screen (screenshots): every Schedule sub-view gone through for looks as well: All teams List, one team List, All teams Calendar, one team Calendar (month, 1 week), the zoomed stretch and the two-schedules Calendar (these two also seen live at 1900 wide). Results: P16 to P19, B9 to B49. Not seen by anyone in this chat: today's 2-week team page (B39), the two-schedules List at full width (B48).
- Third chat, 2026-12-20: the Cup tab on the live site (v1.170.0), the browser's viewport set to 1900 x 870, nine screens, each loaded once: Bracket, Groups, Schedule (League by group, League by date, Team = BOS), Simulator (Quick), History (Summary, 2025 Groups, 2025 Bracket). The Cup is over (BOS won on Dec 11), so NOT seen: anything live or "tonight" (`CupTonight`, `CupLiveBracket`, LIVE squares), the Bracket and Simulator while games are still to come, the Simulator's Detailed mode and saved scenarios, History 2024 and 2023, every hover popup, the marquee and the copy buttons. Results: P20 to P27, B51 to B62; most wait on the owner.
- Cup tab closed 2026-12-20. Still open there: B55 (small things on Groups, never put to the owner), B58's side panel (needs a mock), B60 (the small strip, follows B53), and the To check items P25, P27, B61.
- Next chat: the Standings tab. Open gauntlet-home.vercel.app/calendar at 1900 x 870 and start there.

## List 1 — public version only

| # | Item | Status |
|---|---|---|
| P1 | Share stays in the public build: Copy link, and pictures made for posting (Twitter, Reddit), also per game ("Copy link to this game's night", "Copy picture of this game"). Only the gauntlet-style copy (transparent, room to scribble) and the marquee selection come out. Owner: sharing on Twitter or Reddit "is a little different than a copy paste thing for the gauntlet". Changes CK-122 | Decided by the owner |
| P2 | Pictures for posting need a solid background; `share.ts` not read line by line. The "Site name on pictures" checkbox already exists in the Share menu | To check when specced |
| P3 | A link preview card that shows the actual Slate when a link is posted (needs server work) | Later step for `GO_PUBLIC.md`, not v1 |
| P4 | The public build must not produce the gauntlet's Slate widget (`vite.slate.config.ts`, `vite.slatekit.config.ts`) or the `slate.html` demo page. Adds to CK-120 | Claude chat's, technical |
| P5 | Public build: the three injuries links come out of each game's "⌄" menu (both teams' ESPN injury pages, `official.nba.com/nba-injury-report/`); they stay on the private site. Owner: "take away the injuries". Still to settle in the Schedule chat: the "Injuries ↗" link on a team's pages and ESPN game pages for past seasons (on no list, and CK-124's scan would not catch `www.espn.com` links) | Decided for the Slate menu; the rest open |
| P6 | Data files built from ESPN or stats.nba.com: `public/data/ratings.json` (Standings' Ratings set, ESPN), `public/data/history/` (past seasons' standings and playoff brackets from 2001-02, ESPN), the Cup history (stats.nba.com). CK-121 as written takes them out of the public build. Out, or rebuilt from a clean source later | Waiting on the owner (Standings / Cup chats) |
| P7 | CK-125's hole: the schedule and scores are a file inside each deploy, so "the public site changes only when the owner promotes" would freeze the scores. Proposal: a push that touches only `public/data/` goes live on the public site by itself; anything touching code waits for the promote; the blocklist scan runs on both | Waiting on the owner (last chat) |
| P8 | Batch A is too big for one session (by word search in `src` + `api`: ESPN in 24 files, gauntlet 33, Hoops Junkie 18, moneyline 7). Proposal: CK-120 alone, then CK-121 + CK-122 | Waiting on the owner (last chat) |
| P9 | Where `public/data/past-seasons.json` comes from (the season-series popup's older seasons); the script's comments point to ESPN | To check |
| P10 | The Cup trophy drawing: if it is a likeness of the real trophy, same risk as the logos | To check (Cup chat) |
| P11 | Open-Meteo (cold-weather flag, map weather): its free tier is non-commercial with a credit line. Fine for v1; a problem the day ads are added. For `GO_PUBLIC.md`'s money notes and I-14 | To record |
| P12 | Vercel, checked 2026-12-20 in Vercel's docs: a staged production build (`vercel --prod --skip-domain`, then `vercel promote`) and a project setting that stops auto-assigning production domains exist; whether the free plan has that setting was NOT in what was read. On the free plan a rollback goes only to the immediately previous production deploy (safety net 13) | To record in CK-125 |
| P13 | Public build: the game menu has only the two copy entries left, so its icon becomes a share icon; the cold-weather ❄ (which replaces the arrow today) moves to the card's time rail | Decided (owner: yes) |
| P14 | "Add to my calendar" in the game menu (the game into the visitor's Google or phone calendar, tip-off in their time zone); Claude chat's suggestion | Decided (owner: yes) |
| P15 | The Underdog button: out of the public build (already in CK-122), stays on the private site and in the gauntlet's Slate. Owner: he refreshes Underdog constantly while waiting for news, it saves clicks | Decided, nothing changes |
| P16 | The "Injuries ↗" link beside the team box on a team's pages (ESPN's team injuries page). Out of the public build like the Slate menu's injuries links (P5), stays on the private site (owner, 2026-12-20: \"take away the injuries here for the public version\"); CK-124's blocklist gets `www.espn.com` | Decided by the owner |
| P17 | P1 said the marquee selection comes out. On the Schedule tab the marquee is also how "Zoom on these days" (CK-79) and "Copy link" with the games outlined (CK-103) work. Proposal: the marquee stays in the public build; only its "Copy selected games as image" button and the hover "Copy day as image" button (league list, league week, team month, zoomed stretch) come out. Changes P1 and CK-122 Owner, 2026-12-20: the marquee stays and gets better if a way is found; \"if it sucks then scrap it for the public website\"; what is needed is \"a better way of selecting specific stretches for the stretch view\" (B50) | Decided by the owner |
| P18 | "Rotations ↗" (rotationkit) is hidden today behind a placeholder address in `src/config.ts`; the day a real address is set it would show on both sites. Goes on the private list and CK-124's blocklist | Claude chat's, technical |
| P19 | Schedule tab, nothing new to decide: every game's "↗" (Hoops Junkie; seen on the league list, team list, both two-schedules views) becomes the Google search (CK-122), and so do the season-series popup's past-season squares, which open ESPN game pages today (`src/slate/series.tsx`; closes that part of P5); live scores in the cells go with the ESPN feed (CK-121); TV badges (ABC · ESPN, NBC · Peacock) stay while the NBA feed is the source | To record |
| P20 | Closes P10: the Cup trophy is the plain 🏆 emoji everywhere (`CupBracket.tsx`, `CupLiveBracket.tsx`, `CupHistory.tsx`, `NbaHistory.tsx`) and a generic line icon on the Cup tab's button; no drawing of the real trophy. Nothing to do | Checked in the code and on the live Bracket |
| P21 | Cup → History (Summary, 2025, 2024, 2023) is built from `src/data/cupHistory.json`, made by `scripts/build-cup-history.ts` from stats.nba.com (the Cup standings and that season's schedule). It is inside the app's code, not in `public/data/`. CK-121 as written takes it out of the public build. Claude chat's proposal: the History sub-tab is out of Hoops Calendar v1, stays on the private site; back later from a clean source. The Cup part of P6 Owner, 2026-12-20: "ok": History is out of Hoops Calendar v1 | Decided by the owner |
| P22 | Two small things the current Cup's tables rest on: last season's wins for tiebreaker 4 (`LAST_SEASON_WINS` in `src/data/cup.ts`, 30 numbers typed in once from stats.nba.com) and the regulation totals of overtime group games (the daily job reads them from cdn.nba.com box scores, the same place as the schedule). Claude chat's reading: both stay; the first is 30 facts in the code, not a feed, the second moves with the schedule's source (`GO_PUBLIC.md`, BALLDONTLIE notes: quarter scores) | To record |
| P23 | Cup tab, nothing new to decide: every "↗" (Bracket cards, Schedule rows, History brackets) and the Simulator's real-result rows, which are whole-row links, open Hoops Junkie today and become the Google search (CK-122); live scores, LIVE squares and the live bracket go with the ESPN feed (CK-121), not seen live; team logos on every Cup screen and in the Cup's team picker become tricode badges (CK-121); the prize money stays (its source in the code is a news article, `src/data/cupPrize.ts`) | To record |
| P24 | Cup → Schedule → Team has the same "Injuries ↗" link beside the team's name (seen on BOS): out of the public build, as P16 | Decided by P16 |
| P25 | Copy as image exists on the Cup tab too (`CupDestination.tsx`: the tab's copy button, the gauntlet day text carried by the Groups picture, a selection bar with copy): out of the public build as CK-122 / P17. Whether the marquee does anything on the Cup besides copying was NOT checked: if copying is all it does, it comes out there whole | To check when specced |
| P26 | Public build, the Groups pills: each pill is already filled with the team's colour, so a tricode badge "on its team colour" (CK-121) would be invisible on it. Proposal: in the pill, no badge, the team's name alone; the tricode badge everywhere else on the Cup. No mock shown yet Owner, 2026-12-20: "yes to all 5", no mock shown. In the public build's Groups pills: the team's name alone, no badge | Decided by the owner |
| P27 | Simulator: saved scenarios live in the visitor's browser (fine for everyone); a comment in `src/data/scenarios.ts` mentions the gauntlet's backup: the builder checks it is not a link to gauntlet (CK-122) | To check when specced |

## List 2 — features and fixes for both sites

Priority note (owner, 2026-12-20): the Cup is over and its tab "will barely be used at all" until the next one. Claude chat's reading: the Cup's looks items (B51 to B58, B60) go in the last batches at the write-up, after everything for Slate, Schedule and Standings; the public-version items (P20 to P27) keep their place, because the Cup tab is in the public build whether it is used or not.

Default: an item here is "private only" until the owner says it is for both (`GO_PUBLIC.md`, safety net 8).
All of B1 to B8 and B12 to B21 and B23 to B49 and B51 to B60 are layout with nothing private in them: `**Sites:** both`. The owner needs visuals to decide
layouts; the mocks were shown in the 2026-12-20 chat.

| # | Item | Status |
|---|---|---|
| B1 | Slate page: the side Spots panel goes; the cards widen so three columns fill the screen (owner: the side panel "is ugly"). Replaces his 2026-12-16 choice for that space (CK-101: Spots + map "for now") | Decided |
| B2 | Tonight's spots as one line above the cards (option B of three shown), each clickable to the Spots page; there with notes hidden and with notes shown; spots with a count of 0 are left out | Decided |
| B3 | Export notes / Import notes move off the Slate's notes line into the Options menu (owner never used them; they are the notes' only backup and the way to move notes between devices) | Decided |
| B4 | Slate page on both sites: each game a separate rounded card with a time rail on the left holding the time and the series chip (style C of three shown), two team rows, names / records / chips bigger, nothing new added in the odds' place. The gauntlet widget keeps today's tight grid "for the sake of space". The private site keeps logos and the odds column; the public one has tricode badges and no odds. With notes shown: the same card, the rail full height, the note box under the teams (two columns on the owner's screen, about 7% narrower); PRE label, ⇄, eyes, "switch all" and "Hide all notes" unchanged: the owner is fine with how the notes view works and looks. Builder: the page's card look must be split from the widget's first; `e2e/slate-same.spec.ts` (pixel pin) stays on the widget | Decided |
| B5 | Spots page: each game's two rows in one card with the Slate's time rail; the Opp. column dropped in that view; sorted by another column, single-team rows in the same rounded style with Opp. back (how sorting behaves today was NOT checked on the live page) | Decided |
| B6 | Spots page uses the full width (on the owner's screen the table stops at half): the cards stretch, text and chips bigger, like the Slate cards. No second thing beside the table | Decided |
| B7 | Notes page: no more big dead space at the sides (owner: fine only "if we had ads there"); left-aligned, Slate card style, the date in the rail; layout B: the filters (teams, month, All / PRE / LIVE / POST, search) in a left column, one wide column of notes. Owner picked B but is "not particularly sold" on either; a mix (filters left, notes in two columns) was offered and not drawn | Decided: B |
| B8 | Notes page with no notes yet: one line saying what notes are and where to write them (matters for a new visitor) | Decided (owner: yes) |
| B9 | Two-schedules page. Calendar: the day headers running into each other was a 1024-wide effect only: on the owner's screen (screenshot, IND @ UTA) they are fine; what does show there is the date-range box in the menu cut on both sides ("c 19, 2026 – Jan 1, 20"; the same fault as CK-105 on the zoom) and the run tags cut ("Home · …", B41). List: the time covered by the run tag was seen at 1024 wide only and not checked at full width; B28's chip removes the cause either way. For the public site's smaller windows (a `GO_PUBLIC.md` step): the 1024-wide faults stand | The date box: a fix, decided; the rest covered by B28 / B41 |
| B10 | "always team @ team" (owner, 2026-12-20): no "vs" anywhere on the site. A team's List writes home games as "DET @ BOS", away team first, the open team's tricode marked as in the team Calendar (CK-81); the two-schedules "Both schedules (vs)" label and any other "vs" follow. A neutral-court game keeps its "N" (CK-69). The builder searches every view for "vs" | Decided |
| B11 | Withdrawn for the owner's screen 2026-12-20: the empty band (about 45 px) between the top bar and the menu line was seen in a 1024-wide window only; his full-size screenshots have no such band. Kept only as a note for the public site's smaller windows (a `GO_PUBLIC.md` step): at 1024 wide the menu line sits about 45 px lower than it needs to | Withdrawn; a note for smaller windows |
| B12 | All teams List: the map takes the full height of the list; the hover hint and the legend sit right under it (today the map stops at half height, the legend is stranded far below, labels pile up in the Northeast) | Decided (owner: ok) |
| B13 | Withdrawn 2026-12-20: Claude chat assumed the yellow "N" was on every row. Checked in `src/slate/NoteMark.tsx`: it is drawn only on games that have a note (the owner had notes on all 10 games that night). Nothing to build | Withdrawn |
| B14 | All teams List: the dead gap between the home team's chips and "G1/3 ↗" at the right of each row. Owner: "we gotta figure out the perfect design here", and the answer "depends on what happens once the scores for the games appear or disappear". Seen live on Sat Dec 19 (finals, 1024-wide window): the two scores sit around the "@" and push the home half right; a day with any final keeps the score slots on all its rows (`LeagueListView.tsx`); "OT" is drawn after the home chips, far from the score; team logos were missing on played rows except one (ATL), not checked at full width. So a tail placed right after the chips (variants A, B) would jump when the first final arrives. Decided: nothing at the right end at all: series chip and "↗" in the time rail (as on the Slate card), "OT" beside the score; the row has one fixed width, sized for the with-scores case, so the map edge never moves. Owner: "its fine imma test everything again once its built anyway" | Decided |
| B15 | All teams List: each row gets the Slate's time rail (B4, style C) so List and Slate look like one site; no extra height | Decided (owner: ok) |
| B16 | All teams List: the record brighter than the place in the conference ("12th E" dim, "10-18" bright) | Decided (owner: ok) |
| B17 | All teams List: the selected day in the week strip is a filled background the same size as the other days, not the big outlined pill | Decided (owner: ok) |
| B18 | A link to a past day did not open that day: `?view=league&layout=list&date=2026-12-19`, loaded fresh in Claude's browser on 2026-12-20, opened Dec 20 (the address was rewritten). Matters for Share's "Copy link" on the public site. Seen once, cause not looked for | To check |
| B19 | All teams List: the purple line under a team's tricode (the team is in a compressed stretch: 3in4, 4in6, 6in9, 7in11) stays, but it must be explained somewhere and be clear (owner). Checked in `FatigueMark.tsx`: the wide-screen legend explains the chips, the B2B badges and the rest numbers, not the underline (only the narrow legend has a "3-in-4" key), and no legend was on screen in the owner's full-size screenshot of the list. Build: an underline entry in the wide legend, the legend visible on the list page (with the map's legend, B12), and the hover on an underlined tricode says why | Decided |
| B20 | All teams List: records with a one-digit number ("9-18", "5-24" beside "11-16") break the column alignment (owner). Fix: fixed-width record and place columns with equal-width digits; the hyphens line up (wins right-aligned to it, losses left-aligned), the place ("9th E", "13th E") right-aligned in its own column; mirrored on the away side | Decided |
| B21 | Clicking a team's place in the standings ("12th E", "3rd W") on a list row opens Standings with that team highlighted "like its selected" (owner). Same for "1st in the East" beside the team box on a team's pages. Claude chat read this as a request; what a click on the place does today was NOT established (nothing found by search in `GameCard.tsx` or `Standings.tsx`): the builder checks first | Decided |
| B22 | B2B badge, a test across the two sites (owner: "keep this one only for the private version for now imma test it out with both websites and figure out which one is better"). Confirmed by the owner: "I want the proposed one for the public version and I want u to keep the today version everywhere else". Everywhere else = the private site and the gauntlet's Slate widget: they keep today's badge (yellow fill on both nights, a dot after = 1st night, a dot before = 2nd night); the public build gets the proposed one on every page: 1st night an outlined yellow badge "B2B 1/2", 2nd night a filled one "B2B 2/2", home / plane icons unchanged, the legend updated. The loser is removed later; the owner decides after using both. Not layout-only like the rest: it is a per-site difference, so it goes through CK-120's switch. Width in the team calendar cells NOT checked | Decided |
| B23 | Bug, All teams List: hovering a row puts the row's Share button exactly where the note mark ("N") is, so the note mark can never be clicked there (owner, with a screenshot). Fix: the two never share a spot: the note mark keeps a fixed place at the right end of the row, the Share button appears on hover beside it (to its left). Goes with B14 (the row's right end is otherwise empty). The builder checks the other places a hover button and a note mark can meet (team list, calendar cells, the zoom) | Decided (a fix) |
| B24 | The "(+1)" after a tip-off past midnight ("00:00 (+1)") goes from every page where it is drawn, not only the list (owner: "aint nobody that stupid", "take that +1 away from everything its just a space killer"); the builder searches every view for it (Slate, lists, calendars, Cup, pop-ups, the gauntlet widget); hovering the time gives the full local date and time ("Mon Dec 21, 00:00"). Both sites. Note for `GO_PUBLIC.md`'s time-zone step (not v1): for a visitor in Europe every game is past midnight, and "Sun Dec 20 · 02:00" is ambiguous there; when the time zone becomes a setting, a day whose games are all past midnight gets one line at the top of the day ("times are on Mon Dec 21"), not a mark per row | Decided |
| B25 | The date picker pop-up "has to look better" (owner; ok to the mock shown 2026-12-20): the date is the main number in each cell (today the game count is big and bold and reads as the date), the count small under it ("8 gms", "–" on a day without games, that day dimmed), Cup rounds and holidays an orange dot with the name on hover (today a pill cut to "C…") with a one-line key under the grid, the selected day filled, cells about square so the picker is about 40% shorter. The builder checks every place this picker opens (Slate, lists, calendars) | Decided |
| B26 | All teams List map: the travel-lines key (away, home, since last game, to next game, straight-line miles) is on screen even when no game is hovered or pinned, when the map has no lines (owner). Fix: with nothing hovered or pinned the key shows only what is on the map then (the yellow B2B dot; the grey dot is on the map but has no key today: add it); the line keys appear only while a game is hovered or pinned. Goes with B12 (key right under the map) | Decided (a fix) |
| B27 | One team, List: the row closes up (owner: "ok to all that", 2026-12-20; mock shown in that chat). Today each row is three islands with voids (date, time, team on the left; the opponent's chips, "↗", series, TV in the middle; note mark, game number, record, streak at the far right) and the opponent's chips sit far from the opponent's name. New: the All teams list's row grammar (B14, B15): a rail with the date and the time, then one compact block in fixed columns: game number, the run chip (B28), the team's chips, the matchup as "away @ home" (B10) with each team's chips on its own side, series and "↗", TV, record and streak; nothing at the far right. What is in the row does not change. The owner tests it once built | Decided |
| B28 | One team, List: the Homestand / Road trip tag moves inside the row as a small chip ("Home 4/7", "Road 1/6") in its own column; the coloured stripe on the left stays. Today the tag sits on the row's top border, half outside it, cut off on the list's first row (and it covers the time on the two-schedules list, B9) | Decided |
| B29 | One team, List: consecutive rest days become one line ("Mon 21 – Tue 22 · 2 days off"); a holiday on a rest day keeps its label on that line | Decided |
| B30 | One date format on the whole site: "Sun, Dec 20", never "Sun 20/12" (the team list and the map's travel text use day/month today; a US visitor reads it wrong). The builder searches every view | Decided |
| B31 | Team list map, the travel text under the map: the colour only on the team tag and its stripe, the text in the normal colour, only the key numbers bold (miles, days of rest). Today whole lines are saturated pink and green | Decided |
| B32 | Team list map: the labels must not sit on the lines or the markers ("Boston −1°", "DET @ BOS", "BOS already here since…" on the line and the marker; "Oklahoma City" on the dashed line) | Decided |
| B33 | One team, List: the half-empty page. The list has its own scrollbar the full height of the page while the content stops halfway with "Load more games" and nothing under it. Fix: no inner scrollbar when the content fits; the list's box ends with its content | Decided |
| B34 | The star after the TV badge on the Christmas game (team list) is explained nowhere the owner or Claude chat could see: explain it in the hover and the legend, or drop it. What it means was NOT looked up | To check |
| B35 | All teams Calendar (the league week view): a complete redesign (owner: "really really disgusting", "bigger team names with just the essentials so its readable"; direction A of two mocks shown 2026-12-20). Seven day columns; each game one line with the two tricodes together around the "@" (today the away team is at the left edge, the home team at the right edge, a void between); text about one and a half times today's; the tip-off time written once per group of games; no chips: tiredness on the tricode itself (2nd night of a B2B filled yellow, 1st night outlined, compressed stretch underlined, as in B19, with the key under the grid); a small "TV" at the end of a national-TV line; holidays and the "in N days" labels in the day headers as today. The essentials only: B2B and 3in4 (as CK-117). This replaces what is left of CK-58 to CK-61 and CK-117 in the backlog: check them at the write-up. The private site's dot badge (B22) has no place here: this view has no badges | Decided |
| B36 | A second, separate view: teams by days (direction B; owner: "not as important and meaningful as A but i think it deserves its own thing on the app somehow somewhere"). One row per team, one column per day of the week, all 30 teams on one screen without scrolling; a cell is the opponent (lighter cell = home, "@ XXX" = away), an empty cell a day off; a B2B is two cells side by side (2nd night filled yellow, 1st outlined); a last column counts the team's games that week; tip-off time and the rest in the hover; a click on a cell follows the site's click rule. Where it lives: a third layout for All teams, "List · Calendar · Grid" (Claude chat's proposal; owner: "go with ur suggestion for now") | Decided |
| B37 | One team, Calendar: the owner is "fine with the design". One fix: every game cell gets the "↗" button to the game's page "just like everywhere else" (owner: today "i have to click weirdly to go to that games box score"). Owner's screenshot of a cell (Nov 30, BOS 125 @ 101 DAL): time and series chip on the first line, no "↗" anywhere in the cell. Place: right after the series chip on that first line (time · series · "↗", the same order as the lists' rail, B14). The same "↗" in the cells / cards of the 1 week, 2 weeks and zoomed views (none seen in the zoom, live). How the click works there today was NOT looked up: the builder checks, and keeps the cell's other clicks (teams to their schedules) as the click rule says. On the public site the "↗" is the Google search (CK-122) | Decided |
| B38 | One team, Calendar, "1 week": rebuilt (owner: "1 week mode is disgusting"; "lets go with ur suggestion"; mock shown 2026-12-20). Today: seven full-height day columns, a game's information in three pieces with voids between (matchup at the top, streaks in the middle, record / series / arena at the bottom), a whole empty column per rest day. New: no calendar grid. Each game day is a card as tall as its content: the lists' rail (date, time, series, "↗", B14), TV and holiday on the rail, the run chip (B28), the matchup "away @ home" (B10), the opponent's line (record, streak, chips), the team's line, the series status, the "Same arena since…" line. Rest days are narrow strips between the cards ("Mon–Tue · 2 days off"; a holiday keeps its label). Under the cards: the week's travel on the map (a placeholder in the mock: how the existing map is reused there was NOT checked; a homestand week has little to show). Nothing in today's cell is lost. The note mark, watch marks and hover Share keep working on a card. The owner tests it once built | Decided |
| B39 | One team, Calendar, "2 weeks": the same cards and rest strips as B38, one row per week, the cards more compact if needed, one travel area under both rows (owner: "i guess ull figure out something similar for the 2 week mode right"). Today's 2-week page was NOT looked at, live or in a screenshot, and no mock was shown: the builder shows the owner the result, and what today's 2-week page has that B38's card lacks must be kept | Decided, unseen |
| B40 | One team, the zoomed stretch (seen live at 1900 wide, BOS Dec 20 to 30, 11 days, 5 games; owner: "yes for everything", 2026-12-20): it becomes the same view as the new 1 week and 2 weeks (B38, B39): game cards and narrow rest strips, one design with three ways in (1 week, 2 weeks, any dragged stretch up to 14 days). Today 6 of the 11 cells were full-size rest-day boxes | Decided |
| B41 | The stretch views: the run tag is cut today ("Homest…", "Road trip …", the 4/7 lost): the short chip of B28 ("Home 4/7", "Road 1/6") | Decided |
| B42 | The stretch views: a summary line in the title, plain counts only: "11 days · 5 games · 4 home, 1 away · 1 back-to-back · 851 miles · 6 days off" | Decided |
| B43 | The stretch views: the space freed under the cards shows the stretch's route on the map (the travel area of B38; today the only trace is "851 mi since CLE" in one cell) | Decided |
| B44 | The zoomed stretch shows in the "1 week · 2 weeks · Month" switch as its own entry ("Dec 20 – 30 ✕"); today "Month" stays highlighted while zoomed and the only way out is a small "Back to month" button | Decided |
| B45 | The zoom must be findable: one line under the month ("Drag over days to zoom in"). Today it exists only as a drag nobody on the public site will guess. Related: I-7 (make clear everything is clickable). Also seen: a drag that touched 11 days said "2 games selected" and then zoomed on the 11 days: the bar should say the days it will zoom on | Decided |
| B46 | Two-schedules page, Calendar (seen live at 1900 wide, POR @ BOS, Dec 16 to 29; owner: "yes", 2026-12-20): essentials only. Fourteen day columns leave about 125 px a day and the cells are filled as if they had three times that: chips wrap into two-line blobs, the run tag is cut to "Home · …", a cell stacks up to eight things. New, per cell: time or score, the opponent, tiredness marked on the tricode (as B35); the rest (streak, rest days, the opponent's record and chips, the run, TV) in the hover. The detail belongs to the List layout | Decided |
| B47 | Two-schedules page: a summary line at the top for the game that was opened, plain facts for both teams side by side: "POR: 2 days rest, road game 4 of 6 · BOS: 3 days rest, home game 5 of 7" (plus B2B / stretch when there is one). The page exists to compare the two situations on that night | Decided |
| B48 | Two-schedules page: List is the default layout (dates down the middle, each team's game on its side); Calendar stays as the second layout. The List at 1900 wide was NOT seen (Claude chat's click missed); at 1024 wide its rows had the time covered by the run tag (B9, fixed by B28's chip) | Decided |
| B49 | Two-schedules page: the fixes decided elsewhere apply here too: no "vs" (B10), no "(+1)" (B24), the short run chip (B28 / B41), the "↗" (B37), one date format (B30) | Decided |
| B50 | Better ways to pick a stretch for the stretch view (owner: "we just need a better way of selecting specific stretches"; proposals are Claude chat's; owner: \"whatever u suggest man\"): (a) a click on a run tag ("Homestand · 4/7", "Road trip · 1/6") opens that whole run as a stretch; (b) a "Pick days" button by the 1 week · 2 weeks · Month switch: click the first day, click the last day, the stretch opens (up to 14 days); (c) Shift + click on a second day does the same (CK-111 is in the backlog: check it at the write-up). The marquee drag stays as one more way Build (a) and (b), the two a new visitor can see; (c) only as far as CK-111 already asks for it | Decided |
| B51 | Cup → History → Summary is the worst screen of the tab: two plain tables in very small text stretched over the full 1900 px with wide voids between columns, the lower 60% of the page empty. Needs a layout; mock shown 2026-12-20 Owner, 2026-12-20: "both are way better than the current version", no preference. Claude chat picks A: one card per Cup on top (champion, the Final, a click opens that year), then West and East side by side with a chip per year (W, F, SF, QF), bigger text, left-aligned | Decided: A (Claude chat's pick) |
| B52 | Cup → Bracket: the cards float in the middle of a tall box: an empty band of about a quarter of the screen between the round headings and the first cards, the prize lines ("QF loss $60,499 / player") stranded at the very bottom far from their rounds, the "West · Semifinal" headings far above the semifinal cards. The losing team's row is dimmed until it is hard to read ("DAL 122", "MEM 91"). "00:00 (+1)" is here too (B24) Owner, 2026-12-20: "yes to all 5", no mock shown. Build: the cards start right under the round headings, each prize line sits under its own round's cards, the losing row is dimmed less so it stays readable | Decided |
| B53 | Two different bracket designs for the same thing: this season's Bracket (team-colour glossy rows, group and record line) and History's bracket (flat cards, the winner outlined in yellow, record, rest days and miles per team). One design for both. Which one is the owner's pick Owner, 2026-12-20: "i like this seasons but the smaller ones have to fit a limited space so different shapes kinda make sense". So: History's full-page bracket takes this season's design; the small brackets (the Simulator's, the "Knockout rounds" strip of B60) keep a compact shape of their own | Decided by the owner |
| B54 | One title style for the Cup's five sub-tabs. Today: "NBA Cup · Group play" (plain), "NBA CUP KNOCKOUT BRACKET" (big, yellow, capitals), "NBA Cup history", a "SIMULATION" badge, and no title on Schedule Owner, 2026-12-20: "yes to all 5", no mock shown. Build: every Cup sub-tab gets the plain "NBA Cup · …" title that Groups has, Schedule included | Decided |
| B55 | Cup → Groups: the strongest screen; nothing to rebuild. Small things: the opponent names in the game squares are very small; the "Who advances" box is half empty; no key on screen for the star and the "WC" marks (not checked in a hover) | Waiting on the owner |
| B56 | Cup → Schedule, League, By group: dates as "Fri 30/10" (B30); a void between each matchup and its score; the right column (Quarterfinals, Semifinals, Final) is three small boxes with empty space between; the legend does not explain the blue "H" badge or the bold team Owner, 2026-12-20: "yes to all 5", no mock shown. Build: dates as "Fri, Oct 30" (B30); the score on the same side of the teams as in By date, close to the matchup; the legend explains the "H" badge and the bold team. The knockout column's empty space was not given a fix | Decided |
| B57 | Cup → Schedule, League, By date: the score is left of the teams here and right of them in By group; the columns have uneven heights, read down then across, and the Final falls below the screen (the page scrolls for one row); the group tag and "↗" sit far from the matchup; the date strip on top repeats the box headings Owner, 2026-12-20: "yes to all 5", no mock shown. Build: the score on the same side as in By group; the Final stays on screen without scrolling at the owner's size; the group tag and "↗" close to the matchup. Which side the score goes on is the builder's to propose, the same in both views | Decided |
| B58 | Cup → Schedule → Team: the same three-island row as the team list, in a narrow centred column with most of the page empty; "vs" (B10), "Fri 30/10" (B30), the unexplained star (B34). It takes B27 / B28's row. Proposal for the empty space: the team's group table and its bracket path beside the list. No mock shown yet Owner, 2026-12-20: "yes to all 5", no mock shown. Build: the row of B27 / B28, with B10, B30 and B34 applied. NOT decided: the group table and bracket path in the empty space; it needs a mock first | Decided (the row); the side panel open |
| B59 | Cup → Simulator once the Cup is over: every result is real, so there is nothing to pick; the page still says "pick the games to come". What it should be between the Final and next October is the owner's call (ideas: a "replay this Cup" mode where every game can be picked; or the sub-tab hidden until the next Cup). Also: the results on top are seven columns of small grey text of uneven height. Seen in Quick mode only, with nothing left to pick Owner, 2026-12-20: "idk man the cup already fucking ended this tab in general will barely be used at all". So nothing is built for the Simulator now; it stays as it is until the next Cup | Decided: nothing now |
| B60 | Cup → History, a year's Groups page: the "Knockout rounds" strip at the bottom is a tiny bracket in a half-empty box. Goes with B53 | Waiting on the owner |
| B61 | "Loading the bracket…" and "Loading the Cup history…" show on a bare page on first open; the history took a few seconds once. Seen once each, cause not looked for | To check |
| B62 | Good news for B35 / B46: the Cup schedule already marks tiredness on the tricode itself (2nd night filled yellow, 1st night outlined, the plane for changed cities, the underline for 3-in-4) with a one-line key under it. The builder of B35 starts from it | To record |

## Ideas to file in `IDEAS.md` at the end

- The spot in the Slate header where the Underdog button is: the owner thinks "there's potential for some links being placed there", does not know which yet [why: decision]
- Each game's "⌄" menu on the public site: "that button has potential but i dont know what to put there in a public version" [why: decision]

## Slate → Slate: what is on the page (live site, v1.170.0, 2026-12-20)

Verdicts are Claude chat's reading; "fine" still rests on the NBA feed being the source (open in `GO_PUBLIC.md`).

Top bar (every page)
1. Back / forward, "CalendarKit" to the start page: fine; the name becomes "Hoops Calendar"
2. "Go anywhere" search (Ctrl K): fine
3. Options: TV games only, miles / km, note marks, hide the Cup tab: fine
4. About (ⓘ): time zone line, "Data updated …": fine
5. Share: Copy link, Copy picture, Save picture, "Site name on pictures": stays (P1)

Slate row
6. Slate · Spots · Notes sub-tabs: fine
7. Pick a team, day arrows, date picker, Today: fine
8. Notes line: PRE / LIVE / POST "switch all", Show notes / Hide all notes: fine
9. "First tip-off in …": fine
10. Export notes / Import notes: fine (the `GO_PUBLIC.md` notes step is partly done already)

Slate header
11. "SLATE · <day> · NBA": fine
12. Underdog button: out

Each card
13. Tip-off time, team names, logos: fine; logos become tricode badges
14. Record and streak with hover: fine
15. Rest and fatigue chips (2d / 3d, B2B with home / plane, 3in4, 4in6, 6in9, 7in11): fine
16. Season-series chip and popup: fine for this season; older seasons depend on P9
17. "↗" under the time (Hoops Junkie): goes to a Google search
18. Moneyline odds: out
19. Eyes button and marks menu: watch marks and part marks (whole game, 1H, 2H, 1Q–4Q) fine; "Stay away" and "The one bet" out
20. "⌄" links menu: Player props out; team injuries and Official NBA injury report = P5; "Copy link to this game's night" fine; "Copy picture of this game" stays as share

With notes shown
21. A wide note box under each game, PRE label, ⇄ switch: fine

Spots panel (right side, only while notes are hidden)
22. Tonight's spots (2nd night of a B2B, 3+ days rest, rest edge, road trip game 4+, 6in9 / 7in11, 1,000+ miles): fine
23. "All Spots ›": fine

Not on screen that day, so not seen live: live scores (out anyway), final scores, the TV badge, Cup-game extras,
the cold-weather flag, the map beside the Slate (not shown at a 1024-wide window).

## Schedule: what is on the page (live site, v1.170.0, 2026-12-20, 1024-wide window)

Verdicts are Claude chat's reading; "fine" still rests on the NBA feed being the source.

Menu line (WHAT / HOW)
1. All teams, the team box with the divisions panel (logos become tricode badges): fine
2. "Injuries ↗" on a team's pages: P16
3. "1st in the East" (to Standings): fine
4. List / Calendar, 1w / 2w / Mo, month or day arrows, date picker, Today: fine

All teams, List
5. Week strip with game counts, "Sun, Dec 20 · 10 games": fine
6. Each row: time, record, streak, place in the conference, rest and fatigue chips, B2B with home / plane, series chip: fine
7. "↗" per row: Google search (P19)
8. Hover "Copy day as image": out (P17)

All teams, Calendar
9. At this window width: a month of day cells with the number of games, Cup rounds, Christmas Eve / Christmas labels: fine. The week view with the games in it (CK-58 to CK-61, CK-117) was not on screen at this width

One team, Calendar (month)
10. Team name, record, place, month name: fine
11. Cells: time, TV tag, series chip, score, both teams' rest / fatigue lines, Homestand n/7 and Road trip n/6 tags, Cup tags, holidays, today's outline: fine
12. Watch marks and note marks in the cells (CK-91, CK-106): fine, kept for everyone (CK-122)
13. Marquee: zoom and Copy link stay, copy as image out (P17)

One team, List
14. Rows with rest days, Homestand / Road trip tags, TV badge, game number, record and streak, "Load more games": fine
15. "vs" for home games: B10

Two-schedules page (Calendar and List)
16. Both teams' two weeks side by side, the game outlined, "Record now" links: fine; the layout at this width: B9
17. "↗" on played games: Google search (P19)

## Cup: what is on the page (live site, v1.170.0, 2026-12-20, viewport 1900 x 870)

Verdicts are Claude chat's reading; "fine" still rests on the NBA feed being the source. The Cup was over when seen.

Sub-tabs: Groups · Bracket · Schedule · Simulator · History (the tab opened on Bracket).
1. Groups: six group cards (team pills with place, star or WC, four game squares, W, L, DIFF), "Through Fri, Nov 27 · Final group tables", the "Who advances" rules, the Wild card race: fine; logos = P23, pills = P26, looks = B55
2. Bracket: quarterfinals, semifinals, Final and the champion box with 🏆; each card has round, date, time, "Final ↗", seed, group, record and differential, WC, HOST, score, arena; prize money per round: fine; "↗" = P23, trophy = P20, looks = B52 to B54
3. Schedule, League, By group: six group boxes and a knockout column, rows of date, matchup with tiredness marks, score, "↗", a key under it: fine; looks = B56
4. Schedule, League, By date: a date strip with game counts, one box per night, group tags, "Neutral · Hinkle Fieldhouse" on the Final: fine; looks = B57
5. Schedule, Team: team picker, "All teams", the team's Cup games (round tags, TV, game number, record, streak), "No remaining Cup games": fine; "Injuries ↗" = P24, looks = B58
6. Simulator: Quick / Detailed, "Save as…", "Reset to real results", the nights' results, six small group tables with tiebreak tags (H2H, PD), Wild card race, a clickable knockout bracket with rest and miles: fine as a feature; scenarios = P27, looks = B59
7. History: Summary ("Who usually makes the cut", 3 editions), and per year Groups / Bracket with the rules of that year: P21; looks = B51, B53, B60
