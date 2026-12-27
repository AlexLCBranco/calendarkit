// CK-124: the public build's scan (scripts/scan-public.ts) finds each blocked thing, and allows only the exact texts.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BLOCKLIST } from '../scripts/public-blocklist';
import { scanPublic } from '../scripts/scan-public';

let dir: string;
const put = (file: string, text: string) => (mkdirSync(dirname(join(dir, file)), { recursive: true }), writeFileSync(join(dir, file), text));
// what a clean build has: the credit, the data file's own key and its reader, the shared components' empty `odds`
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'ck124-'));
  put('index.html', '<title>Hoops Calendar</title>');
  put('assets/index-abc.js', 'x("a",{href:"https://www.nba.com/",children:"NBA.com"});r=a?.calendarkit?.regulation;f({a:1,odds:m,b});g={odds:h,c};k=q.odds,away;p({injuries:!0})');
  put('data/schedule.json', '{"broadcasterDisplay":"ESPN","calendarkit":{"regulation":{}}}');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const TEXTS: Record<string, string> = {
  FanDuel: 'https://sportsbook.fanduel.com/navigation/nba',
  moneyline: 'LAL moneyline 1.90',
  odds: '/calendar/api/odds?date=',
  'one bet / stay away': 'Stay away',
  'ESPN addresses': 'https://www.espn.com/nba/game/_/gameId/1',
  'injury reports': 'BOS injuries',
  'stats.nba.com': 'https://stats.nba.com/stats/x',
  'official.nba.com': 'https://official.nba.com/',
  'NBA.com inside pages': '"https://www.nba.com/game/bos-vs-lal-1"',
  'League Pass': 'League Pass',
  'Hoops Junkie': 'https://hoopsjunkie.io',
  Underdog: 'https://x.com/UnderdogNBA',
  gauntlet: 'https://gauntlet-home.vercel.app',
  rotationkit: 'https://rotationkit.vercel.app',
  'StatMuse builder': 'https://statmuse-builder.vercel.app/?player=Celtics',
  'NBA Nightly': 'https://nba-nightly.vercel.app/',
  'halftime-timer': 'https://halftime-timer.vercel.app',
  CalendarKit: 'CalendarKit',
  "the owner's name": 'the amounts Alex gave',
  'the PRIVATE mark': 'children:"PRIVATE"',
  'team logos': '/calendar/logos/BOS.svg',
  'data built from ESPN and stats.nba.com': 'data/ratings.json',
  "the gauntlet's Slate widget": 'slatekit/manifest.json',
};

describe('the public build scan', () => {
  it('a clean build passes', () => expect(scanPublic(dir)).toEqual([]));

  it('every entry of the list has a reason and a planted sample here', () => {
    expect(BLOCKLIST.map((b) => b.what).sort()).toEqual(Object.keys(TEXTS).sort());
    for (const b of BLOCKLIST) expect(b.why.length, b.what).toBeGreaterThan(10);
  });

  for (const [what, text] of Object.entries(TEXTS))
    it(`finds: ${what}`, () => {
      put('assets/late-part.js', `a="b";${text};c`);
      expect(scanPublic(dir).map((h) => h.what)).toContain(what);
    });

  it('finds left-out files by their name, whatever is in them', () => {
    for (const f of ['logos/BOS.svg', 'assets/BOS-x1.svg', 'data/ratings.json', 'data/past-seasons.json', 'data/history/2024.json', 'assets/CupHistory-x.js', 'slate.html']) {
      put(f, 'x');
      expect(scanPublic(dir).map((h) => h.file), f).toContain(f);
      rmSync(join(dir, f));
    }
    expect(scanPublic(dir)).toEqual([]);
  });

  it('finds a file of the private folder', () => {
    put('assets/x.js.map', '{"sources":["../src/private/rotationkit.ts"]}');
    expect(scanPublic(dir).map((h) => h.what)).toContain('a file of the private folder');
  });

  it('a folder that is no built site is an error, not a pass', () => expect(() => scanPublic(join(dir, 'data'))).toThrow(/not a built site/));
});
