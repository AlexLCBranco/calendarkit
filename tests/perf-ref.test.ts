// The reference builds that e2e compares against are named by full commit ids: CI's shallow checkout fetches them by
// id, and GitHub refuses a short one (b74d3e6 broke CI's Slate comparison from v1.134.0 to v1.144.0).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isFullCommit } from '../scripts/perf-ref';

describe('reference commits', () => {
  it('isFullCommit', () => {
    expect(isFullCommit('b74d3e6')).toBe(false);
    expect(isFullCommit('b74d3e64889b597a810470fb6c31c43f5600d680')).toBe(true);
  });
  for (const file of ['e2e/slate-same.spec.ts', 'e2e/perf.spec.ts']) {
    it(`${file} names its reference by a full commit id`, () => {
      const m = readFileSync(file, 'utf8').match(/commit: '([^']+)'/);
      expect(m, 'a reference commit').toBeTruthy();
      expect(isFullCommit(m![1]!), m![1]).toBe(true);
    });
  }
});
