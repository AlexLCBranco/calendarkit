// CK-175: the full check's runner, with stand-in parts.

import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GROUPS, PARTS, runParts, type Part } from '../scripts/check-parts';

const node = (js: string) => `node -e "${js}"`;
const run = async (parts: Part[]) => {
  const lines: string[] = [];
  const ok = await runParts(parts, (l) => void lines.push(l));
  return { ok, text: lines.join('\n'), last: lines.at(-1)! };
};

describe('the full check', () => {
  it('a part over its limit is stopped with what it started and named, the next one still runs, the check fails', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'ck175-')).replaceAll('\\', '/');
    try {
      const { ok, text, last } = await run([
        { name: 'slow part', command: node(`setTimeout(()=>require('fs').writeFileSync('${dir}/late','x'),4000)`), limitS: 1 },
        { name: 'quick part', command: node(`require('fs').writeFileSync('${dir}/ran','x')`), limitS: 10 },
      ]);
      expect(ok).toBe(false);
      expect(text).toContain('slow part: STOPPED, over its limit of 1 s');
      expect(last).toBe('full check 0 min: did not pass (slow part)');
      expect(existsSync(`${dir}/ran`)).toBe(true);
      await new Promise((r) => setTimeout(r, 4000));
      expect(existsSync(`${dir}/late`), 'the stopped command went on').toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('all parts pass: the minutes it took', async () => {
    const { ok, last } = await run([{ name: 'a', command: node(''), limitS: 10 }]);
    expect(ok).toBe(true);
    expect(last).toMatch(/^full check \d+ min: passed$/);
  });

  it('a failed build: named, and what needs it is not run on an old build', async () => {
    const { ok, text } = await run([
      { name: 'build', command: node('process.exit(3)'), limitS: 10 },
      { name: 'browser', command: node(''), limitS: 10, needs: ['build'] },
    ]);
    expect(ok).toBe(false);
    expect(text).toMatch(/build: FAILED after/);
    expect(text).toContain('browser: NOT RUN (its build failed)');
  });

  it("the lock's own limit is longer than every part's together; CI runs the same browser groups", () => {
    const limit = Number(/full-check\.mjs --limit (\d+)/.exec(readFileSync('package.json', 'utf8'))![1]);
    expect(limit * 60).toBeGreaterThan(PARTS.reduce((a, p) => a + p.limitS, 0));
    const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
    expect(ci).toContain(`projects: [${GROUPS.map((g) => `'${g}'`).join(', ')}]`);
  });
});
