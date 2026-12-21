# Going public — calendarkit

Public name: Hoops Calendar (working name, owner 2026-12-15; a web search that day found no site with that name; the domain is NOT checked yet)
Address since 2026-12-21: https://hoops-calendar.vercel.app (CK-125), given to no one and not listed by search engines. Its code changes only when the owner publishes it (GitHub → Actions → "Publish Hoops Calendar"); its scores update daily.
Status: planning, one step at a time. Started 2026-12-13. Step list filled in from Claude chat on 2026-12-15.

The steps left before this site is shown to strangers. backlogkit reads this file (backlogkit BL-47).
One step per line: `- [ ]` open, `- [x]` done, then who does it, a colon, and the step in plain words.
"Not specced yet" = no backlog item exists for it; a step is built only after it gets a CK spec in `FEATURE_BACKLOG.md`.

## Steps

- [ ] Owner: decide whether Hoops Calendar is launched at all: at the start it earns nothing and costs nothing; every other step waits on this one [notes: Money and the reason to launch]
- [x] Claude chat: check the NBA's rules for using its schedule feed (cdn.nba.com) and team logos on a public fan site (2026-12-13; findings below)
- [ ] Owner: check that a domain for "Hoops Calendar" is free and pick the address (not checked from chat)
- [x] Claude Code: one repo, two sites. CalendarKit stays at gauntlet-home.vercel.app/calendar exactly as it is, for the owner only; Hoops Calendar is the same code built with a "public" switch that hides everything in the two "hidden" steps below, at its own address outside gauntlet. No notes have to be moved (owner's idea 2026-12-15: "couldnt i keep the calendarkit one for myself and release this hoops calendar to people"; not specced yet) [specced 2026-12-20: CK-120; after the review of 2026-12-20 a batch of its own. Built 2026-12-20, v1.174.0: the switch, the gate, the two builds and the mark; the own address is CK-125, built 2026-12-21, v1.181.0]
- [ ] Claude Code: safety nets so the private version can never reach the public by mistake (owner 2026-12-15: "several safety nets"; the list is Claude chat's proposal; not specced yet): (1) public is the default: a build shows the private things only when a secret setting that exists on the gauntlet's Vercel project alone says so, so a forgotten setting gives the safe version; (2) private things are left out of the public build's files, not just hidden on screen; (3) the public build scans its own files for a blocklist (FanDuel, odds, ESPN feeds, Hoops Junkie, Underdog, inside NBA.com links, logo files) and fails, so nothing is deployed and the last good version stays up; (4) e2e tests on the public build: none of the private things on any page; (5) one live check after each deploy of the public site, inside the Vercel budget; (6) the private site wears a visible "PRIVATE" mark, the public one never does; (7) the public address is attached to the public Vercel project only; (8) private until proven public: a new feature is private only until the owner marks it public, so nothing depends on a blocklist being complete; (9) publishing is a deliberate act: a push updates the private site by itself, the public site changes only when the owner promotes a preview he has looked at (whether Vercel's free plan allows this is NOT checked); (10) private code lives in its own folder, a rule stops public code from importing it, and the build check confirms none of it is in the public files; (11) the odds function and every key exist on the gauntlet's Vercel project only, so a leaked private button would be dead; (12) screenshot tests of the public pages: a visual change must be approved before it ships; (13) one-click rollback of the public site to the previous version (owner 2026-12-15: "im fine with whatever u suggest") [specced 2026-12-20: CK-120 (nets 1, 2, 6, 8, 10; built v1.174.0), CK-124 (3, 4; built v1.180.0), CK-125 (5, 7, 9, 13; built v1.181.0, with a release branch in place of the promote, owner 2026-12-21). Still open: 12, the screenshot tests. Decided in the review of 2026-12-20: the daily data update goes live on the public site by itself, code waits for the promote (CK-125); CK-126 (no blank page after a deploy) ships before the address is shown to anyone]
- [ ] Claude chat: every spec in `FEATURE_BACKLOG.md` gets a `**Sites:** both | private only | public only` line once the two sites exist; no word from the owner = private only (changed 2026-12-15, safety net 8) (owner 2026-12-15: one codebase with a switch, "ok")
- [ ] Owner: decide whether the calendarkit repo stays public on GitHub: the private things' code (odds, FanDuel link) can be read there by anyone, whatever the public site hides; the gauntlet installs calendarkit from this repo, so making it private needs checking first
- [ ] Claude Code: hidden in the public build, the "trouble" list (hidden, not removed; owner ok 2026-12-15): the moneyline odds; the FanDuel link in the Slate's "⋯" menu; the "one bet" mark; ESPN's unofficial data feeds (odds, fast final scores); the stats.nba.com calls; the team logos (tricodes on team colours instead); every link to an inside page of NBA.com or League Pass. The Cup prize money STAYS: it is a public fact, not gambling. Before speccing, check in the code what the public build loses without the ESPN and stats.nba.com calls (not specced yet) [specced 2026-12-20: CK-121; the review of 2026-12-20 added: every injuries link, Cup History, the Ratings column set, past seasons in Standings and the season-series popup's older seasons are not in v1 (owner: "if something gets me in trouble just leave it out of the public version"). Built 2026-12-20, v1.175.0]
- [x] Claude Code: hidden in the public build, the "personal" list (owner ok 2026-12-15: "nothing personal"): the Underdog link; the halftime-timer countdown; links to gauntlet; copy-as-image and marquee copy; the "stay away" mark. Kept for everyone: the notes and the eyes (will watch / watched) (not specced yet) [specced 2026-12-20: CK-122; changed in the review of 2026-12-20: Share stays (Copy link and pictures for posting, the site's name always on them), the marquee stays for zoom and Copy link; only the gauntlet-style copy and the copy-as-image buttons come out. Built 2026-12-20, v1.176.0]
- [x] Claude Code: the Hoops Junkie links come out; in the public build a game's link opens a Google search for that game (teams + date), also for past-season games that link to NBA.com today (owner ok 2026-12-15; not specced yet) [specced 2026-12-20: CK-122. Built 2026-12-20, v1.176.0]
- [x] Claude Code: no Watch button in the public build: a link to a game's League Pass page is an inside-page link (I-9 stays an idea for the owner's own site) (owner ok 2026-12-15) [specced 2026-12-20: CK-122. Built 2026-12-20, v1.176.0]
- [x] Claude Code: a "Data: NBA.com" credit line, a "not affiliated with the NBA" line and a feedback link on the public site (owner ok 2026-12-15; not specced yet) [specced 2026-12-20: CK-123; owner 2026-12-20: one thin line along the bottom of every page. Built 2026-12-20, v1.177.0]
- [x] Claude Code: "Add to my calendar" in a game's menu on the public site (owner yes 2026-12-20) [specced 2026-12-20: CK-130. Built 2026-12-20, v1.178.0]
- [x] Claude Code: the public site tries the "B2B 1/2 · B2B 2/2" badge while the private one keeps today's; the owner picks a winner after using both (2026-12-20) [specced 2026-12-20: CK-131. Built 2026-12-20, v1.179.0]
- [ ] Claude Code: a link preview card that shows the actual Slate when a link to the site is posted (needs server work; not v1; from the review of 2026-12-20; not specced yet)
- [ ] Owner: make the feedback form (Tally, free plan) for the feedback link
- [ ] Owner: no ads and no sponsorship at launch: they make the use commercial under the NBA terms, need the paid Vercel plan and earn nothing with no traffic (I-14 stays an idea) (owner ok 2026-12-15) [notes: Money and the reason to launch]
- [ ] Claude Code: a phone version, a reduced site and not a shrunk one: the Slate as one column of cards (main screen), a team's schedule as a list (no month grid), standings one conference at a time, no map, no marquee, no copy-as-image; the phone tests parked in v1.58.2 come back (owner 2026-12-15: "ok fine"; this replaces his 2026-11-16 desktop-only decision for the public site; not specced yet)
- [ ] Claude Code: touch: everything that opens on hover also opens on tap (phones and tablets). A pen tablet is a gauntlet matter, not this site's (owner 2026-12-15; not specced yet)
- [ ] Claude Code: the site works in smaller and narrower windows, not only full-size (owner ok 2026-12-15; not specced yet). Seen in a 1024-wide window on 2026-12-20: the menu line sits about 45 px lower than it needs to under the top bar, and on the two-schedules Calendar the day headers run into each other
- [ ] Claude Code: favourite teams: a star in the team picker, several allowed, kept in the browser, no account; starred teams are highlighted in the Slate, the league list and the standings; the site still opens on the league unless the visitor chooses "open on my team" in settings (owner ok 2026-12-15; not specced yet)
- [ ] Claude Code: "Hide scores" for the whole site, with "Show" per game; it also hides records, streaks and standings, which give results away (owner ok 2026-12-15; not specced yet)
- [ ] Claude Code: a settings page (⚙), kept in the browser: time zone, day grouping, favourite teams, start page, hide scores, rest-days default, notes export (owner ok 2026-12-15; not specced yet)
- [ ] Claude Code: time zones as a setting the visitor can find and change: automatic from the device (as today) or picked by hand; games grouped by NBA date (US Eastern, the default, same as the owner's late-game rule) or by the visitor's local date; "today" flips at 4am Eastern for everyone (= the owner's 6am, CK-75). Owner 2026-12-15 wants the setting ("sofascore does this and i cant change"); the grouping and the 4am rule are Claude chat's proposal, NOT yet confirmed by the owner. From the review of 2026-12-20 (the "(+1)" mark goes, CK-136): for a visitor in Europe every game is past midnight; when the time zone becomes a setting, a day whose games are all past midnight gets one line at the top of the day ("times are on Mon Dec 21"), not a mark per row (not specced yet)
- [ ] Claude Code: keyboard shortcuts: ← / → day or month, T today, L / C / S for List / Calendar / Slate, "/" team search, Esc closes popups, "?" shows the list (owner ok 2026-12-15; not specced yet)
- [ ] Claude Code: a first-time visitor sees at once that everything can be hovered for detail and clicked (I-7 becomes this step; owner ok 2026-12-15; not specced yet)
- [ ] Claude Code: notes stay free: kept in the visitor's browser, with export to / import from a file as the backup; sync between devices (accounts, a database) only once there is real traffic (owner ok 2026-12-15; not specced yet)
- [x] Claude Code: test the stale-data banner and the data-freshness job on the public build (both exist today; wording and timing not checked) [specced 2026-12-20: CK-125. Built 2026-12-21, v1.181.0: the wording names nothing private, so it stays]
- [ ] Owner: hosting starts on the free Vercel plan, whose request limit is shared with all his other sites; decide what happens when the public site eats into it [notes: Money and the reason to launch]
- [ ] Owner: decide whether Hoops Calendar takes its schedule and scores from BALLDONTLIE instead of the NBA's own feed (findings below, checked 2026-12-15; nothing decided). CalendarKit keeps the NBA feed either way (not specced yet) [notes: Another place to get the schedule: BALLDONTLIE]

## What the NBA terms say

Checked 2026-12-13 against nba.com/termsofuse (last updated 2026-07-13), read through a summarising tool, not word by word. Not legal advice.

What this site takes from the NBA today (checked in the repo): a daily copy of the schedule feed and per-game box scores from cdn.nba.com, made by a GitHub job and served from this site (`scripts/update-schedule.ts`; visitors' browsers never call cdn.nba.com), and the 30 team logos, copied once from cdn.nba.com into `public/logos` (`scripts/fetch-logos.ts`).

- Short version: by the letter, neither the data nor the logos are allowed on a public site without the NBA's written permission. The terms have no fan-site exception.
- Logos and names (sections 1, 6): team names and logos belong to the NBA and its teams; nothing in the terms gives a licence to use them without written permission.
- Scores, statistics and other content (section 1, "Basketball Content"): may be downloaded for personal, non-commercial use; use on a website for public or commercial purposes needs written permission.
- NBA statistics (section 9): any use needs "a prominent attribution to NBA.com"; allowed only for news reporting or private, non-commercial purposes; not with sponsorship, gambling (legal gambling included), fantasy games or other commercial products; no comprehensive, regularly updated database of NBA stats without consent.
- The schedule itself: not mentioned separately. Whether a schedule counts as "statistics" or "Basketball Content" the terms do not say.
- Robots, scraping, the cdn.nba.com feed: the summary found no rule that names them, and no page that offers the feed for outside use. Section 14 lets the NBA cut off access at any time.
- Links (section 6): plain word links to NBA.com are allowed for some sites, but not to inside pages (only a league or team home page), and not with a logo as the link. This site links past-season games to NBA.com game pages.
- Asking: no address for permission requests is named. Closest: FanRelations@NBA.com, or NBA Account Relations, 645 Fifth Avenue, New York, NY 10022, Attn: Legal Department.

What this touches on the site, for the owner to decide:
- Team logos are the clearest breach. Tricodes and plain team colours carry less risk than the artwork.
- The moneyline odds and the FanDuel link sit next to NBA data; section 9 names gambling. Decided 2026-12-13: no betting things in the public version (step above). Ads or sponsorship would make the use commercial.
- No line on the site credits NBA.com today (not checked on the live site, only that the terms ask for one).

## Another place to get the schedule: BALLDONTLIE

Checked 2026-12-15 from Claude chat, read through a summarising tool, not word by word. Not legal advice. Nothing here is decided.

Why it was checked: the owner can live without the logos but not without the schedule (2026-12-15). A schedule is facts; the trouble with today's is the place it is copied from (the NBA's own feed, against NBA.com's terms). A data service with its own terms would replace that place.

- Its terms (balldontlie.io/terms.html, last updated 2026-10-20), section 6: showing the data in a free or paid app is allowed, for "any lawful personal or commercial purpose"; no credit line is required; copying, caching and storing are allowed. Not allowed: building a data feed that stands in for theirs (section 6), and collecting the data any other way than through their API (section 7d).
- What they do not promise (sections 1, 11): they are not affiliated with any league, they gather the data from other sources, and they do not claim to own or to have cleared team names, logos or league trademarks. So this takes the site off NBA.com's terms; it is not a licence from the NBA.
- Prices (nba.balldontlie.io): Free = teams, players, games, 5 requests a minute. ALL-STAR, $9.99 a month = adds player injuries, 60 a minute. GOAT, $39.99 a month = adds box scores, standings, odds.
- The free games list HAS: date and tip-off time, status, final score, every quarter's and overtime's score (2023 season on), a postseason flag, a postponed flag, and the Cup stage of a Cup game.
- The free games list does NOT have, and the daily snapshot keeps these from the NBA feed today (`scripts/slim-schedule.ts`): the arena (name, city, state), the neutral-site flag, the national TV broadcasters, the game's sub-label, "if necessary".
- What the public site would lose or need (Claude chat's reading, NOT checked in the code line by line): the national TV badge goes, there is no source for it; arenas come from a fixed list of the 30 home arenas, and neutral-site games are listed by hand each season (the map, the travel and the "N" depend on it); the Cup's regulation totals come from the quarter scores, so no box scores are needed.
- Checked in the code later the same day: the "if necessary" mark on playoff games also comes from the NBA feed (Slate and game cards). Gone whichever source is used, because they are already on the hidden lists: logos, odds, the FanDuel link, NBA.com / League Pass / Hoops Junkie links, and live scores with the same night's finals (they come from ESPN through `api/odds.ts`).
- Owner's answers (2026-12-15): losing the TV badge is fine ("if thats the biggest loss then thats a win"); play-in games get marked by hand like the neutral sites ("cant those be done like the neutral sites"); playoffs to be worked out without the paid tier; he accepts depending on a small company's free tier ("ill live with that risk"); overall "way less terrible than i thot". The step above stays open until he says to switch.
- Owner (2026-12-15): at the start the public site lives without live scores and same-night finals; scores arrive with the daily update ("initially im gonna have to live with that").
- Not checked: how many games one request returns, whether play-in games are marked, how soon final scores arrive, where the Injuries page gets its data today, and how the standings are worked out today.

## Money and the reason to launch

From Claude chat, 2026-12-15. Nothing here is a step. The owner's words are in quotes; the rest is Claude chat's.

- The owner's rule: no site of his runs at a loss ("im not gonna live at a loss for those websites so 40 monthly coming out and 0 coming in means very expensive"). Anything above $0 a month with nothing coming in is too expensive.
- What he expected: that making his sites public "would generate some sort of revenue for me which now seems like a mistake". His plan for this site was "get the traffic then put the ads" (ads are I-14 in `IDEAS.md`).
- Launch cost with the plan as written: $0 (free Vercel plan, free data, no ads).
- Vercel (checked 2026-12-15 on Vercel's own pages): the free Hobby plan is for non-commercial, personal use only and has 1M requests a month shared by all his sites. Pro is $20 a month for the account, covers every site on it, with one seat, $20 of usage credit, 10M requests and 1 TB a month included; more requests cost from $2 per million, so set a spending limit on the first day. Pro is needed once there are ads, or once the traffic nears the free limit. Owner: "i think thats the one thing that ill have to pay".
- What turning ads on changes: (1) under the NBA terms the site becomes commercial; this weighs much less if the public site has no NBA.com data and no logos (BALLDONTLIE's terms allow commercial use, section "Another place to get the schedule: BALLDONTLIE"); (2) it needs Vercel Pro; (3) it pays little at small traffic: roughly a few dollars per thousand page views, from general knowledge, NOT looked up.
- Reasons to launch with no income (Claude chat's list; the owner has not picked one): finding out whether strangers want it, which no one can know before a launch; feedback that improves the tool he uses himself; practice with a public and a private version; something to show.
- The owner on why people would want it: following every game of a 9-game night most days needs something this convenient ("the speed and convenience is the ... trade off"). His worry: giving that away free to other bettors. Claude chat: a few hundred visitors do not move NBA lines, and everything on the site comes from the public schedule; what is given away is the months of design work, not a betting edge.
- Thin competition: owner, "thin competition cause there aint no money to be made". Claude chat agrees for the most part: thin competition is not proof of hidden demand, and it also means nobody has a reason to copy the site.
- Permission from the NBA: not asked for. There is no process for it, and a written "no" is worse than never asking. Claude chat's suggestion, NOT confirmed by the owner: if a letter ever comes, comply the same day (the one-click rollback and the public / private switch make that easy).
- How the big score sites do it (general knowledge, NOT looked up): they mostly buy data from licensed data companies; the facts themselves (a date, a score) cannot be owned; what needs permission is logos, photos, video and copying a site's data against its terms.
- Soccer: the owner asked whether a footykit version should be released inside Hoops Calendar under another name. Claude chat: not for the launch (it roughly doubles the work, and footykit runs on ESPN's feed and crests); later, as a sister site with the same look. NOT decided by the owner. The findings are footykit `IDEAS.md` I-18.
- Open-Meteo (the cold-weather flag and the map's weather; its credit line is already on the map): its free tier is for non-commercial use. Fine for v1; a problem the day ads are added (I-14). Noted 2026-12-20.
- A public box score viewer needs live box scores, $39.99 a month at BALLDONTLIE; parked by the rule above (`IDEAS.md` I-16).

## Private and public versions: notes to come back to

The owner wants to learn more about how people keep a private and a public version of a site (2026-12-15). Kept here so nothing has to be worked out twice. Nothing in this section is a step.

The three usual ways:
- One codebase with a switch (feature flags): the same code deployed twice, a setting says "private" or "public". The most common way; chosen here.
- A shared core plus two thin apps: the common parts in one package, each site a small app on top. Where people go when the two versions differ a lot and switches get messy. The gauntlet already uses calendarkit this way.
- A fork or two long-lived branches: the repo copied, changes carried back and forth. Widely seen as the mistake, because every shared fix is done twice and the copies drift. Moving from the first way to the second is far easier than untangling a fork.

Left out on purpose as overkill for a one-person site (revisit if the site grows):
- A scheduled scan of the live public site every day for private things (also costs Vercel requests).
- Gradual rollouts: a new version shown to a share of the visitors first.
- A second person approving every change before it ships.

Open: the repo is public on GitHub, so the private things' code can be read there whatever the site hides (step above).

## The review of 2026-12-20

The owner went through the whole app with Claude chat on the live site, tab by tab. What it decided is in `FEATURE_BACKLOG.md` (CK-120 to CK-164) and in the steps above. Checked and needing nothing: the map calls no map service (it is drawn from us-atlas and Natural Earth files); the Cup trophy is a plain emoji, not a drawing of the real one; the Cup prize money's source in the code is a news article; pictures made by Share already have a solid background.
