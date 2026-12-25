// The perf guard's reference build: the app at a fixed earlier commit, built once into
// test-output/perf-ref/<commit>/ and measured in the same run as the current build, interleaved (e2e/perf.spec.ts).
// Builds from a temporary git worktree inside test-output (so Node finds this checkout's node_modules by walking up),
// with Vite only (no typecheck). CI checks out 2 commits, so the reference commit is fetched when it's missing.
// `npx tsx scripts/perf-ref.ts [commit]` builds it by hand.

import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadEnv } from 'vite';
import { PRIVATE_KEY_ENV } from './site';

const git = (...args: string[]) => execFileSync('git', args, { stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();

export const perfRefDir = (commit: string) => resolve('test-output', 'perf-ref', commit);

/**
 * A reference must be named by its full 40-character commit id: CI's checkout is shallow, and GitHub refuses
 * `git fetch origin <short id>` (a short id once broke CI's Slate comparison for weeks while passing locally).
 */
export const isFullCommit = (commit: string) => /^[0-9a-f]{40}$/.test(commit);

/** The reference build's folder, built first if it isn't there yet; `slate`: with slate.html, the gauntlet widget's page. */
export function buildPerfRef(commit: string, slate = false): string {
  if (!isFullCommit(commit)) throw new Error(`perf-ref: "${commit}" is not a full commit id (CI can't fetch a short one); use git rev-parse`);
  const out = perfRefDir(commit);
  if (existsSync(join(out, slate ? 'slate.html' : 'index.html'))) return out;
  try {
    git('cat-file', '-e', `${commit}^{commit}`);
  } catch {
    git('fetch', '--depth=1', 'origin', commit);
  }
  const src = resolve('test-output', 'perf-ref', `src-${commit}`);
  rmSync(src, { recursive: true, force: true });
  git('worktree', 'prune');
  git('worktree', 'add', '--detach', src, commit);
  // the private site's key (CK-120): `.env.local` isn't in the worktree, and without the key a commit from v1.174.0 on
  // builds the public site, which has no logos to compare
  const key = process.env[PRIVATE_KEY_ENV] ?? loadEnv('production', process.cwd(), 'CK_')[PRIVATE_KEY_ENV];
  try {
    const vite = (...args: string[]) => execFileSync(process.execPath, [resolve('node_modules/vite/bin/vite.js'), 'build', '--outDir', out, '--logLevel', 'warn', ...args], { cwd: src, stdio: 'inherit', env: { ...process.env, ...(key && { [PRIVATE_KEY_ENV]: key }) } });
    vite('--emptyOutDir');
    if (slate) vite('--config', 'vite.slate.config.ts');
  } finally {
    git('worktree', 'remove', '--force', src);
  }
  return out;
}

if (process.argv[1]?.endsWith('perf-ref.ts')) console.log(buildPerfRef(process.argv[2] ?? 'HEAD'));
