// CK-124: what must never be in the public build's files (GO_PUBLIC.md, safety net 3), the one list: scripts/scan-public.ts
// reads every built file for it after a public build, and a hit fails the build. One line per entry says why it is here.
// A word that has to appear for a good reason gets an exact text in `allow`; a pattern is never loosened for it.

export interface Blocked {
  what: string;
  why: string;
  /** In a file's text (every occurrence), upper or lower case unless the pattern says otherwise. */
  text?: RegExp;
  /** In a file's path inside the build, "/"-separated. */
  file?: RegExp;
  /** Exact texts the word may be part of. */
  allow?: string[];
}

export const BLOCKLIST: Blocked[] = [
  { what: 'FanDuel', why: 'a betting site beside NBA data (NBA terms, section 9)', text: /fanduel|sportsbook/gi },
  { what: 'moneyline', why: 'odds are betting content', text: /money ?line/gi },
  // shared components keep an empty `odds` property, always undefined here: the bare name, passed on or read, is no wording
  { what: 'odds', why: 'odds are betting content: the word, the api/odds address, a style', text: /(?<![.,{])odds|odds(?![:,}])/gi },
  { what: 'one bet / stay away', why: 'the owner\'s betting marks (CK-121, CK-122)', text: /\bone bet\b|\bstay away\b|\bbetting\b|gambl/gi },
  { what: 'ESPN addresses', why: 'the unofficial data feeds, and the injuries and game pages on www.espn.com', text: /espn\.com/gi },
  { what: 'injury reports', why: 'their links are not on the public site (CK-121)', text: /injury|\binjuries\b(?!:)|-injuries/gi },
  { what: 'stats.nba.com', why: 'an NBA data service not meant for other sites', text: /stats\.nba\.com/gi },
  { what: 'official.nba.com', why: 'an inside NBA page (the injury report)', text: /official\.nba\.com/gi },
  { what: 'NBA.com inside pages', why: 'NBA.com\'s terms allow a link to its home page only', text: /nba\.com/gi, allow: ['"https://www.nba.com/"', '"NBA.com"'] },
  { what: 'League Pass', why: 'an inside page of NBA.com', text: /league ?-?pass/gi },
  { what: 'Hoops Junkie', why: 'the owner\'s own game link (CK-122)', text: /hoops ?-?junkie/gi },
  { what: 'Underdog', why: 'the owner\'s own news link (CK-122)', text: /underdog/gi },
  { what: 'gauntlet', why: 'the owner\'s private site and its address', text: /gauntlet/gi },
  { what: 'rotationkit', why: 'the owner\'s private site and its address', text: /rotation-?kit|rotations/gi },
  { what: 'StatMuse builder', why: 'the owner\'s own tool, linked from a game\'s menu (CK-190)', text: /stat-?muse/gi },
  { what: 'NBA Nightly', why: 'the owner\'s own link on today\'s Slate (CK-177)', text: /nba[- ]?nightly/gi },
  { what: 'halftime-timer', why: 'the owner\'s private site', text: /halftime-?timer/gi },
  { what: 'CalendarKit', why: 'the private site\'s name', text: /calendarkit/gi, allow: ['"calendarkit":{"regulation":', '?.calendarkit?.regulation'] }, // the daily data file's own key, and its reader
  { what: 'the owner\'s name', why: 'nothing personal on the public site', text: /\bAlex\b(?! [A-Z])/g },
  { what: 'the PRIVATE mark', why: 'only the owner\'s site wears it', text: /\bPRIVATE\b|private-mark/g },
  { what: 'team logos', why: 'NBA and team trademarks (CK-121)', text: /logos\/|\/logos\b/gi, file: /(^|\/)logos(\/|$)|(^|\/)(?:ATL|BOS|BKN|CHA|CHI|CLE|DAL|DEN|DET|GSW|HOU|IND|LAC|LAL|MEM|MIA|MIL|MIN|NOP|NYK|OKC|ORL|PHI|PHX|POR|SAC|SAS|TOR|UTA|WAS)\b[^/]*\.(svg|png|webp|jpe?g)$/i },
  { what: 'data built from ESPN and stats.nba.com', why: 'left out of the public site (CK-121): ratings, past seasons, the Cup\'s history', text: /ratings\.json|past-?seasons|data\/history|cup-?history/gi, file: /ratings\.json|past-?seasons|(^|\/)history(\/|$)|(cup|nba)-?history/i },
  { what: 'the gauntlet\'s Slate widget', why: 'private only (CK-120)', text: /slate\.html|slatekit/gi, file: /(^|\/)slate\.html$|slatekit/i },
];
