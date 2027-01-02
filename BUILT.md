# Built — calendarkit

Shipped work only, newest first. Planned work is in `FEATURE_BACKLOG.md`, never here.
Entries dated before 2026-11-16 were backfilled from the git commit messages (data, docs, test-only, merge and
spec commits left out). New entries name their backlog ID (see CLAUDE.md, "Feature backlog, built list and ideas").

## 2027-01-01
- CK-204 — Slate: road trips and homestands (v1.237.0)
  The plane and the house on a Slate card and in the League List say which game it is ("✈ 3/5", "⌂ 2/3"), from two away or home games in a row; pointing at it shows the whole trip, a square per game. On both sites; the whiteboard's Slate gets it with its next calendarkit version.
- The daily data job starts three times each morning (09:07, 10:37 and 12:07 UTC) instead of once at 11:00
  GitHub started the one timer up to ten hours late. A run that finds nothing new publishes nothing, and an alarm mail comes when there is no data of the morning by 12:00 UTC. The start that does not depend on GitHub waits for your answer (CK-203).
- Hoops Calendar, two schedules as a calendar on a phone: a short score is a full 40 px to tap with every font (v1.236.1)
- CK-202 — Hoops Calendar works on every screen size (v1.236.0)
  The public site fits any window from a phone (360 px) to a 2560 px monitor: one column on a phone, things to tap at least 40 px, and a tap opens what a mouse shows on hover. Your own site is unchanged.

## 2026-12-31
- Past season bracket: the round names no longer touch in half a screen (v1.235.1)
- CK-201 — Smaller screens and split screen on your own site (v1.235.0)
  Every page of the private CalendarKit fits your 1280 x 1024 monitor and half a screen: nothing sideways, nothing over anything, the header two lines, fewer columns as the window gets narrower. The rules for the other sites are in `docs/NARROW.md`.
- CK-199 — Stretch chips say which game of the stretch it is (v1.234.0)
  Every "3in4" / "4in6" / "6in9" / "7in11" chip has a small round mark on its top-right corner with the game's number in the stretch, on the Slate, the lists, the calendars, the Grid, Spots, the two schedules and the maps; it replaces the plain dot. On both sites; the whiteboard's Slate gets it with its next calendarkit version.

## 2026-12-30
- CK-196 — The Slate without its two extra boxes (v1.233.0)
  The "Note for the night" and "Tonight" boxes are gone from the Slate's last row: the note is one thin line over the games, and the header line goes on with the night's facts ("9 games · 2 on TV · 2nd night: …"). On both sites; the whiteboard's Slate gets the same with its next calendarkit version.

### Internal
- `SITES.md` says for each line which part of the site it is about (`[id: slate-live]`), so BacklogKit's “Public vs private” page can put it under that heading (v1.233.1, backlogkit BL-88)

## 2026-12-29
- CK-198 — A Standings square opens the schedule on that game (v1.232.0)
  A click on a game's square in the Standings opens that team's month with the game ringed for about three seconds; ← goes back to the Standings where you were. On both sites.
- CK-195 — The trip in words, beside the team's map (v1.231.0)
  A team's 1 week, 2 weeks and picked days say each trip and home stand in words at the map's left, with dates and miles; pointing at a line lights its trip on the map, and the other way round. On both sites.
- CK-197 — The Grid page: eight fixes (v1.230.0)
  Nothing is cut in the Grid's head any more; played games show "W 112–104 vs CLE" in green or red, cells have the Slate's TV, stretch and long-rest marks, "Games" sorts, and pointing at a game lights both teams' rows. On both sites.
- Slate card: the "↗" beside "G1/2" is as easy to hit as before (v1.229.1)
  Lining the card up had made its click area a little narrower on some computers. On both sites.

## 2026-12-28
- CK-194 — The Slate card lines up (v1.229.0)
  On the Slate page both teams' lines share the same columns: scores end together, records, streaks and chips start together, all on one line of text; the star, the time, "G1/2" and "TV" are centred at the left, the small button and the eyes stand over each other at the right. No card changes size. On both sites; the whiteboard's Slate keeps its places.
- CK-192 — A finished game still shows when it started (v1.228.0)
  After a game ends its Slate card keeps the start time at the left, smaller and grey ("21:30", or "21:30 OT"), where it was empty. No card changes size. On both sites, and in copied pictures.
- CK-191 — A score never breaks in the middle (v1.227.2)
  The series line ("CLE leads 2–0") and every score or record in a pop-up or a tooltip stay in one piece; a narrow box breaks between the words. On both sites.
- CK-193 — Hoops Calendar opens on today (v1.227.1)
  Your old bookmark of the public site, and a tab left open for days, now open on today's games instead of 25 December.

## 2026-12-27
- CK-190 — Game menu: each team's last 10 games on the statmuse builder (v1.227.0)
  On CalendarKit, the small menu on a Slate card has two more links, like "Celtics last 10": they open the StatMuse builder with that team's last 10 games already filled in.
- CK-189 — "Final" is said only on finals (v1.226.0)
  A finished game no longer says "Final" beside its score; overtime still says "OT", and "Final" stays only where it names the game, like the Cup Final.

## 2026-12-26
- CK-188 — A list of what differs between the two sites, kept true by a check (v1.225.2)
  BacklogKit's "Public vs private" page now lists what is only on the private site, only on the public one, or different on each; the list is made from the code, and a check fails when it goes stale.
- CK-187 — Hoops Calendar follows CalendarKit by itself until it launches (v1.225.1)
  Until launch day every change goes live on hoops-calendar.vercel.app by itself once all its checks pass, with no "publish" step; a switch turns that off on launch day.
- CK-186 — A bookmark of the site opens on today (v1.225.0)
  While a page shows today its address names no day, so a bookmark or saved link opens on that day's games every day; the tab says "Today". Another day keeps its date, and Share still sends the day on show. On both sites.
- CK-185 — Streak pop-up: the scores stand beside the team names (v1.224.0)
  In the pop-up of a streak each game reads "POR 104 @ 107 BOS", the winner in bold, then the day and "W +3", all in line; the games behind a Standings number read the same. On both sites.
- CK-184 — Slate: the free cell in the last row is put to use (v1.223.0)
  An empty place in the last row holds the night's note (then no line under the header), also with notes hidden; a second empty place has a small "Tonight" card: games, games on TV, teams on a back-to-back by night, teams not playing. On both sites.

## 2026-12-25
- CK-183 — Options: temperature in Celsius or Fahrenheit (v1.222.0)
  Options has "Temperature: °C / °F" under Distances, remembered; the Slate's cold mark and the weather on the travel maps follow it. On both sites.
- CK-182 — Slate: a note for the whole day (v1.221.0)
  With notes shown, a line under the Slate's header takes a note about the night itself; it is saved like a game's note, listed on the Notes page under its day, and goes with Export / Import. On both sites.
- CK-181 — Grid: drag sideways to move the days one at a time (v1.220.0)
  Press anywhere on All teams › Grid and drag left or right: the days follow the mouse and stop on a whole day, any day of the season; one drag is one step of ←. A box around games there needs Shift now (the Share menu says so). On both sites.
- CK-180 — Grid: every second row a shade lighter (v1.219.0)
  In All teams › Grid every second team's row has a slightly lighter band from the logo to the Games number, through the days off too; the row under the pointer is clearly stronger. The copied picture has the bands. On both sites.
- Cup groups: the squares fit beside "Oklahoma City Thunder" again on a 1600-pixel window (v1.218.2)
  With the "vs" in the squares that row was full to the edge; the group cards have a little less empty edge at that size. On both sites.
- CK-179 — "vs" is back where only the opponent is written (v1.218.1)
  On one team's row, square or chip a home game reads "vs NOP" and an away game "@ NYK": the Grid and its key, the day squares in pop-ups, the Playoff race's next games, Spots, the Cup squares, the two-schedules calendar and the date picker. Where both teams are written it stays "A @ B". On both sites.
- CK-178 — Hovering a B2B mark: day squares, not sentences (v1.218.0)
  Hovering a back-to-back mark shows the days as squares: the opponents, the days off as empty squares, the scores of the played games, the two nights marked in yellow and tonight ringed; only the travel, the stretch and the record stay in words. On both sites.
- CK-177 — Today's Slate: a link to NBA Nightly (v1.217.0)
  On the Slate, only while it shows today, "NBA Nightly ↗" stands beside the date and opens that site in a new tab. On the private site only.
- CK-176 — Games not played yet: the two teams sit right beside the "@" (v1.216.2)
  In One team · List, a game with no score has no empty gap between the team names and the "@"; logos and rest chips move in with their team, and the "@" stays in line with the played games. The two-schedules lists follow. On both sites.
- CK-173 — Team list: a month break that cannot be read as a day off (v1.216.1)
  In One team · List, where more than one month is loaded, the month's name is a small tag on a thin line in the gap between two days, no longer a row, so games on back-to-back days still look back to back. On both sites.
- CK-172 — Game map: the travel said in one plain line per team (v1.216.0)
  First thing under the map one sentence per team says how far it came, how far it flies after the game, about how long that takes and when it plays again; two teams' trips over the same stretch are one line in both colours. On both sites.
- CK-171 — Team list: every "Rest" line looks the same (v1.215.1)
  In One team · List a rest line inside a road trip or a homestand no longer has a tinted band; only the line at the left edge runs through it. The lists of the two-schedules page follow. On the private site only.
- CK-170 — Hover a team's name: its seven games around this one (v1.215.0)
  On a Slate card, a team's name or logo shows its seven games in one row on hover: three before, this one framed, three after, each with its date, opponent, score or start time and tired-legs chips; a click on a game opens its page. On the private site only.
- CK-169 — Team calendar on the public site: the two teams stacked (v1.214.0)
  In a team's month, 1 week, 2 weeks and stretch the away team is on one line and the home team under it, the "@" alone in front, so names and scores line up; chips that do not fit wait behind a small "+1". On the public site only, once it is published.
- CK-168 — A road trip's pop-up shows its route on a small map (v1.213.0)
  Under the day squares of a Road trip tag's pop-up the trip is drawn on a small map, with the miles (or km) of each leg and a yellow ring on the game you opened it from. On the private site only.
- CK-167 — Right-click works everywhere (v1.212.0)
  A right-click on a game, a team, a day, a Homestand / Road trip tag, a note or the empty page opens that thing's own short menu; Shift + right-click gives the browser's. On the private site only.
- CK-166 — Team calendar: a day's number opens that day's list of every team (v1.211.0)
  In a team's month, 1 week, 2 weeks and stretch, a click on a day's number (the "23"; days off too) opens All teams › List on that day; the ← arrow returns. On both sites.
- CK-165 — A game's menu: Hoop Rotations and NBA.com (v1.210.0)
  The little menu on a Slate game has two links to that very game: Hoop Rotations (once the game is over) and NBA.com; player props and the injury links are gone. StatsHub is left out: its game pages use a number the schedule does not have. On the private site only.
- CK-164 — Cup History: the full-page bracket takes this season's design (v1.209.0)
  A past Cup's full-page bracket looks like this season's Bracket: team colours, lit lines between the games, the trophy; under each team its record before the game, its days of rest and its miles are kept. On the private site only.
- CK-163 — Cup History: the Summary as cards (v1.208.0)
  The Summary opens with one card per Cup (the champion and the Final's score; a click opens that year); under them West and East are side by side at the left, in bigger letters, with a chip per year: W, F, SF or QF. On the private site only.
- Standings › Games: the scores fit their squares with room to spare (v1.207.1)
  A score like "111-106" is a touch smaller, so it stays inside its square also where letters are drawn a little wider. On both sites.

### Internal
- Right-click menu: its code no longer pulls the page's own code into the Slate the gauntlet shows; if it fails to load after a new version, the page reloads itself once (v1.212.1)
- Cup bracket: its lines are skipped where the browser cannot watch sizes; a helper renamed, so the feed-field check stays exact (v1.209.1)

## 2026-12-24
- CK-162 — Cup Groups: bigger names, smaller box, a key line (v1.207.0)
  The opponents' names in the game squares are as big as the teams' names, the "Who advances" box is as tall as its text, and one line under the groups says what the star and "WC" mean. On both sites.
- CK-161 — Cup Schedule, one team: the team list's row, at the left (v1.206.1)
  A team's Cup games are a list at the left of the page, under the page's title, in the same compact rows as the team's regular list. On both sites.
- CK-160 — Cup Schedule: the score right of the teams, the Final on screen, a fuller key (v1.206.0)
  By group and By date both show the score or time right after the two teams, with the group tag and the ↗ close behind; By date fits down to the Final with no scrolling at 1900 x 870; the key on the page explains the blue "H" and the bold team. On both sites.
- CK-159 — Cup: one title style and a tidy Bracket (v1.205.2)
  Every Cup page has the same plain "NBA Cup · …" title at the left (Schedule had none, the Simulator a yellow badge, the Bracket big yellow capitals); on the Bracket the games start right under their round's heading with the prize line right under them, and the losing teams can be read. On both sites.
- Standings › Games: a home game’s square reads "vs DEN", an away game’s "@ DEN" (v1.205.1)
  The squares of the last five and next three games say "vs" for a home game, where only the opponent is written. On both sites.
- CK-158 — Standings: one Season menu instead of 26 chips (v1.205.0)
  The row of season chips is one button, "Season: 2026-27 ▾"; its menu lists every season back to 2001-02, all in view, on every Standings page. On the private site only
- CK-157 — Standings: short sets packed beside the team, a readable key, the first click back goes back a day (v1.204.1)
  Splits, Extended, Form & scoring, Schedule & B2B and Ratings have their columns close together right after the team; the key under the tables is two lines at the tables' text size; on a day with no finished game the first ◀ shows the day before the last day shown
- CK-156 — Standings: the "Games" set with last 5 and next 3 squares (v1.204.0)
  Standings opens on a new first set, "Games": W, L, Pct, GB, L10, Strk and Diff, then a small square for each of a team's last five games (green won, red lost, with the score) and next three (grey, with the date); one click opens that team's schedule, a double click the game's page
- CK-155 — Two-schedules page: List first, summary line, essentials-only Calendar (v1.203.0)
  The page of a game's two teams opens on its List, with one line on top comparing their night ("POR: 2 days rest, road game 4 of 6 · BOS: 3 days rest, home game 5 of 7"); its Calendar cells show only the time or score and the opponent, the rest in the hover; the dates in the menu are no longer cut. On both sites.
- Team List: a two-digit streak ("W10") keeps the record beside it in line (v1.202.2)
  The win-loss records of a month stay in one straight column when a streak reaches ten games. On both sites.
- Hover pop-ups with day squares stay open while you move to a game (v1.202.1)
  The pop-up of a run or a stretch no longer closes on the way to its squares, at a calm hand's speed or with a short stop, and it stays while the pointer is over its text; moving away still closes it at once. On both sites.
- CK-154 — All teams: a third layout, Grid (teams by days) (v1.202.0)
  All teams has a third layout, "Grid": one row per team, one column per day of the week, all 30 teams on one screen; a cell is the opponent (lighter at home, "@ BOS" away), a back-to-back is outlined then filled yellow, and the last column counts the week's games. On both sites.
- CK-153 — All teams Calendar: the week you can read (v1.201.0)
  The league week shows each game on one line, the two teams together around the "@" in letters about one and a half times bigger, then the score or "TV"; a team on its 2nd night of a back-to-back is filled yellow, on its 1st outlined, in 3 games in 4 days underlined, with the key under the grid. On both sites.
- CK-152 — Picking a stretch: hint line, run tags, "Pick days" (v1.200.0)
  In a team's month a line says "Drag over days to zoom in", a click on a "Homestand" or "Road trip" tag opens that whole run, "Pick days" opens the days between two clicks (14 at most), and the bar of a dragged box names its days ("Zoom on Dec 10 – 19 (10 days)"). On both sites.
- CK-151 — Stretch views: summary line, route on the map, own entry in the switch (v1.199.0)
  A team's week, two weeks or cut stretch says in its title how many days, games, home and away, back-to-backs, miles and days off it has, draws the trips on a map under the cards, and a cut stretch is its own entry in the switch ("Dec 20 – 30 ✕"), whose ✕ goes back. On both sites.

## 2026-12-23
- CK-150 — 1 week, 2 weeks and a zoomed stretch: game cards and rest strips (v1.198.0)
  A team's 1 week, 2 weeks and any stretch you drag show a card per game, as tall as its content, with narrow strips for the days off between ("2 days off", the holiday, where the team goes next); 2 weeks is one row per week. On both sites.
- CK-149 — Team calendar: every game cell has its "↗" (v1.197.0)
  Every game in a team's calendar (month, 1 week, 2 weeks, zoomed days) has the small "↗" to the game's page at the end of its first line, in the month right after the series chip. On both sites.
- CK-148 — One team, List: the row closes up (v1.196.0)
  A team's list rows are one compact block: date and time at the left, the run as a small chip ("Home 4/7"), each team's chips beside its own name, then series, link, TV, record and streak; days off in a row are one line ("Mon 21 – Tue 22 · 2 days off"), and the list ends with its last row, with no scroll bar when it fits. On both sites.
- CK-175 — The full check is one command with a time limit that fits it (v1.195.2)
  Nothing changes on screen: `npm run full-check` runs every part of the final check once, in order, each with its own time limit, and says how many minutes it took.
- CK-174 — Browser tests run once; the second screen size only where size matters (v1.195.1)
  Nothing changes on screen: at 1280 px the final check runs only the 236 browser tests that a window's size can change, not all 680.
- CK-147 — Team list map: calmer text, labels off the lines (v1.195.0)
  Under a team's map (and the league's) the travel text is in the normal colour, only the team's name keeps its colour and only the miles and days of rest are bold; the map's labels stand beside the lines and dots instead of on them. On both sites.
- CK-146 — All teams List: the map fills the height, its key sits under it (v1.195.0)
  The map is as tall as the list with its key right under it: the two dots, the list's purple underline, and the travel lines only while a game is hovered or pinned; a clock change reads "clock +1h", none says nothing; the map comes up with the list. On both sites.
- CK-145 — A team's place in the standings is a link to Standings (v1.194.0)
  A click on "12th E" on a list row, or on "1st in the East" beside a team's name, opens this season's Standings with that team's row highlighted in blue. On both sites.
- CK-144 — All teams List: the selected day is a filled cell (v1.193.1)
  In the week strip above the league list the selected day is a blue filled cell the size of its neighbours, as in the date picker, instead of a big outlined pill. On both sites.
- CK-143 — All teams List: the new row (v1.193.0)
  Each row starts with the Slate's time rail (time, link, series chip, TV and Cup tags), records line up at the hyphen and are brighter than the place, "OT" stands beside the score, and nothing is left at the right end; the note mark keeps its own spot there, never under the Share button. On both sites.
- CK-142 — Notes page: filters at the left, and a line when there are no notes (v1.192.0)
  The Notes page starts at the left edge: the filters in a left column that stays while you scroll, the notes in one wide column of Slate-style cards with the date in the rail; an empty page says what notes are and where to write them. On both sites.
- CK-141 — Spots page: full width, a game's two rows in one card (v1.191.0)
  The Spots page fills the screen with bigger text: a game's two teams are one rounded card with the Slate's time rail; sorted by another column, or with a count picked, each team is its own row with its opponent. On both sites.
- CK-140 — Slate page: three columns, tonight's spots as one line (v1.190.0)
  The Spots panel at the right of the Slate and its small map are gone: the cards fill the screen in three columns (two with notes), and the night's spots are one line above them; a click on one opens the Spots page showing those teams. On both sites.
- CK-139 — Slate page: each game its own card with a time rail (v1.189.0)
  On the Slate each game is a separate rounded card: the time and the series chip on a rail at the left, bigger names, records and chips, and the note box beside the rail. The gauntlet's Slate and copied pictures keep the tight grid. On both sites.

### Internal
- Full checks that wait stand in line, first come first served; a session the build runner started goes first (`scripts/full-check.mjs`, backlogkit BL-77)
- Only one full check runs on the PC at a time: a second one waits its turn (`scripts/full-check.mjs`, backlogkit BL-76)
- The Slate's picture comparison now checks the gauntlet's Slate and the copied pictures, no longer the page itself (v1.189.0)

## 2026-12-22
- Team List: every row lines up again (v1.188.1)
  The new, longer dates were up to 0.6 px wider than their column, so a few rows sat a hair to the right; the column is now wide enough for any date. On both sites.
- CK-138 — The date picker reads as a calendar (v1.188.0)
  In every date picker the big number is the date, with "8 gms" (or the opponent) small under it; a Cup round or holiday is an orange dot with its name on hover, the picked day is filled, and the picker is about 40% shorter. On both sites.
- CK-137 — One date format: "Sun, Dec 20" (v1.187.0)
  Every date reads "Sun, Dec 20" ("Dec 10 – 22" for a stretch): the team list, the map and its travel text, the Cup schedule, the Slate's header line, zoomed stretches, Spots and hover texts. On both sites.
- CK-136 — No "(+1)" after late tip-offs (v1.186.0)
  A tip-off past midnight reads "00:00" on every page; hovering any tip-off time gives its full local date ("Tue Nov 3, 00:30"). On both sites.
- CK-135 — Always "away @ home": no "vs" anywhere (v1.185.0)
  Every game reads the away team first ("DET @ BOS", "N" on a neutral court), with your team's letters marked; a small square or chip shows the opponent alone at home ("NOP") and "@ BKN" away. On both sites.

### Internal
- The public site's back-to-back badge test no longer fails when the list redraws while it is being read (v1.188.1)
- The Slate's picture comparison now compares with v1.187.0 (v1.188.0)
  The Slate changed on purpose (no "vs", no "(+1)", the new date); the earlier build it compares with is now made as the private site, with its logos.
- The live weather check is skipped when the weather service gives no answer (v1.184.1)
  GitHub's computers sometimes get no answer from Open-Meteo, which turned the whole run red; a wrong answer still fails it.
- The CK-94 browser test no longer breaks as the season goes on (v1.184.1)
  It pretends it is 16 December but read the real, daily updated scores; it now sets every game from that day on as still to be played.
- Saving the backlog, ideas and reports no longer uses up one of Vercel's 100 deployments a day (backlogkit BL-74, v1.184.1)
  Checked live: the push with this change made one deployment per site that needed it (calendarkit, and Hoops Calendar's preview); this line was then saved in a push of its own, to check that it makes none.

## 2026-12-21
- CK-134 — Export / Import notes move into Options (v1.184.0)
  The two buttons are in the Options menu on every page, with what happened written under them; the Slate's notes line no longer has them. On both sites.
- CK-133 — Go anywhere: examples before typing, teams say Calendar or List (v1.183.0)
  The search box opens with one line, "Try: celtics, standings, cup bracket, notes", instead of the four tabs; a team gives "Boston Celtics · Calendar" and "Boston Celtics · List". On both sites.
- On a small window the week's date no longer covers the "MLK Day in 12 days" note (v1.182.1)
- CK-132 — Top bar: "Options" and "Key" with words; time zone and data time on a bottom line (v1.182.0)
  The two small buttons now say Options and Key; Key explains the chips and marks of the page you are on, the star included, and the time zone, "Data updated" (orange when old) and the version share one thin line at the bottom of every page, on both sites.
- CK-125 — Hoops Calendar gets its own address (v1.181.0)
  The public version is at hoops-calendar.vercel.app, given to no one and kept out of search engines; its scores update by themselves every day, and its code changes only when you publish it ("Publish Hoops Calendar" on GitHub, or tell Claude Code).

## 2026-12-20
- CK-124 — Public build checks itself before it can go out (v1.180.0)
  Nothing changes on your site. The public build now reads all its own files and fails if it finds anything private; the first run took out a few leftovers (rotationkit wording, unused styles, a "calendarkit-notes" file name).
- CK-131 — B2B badge test: the public site gets "B2B 1/2" and "B2B 2/2" (v1.179.0)
  On Hoops Calendar a back-to-back reads "B2B 1/2" (outlined) on the first night and "B2B 2/2" (filled) on the second; your own site and the gauntlet keep today's badge.
- CK-130 — Public site: "Add to my calendar" in the game menu (v1.178.0)
  On Hoops Calendar a game's menu has "Add to my calendar": a Google Calendar link or a calendar file, with the teams, the arena and the tip-off in the visitor's own time zone (the event runs 2 h 30 min).
- CK-123 — Public site: the bottom line with credits and feedback (v1.177.0)
  Every page of Hoops Calendar ends in one thin line: data from NBA.com, not affiliated with the NBA, and the version; the "Send feedback" link appears once the form's address is set. Your private site is unchanged.
- CK-122 — Public build: the "personal" list is out, and game links go to Google (v1.176.0)
  On Hoops Calendar a game opens a Google search for it, Share always puts the site's name on pictures, and Underdog, Hoops Junkie, "stay away" and the copy-as-image buttons are gone; your private site keeps all of it.
- CK-121 — Public build: the "trouble" list is out (v1.175.0)
  Hoops Calendar has no odds, FanDuel, injuries, NBA.com links or ESPN data, and shows tricode badges in team colours instead of logos; your private site keeps all of it.
- CK-120 — One code, two sites: the "public" switch (v1.174.0)
  Your site now shows a small "PRIVATE" mark, read bottom-up in the header's left corner; the same code can also be built as the public Hoops Calendar, which never shows it.
- CK-129 — A direct link to a past season is styled (v1.173.1)
  Opening a past season's Standings from a link shows the West and East tables side by side and styled, as when opened from This season.
- CK-128 — A link to a past day opens that day (v1.173.0)
  A copied address of the league List, Calendar or Slate opens the day it showed, not today; a bookmark does too (your choice), and a visit with no date still opens on today.
- CK-127 — Cup: the title and sub-tabs stay while a part loads (v1.172.0)
  Opening Cup › Bracket or Cup › History for the first time shows the Cup's sub-tabs and the part's title, with the loading line under them, instead of one line on a bare page.
- CK-126 — Never a blank page after a new version (v1.171.0)
  When the site was updated while you had it open, the next click on a part not opened yet reloads the page by itself (or, if that fails too, shows one line with a Reload button) instead of a blank page; pushes that only change the lists no longer redeploy the site.

### Internal
- e2e ck33: the past season's "no sideways scroll" check is skipped at 1280 (it only passed while CK-129's bug left that page unstyled) (v1.173.1)

## 2026-12-19
- CK-119 — The game menu button is a small chevron, not three dots (v1.170.0)
  On a Slate card the button that opens Player props and the injury links is a small down arrow in a thin box ("❄" in the same box on a very cold night); what it opens is the same.
- CK-118 — "Christmas Eve" is marked on Dec 24 (v1.169.0)
  Dec 24 carries a "Christmas Eve" label in the calendars, the List and the Slate; its hover says the NBA plays no games that night. The header still counts down to Christmas.
- CK-117 — League week calendar: only B2B and 3-in-4 on a game's line (v1.168.0)
  In Schedule › Calendar for all teams, a game's line shows only the teams, the yellow B2B mark and the 3in4 mark, with bigger team letters and logos; rest days, home or away and longer stretches are in the hover on a team.
- CK-116 — The Slate kit lets the gauntlet make the "@" open both schedules (v1.167.0)
  Nothing changes on screen here: the Slate kit now has what the whiteboard needs so the "@" on its Slate can open the same "Both schedules" page (gauntlet GT-69 does the rest).

## 2026-12-18
- CK-115 — Weather on the travel map (v1.166.0)
  Each city on the game and team travel maps shows its temperature and a small weather picture at tip-off (feels-like in the hover), each line under the map ends with it ("−6° snow"), snow, a storm, extreme cold or 35° and up are marked strongly, and a leg shows "24° → −6°, snow" next to its miles when the weather changes a lot.
- CK-114 — No live scores window and no Countdown button (v1.165.0)
  The "⧉ Pop out live scores" button and the Slate's "⏱ Countdown" button are gone; the scores on the cards and lists stay.
- CK-113 — Watch mark: "Live highlights" (v1.164.0)
  The Watch box has "Will watch live highlights" and "Watched live highlights", drawn as half-closed white eyes (outline planned, filled with the tick watched); the hover says "Live highlights: the game is on, you look up now and then".
- CK-112 — Watch marks: every half and every quarter (v1.163.0)
  A game's Watch box now offers Whole game, 1H only, 2H only on one row and 1Q only to 4Q only on the next; the pick shows as letters on the card's eyes and in the hover.

## 2026-12-17
- CK-111 — Shift + click selects games, the same as dragging a box (v1.162.0)
  On the team calendar, Team List, League List, league week view, Slate and Cup schedule, Shift + click on a game adds it to the selection (or takes it out), with the same outline and action bar as a box, and the two mix; it never opens the game.
- CK-110 — Team calendar: a live game shows only "LIVE" and the quarter (v1.161.0)
  In the team calendar's cells (month, 1 week, 2 weeks) a game in progress reads "LIVE Q4", "LIVE HT" or "LIVE OT" with no clock, clear of the series chip beside it; the score still updates, and the lists, Slate cards and live scores window keep the clock.
- CK-109 — Spots: the stretch pop-up shows the games in its squares (v1.160.2)
  On Spots, the pop-ups of a road trip, homestand, stretch and back-to-back now show each game in its square (opponent with vs or @, green or red once played, the live score while on), linked to its game page, the same as on the team calendar.
- CK-108 — Slate card: the ⇄ and the eyes line up (v1.160.1)
  On every Slate card, and in the whiteboard's Slate widget at any size, the eyes now sit centred right under the ⇄ in every watch state, the same gap on every card.
- CK-107 — "Notes" page: every game you wrote on, in one list (v1.160.0)
  Slate › Notes lists every game with a note, newest first by month, with a team, month, space and search filter; texts edit in place and the date opens that night's Slate; also reached from "All my notes" in any note pop-up.
- CK-106 — A small note mark on every game that has a note, anywhere a game is shown (v1.159.0)
  Any game you wrote a note on shows a small N with three dots (PRE, LIVE, POST) on the calendars, lists, zoom, matchup pages, pop-ups, Cup schedule and Spots; hover reads the note, a click edits it, and a game's Share menu has "+ note".
- CK-105 — Zoom on a stretch: the date box shows the whole range (v1.158.1)
  With a stretch of a team's schedule zoomed, the date between the ‹ › arrows shows the full range ("Dec 21, 2026 – Jan 3, 2027"), no longer cut on both sides; the header line keeps its height.

## 2026-12-16
- CK-104 — Busy-stretch pop-up: national TV games marked (v1.158.0)
  In the pop-up of a 3in4 / 4in6 / 6in9 / 7in11 stretch or a road trip, a game on US national TV has a small green "TV" tag in its square's top-right corner; hovering the square or the tag shows "National TV: NBC · Peacock", and a click on the tag pins it.
- CK-103 — Share: one button for a link or a picture of exactly what is on screen (v1.157.0)
  The header's Copy icon is now a "Share" button with a small menu (Copy link, Copy picture, Save picture, and "Share…" on a phone; a line says "Copied ✓" for two seconds): the link opens the same page, day and filter for anyone, every game row has the same menu beside its "↗" (a Slate card: at the bottom of its "⋯" pop-up) (link to the game's night with it outlined, its picture), a dragged selection gains "Copy link", and "Site name on pictures" adds a thin line with the site's name and address under Share's pictures (off here by default).
- CK-101 — Slate page: Spots and the night's map in the empty space at the right (v1.156.0)
  With notes hidden, the band right of the Slate's cards shows the six Spots counts with each one's teams under it (a click outlines those games' cards, a second clears; "All Spots ›" opens Spots on that day) and, where there is room, a small map of the night's arenas with the back-to-back trips drawn.
- CK-91 — Slate eyes with notes hidden, and watched games marked on the calendars (v1.155.0)
  With notes hidden, every Slate card has a narrow column at its right end: the "⋯" button on top (stay away / one bet beside it when set) and the eyes under it, which open the marks menu; a game marked "watched" or "will watch" shows small eyes in its team calendar cell (month, 2 weeks, 1 week, zoom) and its Team List and League List rows, the hover saying which.
- CK-94 — Two teams' schedules side by side: everything lines up (v1.154.0)
  In the two-schedules list (e.g. Wizards | Heat) every game reads "away @ home" with the side's own team bold and underlined, the "@" sits in one column on each side whether or not there is a score, and the road-trip / homestand labels sit inside their row's top-left corner.
- CK-93 — Team calendar, 1 week and 2 weeks: cells that use their height (v1.153.0)
  The 1-week and 2-week team calendar now has the zoomed days' boxes: matchup at the top, both teams' lines in the middle, the opponent's record, the season series and the miles at the bottom; a day off says "Rest · day 1 of 2" and, when the team moves before its next game, "→ Indianapolis · 384 mi".
- CK-92 — Team calendar cells: the season-series chip (G1/4) (v1.152.0)
  Every game in a team's month, 2-week and 1-week calendar shows its "G2/4" chip on the tip-off line, with the same pop-up of squares as on the Slate; the matchup text keeps its size.
- CK-96 — Team list: the date box stops chasing the scroll (v1.151.0)
  In a team's List the date box shows the month at the top ("‹ December 2026 ›") and changes only when you scroll into another month; ‹ › jump to the first game of the previous / next month, and a day picked in the calendar is scrolled to the top and outlined for a moment.
- CK-95 — League list: never a left–right scrollbar (v1.150.0)
  The league's game list fits its panel side to side at 1920 and 1366 wide (the row's copy button now sits inside the row, after "↗", with slightly tighter gaps); only up and down scroll, and no text is smaller or hidden.
- CK-102 — Travel map: easier to read (v1.149.0)
  The game map now fills its frame with the trip and its labels, says "WAS and BOS already here since Mon 14/12" in one line instead of a "stayed · 0 mi" per team, names the time zones along the top over light bands, shows the other NBA cities as faint dots, never lets a leg's distance cover a city name, and Options → Distances (every page) switches the map, its table, the zoomed days and Spots to km.
- CK-100 — "Spots": who is tired, rested or on a long trip tonight (v1.148.0)
  A new page next to the Slate (Slate | Spots) lists every team playing that day with its days of rest, back-to-back night, 3-in-4 stretch, road trip or homestand, miles and clock change since its last game and its rest edge; six counts on top filter the list, column headers sort it, and "Next 7 days" lists the same teams day by day.
- CK-99 — Standings simulator: move teams or play the games yourself (v1.147.0)
  In "If the season ended today", a Simulate switch lets you drag teams to another place in their conference or click the winners of the games left (7 game days at a time, with a quick fill); the records, the order and the bracket follow, and the scenario bar saves it.
- CK-90 — Options can hide the Cup tab (v1.146.0)
  Options (the sliders button, now on every page) has "Hide the Cup tab": when on, the Cup leaves the main tabs (remembered); Cup links, Go anywhere and its address still open it, and its tab shows while you are there.
- CK-89 — The Quick standings button is gone from the header (v1.145.0)
  The small table button at the top right and its pop-up are removed; Standings is one click away in the main tabs, and the other header buttons close the gap.
- CK-88 — A click keeps any hover pop-up open (v1.144.0)
  Clicking a chip or text with a pop-up (3in4, the streak, G1/4, rest, B2B, Cup squares, holiday labels…) keeps its pop-up on screen until you click somewhere else, press Escape or click it again; team names and game links still go where they always went.
- CK-87 — Rest box and stretch pill line up by their centres (v1.143.0)
  In the list rows and the Slate cards, the "2d" rest box and the B2B badge are now exactly as tall as the "3in4 · 3rd" pill beside them, so they sit on one line instead of a pixel above or below it.
- CK-86 — Series pop-up: one "Both:" line for the same back-to-back meeting (v1.142.0)
  When both teams' back-to-back-meeting lines name the same games, the season-series pop-up shows one line, "Both: back-to-back meeting, play again Fri, Dec 18", instead of the same sentence twice.
- CK-85 — Slate header: the day of the week (v1.141.0)
  The Slate's top line reads "SLATE · Wed 16-12 · NBA", with the night's weekday before the date, on the page, the widget and the copied picture.
- CK-98 — Past seasons' brackets: the Finals MVP (v1.140.0)
  Under the trophy of a past season's bracket: "Finals MVP: <player>", and a Finals MVP column in the champions table (names from NBA.com's awards list, 1968-69 on).
- CK-97 — Past seasons' brackets: the trophy in the middle (v1.139.0)
  In Standings → a past season, the playoff bracket shows the trophy with the champion's logo and name under the NBA Finals box, like this season's bracket.
- CK-84 — Zoomed days: the holiday label no longer covers "Same arena since…" (v1.138.0)
  In a team's zoomed days (from the Calendar or the List), a day label such as "Christmas" or "Cup semifinals" stays in the box's bottom-right corner when that corner is empty, and moves up beside the day's date when it would cover a line; no text is smaller.
- CK-83 — "Zoom on these days" from the Team List too (v1.137.0)
  After selecting games in a team's List, the bar offers "Zoom on these days" (2 to 14 days from the first to the last selected game, greyed beyond); "Back to list" returns to the List where it was.
- CK-82 — The selection box can start outside the games (v1.136.0)
  Dragging a box to select games now also works when the drag starts in the empty space around the list (the window's margins, under the last row); a press on a button such as "Load more games" still never starts one.

### Internal
- CI's Slate comparison names its reference by the full commit id (GitHub refused the short one, so CI failed since v1.134.0); reference moved to v1.144.0 for CK-85/CK-87
- slate-same reference moved to v1.155.0 (CK-91 changes the notes-hidden Slate on purpose)

## 2026-12-15
- CK-81 — Team calendar: every game reads "away @ home" (v1.135.0)
  In a team's month, 2-week and 1-week calendar (and its zoom), each game reads like "LAC 103 @ 105 GSW", never "vs"; the open team's tricode is bold and underlined on whichever side it is.
- CK-80 — Slate eyes: the empty spot fades back, the four watch marks cannot be mixed up (v1.134.0)
  An unmarked card's eyes are now barely there (clearer while you hover the card); will watch live = white outlined eyes, will watch recorded = red outlined eyes with a REC dot, watched = the same eyes filled in with a green tick.

### Internal
- Older calendar and Slate tests follow CK-80/CK-81: away @ home in team cells, slate-same reference moved to v1.134.0, CK-77 size check allows the text scale one step

## 2026-12-14
- CK-79 — Zoom on any stretch of a team's schedule (v1.133.0)
  In a team's calendar, drag a box over 2 to 14 days and press "Zoom on these days": only those days show, as big cells (one or two rows) with the opponent's record and streak, the season-series game and the miles since the last game; ← / → move it a day, "Back to month" returns.
- CK-78 — Stretch pop-up: green squares for wins, red for losses (v1.132.0)
  In the pop-up of a busy stretch or a road trip, games already played are green when the team won and red when it lost; games to come keep their purple, rest days and tonight's yellow outline are unchanged.
- CK-77 — Team month calendar: the empty boxes show the days of the months next door (v1.131.0)
  In a team's month calendar the boxes before the 1st and after the last day show the neighbouring months' days ("30 Nov", "1 Jan") and their games, dimmed; clicking an empty part of one moves to that month.
- CK-76 — A copied Cup table carries its day to the gauntlet (v1.130.0)
  Copying the Cup group tables as a picture also tells the gauntlet whiteboard which day the table is from (its "Through" day); pasting the picture anywhere else is unchanged.

## 2026-12-13
- CK-70 — Past seasons in the season-series popup open the game's own page (v1.129.0)
  Clicking a game from an earlier season in the season-series popup opens that game's page on ESPN (your pick, 2026-12-13), not NBA.com's list of that day's games.
- CK-75 — "Today" changes at 6 in the morning, not at midnight (v1.128.0)
  Until 06:00 your time the app still treats last night as today: today's box, the day it opens on, the Today button and the Slate's day.
- CK-74 — Team calendar: today stands out more than a TV game (v1.127.0)
  In a team's calendar (month, 1 week, 2 weeks) today has a bright 2px outline and its day number in a filled chip, game or not; TV games keep the "TV" chip and only a thin teal line on the left.
- CK-71 — The name "CalendarKit" is a link to the start page (v1.126.0)
  Clicking "CalendarKit" at the top of any page opens every team's schedule on today, as a new page (← comes back).
- CK-73 — Underdog NBA link inside the Slate itself (v1.125.0)
  The "Underdog ↗" link moved into the Slate's own header line, beside "⏱ Countdown", so the Slate widget on the whiteboard has it too; still once per Slate and never in the copied image.
- CK-72 — Slate card: bigger eyes, starting a little above the note (v1.124.0)
  The eyes on a Slate card are 24px tall (were 18) and sit just above the right end of the note box, on the Slate page, the whiteboard widget and the copied image; the cards keep their size.
- CK-69 — Neutral-court games: "N" where the "@" is (v1.123.0)
  On a game played on a neutral court (the Cup Championship, the games abroad), the "@" or "vs" between the two teams is an "N", with the tooltip "Neutral court: nobody is at home"; the "Neutral · <arena>" chip stays.

## 2026-12-12
- CK-68 — Slate notes: the style bar opens next to the selected words on the whiteboard (v1.122.0)
  Nothing changes on the Calendar site; on the whiteboard, selecting words in an NBA card's note opens the style bar right above them, at the Slate's size, inside the window.
- CK-67 — Slate marks can be set on the whiteboard (v1.121.0)
  Nothing changes on the Calendar site; on the whiteboard's NBA Slate each card has the faint eyes (or its marks) under the label and ⇄, and a click opens the same marks menu as the Slate page.
- CK-66 — Slate popups can be drawn smaller or bigger, for the whiteboard (v1.120.0)
  Nothing changes on the Calendar site; on the whiteboard, a Slate drawn small or big can open its tips, streak, series and game-links popups at the same size.
- League calendar: team codes no longer run past their space on some screens (v1.119.1)
  In the league's week, each game line's team-code slot has a little more room, so codes like MEM and GSW stay inside it on every system; the line's text is 9.0 px instead of 9.1 px at 1920 × 1080.
- CK-65 — The date control is one box (v1.119.0)
  The arrows, the date and the calendar button are one box with thin lines either side of a shorter date ("Fri, Dec 11", no year; months stay "December 2026"), with "Today" as its own box beside it, on every page that has the date control.
- CK-64 — The menu's second row in three zones: team left, date centre, view right (v1.118.0)
  On the Schedule pages and the Slate the row under the main tabs has All teams joined to the team box, then Injuries and the team's place on the left, the date under the middle of the main tabs, and List | Calendar (plus 1 week | 2 weeks | Month) at the right edge, with the selected switch a blue tint; the "December 2026" at the row's end is gone.

### Internal
- Tests read the short day ("Fri, Dec 11") and the new row; Batch D report
- click-audit test: the "past night" is the last night with regular-season finals (the Cup final has no streaks)

## 2026-12-11
- CK-63 — Matchup view: the two teams' lists side by side (v1.117.0)
  The matchup page has a List | Calendar switch: List puts the away team's list on the left and the home team's on the right with the dates once in the middle, so a day is one line across both; rows keep the time, both teams' tiredness chips, the matchup and score, the record and streak (game number, series, ↗ and TV moved into the row's hover).
- CK-62 — Matchup view: both teams' schedules at once (v1.116.0)
  A click on the "@" (or "vs") of any game opens both teams' schedules, the away team on top, over the same 14 days (7 before the game, 6 after) with the game's column lit and other meetings of the two lighter; the arrows move 7 days and the page has its own address.
- League calendar opens faster (v1.115.1)
  Opening Schedule → All teams → Calendar or switching to it is painted in about 50 ms instead of 100–150 ms (the season's busiest day is worked out once, not on every opening).
- CK-61 — League calendar: big nights and holidays stand out (v1.115.0)
  National TV and Cup games get a coloured bar and a brighter line, a holiday's column is tinted with "MLK Day · in 4 days" in its header (a click opens its Slate), and the next one off screen within 14 days is a note in the header row that opens its week; your watch marks stay on the Slate for now (your call, IDEAS I-13).
- CK-60 — League calendar: games you can read without squinting (v1.114.0)
  Each game in the league's week is one line as wide as its day, with the rest chips beside each team; at 1920 × 1080 the letters and scores are 9.1 px (14 px could not fit with every chip on the line), and windows narrower than about 1670 px keep the two-row games.
- CK-59 — League calendar: the week starts today (v1.113.0)
  The league's calendar opens on today plus the next six days instead of Sunday to Saturday; the arrows move seven days and a date picked in the date picker becomes the first column.
- CK-58 — League calendar: no more "2 weeks" (v1.112.0)
  Schedule → All teams → Calendar always shows one week and its "1 week / 2 weeks" switch is gone; an old link or saved page with "2 weeks" opens as one week, and a team's calendar keeps 1 week / 2 weeks / Month.
- CK-57 — The name is written "CalendarKit" (v1.111.1)
  The header and every browser tab title now read "CalendarKit"; addresses, file names and saved data keep "calendarkit".
- CK-56 — Slate notes: colour or style only the words you selected (v1.111.0)
  Select words in a note and a small bar above them colours them (white, red, yellow, green, blue, grey) or makes them bold, italic, underlined, struck through or highlighted; the rest stays as it was, old notes open unchanged, and the styles show in Copy as image.
- CK-55 — Slate: mark a game with the eyes, stay away and more (v1.110.0)
  Under each card's ⇄ a faint pair of cartoon eyes opens a small menu: will watch / watched, live or recorded, whole game, 2H or 4Q, stay away (dims the card) and the one bet; set marks show as bright icons, are saved with the game's note, and the notes bar counts them ("eyes 2 · stay away 1 · one bet 1") with a click to show only those games.
- Neutral-court badge: a quiet one-line chip instead of the white box (v1.109.1)
  The Cup Final's "Neutral · Hinkle Fieldhouse" is now a small dark chip on one line (the city is in its tooltip on the Slate).

### Internal
- The Slate card's "@" opens the matchup from its own cell, so the card's parts are unchanged (v1.117.1)
- e2e: the Slate pixel test's reference moves to v1.110.0 (CK-55's marks spot); specs read the note as an editable box (CK-56)

## 2026-12-10
- CK-54 — Slate: a link to Underdog NBA's page on X (v1.109.0)
  The Slate's top line has a small "Underdog ↗" link that opens Underdog NBA (@UnderdogNBA) on X in a new tab; it is not in the copied image.
- CK-53 — Playoff race: who is in, who is in the play-in, who is out (v1.108.0)
  A "Playoff race" button beside "If the season ended today" in Standings shows West and East on one screen with the "Straight to the playoffs" and "Last play-in spot" lines, each team's games from both lines, last 5, next 3 and its games left against teams in the same race, and the tie-breakers in plain words with a tie from today's table.

### Internal
- e2e: the click audit's "past night" opens on the next night with games and steps back to the last finals night (the Dec 10 snapshot has no games on Dec 9, so it opened on an empty night)

## 2026-12-09
- League List: the row's copy button no longer reaches over the map (v1.107.1)
  At 1920 px wide the small copy button beside a League List row reached 4 px over the map's edge; it now sits in the gap before the map, still clear of "↗".
- CK-52 — Team logos bigger, and no white circle in copied images either (v1.107.0)
  Every team logo now fills the space its old white circle took (about a quarter bigger, no row or card changes size), and copied images show the logos as on screen, with no white circle behind them.
- CK-51 — Hovering the "Cup" label no longer opens the group table (v1.106.0)
  Pointing at a game's "Cup" label shows one line (NBA Cup, its group or knockout round, and that a click opens the Cup page) instead of the group standings; the click is unchanged, and the whiteboard's NBA Slate follows.
- CK-50 — Cup bracket: a still trophy (v1.105.0)
  The trophy in the middle of the Cup bracket no longer glows in and out or bobs: it is a still picture (the winner's path still lights up in their colour).
- League List: the row's copy button no longer covers "↗" (v1.104.1)
  Pointing at a League List row shows its small copy button just outside the row's right end, so "↗" stays clickable.
- CK-49 — League List: every game on one line, TV as a small pill you hover (v1.104.0)
  Every League List row is one line and the same height: a national TV game shows a small green "TV" pill (pointing at it names the networks), Cup games say "Cup" or "QF" (the full name on hover), and "↗" with the season-series chip end every row at the same place; the list is a little wider (925 px before the zoom).
- CK-48 — The two-row menu: main sections on top, their parts under them, Slate always there (v1.103.0)
  The header is two rows at the same 92 px: Slate, Schedule, Cup and Standings always on the top row (the open one lit), the open section's parts on the second row (All teams and the team box, the Cup's pages, the Standings seasons) with the page's own buttons at its right; the Slate left the List / Calendar switch and the "you are here" trail is gone.
### Internal
- e2e: the copy pixel check finds a drawn logo against the background behind it, not the light disc CK-52 took away
- e2e: the Slate pixel comparison (slate-same) takes v1.107.0 as its reference, on purpose: CK-52 changes how the logos are drawn
- e2e: the Cup schedule fit test pins its clock to a night with games (on a day without any, like today between the Cup's knockout nights, the League List it measures first was empty); so do the schedule's retry test and the smoke test; the Cup tag test reads the League List's short "Cup" (CK-49)

## 2026-12-08
- CK-47 — The "⋯" game button also shows on the cards given to the whiteboard (v1.102.0)
  Nothing changes on calendarkit's own pages: the cards handed to the gauntlet whiteboard can now draw the same "⋯" button (❄ when it is cold) as the Slate page; it appears there once gauntlet GT-24 turns it on.

## 2026-12-06
- CK-46 — Saved scenarios in the simulators (v1.101.0)
  The Cup simulator and the Standings playoff bracket have a Scenarios line: save the picks on screen under a name, switch between saved scenarios in one click, rename or delete them, and a "•" marks picks changed since saving.
- CK-45 — Playoff bracket from today's standings, clickable (v1.100.0)
  Standings has an "If the season ended today" button: the play-in and the playoff bracket are filled from the table, between the West and East tables, and you click teams through to the champion.
- CK-44 — Standings on any past date, with places-moved arrows (v1.99.0)
  Standings has ◀ ▶, a date picker and Today beside its title to see the table as it stood on any earlier day of this season, and a small arrow beside each seed shows how many places the team moved in the 7 days before.
### Internal
- e2e: two tests follow the schedule snapshot again now that the Cup quarterfinals are played: the Cup schedule test accepts a knockout game with one team decided ("SAS @ TBD"), the simulator test no longer tries to pick games that already have a real result

## 2026-12-03
- Fix: Cup knockout games fit their rows again (v1.98.1)
  Now that the schedule names the quarterfinal teams: Slate cards say "QF" / "SF" (the "Cup QF" chip wrapped below the teams), Team List rows with the rest columns say "Cup QF" (the full name wrapped the row), Cup Schedule rows mark the home team "H" instead of "HOST" (it stuck out of the panel), and the purple stakes dot no longer slides over the time in a group with a wide overtime score.
### Internal
- e2e: tests pinned to Nov 25 now pick the first night still to play from the schedule snapshot (`e2e/snapshot.ts`); smoke / perf pick a day cell with `.ck-lday[data-day]` (a big night's Slate link carries `data-day` too); the Cup schedule test reads the feed's new "East Quarterfinal" labels and clears the real quarterfinal teams in its full-Cup mock

## 2026-12-02
- Cup bracket: the real knockout bracket, live (v1.98.0)
  A new Bracket tab in the Cup shows the eight real teams from quarterfinals to the Final with countdowns, live scores and finals; each winner lights up in its team colour along its path to the trophy. Once group play is over the Cup opens on the Bracket, and Groups says "Final group tables".
### Internal
- The History bracket's fill-the-window helper moved to its own file, shared with the new Bracket tab
- e2e: live.spec.ts takes the first game still to play instead of a fixed date (it crashed the whole run once Nov 25 was played); older Cup specs name `cup=standings` now that the Cup can open on the Bracket

## 2026-11-24
- Fix: Cup schedule rows show tonight's stakes as a purple dot (v1.97.1)
  On a Cup night, a game that can decide something has a small purple dot before its ↗ (the word "stakes" didn't fit and covered the time); the line under the schedule says "● Big game tonight: it can decide something in the Cup. Point at the row to see what."
### Internal
- CI: Vercel requests are a budget: CI's live job after a push to main runs only the version + smoke check (no move.spec, no data-freshness step); `npm run e2e:live -- <url> --full` keeps the fuller check by hand; `wait-live` polls every 30 s (was 15 s); the rule is in CLAUDE.md
- tooling: `npm run e2e:live -- <url>` runs the live check CI runs (move, smoke, version), not the whole suite; `--all` for everything; CI's live job calls the same script
- docs: new "Blocked" rule in CLAUDE.md: a Blocked line that only waits for other items unblocks itself at the next build; a question needs a "?" and still waits for the owner

## 2026-11-23
- CK-43 — Cup history: each season laid out like the Groups page, plus a full-screen bracket (v1.97.0)
  Each past season in Cup › History looks like the Groups page with a small knockout bracket in place of the rules, and a Groups | Bracket switch opens a full-screen bracket with dates, venues, seeds, records going in, rest and travel for every knockout game.

## 2026-11-22
- CK-38 — Team month: header line with team name, record, standing and centred month (v1.96.0)
  Above the team's month calendar there is a big line with the team's full name, its record and its place in the conference, and the month centred over the grid; each piece is clickable.
- CK-39 — Team month: cleaner game cells (one-line matchup, one logo line per team, bigger text) (v1.96.0)
  Each game in the team's month calendar is four tidy lines: time, the matchup with scores on one evenly spaced line, then one line per team that starts with its logo and shows its streak and fatigue chips.
- CK-40 — Team month: TV games get the Slate's green highlight (v1.96.0)
  In the team's month calendar a nationally televised game's whole cell has the Slate's green border and faint green tint.
- CK-41 — Team logos without the white circle, everywhere (v1.96.0)
  Team logos across the site sit directly on the dark background with a hairline light outline instead of a white circle; copied images keep the circles.
- CK-42 — Team month: "Fatigue info" on/off option (v1.96.0)
  A "Fatigue info" switch in Options hides the two per-team lines in the team's month calendar, and the time and matchup text grows into the space.
- CK-35 — Season-series popup: past-season games are clickable (v1.95.0)
  In the season-series popup, every game of an earlier season (regular season, play-in, playoffs) opens that game's date on NBA.com in a new tab.
- CK-36 — Holiday / big-date label opens that day's Slate (v1.95.0)
  Clicking a holiday or big-date label (Christmas, MLK Day, Cup knockout nights...) in a team calendar, the league week view, the league list or a date picker opens the league Slate for that day; the back arrow returns.
- CK-37 — Cup Groups page fits the owner's real window with no scroll bar (v1.95.0)
  The Cup Groups page fits a 1920 × 900 window with every wild card row visible: the gaps and paddings are tighter, the names, game squares and numbers are the same size.

### Internal
- Report: note on a timing test that flakes under load (hover-close, 101–102 ms against a 100 ms limit)

## 2026-11-21
- CK-22 — Countdown to the Slate's first game (halftime-timer) (v1.94.0)
  The Slate's header line has a "⏱ Countdown" button that opens halftime-timer counting down to the night's first tip-off, or to the next game once that one has started.
- CK-34 — The Slate kit gives one game card on its own (v1.94.0)
  Nothing changes on screen: the Slate kit can now hand the whiteboard a single game card and the night's list of games with exact start times.
- CK-33 — Header: team picker instead of chips, every control above the line (v1.93.0)
  The 30 team chips are gone: an "All teams" button and a team box with the list of teams by division sit in the tabs row with every other control, nothing is left under the header line and the calendar's day boxes are tall again.

### Internal
- CI: the live-site smoke test allows a game in progress in the week view (it failed whenever a game was on)

## 2026-11-20
- Cup schedule By date: the Final night's heading stays on one line, so the page fits one screen everywhere (v1.92.1)
- CK-26 — Cup label on a card opens the Cup page (v1.92.0)
  Clicking a game's "Cup" label anywhere opens the Cup page with that game's group outlined; a knockout game opens the bracket.
- CK-27 — Hovering the Cup label shows the group (v1.92.0)
  Hovering a "Cup" label pops up that game's group table (place, Cup record, point difference, who goes through) with the two teams highlighted.
- CK-28 — Team record opens that team's games list (v1.92.0)
  Clicking a team's record on a Slate card or a League List row opens that team's List with the rest days, on the day you were looking at.
- CK-29 — Team Calendar cells show the opponent's situation (v1.92.0)
  Each game cell of a team's calendar has a second line for the opponent: its record, streak and whether it is on a back-to-back, in a 3-in-4 or rested.
- CK-30 — One menu layer: view controls beside the team menu (v1.92.0)
  List / Calendar / Slate and the date controls sit to the right of the team chips, so a team's month fits a full-size window with no scrolling.
- CK-31 — Season-series popup: playoff games in past seasons (v1.92.0)
  In a past season, the season-series popup also lists the two teams' playoff and play-in games in their own colour, with "View series" opening that series in the season's bracket.
- CK-32 — US holidays and big dates marked (v1.92.0)
  Holidays and big NBA dates (opening night, Christmas, MLK Day, Cup knockout nights, trade deadline, All-Star break, last day, play-in, playoffs start) have a small label on the day and a star on that day's games, with a one-sentence reason on hover.
- Cup Team schedule: the West teams' chips no longer run off the right edge (v1.92.0)
- CK-25 — Shared layout: pinned header menu, chips instead of dropdowns (v1.91.0)
  A header pinned at the top of every page (back / forward, a breadcrumb whose parts jump to their neighbours, "Go anywhere" on Ctrl+K, the icon buttons, the Schedule · Cup · Standings tabs), and under it the teams as chips and a How switch instead of the team picker; the two trial menus are gone.
- CK-23 — Floating live scores window (v1.91.0)
  The Slate's "⧉ Pop out live scores" opens a small always-on-top window (Chrome / Edge) with the day's games and live scores, and a countdown to the first game until it starts.
- CK-24 — NBA history: past seasons' standings, play-in and playoffs (v1.91.0)
  Standings has a season strip: any season from 2001-02 shows its final standings, play-in and full bracket (hover a series for its games), plus every season's champions and conference winners.

### Internal
- Perf test: the selection-box drag starts inside the view, under the menu rows (it started on the rows since v1.91.0 and selected nothing) (v1.92.1)

## 2026-11-19
- CK-21 — Live scores with a red LIVE label (v1.90.0)
  While a game is being played, every view showing it has the score so far and a red "LIVE Q3 4:12" label, updated about once a minute, and the final score as soon as it ends, with no reload.
- CK-20 — "NBA Cup" tag without the group outside the Cup section (v1.89.0)
  Outside the Cup page a Cup group game's tag reads just "NBA Cup" (also in its tooltip); the Cup schedule still shows "West A" and the round names.
- CK-11 — Slate: notes switch always available, never over the odds (v1.88.1)
  In the gauntlet's Slate, each card's ⇄ switch is always there, under the PRE/LIVE/POST label, clear of the odds.
- CK-19 — Standings: offensive and defensive rating (v1.88.0)
  A Ratings set in Standings shows ORtg, DRtg and Net with each team's league rank, from ESPN's possessions (updated daily).

### Internal
- e2e copy test: the single-day copy picks a day that still shows a TV pill (Nov 18 lost its pills once played) (v1.90.0)

## 2026-11-18
- CK-18 — Standings: hover and click to reach the games (v1.87.0)
  In Standings, hovering W-L (or W / L in Main) lists the team's last 5 results, and hovering Left, Home, Road, B2B or a B2B-legs record lists those games, each a link to the game; a click pins the pop-up.
- CK-17 — Season-series popup: other seasons (v1.86.0)
  The season-series popup has ◀ season ▶ to show the same two teams' meetings in the two previous seasons (2025-26, 2024-25: dates, winners, scores, from ESPN), with that season's count and result.
- CK-16 — Cold-weather flag on games (v1.85.0)
  A Slate game whose arena city feels −10 °C or colder at tip-off shows "❄" on its game button (and in copies); the button's pop-up gives the temperature, with "Weather data by Open-Meteo.com".
- CK-15 — Slate game button: player props and injury reports (v1.84.0)
  Each Slate card has a small "⋯" button (in the away row's empty "@" cell, no extra width) opening links to FanDuel's NBA player props, both teams' ESPN injury pages and the official NBA injury report; the team header and the streak pop-up link the team's injury page too.
- CK-14 — Countdown to the first tip-off on the Slate page (v1.83.0)
  The Slate page says "First tip-off in 2h 14m" beside the notes buttons until the night's first game starts; it is never in the Slate itself or a copied image.
- CK-10 — Slate header line (v1.82.0)
  Every Slate starts with "SLATE · 18-11 · NBA" across its top, on screen, in copied images and in the gauntlet's widget; the kit exports `slateHeaderLabel` so a combined Slate can say "NBA + Football".
- CK-12 — Slate: score right beside the team name (v1.81.0)
  A finished game's score follows the team's name on Slate cards; the cards keep their width.
- CK-9 — Slate: clearer lines between cards, never under the TV pill (v1.81.0)
  The lines between Slate cards are clearly visible (on screen, in copies and in the gauntlet's widget); the TV pill already sat clear of every line on every night of the season, now tested.
- CK-8 — Mark back-to-back meetings with the same opponent (v1.80.0)
  The season-series chip ("G2/4") is drawn inverted (light fill) when a team plays the same opponent in consecutive games, both games of the pair; its popup names the team and the other date.
- CK-13 — Short names: Wolves and Blazers (v1.79.0)
  Minnesota and Portland show as "Wolves" and "Blazers" everywhere a team name shows.
- The gauntlet's Slate popups show each day's opponent, as here (v1.78.1, for the gauntlet's GT-13)
  The Slate kit now gives the day squares of a back-to-back or 3-in-4 popup their matchups ("vs NYK", the logo, its page); nothing changes in calendarkit itself.
- Slate notes box: always 3 lines, scrolls inside (v1.78.0, for the gauntlet's GT-11)
  Every note box on a Slate is 3 lines tall, empty or not, so all cards are the same height; a longer note scrolls inside its box; a copied picture still shows each note whole.
### Internal
- test: the Slate pixel reference moved to v1.85.0 (CK-8, 9, 10, 12, 15, 16 change the Slate on purpose); e2e and unit tests never ask Open-Meteo for real weather
- test: the Slate pixel reference moved to v1.78.0 (the 3-line notes box changes the Slate on purpose)

## 2026-11-17
- A Slate can be drawn from a saved schedule, for the gauntlet's archive files (v1.77.0)
  Nothing changes in calendarkit itself; the gauntlet's saved boards keep their night's games as they were.
- Final scores the same night, and the gauntlet's Slate always up to date (v1.76.0)
  A Slate card shows a game's final score within minutes of the end (from ESPN, with the odds), not the next morning; the gauntlet's whiteboard now loads calendarkit's current Slate itself, so changes here reach it with each deploy.
- Notes can be typed in the gauntlet's Slate widget: click a note there (v1.75.0)
  The copy layout, shown live by the gauntlet, opens a clicked note in calendarkit's own field (with ⇄); it looks like the copy until then.
### Internal
- test: the Slate link check picks a night not played yet (16 Nov was played in today's snapshot: its scores are links)

## 2026-11-16
- CK-7 — Tight grid: divider lines instead of gaps between Slate cards (v1.74.0)
  The Slate's cards touch, split by one 1 px line with square corners, on screen, in copies and in the gauntlet's widget; the TV card's teal is an inset outline.
- CK-6 — Hover popups close as soon as the cursor leaves (v1.74.0)
  Tooltips, streak and season-series popups close within 100 ms of leaving, swap without overlap, and never stay stuck after a fast sweep.
- Team List header shows the conference position (v1.73.0)
  The Team List header shows the team's current position after its name ("2nd in the East"), since its rows have no room for it.
- CK-5 — Show a team's position in its league (v1.72.0)
  League List rows show each team's current conference position ("2nd E") beside its record (not in the Team List: no room there).
- CK-4 — Remove the streak from the NBA Cup standings (v1.72.0)
  The Cup group standings and the simulator's group tables no longer show a streak after the team.
### Internal
- test: the CK-7 content check compares against v1.73.0 built in the same run (CI's Linux fonts differ from a Windows baseline)
- test: slate, gamelink and smoke e2e accept games already played in the data snapshot (Nov 15–16 finals: "Final" instead of a time, score links, "IND124@131PHI")
- test: runs side-arrow check waits for the hover fade to finish (read mid-fade at alpha 0.008 in CI)

## 2026-11-15
- v1.71.1: day-strip tooltips never cover the top bar and only their game squares take the pointer (a tip opened under a resting pointer could sit on the team picker); logos inside game squares no longer look like team links
- CK-3 — Bigger hover squares with the matchup. v1.71.0: tooltip day strips with 50 × 42 squares ("vs LAL" / "@ DEN", logo, each a hoopsjunkie link; rest days empty, tonight ringed); season-series squares say "BOS @ DEN"; Team Calendar selection images carry the streak again
- CK-2 — Cup simulator: big, playable knockout bracket. v1.70.0: click a team to advance it QF → SF → Final → champion; margins in Detailed; group picks that move the seeds clear only the stale knockout picks; race and bracket share the bottom row, tables and bracket on one screen
- CK-1 — Win/loss streaks everywhere. v1.69.0: streaks in more places — one StreakChip (same rule, colours and popup) in League List rows, Team Calendar cells, Cup groups and the simulator tables; not in the League week view or the Cup schedule league lists (no room)
- v1.68.0: Standings column set "Extended" — W-L, 3-pt (≤ 3), 10-pt (≥ 10), .500+, <.500 (going into the game), OT, Close; margins on the final score, OT included (as ESPN),…
- v1.67.0: the feed writes double overtime as "Final/OT2" — every OT reader (OT marker, Cup OT rule, standings OT column) accepts "Final/OT", "Final/<n>OT" and "Final/OT<n>" thr…

## 2026-11-14
- v1.66.0: maps become one travel view — a focused game's two teams, last game → this (solid) → next (dashed) with miles on each line, zoom to fit, a panel per team (last / …

## 2026-11-13
- v1.65.1: the 2-day legend entry fits the week view's one-line legend at 1280; e2e follow the 2-day rest marks (week view scale 1.05 at 1920 x 911), the Team List perf gesture th…
- v1.65.0: no lines between Team Calendar cells; no Team List day strip; 2-day rest badge (quiet tier); bigger scope picker; movable / resizable Quick standings popup
- v1.64.0: Slate notes under the team rows, full card width, capped at 5 lines with their own scrollbar; the wheel scrolls the page until a note is clicked into; PRE/LIVE/POST + s…
- v1.63.0: the Slate part for the gauntlet's step 3: SlateCopy takes a gameLink (↗ and score links on a live widget), teamCalendarUrl and the team-link context exported
- v1.62.2: calendar side arrows bigger and blended in
- v1.62.1: every game of a road trip / homestand carries its label ("Road trip · 3/5")
- v1.62.0: road trips / homestands in the Team views; calendar side arrows; tab title follows the page; Slate opens with notes hidden; team links open the Calendar

## 2026-11-12
- v1.61.1: Cup Schedule By date no longer scrolls sideways
- v1.61.0: League List rows in straight columns; its legend moved into ⓘ
- v1.60.0: two menu variants behind a temporary switch (rail / packed bar); Options popover; bar never hides
- v1.59.0: a reload keeps the day; a fresh visit still opens on today
- Test tiers: settled vs in flux; top bar and League List rows in flux (no version: tests and docs only)
- v1.58.4: split CalendarView into a thin shell + one component per destination (no behaviour change)

## 2026-11-11
- Slim the daily snapshot to the fields the app reads (4.1 MB -> 0.6 MB)
- v1.58.3: ESLint (typescript-eslint + react-hooks), lint in CI; fixes for the Nov 7-11 snapshots
- v1.58.2: cleanup — history out of comments, PROJECT.md shrunk, phone/tablet e2e parked

## 2026-11-06
- move.spec: every wait on the new address accepts the page's own date= (the live job's flaky hand-off tests); PROJECT.md round 22 handoff
- move.spec: the second hand-off visit waits for the address with or without the page's own date= (flaky live job since v1.42.0)
- v1.58.1: bar chips' on-state as a class (no :has), only a Fatigue component with the break tick is positioned
- v1.58.0: one-row 44 px top bar (history + destinations | date | views, scope, options, TV chip, ⓘ, icon buttons) that hides while a list is scrolled down (round 22, item 9)
- slate-same: reference v1.57.0 (the Slate and its copies changed on purpose in round 22)
- v1.57.0: copied Slate — each card's info drawn larger inside the same card width, the note box gives the room (round 22, item 14)
- v1.56.0: click rule — every final score and season-series square opens its game on hoopsjunkie; click audit of every view (round 22, item 12)
- v1.55.0: abnormal rest flag — a teal "4d" badge on both games around a 3+ day break, in the B2B / 3-in-4 area, no extra width (round 22, item 15)
- v1.54.2: records and streaks include a finished game (no one-game lag); the next game shows the current line (round 22, item 13)
- v1.54.1: Cup rows' squares fit with Linux fonts; live hand-off test follows the new addresses
- v1.54.0: Cup history — who usually makes the knockout rounds, and each past edition (round 21, item 9)
- v1.53.0: Cup prize money per player under each knockout round (round 21, item 14)
- v1.52.0: rest and travel before Cup knockout games (round 21, item 13)
- v1.51.0: Cup knockout venue markers from the feed — HOST / Neutral · arena / venue TBD (round 21, item 10)
- v1.50.0: "Tonight in the Cup" strip on the Cup page (round 21, item 12)
- v1.49.0: Cup stakes chips — what tonight can settle, from the shared engine (round 21, item 11)
- v1.48.0: Cup IN / OUT tags on the Slate — only when mathematically certain (round 21, item 2)
- v1.47.0: NBA Cup simulator — what-if picks on the shared engine (round 21, item 4)
- v1.46.1: one shared Cup rules engine (round 21, before item 4)
- v1.46.0: Slate Cup squares — each team's 4 group games and Cup record on Cup nights (round 21, item 1)
- v1.45.0: streak popup — hover W6/L2 for that streak's games, each a game link (round 21, item 8)
- v1.44.0: Team List load earlier / more games, one month per click (round 21, item 3)
- v1.43.0: one shared Cup game square — "vs"/"@" before the opponent, every square a game link (round 21, item 5)
- v1.42.0: page history — every view a real history entry, back/forward restore it (round 21, item 6)
- v1.41.0: two-row top bar — destinations, scope picker, fixed date block (round 21, item 7)

## 2026-11-05
- v1.40.1: week view loads ~45 ms faster — one render pass, lazy league fatigue
- v1.40.0: data deploy hardening + freshness alarm, Cup rule 3 on regulation points, test cleanup
- v1.39.0: Cup schedule League view By group / By date, rounds dropped
- v1.38.0: Standings shows West and East side by side, with column sets
- v1.37.0: Standings view and the header's condensed standings popup
- v1.36.0: List rows open the game page from the Slate's "↗" icon
- v1.35.0: every team name, logo and tricode links to its Team view
- v1.34.0: Cup standings — a group game that goes to overtime counts 0 in point differential
- v1.33.1: fix the odds function on Vercel (extensionless ESM import crashed it on load)
- v1.33.0: tight Slate cards (3 columns), ESPN odds, season-series chip, days with no games, faster suite (round 14, items 2-6)

## 2026-11-04
- v1.32.0: Cup standings — each team's 4 group games in its row

## 2026-10-31
- v1.31.0: Cup schedule — group play by Round 1–4
- v1.30.0: Cup schedule — League and Team lists of the NBA Cup's games
- v1.29.2: Cup view back to full size; wild-card race lists 5 per conference
- v1.29.1: Cup view fits the window; wild-card race in two columns
- v1.29.0: Cup view — NBA Cup group standings from the loaded schedule
- PROJECT.md: repo made public (Alex) for the gauntlet's pinned package; homepage = new address
- PROJECT.md: code sharing with the gauntlet = option A, pinned package (Alex)
- v1.28.1: notes hand-off never silent when the browser hides the referrer
- PROJECT.md: round 10 — pixel checks against the live site, perf at the new address, live suite results
- v1.28.0: calendarkit at gauntlet-home.vercel.app/calendar/; the old address hands its notes over and redirects
- v1.27.1: the Slate as a self-contained part (src/slate/) for the gauntlet widget
- v1.27.0: Slate wide layout + a note box per game

## 2026-10-30
- v1.26.0: Slate streaks, national TV cards in green, link as an icon
- v1.25.0: Team List one month at a time
- v1.24.0: Team map — the selected team's road trip beside the Team List
- PROJECT.md: keep the 299 px map at 1280 (Alex's call)
- v1.23.0: hover links the League List and its map; B2B travel lines
- v1.22.0: League map beside the list (static)
- v1.21.0: League List one day at a time, left-aligned, rows scaled by width
- CI: unit, two functional e2e shards and the perf guard as parallel jobs
- PROJECT.md: round 7 tests vs the pre-round build
- v1.20.0: Slate view — a day of games as cards, copied as a transparent page-shaped image
- v1.19.0: today in the Team Calendar, rest days on by default, countdown removed, tight unplayed rows
- v1.18.2: merged 3-in-4 chip in Team Calendar cells, no opponent dot beside its component, home plane inside the line
- PROJECT.md: compact chip stays "7in11" (decided)
- PROJECT.md: v1.18.1 (copy stall cause) in the round 6 notes
- Copies can no longer hang: load the SVG ourselves (html-to-image ignored a rejected img.decode())
- PROJECT.md: round 6 handoff and decisions (A1-A5, B, C-E measurements)
- CI: job limit 15 -> 25 min, Playwright global limit 15 -> 20 min (perf reference runs)
- Fatigue component: leg dot in the B2B badge, merged 3-in-4 stretches with a day strip; no yellow tricode boxes beside it (C, D, E)
- Page always opens on today; follows midnight while on today (B)
- Two-week view: the away tricode's plane no longer overlaps the time label above it
- Team picker: a resting pointer no longer overrides the keyboard choice (the flaky "Miami instead of Orlando")
- Cup knockout game links tested on a fixture in the feed's format (Dec 9-16, 2025)
- Perf guard: scroll main-thread time vs v1.17.1 measured in the same run (interleaved), not an absolute baseline
- Copies ~25% faster: leave non-drawing style properties out of the clones; copy test budget 150 s -> 90 s

## 2026-10-29
- copy e2e: give the seven-copy "final scores" test a 150 s budget (CI went past 60 s)
- Link date checks across the Nov 1 DST change; round 5 handoff in PROJECT.md
- Two-week view fits 1920x911 and 1280x900 without page scroll (tighter vertical spacing)
- Fix flaky League List "continuous days" test: wait until rendered days cover the list
- Matchup is the game link: real <a> to the hoopsjunkie page, hover "↗" removed
- B2B fatigue component: badge + home/away nights + 3in4, League List, Team List, week view
- PROJECT.md: current state / handoff section after round 4
- Link every game to its hoopsjunkie.io page (verified URL rule; hover ↗, shell opens it)
- Perf: Linux baseline for the countdown scroll check (CI run 40829107632)
- Active-day e2e: poll instead of a fixed wait (failed on CI's slower runner)
- Countdown on today's games (one minute clock per widget; no view re-render per minute)
- Playwright: global timeout, finite perf timeout, html report never opens
- Active day highlighted in both lists (compositor crossfade, never in copies)
- Date picker (calendar icon) in the League List and the Team List; keyboard in the month grid
- Compact week strip in both lists; Team List date title and strip follow the scroll (store, no row re-render)
- Week view: aligned rows (logos always, score slots, straight @ column), one column per day

## 2026-10-28
- League views: fatigue marks on the tricodes (back-to-back nights, travel, 3-in-4) with a tooltip per team
- League List: each team's record going into the game
- Team Calendar cells: short 3-in-4 chip and one TV pill (names in the tooltip)
- Back-to-back marks in yellow across the app; stale stamp keeps its own orange
- Scores next to each other, logos mirrored; fixed slots in the lists
- Overtime marker (OT / 2OT) after final scores; Team List column 1110 px
- Perf guard: Team List wheel scroll check; warm-up round for view switches
- National TV: leave out NBA TV (NBA.com's national filter doesn't show it)
- Site version 1.3.0 in the bottom-right corner (MAJOR.MINOR.PATCH from package.json)
- Show the site version: v<commit> in the top bar and /version.json
- Copy e2e: full Team List image once, at 1920 (same image at 1280; two at once stalled CI)
- Copy e2e: wait up to 60 s for the full Team List copy (14000 px canvas, slow on CI)
- Team Calendar copies at 1280: cards never wrap into a second column; date-proof older tests
- Marquee select: drag a box over games in any view, copy just those as one image

## 2026-10-24
- Team Calendar: 1 week | 2 weeks | Month (span=1w|2w)
- Schedule fatigue: B2B + 3-in-4 columns in the Team List, 3-in-4 chip in Team Calendar cells
- Team List: Show rest days toggle (rest=1), one quiet row per day without a game
- Perf guard: Linux baseline after the scroll fix
- League List scroll at 60 fps: shared date formatters, memoized day sections

## 2026-10-23
- Perf guard: Linux scroll baseline from the slower CI runners (A/B showed no code regression)
- Week view scores: font sized per slot so 3 digits fit on Linux too (whole-pixel digit widths)
- Shared module drift check: npm run check-shared (byte-identical to rotationkit via git blob ids)
- Daily update: check the live site serves the committed snapshot (up to ~10 min)
- Data freshness: "Data updated" stamp (orange after 36 h), Try again on load errors
- Perf guard: Linux scroll baseline from CI
- Final scores in every view: League List, Team Calendar, week view (score in the logo slot)
- Today button: back to today's games in every view, disabled once there
- Perf guard: scroll with Chromium's native wheel gesture; guard mean + p95 frame time; Linux baselines
- Split CalendarView.tsx and calendar.css into one file per component (no visible change)
- Performance guard: load, League List scroll and view-switch timings vs a recorded baseline
- Copy as image: whole view, a day, a game (port of Boardkit's copyAsImage)
- Team list: win/loss streak going into each game
- Team list: game number + record going in, final score beside the names
- Week view: "AWAY @ HOME" on every line
- Plane by metro area; larger games in 1-week League and Team Calendar
- League week view, team header + logo picker, team perspective, B2B pairs, one-row top bar
- List | Calendar switch for League and Team; continuous league list; team list
- PROJECT.md: drop the month game background (day flow separates columns; wouldn't fit)
- League month: flow each day as one list across the columns
- PROJECT.md: page width, bundled font, month time groups, columns, TV pill, B2B mark, logo backing
- League month: time groups, multi-column days, TV pill, B2B marks, logo backing; wider app; bundled Inter
- League month: scale tricode text to cell width so lines fit wider fonts
- League month: full calendar with every game and local team logos
- Hide Rotations action while ROTATIONKIT_BASE_URL is the placeholder
- PROJECT.md: record live URL, CORS confirmed from live origin
- Add e2e:live script to run the smoke test against a deployed site
- GameCard tests: markers, TV badge, TBD, +1, rotationkit action contract
- Views: team month grid, league day view with week strip, month navigator, app shell
- Data layer: calendar model, snapshot loader, team table
- Probe feed, copy nba-schedule module, add daily schedule snapshot job
- Initial commit
