// @vitest-environment jsdom
// CK-126: a failed load of a part reloads the page once, then lets the line show; a push that changes only Markdown
// doesn't deploy (scripts/ignore-build.mjs, Vercel's ignoreCommand), anything else does.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { claimReload, onPartLoadError, RELOAD_KEY, RELOAD_WINDOW_MS } from '../src/lazyPart';
// @ts-expect-error a plain .mjs script, no types
import { onlyDocs } from '../scripts/ignore-build.mjs';

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe('reload once', () => {
  it('the first failure may reload, a second one within the window may not, a later one may again', () => {
    const s = memory();
    expect(claimReload(s, 1_000_000)).toBe(true);
    expect(s.m.get(RELOAD_KEY)).toBe('1000000');
    expect(claimReload(s, 1_000_000 + RELOAD_WINDOW_MS - 1)).toBe(false);
    expect(claimReload(s, 1_000_000 + RELOAD_WINDOW_MS + 1)).toBe(true);
  });

  it('no storage: never reloads (it could loop), the line shows', () => {
    expect(claimReload(undefined, 1)).toBe(false);
    expect(claimReload({ getItem: () => { throw new Error('blocked'); }, setItem: () => {} }, 1)).toBe(false);
  });

  it('a failed load reloads the page once and waits; the second failure is thrown (to the boundary)', async () => {
    sessionStorage.clear();
    const reload = vi.fn();
    const first = onPartLoadError(new Error('404'), reload);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(await Promise.race([first.then(() => 'settled', () => 'settled'), new Promise((r) => setTimeout(() => r('pending'), 20))])).toBe('pending');
    expect(() => onPartLoadError(new Error('404 again'), reload)).toThrow('404 again');
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe('ignore build step', () => {
  it('only Markdown files skip the build', () => {
    expect(onlyDocs(['BUILT.md', 'docs/x.md', 'REPORTS.MD'])).toBe(true);
    expect(onlyDocs(['BUILT.md', 'src/App.tsx'])).toBe(false);
    expect(onlyDocs(['public/data/schedule.json'])).toBe(false);
    expect(onlyDocs([])).toBe(false);
  });

  const dir = mkdtempSync(join(tmpdir(), 'ck126-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' }).trim();
  const commit = (file: string) => {
    writeFileSync(join(dir, file), String(Math.random()));
    git('add', '-A');
    git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', file);
    return git('rev-parse', 'HEAD');
  };
  const run = (prev?: string) => spawnSync(process.execPath, [resolve('scripts/ignore-build.mjs')], { cwd: dir, env: { ...process.env, VERCEL_GIT_COMMIT_REF: '', VERCEL_GIT_PREVIOUS_SHA: prev ?? '' }, encoding: 'utf8' }).status;

  it('in a real repo: skips a Markdown-only push, builds a code change, a code + docs push, or with no last deploy', () => {
    git('init', '-q');
    const base = commit('a.ts');
    const docs = commit('BUILT.md');
    expect(run(base)).toBe(0);
    commit('b.ts');
    commit('REPORTS.md');
    expect(run(docs)).toBe(1);
    expect(run()).toBe(1);
    expect(run('0000000000000000000000000000000000000000')).toBe(1);
  });
});
