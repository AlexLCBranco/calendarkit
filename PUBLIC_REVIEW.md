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

- Done: the plan (build order, the holes below), a sweep of every outside address and data file in the code.
- Slate tab → sub-tab "Slate": every control listed from the live site (v1.170.0) with a verdict (below). The
  owner has NOT yet said which of them he wants in the public version: that is the next thing.
- Not started: Slate → Spots, Slate → Notes, Schedule (List, Calendar, team and league, the two-schedules page),
  Cup (every part), Standings, the map, the top bar's "Go anywhere".

## List 1 — public version only

| # | Item | Status |
|---|---|---|
| P1 | Share stays in the public build: Copy link, and pictures made for posting (Twitter, Reddit). Only the gauntlet-style copy (transparent, room to scribble) and the marquee selection come out. Owner 2026-12-20: sharing on Twitter or Reddit "is a little different than a copy paste thing for the gauntlet". Changes CK-122 | Decided by the owner |
| P2 | Pictures for posting need a solid background; `share.ts` not read line by line. The "Site name on pictures" checkbox already exists in the Share menu | To check when specced |
| P3 | A link preview card that shows the actual Slate when a link is posted (needs server work) | Later step for `GO_PUBLIC.md`, not v1 |
| P4 | The public build must not produce the gauntlet's Slate widget (`vite.slate.config.ts`, `vite.slatekit.config.ts`) or the `slate.html` demo page. Adds to CK-120 | Claude chat's, technical |
| P5 | Injuries links in a game's "⌄" menu and on team pages (ESPN team injury pages; `official.nba.com/nba-injury-report/`, an inside page) and ESPN game pages for past seasons: on no list today, and CK-124's scan would not catch them. Out, or to a Google search (Claude chat suggests Google) | Waiting on the owner |
| P6 | Data files built from ESPN or stats.nba.com: `public/data/ratings.json` (Standings' Ratings set, ESPN), `public/data/history/` (past seasons' standings and playoff brackets from 2001-02, ESPN), the Cup history (stats.nba.com). CK-121 as written takes them out of the public build. Out, or rebuilt from a clean source later | Waiting on the owner |
| P7 | CK-125's hole: the schedule and scores are a file inside each deploy, so "the public site changes only when the owner promotes" would freeze the scores. Proposal: a push that touches only `public/data/` goes live on the public site by itself; anything touching code waits for the promote; the blocklist scan runs on both | Waiting on the owner |
| P8 | Batch A is too big for one session (by word search in `src` + `api`: ESPN in 24 files, gauntlet 33, Hoops Junkie 18, moneyline 7). Proposal: CK-120 alone, then CK-121 + CK-122 | Waiting on the owner |
| P9 | Where `public/data/past-seasons.json` comes from (the season-series popup's older seasons); the script's comments point to ESPN | To check |
| P10 | The Cup trophy drawing: if it is a likeness of the real trophy, same risk as the logos | To check |
| P11 | Open-Meteo (cold-weather flag, map weather): its free tier is non-commercial with a credit line. Fine for v1; a problem the day ads are added. For `GO_PUBLIC.md`'s money notes and I-14 | To record |
| P12 | Vercel, checked 2026-12-20 in Vercel's docs: a staged production build (`vercel --prod --skip-domain`, then `vercel promote`) and a project setting that stops auto-assigning production domains exist; whether the free plan has that setting was NOT in what was read. On the free plan a rollback goes only to the immediately previous production deploy (safety net 13) | To record in CK-125 |

## List 2 — features and fixes for both sites

Default: an item here is "private only" until the owner says it is for both (`GO_PUBLIC.md`, safety net 8).

Empty so far.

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
