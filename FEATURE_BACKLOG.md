# Feature backlog — calendarkit

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are CK-1 and up: a new item takes the highest CK number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; CK is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

The public review (owner with Claude chat, 2026-12-20, five chats, every tab looked at on the live site v1.170.0, the owner's screen about 1900 x 870). Its working file `PUBLIC_REVIEW.md` is gone: everything decided in it is in the items below, in `GO_PUBLIC.md` and in `IDEAS.md`. Mocks were shown to the owner in chat and are not in the repo: where a spec says "from a mock", the words in the spec are what was agreed, and the builder shows the owner the result. Words in quotes are the owner's.

Build order (owner's yes, 2026-12-20): Batch A, the fixes; Batches B to E, Hoops Calendar v1 (the "prevention" steps of `GO_PUBLIC.md`); Batches F to Q, looks and features tab by tab; Batches R to T, the Cup's looks, last because the Cup is over and its tab "will barely be used at all" until the next one.

Two sites: "private" is CalendarKit at gauntlet-home.vercel.app/calendar, "public" is Hoops Calendar. `**Sites:** both` on a looks item means the change is drawn on both; until CK-120 ships there is only the private site and the item is simply built there. The gauntlet's Slate widget keeps today's look unless an item says otherwise (`e2e/slate-same.spec.ts` stays on the widget).

Rules that hold in every item below: a game is written "away @ home", never "vs" (CK-135); dates read "Sun, Dec 20" (CK-137); no "(+1)" (CK-136). An item built before those three still follows them in what it draws new.

### CK-126 — Never a blank page after a new version
**In short:** When the site is updated while you have it open, the next click reloads the page by itself instead of going blank, and pushes that only change list files no longer update the site.
**Batch:** A
**Sites:** both
Seen three times on 2026-12-20: with the site open in a tab, a new deploy makes the next click on a part not opened yet (Standings, a past season) give a completely blank page: no top bar, no message; only a reload brings it back. The console said the code file for that part was gone (404 on `Standings-….js`, `NbaHistory-….js`). The deploys were docs-only pushes to `main`: every push rebuilds the site today.
- Part 1: when a code file fails to load, the app reloads itself once; if that fails too, it shows one line with a Reload button. Never a blank page.
- Part 2: a push that changes only `.md` files does not deploy (Vercel's "Ignored Build Step"; checked 2026-12-20 that Vercel has no built-in skip word for commit messages, only that setting). If the setting can only be changed in Vercel's dashboard, say so in the report with the exact value to paste.
- This ships before the public address is shown to anyone (owner confirmed both parts, both sites).
- Tests: a failed load of a lazy part triggers one reload, then the line with the button; the ignore rule skips a `.md`-only change and does not skip a change that touches anything else.

### CK-127 — Cup: the title and sub-tabs stay while a part loads
**In short:** Opening Cup › Bracket or Cup › History for the first time no longer shows a bare page with one line; the Cup's title and sub-tabs stay and the loading line sits where the content will be.
**Batch:** A
**Sites:** both
"Loading the bracket…" and "Loading the Cup history…" (`CupView.tsx`, the two Suspense fallbacks) show on an otherwise empty page; the history took a few seconds once. Seen once each.
- While the part loads, the Cup's frame (title, sub-tabs) is on screen and the line sits inside it. Owner: yes, with CK-126.
- Tests: with the part's load held back, the sub-tabs and the loading line are both on screen.

### CK-128 — A link to a past day opens that day
**In short:** A copied link to an earlier day's games opens that day, not today.
**Batch:** A
**Sites:** both
Seen once, 2026-12-20: `?view=league&layout=list&date=2026-12-19`, loaded fresh on Dec 20, opened Dec 20 and the address was rewritten. The cause was NOT found (`App.tsx` reads `date`; a comment in `calendarState.ts` says the league views always open on today). Matters for Share's "Copy link".
- Reproduce first. If a fresh load of a link with a past `date` already opens that day, change nothing and say so in the report.
- Otherwise: a link with a `date` opens that date on every view that has one (league List and Calendar, the Slate); a plain visit with no `date` still opens on today.
- Tests: e2e, a fresh load of a link to a past day shows that day's games and keeps the address.

### CK-129 — A direct link to a past season is styled
**In short:** Opening a past season's Standings from a link shows the tables properly, not as cramped plain text.
**Batch:** A
**Sites:** private only
Seen both ways on 2026-12-20: `?view=standings&season=2026` loaded fresh shows the two tables unstyled, plain text at the left, one under the other; opened by a click from "This season" the same page is fine. Likely cause, NOT confirmed in the code: the tables' styles come with this season's code file, which a direct link never loads. Private only because past seasons are out of the public build (CK-121).
- Tests: e2e, a fresh load of a past season's link shows the styled tables.

Hoops Calendar v1 (owner, 2026-12-20: "lets build the public version of calendarkit following all the prevention steps on backlogkit it wont be public right away obviously but like a need a v1 for the public version"). CK-120 to CK-125, CK-130 and CK-131 are the "prevention" steps of `GO_PUBLIC.md` as the review changed them, nothing else: the public site's extra features (phone version, favourites, hide scores, settings, shortcuts, touch, time zones) are NOT in v1 and stay steps there. Nothing in these items changes what the owner sees at gauntlet-home.vercel.app/calendar, except the PRIVATE mark of CK-120. v1 keeps today's data (the daily NBA schedule copy): the BALLDONTLIE decision stays the owner's, open in `GO_PUBLIC.md`, and must be made before the address is shown to anyone. Owner's rule for anything not listed (2026-12-20): "if something gets me in trouble just leave it out of the public version".

### CK-120 — One code, two sites: the "public" switch
**In short:** The same code can now be built as the private CalendarKit or as the public Hoops Calendar; the private site gets a small "PRIVATE" mark and otherwise looks the same.
**Batch:** B
**Sites:** both
`GO_PUBLIC.md` steps "one repo, two sites" and safety nets 1, 2, 6, 8 and 10. A batch of its own: by word search in `src` + `api`, ESPN is in 24 files, gauntlet in 33, Hoops Junkie in 18, moneyline in 7.
- One build-time setting says which site is built. PUBLIC IS THE DEFAULT: the private things are in a build only when a setting that exists on the private Vercel project alone says so (a secret value, not just "true"). A forgotten or misspelt setting gives the public site. Check first how gauntlet gets this app (the `/calendar` rewrite, and the slate and slatekit builds it installs from this repo): the private site and the gauntlet's widgets must keep everything they have today.
- The public build never produces the gauntlet's Slate widget (`vite.slate.config.ts`, `vite.slatekit.config.ts`) or the `slate.html` demo page.
- Private code lives in its own folder (for example `src/private/`). A lint rule stops any file outside it from importing it, except through one small gate file. In the public build the gate resolves to empty stand-ins, so the private code is left out of the built files, not just hidden on screen.
- "Rotations ↗" (rotationkit) is hidden today behind a placeholder address in `src/config.ts`; the day a real address is set it would show on both sites. It goes behind the gate now: private only.
- Private until proven public: a new feature is private unless its spec says `**Sites:** both` or `public only`. Write this rule into CLAUDE.md.
- The private site shows a small "PRIVATE" mark (a corner of the header, quiet, always on screen). The public site never shows it. The public site's name on screen, in the tab and on the failed-handoff page is "Hoops Calendar" (working name); the private one stays "CalendarKit".
- `npm run build` keeps building the private site's files as today when the setting is there; add `npm run build:public` and a way to run and test the public build locally.
- This item moves nothing else yet: CK-121 and CK-122 move the things. Ship it with the gate, the rule, the two builds and the mark.
- Tests: unit for the switch (no setting, wrong value, right value); e2e: the private build shows the mark, the public build does not and carries the public name.

### CK-121 — Public build: the "trouble" list is out
**In short:** Hoops Calendar has no odds, no FanDuel link, no team logos, no injuries links, no links into NBA.com and nothing built from ESPN; CalendarKit keeps them all.
**Batch:** C
**Sites:** both
`GO_PUBLIC.md` step "hidden in the public build, the trouble list" (owner ok 2026-12-15: hidden, not removed), as the review of 2026-12-20 filled it in.
- Out of the public build, through CK-120's gate: the moneyline odds; the FanDuel link and "Player props" in the game menu; the "one bet" mark; ESPN's feeds (`api/odds.ts`, `src/data/odds.ts`: odds, live scores, LIVE squares, the Cup's live bracket, same-night finals); every stats.nba.com call; the team logo files (`public/logos` is not copied into the public build); every link to an inside page of NBA.com or League Pass.
- Injuries links, all of them (owner: "take away the injuries"): the three in each game's menu (both teams' ESPN injury pages, `official.nba.com/nba-injury-report/`); "Injuries ↗" beside the team box on a team's pages and on Cup › Schedule › Team; the "Injuries ↗" link inside the streak popup (`injuryUrl`, `src/slate/streakPopup.tsx`; the popup itself, the streak's games, stays).
- Logos become tricode badges on the team's colour, readable on every team's colour, on every screen (Slate, lists, calendars, the team picker and its divisions panel, Standings, every Cup screen and the Cup's team picker). One exception: the Cup Groups pills are already filled with the team's colour, so there the team's name alone, no badge.
- Whole parts that are built from ESPN or stats.nba.com and so are not in Hoops Calendar v1 (they stay on the private site; back later only from a clean source):
  - Cup › History, the whole sub-tab (`src/data/cupHistory.json`, made by `scripts/build-cup-history.ts` from stats.nba.com). Owner: "ok".
  - Standings' Ratings column set (`public/data/ratings.json`, `scripts/update-ratings.ts`, ESPN). Five sets are left, plus CK-156's.
  - Past seasons in Standings: the season strip and the 26 files in `public/data/history/` (`scripts/make-nba-history.ts`, ESPN; a series' games link to inside NBA.com pages). This season only.
  - The season-series popup's older seasons (`public/data/past-seasons.json`, `scripts/make-past-seasons.ts`, ESPN's team schedules): the popup shows this season only, no ◀ season ▶.
  The data files themselves are not copied into the public build.
- "Go anywhere" loses the entries for what is out: "NBA Cup 2025 / 2024 / 2023", "NBA 2025-26" back to 2001-02, "Standings · Ratings" (`CalendarView.tsx`, the entries list); the search box's hint "cup 2023" changes.
- Wording: the Slate tab's hover text says "with odds and notes" and "odds" is a search word for it (`src/components/nav.ts`, `CalendarView.tsx`): public build "with notes", no "odds". Standings' hover texts name sources in words ("NBA.com's vs. over .500", "as ESPN"): reword them for both sites so CK-124's scan does not trip.
- Stays, checked in the review: the Cup prize money (a public fact; its source in the code is a news article, `src/data/cupPrize.ts`); the Cup trophy (the plain 🏆 emoji and a generic line icon, no drawing of the real one); last season's wins for the Cup's tiebreaker 4 (`LAST_SEASON_WINS` in `src/data/cup.ts`, 30 numbers typed in once); the regulation totals of overtime Cup games (read by the daily job from the same place as the schedule); the TV badges while the NBA feed is the source; this season's Standings, which need nothing from outside the schedule file (five column sets, "If the season ended today" with Simulate and saved scenarios, "Playoff race"); the map (drawn from us-atlas and Natural Earth files, no map service; "Weather data by Open-Meteo.com" is already on it).
- First step, before moving anything: list every place the code uses ESPN or stats.nba.com (found from chat by search, not read line by line: `src/data/odds.ts`, `api/odds.ts`, `src/slate/series.tsx`, `src/slate/gameLinks.tsx`, `src/data/cup.ts`, `src/data/nbaHistory.ts`, and the scripts `update-ratings`, `build-cup-history`, `make-nba-history`, `make-past-seasons`) and write in the report what the public site loses with each. Known and accepted by the owner (2026-12-15): no live scores and no same-night finals at the start; scores arrive with the daily update. If the list turns up a thing this spec does not name, it is out of the public build by the owner's rule above: say so in the report.
- Nothing on the public site may look broken where a thing was taken out: no empty gaps, no dead buttons, no "undefined".
- Tests: e2e on the public build: Slate, a team's schedule, Standings, the Cup, a game card and its menu, the streak popup and the search show none of the above; the private build still shows all of it.

### CK-122 — Public build: the "personal" list is out, and game links go to Google
**In short:** Hoops Calendar has none of the owner's personal shortcuts, clicking a game opens a Google search for it, and Share keeps its link and pictures for posting.
**Batch:** C
**Sites:** both
`GO_PUBLIC.md` steps "the personal list", "the Hoops Junkie links come out" and "no Watch button", as the review of 2026-12-20 changed them.
- Out of the public build, through CK-120's gate: the Underdog button (it stays on the private site and in the gauntlet's Slate: the owner refreshes Underdog constantly); the halftime-timer countdown; every link to gauntlet; the "Stay away" mark; the Watch button; every Hoops Junkie link.
- Kept for everyone: the notes, the eyes (will watch / watched) and the part marks (whole game, 1H, 2H, 1Q to 4Q), also in the calendar cells.
- Share STAYS in the public build (owner: sharing on Twitter or Reddit "is a little different than a copy paste thing for the gauntlet"): the Share menu's Copy link, Copy picture and Save picture, and per game "Copy link to this game's night" and "Copy picture of this game". Pictures are already laid over the app's dark background, never transparent (`copyAsImage.ts`): nothing to build for that.
- What comes out of copying: the gauntlet-style copy (the picture's day text put on the clipboard for the gauntlet, CK-76); the "Copy selected games as image" button of the selection bar; the hover "Copy day as image" button (league list, league week, team month, zoomed stretch); Standings' own copy-as-image (`StandingsDestination.tsx`); the Cup tab's copy button (`CupDestination.tsx`).
- The marquee (dragging a box) STAYS: it is how "Zoom on these days" (CK-79) and "Copy link" with the games outlined (CK-103) work. On Cup › Schedule the selection bar has no zoom: it stays there for Copy link only; confirm Copy link works there. Owner: the marquee stays and gets better if a way is found (CK-152); "if it sucks then scrap it for the public website".
- "Site name on pictures": on the public build always on, no checkbox (owner's pick); the strip under a picture says "Hoops Calendar" and the public site's own address, not "gauntlet-home.vercel.app/calendar" (`share.ts`). The private site keeps the checkbox as today.
- The game menu on the public build has only the two copy entries left (and CK-130's), so its button becomes a share icon; the cold-weather ❄, which replaces the arrow in that button today, moves to the card's time rail.
- In the public build a game's link opens a Google search for that game in a new tab: "<away team> <home team> <date>". Every "↗" and every game link: Slate cards, league and team lists, calendar cells, both two-schedules views, Cup Bracket cards and Schedule rows, the Simulator's real-result rows (whole-row links), the season-series popup's squares (which open ESPN game pages today, `src/slate/series.tsx`), and CK-156's double click.
- A comment in `src/data/scenarios.ts` mentions the gauntlet's backup: it is a comment, not a link; nothing to do.
- Tests: e2e on the public build: none of the "out" things on any page; a game's link is the Google search with the right teams and date; Share's three entries work and the picture carries the public name; the private build is unchanged.

### CK-123 — Public site: the bottom line with credits and feedback
**In short:** Hoops Calendar has one thin line along the bottom of every page saying where the data comes from and that it is not connected to the NBA, with a link to send feedback.
**Batch:** D
**Sites:** public only
`GO_PUBLIC.md` step "a Data: NBA.com credit line…". The place was picked by the owner from a mock of two (a bottom line, or inside the About box): the bottom line, because the NBA's terms ask for a prominent credit.
- One quiet line along the bottom of every page of the public site, about 24 px: "Data: NBA.com · A fan site. Not affiliated with the NBA or its teams. · Send feedback", the version number at its right end. "NBA.com" is plain words linking to the NBA.com home page only, never an inside page, never a logo. Every page fills the window today, so every page gives up that height: nothing may be cut off or scroll because of it.
- CK-132 puts the time zone and "Data updated" on the same line on both sites: whichever of the two ships second joins the other's line, one line in the end.
- "Send feedback": a link to the owner's Tally form, its address in one setting. The form does not exist yet (owner's step in `GO_PUBLIC.md`): while the setting is empty the link is not shown.
- The public site asks search engines not to list it (`noindex`) until the owner launches; one setting turns that off.
- Tests: e2e on the public build: the line on Slate, on a team page and on Standings, nothing cut off at 1900 x 870; no feedback link with the setting empty, the link with it set; the noindex tag is there.

### CK-130 — Public site: "Add to my calendar" in the game menu
**In short:** On Hoops Calendar a game's menu can put that game into your own Google or phone calendar, at the tip-off time in your time zone.
**Batch:** D
**Sites:** public only
Claude chat's suggestion for the game menu, which has little left on the public build (CK-122); owner: yes.
- One entry in each game's menu: "Add to my calendar". It offers a Google Calendar link and a calendar file (.ics) for the game: title "<away> @ <home>", the tip-off time (so it lands in the visitor's own time zone), the arena as the place. No account, nothing stored.
- How long the event runs was not decided: use 2 h 30 min and say so in the report.
- Tests: unit for the link and the file (teams, start time in UTC, place); e2e on the public build: the entry is in the menu.

### CK-131 — B2B badge test: the public site gets "B2B 1/2" and "B2B 2/2"
**In short:** On Hoops Calendar a back-to-back reads "B2B 1/2" (outlined) on the first night and "B2B 2/2" (filled) on the second; your own site and the gauntlet keep today's badge.
**Batch:** D
**Sites:** both
Blocked: waits for calendarkit CK-120
A test across the two sites. Owner: "I want the proposed one for the public version and I want u to keep the today version everywhere else"; "imma test it out with both websites and figure out which one is better". The loser is removed later; the owner decides after using both.
- Private site and the gauntlet's Slate widget: today's badge, unchanged (yellow fill on both nights, a dot after = 1st night, a dot before = 2nd night).
- Public build, on every page: 1st night an outlined yellow badge "B2B 1/2", 2nd night a filled one "B2B 2/2"; the home / plane icons unchanged; the legend and the Key updated.
- A per-site difference, so it goes through CK-120's switch. The width in the team calendar cells was NOT checked: check it there and in the lists.
- The league week view (CK-153) has no badges, so nothing changes there.
- Tests: e2e: the public build shows "B2B 1/2" and "B2B 2/2" on the Slate and a list; the private build shows today's badge.

### CK-124 — Public build checks itself before it can go out
**In short:** Nothing changes on screen: the public build now fails by itself if anything private is found in its files.
**Batch:** D
**Sites:** public only
`GO_PUBLIC.md` safety nets 3 and 4.
- After `build:public`, a script reads every built file and fails the build on a blocklist: FanDuel, moneyline / odds wording and code, ESPN feed addresses and `www.espn.com` (the injuries and game pages are plain `www.espn.com` links, which a feeds-only entry would miss), stats.nba.com, `official.nba.com`, Hoops Junkie, Underdog, gauntlet addresses, rotationkit's address, halftime-timer, League Pass and inside NBA.com links, any file from `public/logos`, the data files CK-121 leaves out (`ratings.json`, `history/`, `past-seasons.json`, the Cup history), the "PRIVATE" mark, and the names of the files in the private folder. A failed build deploys nothing, so the last good version stays up.
- The blocklist lives in one file with one line saying why each entry is there. A word that must appear for a good reason (the "Data: NBA.com" credit) is allowed by an exact-match exception, never by loosening the rule.
- The e2e suite gets a `public` project that runs CK-121's, CK-122's, CK-123's, CK-130's and CK-131's tests against the public build; it runs in the full check and in CI next to the private one.
- Tests: the scan passes on a clean public build and fails when a private thing is planted in it (a test plants one and takes it out).

### CK-125 — Hoops Calendar gets its own address (not announced)
**In short:** The public version is live at its own address for the owner to look at; its code changes only when he says so, and its scores update daily by themselves.
**Batch:** E
**Sites:** public only
Blocked: waits for calendarkit CK-126, calendarkit CK-124
`GO_PUBLIC.md` safety nets 5, 7 and 9. This is v1 for the owner's eyes: the address is given to no one, and the site is `noindex` (CK-123). CK-126 comes first because every deploy would blank the page of a visitor who has it open.
- A second Vercel project built from this same repo with `build:public`, at `hoops-calendar.vercel.app` if that name is free (a domain is the owner's step, later). No new repo and no copy of the code. The private setting of CK-120 is NOT on this project, and the public address is attached to this project only; `/calendar` on gauntlet keeps pointing at the private one. If the project can only be created by the owner in Vercel's dashboard, stop and write the exact steps in the report.
- Publishing is a deliberate act: a push updates the private site by itself as today; the public site's live version changes only when the owner promotes a preview he has looked at. Checked 2026-12-20 in Vercel's docs: a staged production build (`vercel --prod --skip-domain`, then `vercel promote`) and a project setting that stops auto-assigning production domains exist; whether the free plan has that setting was NOT in what was read: check it first. If it does not, stop before creating anything and write the options in the report (for example: the public project builds only from a `public-release` branch that is moved by hand).
- The exception (owner: yes): the schedule and scores are a file inside each deploy, so without one the public site's scores would freeze between promotes. A push that touches only `public/data/` goes live on the public site by itself, after CK-124's scan; anything that touches code waits for the promote.
- Rollback: on the free plan a rollback goes only to the immediately previous production deploy (safety net 13); say in the report how it is done.
- Vercel budget: the public project must not rebuild on pushes that only touch list files (CK-126's rule on this project too), and the daily data update must not cost two full deploys a day if one can serve both; say in the report what a day costs in deploys and requests.
- One live check after each public deploy, inside the Vercel budget: the page loads, the version matches, CK-124's blocklist words are not in the page.
- The stale-data banner and the data-freshness job work on the public build too (`GO_PUBLIC.md` step "test the stale-data banner"): test both there and fix the wording if it names private things.
- When this ships: tick the steps it closes in `GO_PUBLIC.md` and write the address there.

Every page: the top bar.

### CK-132 — Top bar: "Options" and "Key" with words; time zone and data time on a bottom line
**In short:** The two small icons at the right of the top bar become buttons that say "Options" and "Key", Key explains the chips and marks of the page you are on, and the time zone and "Data updated" sit on a thin line at the bottom.
**Batch:** F
**Sites:** both
Seen live 2026-12-20: Options and About are two small icons with no words; About holds the time zone, "Data updated" and, on the All teams List only, the key to the chips ("League list key"); on the Slate it holds only the two lines. Owner, from a mock: "Yes, all of it".
- The two buttons carry words: "Options" and "Key".
- Key opens the key to the chips and marks of the page that is open, on every page that has them. First list which pages have a key today and which need one written (Slate, lists, calendars, Standings, Cup) and put the list in the report; a page with nothing to explain shows no Key button.
- The Key gets an entry for the star after the TV badge: it marks a game played on a "big day" such as Christmas (`BigDayMark`, `src/slate/bigDay.tsx`); its hover already names the day.
- The time zone ("Times in your time zone (America/Sao_Paulo)") and "Data updated Dec 20, 07:50" leave the box for a thin line along the bottom of the page, with the version number at its right end. On the public site it is the same line as CK-123's credits.
- The stale-data warning must stay as visible as today: the orange state moves to the bottom line's "Data updated", and the orange strip at the bottom stays.
- Where a key is drawn on the page itself (CK-146), the Key button holds the same key.
- Tests: e2e: both buttons have their words; Key on the All teams List holds the chips' key; the bottom line has the time zone and the data time; a stale data stamp is orange there.

### CK-133 — Go anywhere: examples before typing, teams say Calendar or List
**In short:** The search box shows a line of examples before you type instead of the four tabs, and a team's two results say which page each opens.
**Batch:** F
**Sites:** both
Seen live 2026-12-20: before anything is typed it lists Slate, Schedule, Cup, Standings, the four tabs already on screen; typing "bos" gives "Boston Celtics" (opens the Calendar) and "Boston Celtics · List". Owner: yes to both.
- Before typing: one line of examples ("Try: celtics, standings, cup bracket, notes") in place of the four sections.
- Team entries read "Boston Celtics · Calendar" and "Boston Celtics · List".
- Tests: unit for the entries' labels; e2e: the empty search shows the examples line.

### CK-134 — Export / Import notes move into Options
**In short:** "Export notes" and "Import notes" leave the Slate's notes line and sit in the Options menu.
**Batch:** F
**Sites:** both
The owner never used them; they are the notes' only backup and the way to move notes between devices, so they stay, out of the way.
- Tests: e2e: both entries are in Options and still export and import; neither is on the Slate's notes line.

Rules for the whole site.

### CK-135 — Always "away @ home": no "vs" anywhere
**In short:** Every game on the site is written away team first, "DET @ BOS"; the word "vs" is gone.
**Batch:** G
**Sites:** both
Owner: "always team @ team".
- A team's List writes home games as "DET @ BOS", the open team's tricode marked as in the team Calendar (CK-81). The two-schedules page's "Both schedules (vs)" label, the map's travel text ("vs CHI"), Cup › Schedule › Team, hover texts and any other "vs" follow: search every view.
- A neutral-court game keeps its "N" (CK-69).
- Where a square or chip stands for one team's game and has no room for both teams, a home game is the opponent alone ("NOP") and an away game "@ BKN" (CK-154, CK-156, CK-157).
- Tests: no "vs" in the text of the Slate, both lists, the calendars, the two-schedules page, Standings and the Cup's schedule.

### CK-136 — No "(+1)" after late tip-offs
**In short:** A tip-off past midnight reads "00:00", without the "(+1)"; hovering the time gives the full date and time.
**Batch:** G
**Sites:** both
Owner: "take that +1 away from everything its just a space killer".
- Gone from every page where it is drawn: Slate, lists, calendars, Cup (the Bracket too), pop-ups, the gauntlet widget. Search every view.
- Hovering the time gives the full local date and time ("Mon Dec 21, 00:00").
- Tests: no "(+1)" in the text of the Slate and the league list on a night with a game past midnight; the hover has the date.

### CK-137 — One date format: "Sun, Dec 20"
**In short:** Dates read "Sun, Dec 20" everywhere; "Sun 20/12" is gone.
**Batch:** G
**Sites:** both
The team list, the map's travel text and the Cup's schedule ("Fri 30/10") use day/month today; a US visitor reads it wrong. Search every view.
- Tests: no day/month date in the text of the team list, the map's travel text and the Cup schedule.

### CK-138 — The date picker reads as a calendar
**In short:** In the date picker the big number in each cell is the date, with the number of games small under it, and the picker is about 40% shorter.
**Batch:** G
**Sites:** both
Owner: it "has to look better"; ok to the mock shown.
- The date is the main number in each cell (today the game count is big and bold and reads as the date); the count small under it ("8 gms"); a day without games shows "–" and is dimmed.
- Cup rounds and holidays: an orange dot with the name on hover (today a pill cut to "C…"), and a one-line key under the grid.
- The selected day is filled; cells about square.
- Check every place this picker opens (Slate, lists, calendars, Standings).
- Tests: e2e: a cell's main number is the date, the count is under it, a holiday has its dot and hover name.

Slate tab.

### CK-139 — Slate page: each game its own card with a time rail
**In short:** On the Slate page each game is a separate rounded card with the time on a rail at the left and bigger names, records and chips; the gauntlet's Slate keeps today's tight grid.
**Batch:** H
**Sites:** both
Style C of three mocks shown to the owner.
- Each game a separate rounded card: a time rail on the left holding the time and the series chip, two team rows, names / records / chips bigger. Nothing new is added in the odds' place.
- The gauntlet widget keeps today's tight grid "for the sake of space": split the page's card look from the widget's first; `e2e/slate-same.spec.ts` (pixel pin) stays on the widget.
- The private site keeps logos and the odds column; the public one has tricode badges and no odds (CK-121).
- With notes shown: the same card, the rail full height, the note box under the teams (two columns on the owner's screen, about 7% narrower). The PRE label, ⇄, eyes, "switch all" and "Hide all notes" are unchanged: the owner is fine with how the notes view works and looks.
- Tests: e2e: a Slate card has the rail with the time and the series chip; the widget's pixel pin still passes.

### CK-140 — Slate page: three columns, tonight's spots as one line
**In short:** The Spots panel at the right of the Slate is gone, the cards fill the screen in three columns, and tonight's spots are one clickable line above them.
**Batch:** H
**Sites:** both
Owner: the side panel "is ugly". Replaces his 2026-12-16 choice for that space (CK-101).
- The side Spots panel goes; the cards widen so three columns fill the screen.
- Tonight's spots as one line above the cards (option B of three shown), each clickable to the Spots page; there with notes hidden and with notes shown; spots with a count of 0 are left out.
- Tests: e2e: no side panel; the spots line is there, leaves out zero counts, and a click opens Spots.

### CK-141 — Spots page: full width, a game's two rows in one card
**In short:** The Spots page uses the whole width, and a game's two teams sit in one card with the Slate's time rail.
**Batch:** I
**Sites:** both
- Each game's two rows in one card with the Slate's time rail (CK-139); the Opp. column dropped in that view.
- Sorted by another column: single-team rows in the same rounded style, with Opp. back. How sorting behaves today was NOT checked on the live page: check it first.
- Full width (on the owner's screen the table stops at half): the cards stretch, text and chips bigger, like the Slate cards. No second thing beside the table.
- Tests: e2e: by game, a card holds both teams and no Opp. column; sorted by a column, rows are single teams with Opp.

### CK-142 — Notes page: filters at the left, and a line when there are no notes
**In short:** The Notes page is left-aligned with its filters in a left column and the notes in one wide column, and an empty page says what notes are and where to write them.
**Batch:** I
**Sites:** both
Owner: the big dead space at the sides is fine only "if we had ads there". Layout B of two shown; he is "not particularly sold" on either: show him the result.
- Left-aligned, Slate card style (CK-139), the date in the rail; the filters (teams, month, All / PRE / LIVE / POST, search) in a left column; one wide column of notes.
- With no notes yet: one line saying what notes are and where to write them (matters for a new visitor).
- Tests: e2e: the filters are in the left column; with no notes the line is shown.

Schedule tab: All teams, List.

### CK-143 — All teams List: the new row
**In short:** Each row of the league list gets the Slate's time rail, lines up its records, and has nothing stranded at its right end; the note mark can be clicked again.
**Batch:** J
**Sites:** both
Owner on the row's right end: "we gotta figure out the perfect design here"; then "its fine imma test everything again once its built anyway".
- The Slate's time rail (CK-139) on each row, no extra height: the time, the series chip and the "↗" in the rail.
- Nothing at the right end of the row: today a dead gap sits between the home team's chips and "G1/3 ↗". "OT" sits beside the score (today it is drawn after the home chips, far from the score).
- One fixed row width, sized for the with-scores case, so the map's edge never moves when the first final arrives (a day with any final keeps the score slots on all its rows, `LeagueListView.tsx`).
- The record brighter than the place in the conference ("12th E" dim, "10-18" bright).
- Fixed-width record and place columns with equal-width digits: the hyphens line up (wins right-aligned to it, losses left-aligned), the place ("9th E", "13th E") right-aligned in its own column; mirrored on the away side. Today "9-18" and "5-24" beside "11-16" break the alignment.
- Bug: hovering a row puts the row's Share button exactly where the note mark ("N") is, so the note mark can never be clicked. The two never share a spot: the note mark keeps a fixed place at the right end of the row, the Share button appears on hover to its left. Check the other places a hover button and a note mark can meet (team list, calendar cells, the zoom).
- Seen on a day with finals in a 1024-wide window, not at full width: team logos missing on played rows except one. Check at full width and fix if it is real.
- Tests: e2e: the rail holds time, series and "↗"; the row's width is the same with and without scores; with a note on a game, hovering the row leaves the note mark clickable.

### CK-144 — All teams List: the selected day is a filled cell
**In short:** In the week strip above the league list the selected day is a filled cell the same size as the others, not a big outlined pill.
**Batch:** J
**Sites:** both
- Tests: e2e: the selected day's cell has the same size as its neighbours.

### CK-145 — A team's place in the standings is a link to Standings
**In short:** Clicking "12th E" on a list row, or "1st in the East" beside a team's name, opens Standings with that team highlighted.
**Batch:** J
**Sites:** both
Owner: highlighted "like its selected". Claude chat read this as a request; what a click on the place does today was NOT established (nothing found by search in `GameCard.tsx` or `Standings.tsx`): check first.
- Tests: e2e: a click on a row's place opens Standings with that team's row highlighted.

### CK-146 — All teams List: the map fills the height, its key sits under it
**In short:** The map beside the league list is as tall as the list, its key sits right under it and shows only what is on the map, and the purple underline is explained.
**Batch:** K
**Sites:** both
- The map takes the full height of the list; the hover hint and the key sit right under it. Today the map stops at half height, the key is stranded far below, labels pile up in the Northeast.
- With nothing hovered or pinned the key shows only what is on the map then: the yellow B2B dot, and the grey dot (on the map today with no key: add it). The travel-line keys (away, home, since last game, to next game, straight-line miles) appear only while a game is hovered or pinned.
- The purple line under a tricode (the team is in a compressed stretch: 3in4, 4in6, 6in9, 7in11) stays and gets explained: an entry in the wide key (`FatigueMark.tsx`: today only the narrow legend has a "3-in-4" key), the key visible on the list page, and the hover on an underlined tricode says why.
- The travel text under the map for a hovered game takes CK-147's fixes (colour only on the team tag, key numbers bold, labels off the markers), CK-135 and CK-137.
- Each travel line ends in "TZ none" or "TZ +1h" today (the clock change between the two cities, `src/data/tz.ts`), explained nowhere. Owner: nothing when the clock stays the same, "clock +1h" when it moves. The Spots page uses the same label: check it there.
- Seen once on 2026-12-20: on a first load the map's half of the page was empty for about 2 s and there in the next capture (it may have been an effect of the viewport being changed). Check that the map is there as soon as the list is.
- Tests: e2e: with nothing hovered the key has no line entries; hovering a game adds them; a leg with no clock change has no clock text.

### CK-147 — Team list map: calmer text, labels off the lines
**In short:** Under a team's map the travel text is in the normal colour with only the key numbers bold, and the map's labels no longer sit on the lines or markers.
**Batch:** K
**Sites:** both
- The travel text: the colour only on the team tag and its stripe, the text in the normal colour, only the key numbers bold (miles, days of rest). Today whole lines are saturated pink and green.
- The labels must not sit on the lines or the markers ("Boston −1°", "DET @ BOS", "BOS already here since…" on the line and the marker; "Oklahoma City" on the dashed line).
- Tests: unit for the label placement on a fixture where labels overlap today.

Schedule tab: one team.

### CK-148 — One team, List: the row closes up
**In short:** A team's list rows become one compact block with the opponent's chips next to the opponent, rest days fold into one line, and the list no longer has a scrollbar over half an empty page.
**Batch:** L
**Sites:** both
Owner: "ok to all that"; mock shown. He tests it once built.
- Today each row is three islands with voids (date, time, team on the left; the opponent's chips, "↗", series, TV in the middle; note mark, game number, record, streak at the far right) and the opponent's chips sit far from the opponent's name. New: the league list's row grammar (CK-143): a rail with the date and the time, then one compact block in fixed columns: game number, the run chip, the team's chips, the matchup as "away @ home" with each team's chips on its own side, series and "↗", TV, record and streak; nothing at the far right. What is in the row does not change.
- The Homestand / Road trip tag moves inside the row as a small chip ("Home 4/7", "Road 1/6") in its own column; the coloured stripe on the left stays. Today the tag sits on the row's top border, half outside it, cut off on the list's first row.
- Consecutive rest days become one line ("Mon 21 – Tue 22 · 2 days off"); a holiday on a rest day keeps its label on that line.
- The half-empty page: the list has its own scrollbar the full height of the page while the content stops halfway with "Load more games". No inner scrollbar when the content fits; the list's box ends with its content.
- Tests: e2e: a row's opponent chips are beside the opponent; the run chip is inside the row; two rest days in a row are one line; no inner scrollbar when the list fits.

### CK-149 — Team calendar: every game cell has its "↗"
**In short:** Every game in a team's calendar has the small "↗" button to the game's page, right after the series chip.
**Batch:** L
**Sites:** both
Owner is "fine with the design" of the month; the one fix: today "i have to click weirdly to go to that games box score".
- Place: right after the series chip on the cell's first line (time · series · "↗", the same order as the lists' rail). Month cells, and the cells or cards of the 1 week, 2 weeks and zoomed views (CK-150 keeps it).
- How the click works there today was NOT looked up: check, and keep the cell's other clicks (teams to their schedules) as the click rule says. On the public site the "↗" is the Google search (CK-122).
- Tests: e2e: a month cell with a game has the "↗" and it leads to the game's page.

### CK-150 — 1 week, 2 weeks and a zoomed stretch: game cards and rest strips
**In short:** A team's "1 week", "2 weeks" and any zoomed stretch become one view: a card per game as tall as its content, with narrow strips for the rest days between.
**Batch:** M
**Sites:** both
Owner: "1 week mode is disgusting"; "lets go with ur suggestion"; "yes for everything". Mock shown for 1 week only. He tests it once built.
- Today (1 week): seven full-height day columns, a game's information in three pieces with voids between, a whole empty column per rest day; in an 11-day zoom, 6 of the 11 cells were full-size rest-day boxes.
- New, no calendar grid: each game day is a card as tall as its content: the lists' rail (date, time, series, "↗"), TV and holiday on the rail, the run chip ("Home 4/7", "Road 1/6": today the tag is cut to "Homest…" and the 4/7 is lost), the matchup "away @ home", the opponent's line (record, streak, chips), the team's line, the series status, the "Same arena since…" line. Nothing in today's cell is lost. The note mark, watch marks and hover Share keep working on a card.
- Rest days are narrow strips between the cards ("Mon–Tue · 2 days off"; a holiday keeps its label).
- One design with three ways in: 1 week, 2 weeks, any dragged stretch up to 14 days. 2 weeks: one row per week, the cards more compact if needed. Today's 2-week page was NOT looked at by anyone and no mock was shown: show the owner the result, and what today's 2-week page has that the card lacks must be kept.
- Tests: e2e: a 1-week page has one card per game and a strip per run of rest days; a zoomed stretch uses the same cards.

### CK-151 — Stretch views: summary line, route on the map, own entry in the switch
**In short:** A team's week or stretch gets a one-line summary in its title, its route on a map under the cards, and its own entry in the "1 week · 2 weeks · Month" switch.
**Batch:** M
**Sites:** both
- A summary line in the title, plain counts only: "11 days · 5 games · 4 home, 1 away · 1 back-to-back · 851 miles · 6 days off".
- The space freed under the cards shows the stretch's route on the map; one travel area under both rows in 2 weeks. How the existing map is reused there was NOT checked; a homestand week has little to show.
- The zoomed stretch shows in the switch as its own entry ("Dec 20 – 30 ✕"); today "Month" stays highlighted while zoomed and the only way out is a small "Back to month" button.
- Tests: unit for the summary counts; e2e: a zoomed stretch has its entry in the switch and ✕ returns to the month.

### CK-152 — Picking a stretch: hint line, run tags, "Pick days"
**In short:** A team's month says how to zoom in, a click on a Homestand or Road trip tag opens that whole run, and a "Pick days" button lets you click a first and a last day.
**Batch:** N
**Sites:** both
Owner: "we just need a better way of selecting specific stretches"; "whatever u suggest man". The marquee drag stays as one more way; Shift + click already works (CK-111).
- One line under the month: "Drag over days to zoom in". Today the zoom is a drag nobody on the public site will guess.
- A click on a run tag ("Homestand · 4/7", "Road trip · 1/6") opens that whole run as a stretch.
- A "Pick days" button by the 1 week · 2 weeks · Month switch: click the first day, click the last day, the stretch opens (up to 14 days).
- Seen live: a drag that touched 11 days said "2 games selected" and then zoomed on the 11 days. The selection bar says the days it will zoom on.
- Tests: e2e: a click on a run tag opens the run's days; Pick days with two clicks opens that stretch; the bar names the days.

Schedule tab: All teams, Calendar.

### CK-153 — All teams Calendar: the week you can read
**In short:** The league week is redrawn: seven day columns, each game one line with the two teams together around the "@" in bigger text, and tiredness marked on the team's letters instead of chips.
**Batch:** O
**Sites:** both
Owner: "really really disgusting", "bigger team names with just the essentials so its readable". Direction A of two mocks. Replaces today's league week view (CK-58 to CK-61, CK-117, all shipped).
- Seven day columns; each game one line with the two tricodes together around the "@" (today the away team is at the left edge, the home team at the right edge, a void between); text about one and a half times today's; the tip-off time written once per group of games.
- No chips: tiredness on the tricode itself: 2nd night of a B2B filled yellow, 1st night outlined, a compressed stretch underlined, with the key under the grid. The essentials only: B2B and 3in4 (as CK-117). The Cup schedule already marks tiredness this way with a one-line key under it (`CupSchedule.tsx`): start from it.
- A small "TV" at the end of a national-TV line; holidays and the "in N days" labels in the day headers as today.
- The private site's dot badge has no place here: this view has no badges.
- Tests: e2e: a game is one line with both tricodes around "@"; a team on the 2nd night of a B2B has the filled mark; the key is under the grid.

### CK-154 — All teams: a third layout, Grid (teams by days)
**In short:** All teams gets a third layout, "Grid": one row per team and one column per day of the week, all 30 teams on one screen.
**Batch:** O
**Sites:** both
Direction B of the same two mocks. Owner: "not as important and meaningful as A but i think it deserves its own thing on the app somehow somewhere"; on the place, "go with ur suggestion for now": a third layout, "List · Calendar · Grid".
- One row per team, one column per day of the week, all 30 teams on one screen without scrolling at the owner's size.
- A cell is the opponent: lighter cell = home (the opponent alone), "@ XXX" = away; an empty cell is a day off. A B2B is two cells side by side (2nd night filled yellow, 1st outlined). A last column counts the team's games that week.
- Tip-off time and the rest in the hover; a click on a cell follows the site's click rule.
- Tests: e2e: 30 rows and 7 day columns; a home and an away cell read as above; the count column matches the week.

Schedule tab: the two-schedules page.

### CK-155 — Two-schedules page: List first, summary line, essentials-only Calendar
**In short:** The two-schedules page opens on its List, starts with one line comparing both teams' situation that night, and its Calendar shows only the essentials in each cell.
**Batch:** P
**Sites:** both
Seen live at 1900 wide (POR @ BOS, Dec 16 to 29). Owner: "yes".
- List is the default layout (dates down the middle, each team's game on its side); Calendar stays as the second layout. The List at 1900 wide was NOT seen by anyone: show the owner.
- A summary line at the top for the game that was opened, plain facts for both teams side by side: "POR: 2 days rest, road game 4 of 6 · BOS: 3 days rest, home game 5 of 7" (plus B2B / stretch when there is one). The page exists to compare the two situations on that night.
- Calendar, essentials only: fourteen day columns leave about 125 px a day and the cells are filled as if they had three times that (chips wrap into two-line blobs, the run tag is cut to "Home · …", a cell stacks up to eight things). New, per cell: time or score, the opponent, tiredness marked on the tricode (as CK-153); the rest (streak, rest days, the opponent's record and chips, the run, TV) in the hover.
- A fix: the date-range box in the menu is cut on both sides ("c 19, 2026 – Jan 1, 20"; the same fault CK-105 fixed on the zoom).
- The site-wide rules apply here: no "vs" (the "Both schedules (vs)" label too), no "(+1)", the short run chip of CK-148, the "↗" of CK-149, one date format.
- Tests: e2e: the page opens on List; the summary line names both teams' rest and run; a Calendar cell holds at most time or score and the opponent; the date box shows the whole range.

Standings tab.

### CK-156 — Standings: the "Games" set with last 5 and next 3 squares
**In short:** Standings opens on a new first column set, "Games", where each team's row ends in small squares for its last five and next three games.
**Batch:** Q
**Sites:** both
Owner: "i want the standings to have the footykit design of past games and future games"; then "every tab stays just add the new one and make that one the one that shows up first when that tab opens". Footykit's league table (`LeagueTablePage.tsx`, `Square`) is the model. Mock A of two.
- A new column set, first in the row of buttons and the one Standings opens on: "Games" (owner's pick of four names). Its columns: W, L, Pct, GB, L10, Strk, Diff, then "Last 5 · next 3". It is Main less Conf / Home / Road, plus the squares. Main stays as it is today with its ten columns; every other set stays.
- Each game a small square: the opponent's tricode over the score for a played game (green won, red lost) or over the date for a game to come (grey); a gap between the 5 and the 3. A home game is the opponent alone ("DEN"), an away game "@DEN" (CK-135).
- The fit at 1900 wide was estimated, not measured: confirm both conferences' tables fit side by side at the owner's size and say so in the report.
- Clicks (owner's three picks): one click on a square opens the schedule of the team whose row it is ("DEN 118-109" in the Spurs' row opens the Spurs' schedule), not the two-schedules page; a double click opens the game page: hoopsjunkie on the private site, the Google search on the public one (CK-122).
- Hover, two lines (owner: yes): a played game "Sat, Dec 19 · SAS 118, DEN 109 · home"; a game to come "Tue, Dec 22, 21:00 · SAS @ DEN"; then "Click: Spurs' schedule · double click: game page".
- The key under the tables gets one entry for the squares (green won, red lost, grey to come).
- Tests: e2e: Standings opens on Games; a row has 5 + 3 squares with the right opponents; a click opens the row team's schedule; the hover has both lines.

### CK-157 — Standings: packed columns, no "vs" in Playoff race, readable key, first click back
**In short:** Standings' short column sets sit close to the team's name, Playoff race's chips lose the "vs", the key under the tables is readable, and the back arrow's first click really goes back a day.
**Batch:** Q
**Sites:** both
- Packed columns (owner: "whatever u think is best man"): the sets with few columns (Ratings 4, Form & scoring 6, Schedule & B2B 7) are stretched over the same width as Main's 10 today. Every set's columns sit close together after the team at their natural width; the right part of a short set's table stays empty. Ratings is NOT merged into Form & scoring: "every tab stays".
- Playoff race, "Next 3": the chips say "vs NOP" and "@ BKN" today. A home game is the opponent alone ("NOP"), an away game "@ BKN".
- The key under the tables is one long line of very small text: the table's text size, two short lines (lines and marks; notes).
- The day arrows, seen live on a Sunday before any game: the page opens on "Standings · Through Sat, Dec 19 · 414 games"; one click on ◀ gives "Standings on Dec 19 · Through Sat, Dec 19", the same table, so Dec 18 takes two clicks. When today has no finished game, the first click back goes to the day before the last day shown. Owner: "ur proposal is fine".
- Nothing else changes: the Main tables, "If the season ended today" and "Playoff race" looked right at 1900 wide.
- Tests: e2e: a short set's last column is close to the team; no "vs" in Playoff race; on a day with no finished game one click back shows the day before the last day shown.

### CK-158 — Standings: one Season menu instead of 26 chips
**In short:** The row of 26 season chips in Standings becomes one "Season: 2026-27 ▾" menu.
**Batch:** Q
**Sites:** private only
Private only: past seasons are out of the public build (CK-121). From a mock of two; owner: "proposed one is better" (not recent seasons as chips plus "More ▾").
- Today the chips stop at 2011-12 on the tables page because the column-set switch takes the right end, and run off the right edge on "If the season ended today" and "Playoff race" with nothing saying there is more.
- Tests: e2e: the menu lists every season and picking one opens it.

The Cup's looks: last, because the Cup is over until next season.

### CK-159 — Cup: one title style, and a tidy Bracket
**In short:** Every Cup sub-tab gets the same plain "NBA Cup · …" title, and on the Bracket the cards start right under their round headings with each prize line under its own round.
**Batch:** R
**Sites:** both
Owner: "yes to all 5", no mock shown: show him the result.
- Titles: today "NBA Cup · Group play" (plain), "NBA CUP KNOCKOUT BRACKET" (big, yellow, capitals), "NBA Cup history", a "SIMULATION" badge, and no title on Schedule. Every sub-tab gets the plain "NBA Cup · …" title that Groups has, Schedule included.
- Bracket: today the cards float in the middle of a tall box (an empty band of about a quarter of the screen between the round headings and the first cards), the prize lines ("QF loss $60,499 / player") are stranded at the very bottom, the "West · Semifinal" headings are far above their cards. The cards start right under the round headings; each prize line sits under its own round's cards.
- The losing team's row is dimmed until it is hard to read ("DAL 122", "MEM 91"): dim it less.
- Tests: e2e: each sub-tab's title starts with "NBA Cup ·"; a prize line is inside its round's column.

### CK-160 — Cup Schedule, By group and By date: same score side, Final on screen
**In short:** In the Cup's schedule the score sits on the same side of the teams in both views and close to them, the Final fits on screen, and the key explains the "H" badge and the bold team.
**Batch:** R
**Sites:** both
Owner: "yes to all 5", no mock shown: show him the result.
- The score is left of the teams in By date and right of them in By group: one side in both, the builder's to propose, close to the matchup (By group has a void between each matchup and its score today).
- By date: the Final stays on screen without scrolling at the owner's size (today the columns have uneven heights and the page scrolls for one row); the group tag and "↗" close to the matchup.
- By group: the key explains the blue "H" badge and the bold team. The knockout column's empty space (three small boxes) was not given a fix.
- The date strip on top of By date repeats the box headings: noted, no fix decided.
- Tests: e2e: the score is on the same side in both views; the key has the "H" entry.

### CK-161 — Cup Schedule, one team: the team list's row, at the left
**In short:** A team's Cup games use the same compact row as its regular list, in a list at the left of the page.
**Batch:** S
**Sites:** both
Today: the three-island row in a narrow centred column with most of the page empty. From a mock of two, owner: the list alone at the left; the side panel (group table and knockout path) is an idea (`IDEAS.md` I-22).
- The row of CK-148, with "away @ home", the "Sun, Dec 20" date format and the star explained in the Key (CK-132).
- Tests: e2e: a Cup team row has the rail and the matchup as "away @ home".

### CK-162 — Cup Groups: bigger names, smaller box, a key line
**In short:** On the Cup's Groups page the opponent names in the game squares are readable, the "Who advances" box is as tall as its text, and one line explains the star and "WC".
**Batch:** S
**Sites:** both
The strongest screen of the tab; nothing to rebuild. Owner: all three. Not reopened live when decided.
- The opponent names in the game squares at the table's text size.
- The "Who advances" box as tall as its text (half empty today).
- One line under the groups explaining the star and "WC": take the meaning from the code (the star is on the first of each group).
- Tests: e2e: the key line is on the page.

### CK-163 — Cup History: the Summary as cards
**In short:** Cup › History's summary becomes one card per Cup on top and the West and East tables side by side with a chip per year.
**Batch:** T
**Sites:** private only
Private only: Cup History is out of the public build (CK-121). Today: two plain tables in very small text stretched over the full width with wide voids, the lower 60% of the page empty. Owner on two mocks: "both are way better than the current version", no preference; Claude chat picked A.
- One card per Cup on top (champion, the Final; a click opens that year), then West and East side by side with a chip per year (W, F, SF, QF), bigger text, left-aligned.
- Tests: e2e: one card per past Cup; a click on a card opens that year.

### CK-164 — Cup History: the full-page bracket takes this season's design
**In short:** A past Cup's full-page bracket looks like this season's Bracket.
**Batch:** T
**Sites:** private only
Private only: Cup History is out of the public build (CK-121). Two designs exist for the same thing: this season's Bracket (team-colour glossy rows, group and record line) and History's (flat cards, the winner outlined in yellow, record, rest days and miles per team). Owner: "i like this seasons but the smaller ones have to fit a limited space so different shapes kinda make sense".
- History's full-page bracket takes this season's design (with CK-159's fixes). What History's cards show that this season's do not (rest days and miles per team) is kept.
- The small brackets (the Simulator's, the "Knockout rounds" strip on a year's Groups page) keep a compact shape of their own.
- Tests: e2e: a past Cup's bracket uses the same card component as this season's.
