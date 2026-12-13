# Going public — calendarkit

Public name: not picked yet
Status: planning, one step at a time. Started 2026-12-13.

The steps left before this site is shown to strangers. backlogkit reads this file (backlogkit BL-47).
One step per line: `- [ ]` open, `- [x]` done, then who does it, a colon, and the step in plain words.

## Steps

- [x] Claude chat: check the NBA's rules for using its schedule feed (cdn.nba.com) and team logos on a public fan site (2026-12-13; findings below)
- [ ] Claude Code: the site gets its own address, outside gauntlet (today it lives at gauntlet-home.vercel.app/calendar; not specced yet, address not picked)
- [ ] Claude Code: the Hoops Junkie links come out (not specced yet)
- [ ] Claude Code: a phone version (not specced yet)
- [ ] Claude Code: nothing personal by default (not specced yet)
- [ ] Claude Code: betting things are hidden on purpose in the public version (hidden, not removed; the owner keeps them for himself), and so is anything else that could get the owner in trouble: the moneyline odds, the FanDuel link and the "one bet" mark on the Slate are in calendarkit's own code today, not only in gauntlet (owner, 2026-12-13; not specced yet)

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
