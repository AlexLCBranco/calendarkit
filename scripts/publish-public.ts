// CK-125: publishes Hoops Calendar's code. The public site is built only from the public-release branch; this puts a
// commit on it with the files of the chosen commit of main and main's latest daily data, so publishing never brings
// older scores back. A new commit on top each time: nothing is force-pushed and there is nothing to merge.
// Run by .github/workflows/publish-public.yml. Usage: npx tsx scripts/publish-public.ts [commit of main] [--newer-only]
// --newer-only (CK-187, the publish after each push): a commit the public site already has, or is past, is left alone, so
// two pushes whose checks end in the other order never put the older one live.

import { execFileSync } from 'node:child_process';
import { appendFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
// @ts-expect-error a plain .mjs script, no types
import { onlyDocs, PUBLIC_BRANCH } from './ignore-build.mjs';

/** What the daily job writes (schedule-update.yml). */
export const DAILY_DATA = ['public/data/schedule.json', 'public/data/ratings.json'];

/** Pushes the new commit and returns its sha; undefined when the public site has these files already, but for Markdown (Vercel builds nothing for that: ignore-build.mjs). */
export function publish(commit = '', cwd = process.cwd(), newerOnly = false): string | undefined {
  const git = (args: string[], env: NodeJS.ProcessEnv = {}) => execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...env } }).trim();
  git(['fetch', '-q', 'origin', `+refs/heads/main:refs/remotes/origin/main`, `+refs/heads/${PUBLIC_BRANCH}:refs/remotes/origin/${PUBLIC_BRANCH}`]);
  const code = git(['rev-parse', '--verify', '--end-of-options', `${commit.trim() || 'origin/main'}^{commit}`]);
  try {
    git(['merge-base', '--is-ancestor', code, 'origin/main']);
  } catch {
    throw new Error(`${code.slice(0, 7)} is not on main: only main is published`);
  }
  // a published commit is a parent of the commit made for it, so the branch's history holds everything it is past
  if (newerOnly && git(['merge-base', code, `origin/${PUBLIC_BRANCH}`]) === code) return undefined;
  const index = join(resolve(cwd, git(['rev-parse', '--git-dir'])), 'publish-public.index');
  try {
    const env = { GIT_INDEX_FILE: index };
    git(['read-tree', code], env);
    for (const f of DAILY_DATA) git(['update-index', '--add', '--cacheinfo', `100644,${git(['rev-parse', `origin/main:${f}`])},${f}`], env);
    const tree = git(['write-tree'], env);
    const live = git(['rev-parse', `origin/${PUBLIC_BRANCH}`]);
    const changed = git(['diff', '--name-only', live, tree]).split('\n').filter(Boolean);
    if (!changed.length || onlyDocs(changed)) return undefined;
    const version = (JSON.parse(git(['show', `${code}:package.json`])) as { version: string }).version;
    const sha = git(['commit-tree', tree, '-p', live, '-p', code, '-m', `Publish Hoops Calendar v${version} (${code.slice(0, 7)})`]);
    git(['push', '-q', 'origin', `${sha}:refs/heads/${PUBLIC_BRANCH}`]);
    return sha;
  } finally {
    rmSync(index, { force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const sha = publish(args.find((a) => !a.startsWith('--')), process.cwd(), args.includes('--newer-only'));
  console.log(sha ? `${PUBLIC_BRANCH} is now ${sha}: Vercel builds it and puts it live` : 'The public site has this version, or a newer one, already: nothing to publish');
  if (sha && process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `sha=${sha}\n`);
}
