// CK-98: every season from 1968-69 to the last finished one has a Finals MVP or is named as unconfirmed, and the MVP's
// team is the champion the history files have.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FINALS_MVP, FINALS_MVP_FIRST, FINALS_MVP_SOURCE, FINALS_MVP_UNCONFIRMED } from '../src/data/finalsMvp';
import { HISTORY_FIRST, HISTORY_LAST } from '../src/data/nbaHistory';

describe('Finals MVPs', () => {
  it('every season from 1968-69 to the last finished one has a name or is listed as unconfirmed, never both', () => {
    expect(FINALS_MVP_FIRST).toBe(1969);
    for (let y = 1969; y <= HISTORY_LAST; y++) {
      const named = !!FINALS_MVP[y]?.player.trim();
      const open = FINALS_MVP_UNCONFIRMED.includes(y);
      expect(named !== open, `${y}`).toBe(true);
    }
    expect(Object.keys(FINALS_MVP).map(Number).every((y) => y >= 1969 && y <= HISTORY_LAST)).toBe(true);
  });
  it('says where the names come from and when', () => {
    expect(FINALS_MVP_SOURCE.list).toContain('nba.com');
    expect(FINALS_MVP_SOURCE.read).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("each MVP's team is that season's champion in the history files", () => {
    for (let y = HISTORY_FIRST; y <= HISTORY_LAST; y++) {
      const m = FINALS_MVP[y];
      if (!m) continue;
      const s = JSON.parse(readFileSync(`public/data/history/${y}.json`, 'utf8'));
      const finals = s.series.find((x: { round: number }) => x.round === 4);
      expect(s.names[finals.winner], `${y}`).toBe(m.team);
    }
  });
});
