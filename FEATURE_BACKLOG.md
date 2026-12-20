# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready


Hoops Calendar v1 (owner, 2026-12-20: "lets build the public version of calendarkit following all the prevention steps on backlogkit it wont be public right away obviously but like a need a v1 for the public version"). CK-120 to CK-125 are the "prevention" steps of `GO_PUBLIC.md`, nothing else: the public site's extra features (phone version, favourites, hide scores, settings, shortcuts, touch, time zones) are NOT in v1 and stay steps there. Nothing in these items changes what the owner sees at gauntlet-home.vercel.app/calendar, except the PRIVATE mark of CK-120. v1 keeps today's data (the daily NBA schedule copy): the BALLDONTLIE decision stays the owner's, open in `GO_PUBLIC.md`, and must be made before the address is shown to anyone.

### CK-120 — One code, two sites: the "public" switch
**In short:** The same code can now be built as the private CalendarKit or as the public Hoops Calendar; the private site gets a small "PRIVATE" mark and otherwise looks the same.
**Batch:** A
**Sites:** both
`GO_PUBLIC.md` steps "one repo, two sites" and safety nets 1, 2, 6, 8 and 10.
- One build-time setting says which site is built. PUBLIC IS THE DEFAULT: the private things are in a build only when a setting that exists on the private Vercel project alone says so (a secret value, not just "true"). A forgotten or misspelt setting gives the public site. Check first how gauntlet gets this app (the `/calendar` rewrite, and the slate and slatekit builds it installs from this repo): the private site and the gauntlet's widgets must keep everything they have today.
- Private code lives in its own folder (for example `src/private/`). A lint rule stops any file outside it from importing it, except through one small gate file. In the public build the gate resolves to empty stand-ins, so the private code is left out of the built files, not just hidden on screen.
- Private until proven public: a new feature is private unless its spec says `**Sites:** both` or `public only`. Write this rule into CLAUDE.md.
- The private site shows a small "PRIVATE" mark (a corner of the header, quiet, always on screen). The public site never shows it. The public site's name on screen and in the tab is "Hoops Calendar" (working name); the private one stays "CalendarKit".
- `npm run build` keeps building the private site's files as today when the setting is there; add `npm run build:public` and a way to run and test the public build locally.
- This item moves nothing yet: CK-121 and CK-122 move the things. Ship it with the gate, the rule, the two builds and the mark.
- Tests: unit for the switch (no setting, wrong value, right value); e2e: the private build shows the mark, the public build does not and carries the public name.

### CK-121 — Public build: the "trouble" list is out
**In short:** Hoops Calendar has no odds, no FanDuel link, no team logos and no links into NBA.com; CalendarKit keeps them all.
**Batch:** A
**Sites:** both
`GO_PUBLIC.md` step "hidden in the public build, the trouble list" (owner ok 2026-12-15: hidden, not removed).
- Out of the public build, through CK-120's gate: the moneyline odds; the FanDuel link in the Slate's "⋯" menu; the "one bet" mark; ESPN's feeds (`api/odds.ts`, `src/data/odds.ts`: odds, live scores, same-night finals); every stats.nba.com call; the team logo files (`public/logos` is not copied into the public build; teams show as tricodes on their team colour, readable on every team's colour); every link to an inside page of NBA.com or League Pass.
- The Cup prize money STAYS: a public fact, not gambling.
- First step, before moving anything: list every place the code uses ESPN or stats.nba.com (found from chat by search, not read line by line: `src/data/odds.ts`, `api/odds.ts`, `src/slate/series.tsx`, `src/slate/gameLinks.tsx`, `src/data/cup.ts`, `src/data/nbaHistory.ts`, and the scripts `update-ratings`, `build-cup-history`, `make-nba-history`, `make-past-seasons`) and write in the report what the public site loses with each. Known and accepted by the owner (2026-12-15): no live scores and no same-night finals at the start; scores arrive with the daily update. Data files made by a script ahead of time (history, ratings) are not calls from the site: say in the report which ones those are and where their data came from, and leave them in unless they came from ESPN or stats.nba.com.
- Nothing on the public site may look broken where a thing was taken out: no empty gaps, no dead buttons, no "undefined".
- Tests: e2e on the public build: Slate, a team's schedule, standings, a game card and the "⋯" menu show none of the above; the private build still shows all of it.

### CK-122 — Public build: the "personal" list is out, and game links go to Google
**In short:** Hoops Calendar has none of the owner's personal shortcuts, and clicking a game opens a Google search for it.
**Batch:** A
**Sites:** both
`GO_PUBLIC.md` steps "the personal list", "the Hoops Junkie links come out" and "no Watch button".
- Out of the public build, through CK-120's gate: the Underdog link; the halftime-timer countdown; every link to gauntlet; copy-as-image and marquee copy; the "stay away" mark; the Watch button; every Hoops Junkie link.
- Kept for everyone: the notes and the eyes (will watch / watched).
- In the public build a game's link opens a Google search for that game in a new tab: "<away team> <home team> <date>", also for past-season games (which link to NBA.com on the private site).
- Tests: e2e on the public build: none of the above on any page; a game's link is the Google search with the right teams and date; the private build is unchanged.

### CK-123 — Public site: credit line, "not affiliated" line, feedback link
**In short:** Hoops Calendar's footer says where the data comes from and that it is not connected to the NBA, with a link to send feedback.
**Batch:** B
**Sites:** public only
`GO_PUBLIC.md` step "a Data: NBA.com credit line…".
- A quiet footer on every page of the public site: "Data: NBA.com" (the NBA terms ask for a prominent credit; "NBA.com" as plain words linking to the NBA.com home page only, never an inside page, never a logo) and "A fan site. Not affiliated with the NBA or its teams."
- "Send feedback": a link to the owner's Tally form, its address in one setting. The form does not exist yet (owner's step in `GO_PUBLIC.md`): while the setting is empty the link is not shown.
- The public site asks search engines not to list it (`noindex`) until the owner launches; one setting turns that off.
- Tests: e2e on the public build: both lines on Slate and on a team page; no feedback link with the setting empty, the link with it set; the noindex tag is there.

### CK-124 — Public build checks itself before it can go out
**In short:** Nothing changes on screen: the public build now fails by itself if anything private is found in its files.
**Batch:** B
**Sites:** public only
`GO_PUBLIC.md` safety nets 3 and 4.
- After `build:public`, a script reads every built file and fails the build on a blocklist: FanDuel, moneyline / odds wording and code, ESPN feed addresses, stats.nba.com, Hoops Junkie, Underdog, gauntlet addresses, halftime-timer, League Pass and inside NBA.com links, any file from `public/logos`, the "PRIVATE" mark, and the names of the files in the private folder. A failed build deploys nothing, so the last good version stays up.
- The blocklist lives in one file with one line saying why each entry is there. A word that must appear for a good reason (the "Data: NBA.com" credit) is allowed by an exact-match exception, never by loosening the rule.
- The e2e suite gets a `public` project that runs CK-121's, CK-122's and CK-123's tests against the public build; it runs in the full check and in CI next to the private one.
- Tests: the scan passes on a clean public build and fails when a private thing is planted in it (a test plants one and takes it out).

### CK-125 — Hoops Calendar gets its own address (not announced)
**In short:** The public version is live at its own address for the owner to look at, and it changes only when he says so.
**Batch:** C
**Sites:** public only
`GO_PUBLIC.md` safety nets 5, 7 and 9. This is v1 for the owner's eyes: the address is given to no one, and the site is `noindex` (CK-123).
- A second Vercel project built from this repo with `build:public`, at `hoops-calendar.vercel.app` if that name is free (a domain is the owner's step, later). The private setting of CK-120 is NOT on this project, and the public address is attached to this project only; `/calendar` on gauntlet keeps pointing at the private one.
- Publishing is a deliberate act: a push updates the private site by itself as today; the public site's live version changes only when the owner promotes a preview he has looked at. Whether Vercel's free plan allows this is NOT checked: check it first. If it does not, stop before creating anything and write the options in the report (for example: the public project builds only from a `public-release` branch that is moved by hand).
- Vercel budget: the public project must not rebuild on pushes that only touch list files, and the daily data update must not cost two full deploys a day if one can serve both; say in the report what a day costs in deploys and requests.
- One live check after each public deploy, inside the Vercel budget: the page loads, the version matches, CK-124's blocklist words are not in the page.
- The stale-data banner and the data-freshness job work on the public build too (`GO_PUBLIC.md` step "test the stale-data banner"): test both there and fix the wording if it names private things.
- When this ships: tick the steps it closes in `GO_PUBLIC.md` and write the address there.
