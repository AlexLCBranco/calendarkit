# Smaller windows: the rules, and what each page gives up (CK-201, CK-202)

The owner's standing rule (2026-12-31), word for word: "a public version of any of his sites must work on every screen
size, because it is public; a private site only has to fit the screens he uses".

## The sizes

His screens: 1920 x 1080 and 1280 x 1024, both at 100 %. A maximised Chrome window on the small one was measured
(2026-12-31): the page gets 1280 x 889, about 33 px less with the bookmarks bar, and 16 px of the width is the scroll bar's.

| Window | Width | Heights checked |
|---|---|---|
| the small monitor, whole | 1280 | 890, 650 |
| between the two | 1366, 1536 | 890 |
| half of the big screen | 960 | 870, 650 |
| half of the small screen | 640 | 870, 650 |

At each: the page never scrolls sideways, no text is over other text or cut, the header is two lines at most, every
control can be reached. A page may scroll down.

## The order in which a page gives way

1. The empty space: between columns, inside cells, beside short tables.
2. The secondary things, to a hover or a button: records, streaks, a team's second chip, cities, words beside an icon.
3. The columns: three to two to one; tables, teams and weeks that stood side by side go one under the other.

**Never:** a team's name, the time, the score, the back-to-back mark.

## The three steps (widths of the page's own area, `src/components/widget.ts`)

| Class on the root | Under | Which window |
|---|---|---|
| `ck-w-small` | 1540 px | a small monitor |
| `ck-w-half` | 1200 px | half of a big screen |
| `ck-w-slim` | 760 px | half of a small screen |

The styles are in one file, `src/components/styles/narrow.css`, for both sites. Under 560 px the private site's old compact
layout takes over; the public site goes on with the steps below.

## What each page drops

| Page | Small monitor (1280) | Half a big screen (960) | Half a small screen (640) |
|---|---|---|---|
| Header | nothing | Go anywhere, Options and Key are icons | no app name, no section icons; the page's switches are behind "View" |
| Slate | two columns of cards | one column | one column; on a Cup night the records, streaks, odds and stretch chips |
| Spots | nothing | nothing | the Run column, streaks, the clock change |
| Notes | nothing | nothing | the filters go over the notes |
| Schedule, list | nothing | the map | the map, the stretch chips |
| Schedule, week | the count of games on a big day | four days in a row, then three | three days in a row |
| Schedule, Grid | nothing | the teams' names (the letters stay), the days-off chips | all the chips (the back-to-back is the cell's colour) |
| A team, list | nothing | the map, its record and streak on that day | the same |
| A team, month | nothing | streaks, stretch chips, days off, "G1/2" and "↗"; the page scrolls | also the logos beside the names |
| A team, weeks and picked days | nothing | a long week goes on in a second row | two games in a row, no map |
| Two schedules, list | the records and streaks on that day | one team under the other, each with its dates | the same |
| Two schedules, calendar | nothing | two weeks, one under the other | the same |
| Standings | cities; in Games also Pct and L10 (Main has them) | West over East | also the places moved |
| Season ended today | nothing | the bracket over the two tables | also the home mark and the play-in's explanations |
| Playoff race | the next games; the games left | West over East, nothing dropped | the next games |
| Past season | cities | West over East | also the logos in the bracket |
| Cup, Groups and a past Cup | cities | two columns, West at the left | one column |
| Cup, Bracket | the group records | also the "HOST" mark (the arena stays) | West and East, a round under the other, no lines |
| Cup, Schedule | nothing | by group two columns, by date three | two columns |
| Cup, Simulator | the bracket goes under the wild cards | the same | the nights in rows of four |

## The public site: every window from 360 to 2560 px (CK-202)

Walked at 360, 390, 430, 600, 768, 1024, 1280, 1366, 1536, 1920 and 2560 wide, 640 and 870 high. Two more steps, in
`src/public/phone.css` (`FITS_PHONE`, `isTouch`, `PHONE_WIDTH` in `widget.ts`; the private site never has them):

| Class on the root | Under | What it means |
|---|---|---|
| `ck-w-touch` | 760 px | everything tapped is at least 40 px each way |
| `ck-w-phone` | 620 px | one column; the header is up to four rows; 8 px at the page's sides |

- **A tap** (`src/components/tap.ts`, at every width, fingers only): the first tap on something with a pop-up opens it and it
  stays; the second does what a click does (follows the link). Buttons act at once. A tap just beside a small mark is the mark's.
- **A small mark keeps its look**: the 40 px around it are an invisible `::before` / `::after` or padding.
- **A low window** (under about 760 px high): the maps keep a readable height; their side, or the page, scrolls.

| Page | On a phone |
|---|---|
| Header | name and buttons, sections, the page's tabs or team, the dates; no ← → (the browser has its own) |
| Slate | a line per team, its marks under it; no plain "2d", no Spots line over the cards |
| Spots | a card per game, two lines per team; the sort buttons wrap over them |
| Schedule, list and a team, list | the time and the tags over the matchup; no place or streak in the league's list |
| Schedule, week | one day under the other |
| Schedule, Grid | the opponent and the colours; no "W" / "L" letter, no count of games |
| A team, month | the opponent and the score; a tap on a day opens its game under the month |
| A team, weeks | one game or two breaks in a row, no map |
| Two schedules, list | each row has its own date; the chips under the game, no night icons |
| Two schedules, calendar | the team's name over its days; a week is as wide as the page |
| Standings | the badge names the team; Games has each team's squares on a second line; Main leaves Pct, L10, Strk and Diff to the other sets, Splits leaves out OT |
| Season ended today, Cup bracket and simulator | West and East beside each other, a round under the other |
| Playoff race | place, record, top 6, top 10 and the last five (not links there) |
| Cup, Groups | the four games under the team's name |
| Cup, Schedule | one column |

## The check

`e2e/ck201.spec.ts` opens every page at every size above and lists what does not fit (`e2e/fit.ts`). A new page or tab
goes on its list. The public site's walk is `e2e/public/ck202.spec.ts` (pages: `e2e/public/pages.ts`), with the taps and the 40 px too.
