// CK-126 part 2: Vercel's "Ignored Build Step" (vercel.json `ignoreCommand`). A push that changes only `.md` files
// (the lists, reports, docs) does not deploy: every deploy renames the code files, and a tab left open on the site then
// fails to load a part it hasn't opened yet. Exit 0 = skip the build, exit 1 = build.
// The change is measured from the last deployed commit (VERCEL_GIT_PREVIOUS_SHA), not the commit before, so a push of
// a code commit followed by a docs commit still deploys. When that can't be worked out, it builds.
//
// CK-125: two Vercel projects build this repo, and both run this file. The private one (it has the private key) never
// builds the public site's branch. The public one (Hoops Calendar) builds that branch, its live site, and `main` as a
// preview to look at before publishing; the daily data on `main` makes no preview, and no other branch is built.

import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/** The branch the public site is built from; moved only by scripts/publish-public.ts and the daily data job. */
export const PUBLIC_BRANCH = 'public-release';

const only = (files, re) => files.length > 0 && files.every((f) => re.test(f.trim()));
/** True when every changed path is a Markdown file (and there is at least one). */
export const onlyDocs = (files) => only(files, /\.md$/i);
/** The same for Markdown and data files. */
export const onlyDocsOrData = (files) => only(files, /\.md$|^public\/data\//i);

/** Why this project doesn't build this branch at all, or undefined. No branch name (not a git deploy): it builds. */
export const branchSkip = (site, branch, env) =>
  !branch ? undefined
  : site === 'private' ? (branch === PUBLIC_BRANCH ? 'that branch is the public site\'s' : undefined)
  : branch === PUBLIC_BRANCH ? undefined
  // whatever the project's production branch is set to: code on main waits to be published
  : branch === 'main' ? (env === 'production' ? `the public site goes live from ${PUBLIC_BRANCH} only` : undefined)
  : `the public site builds only ${PUBLIC_BRANCH} and main`;

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

/** The paths changed since `prev`, or undefined when git can't tell. */
function changedSince(prev) {
  try {
    try {
      git('cat-file', '-e', `${prev}^{commit}`);
    } catch {
      // Vercel's clone is shallow: fetch the last deployed commit to compare against
      git('fetch', '--depth=1', 'origin', prev);
    }
    return git('diff', '--name-only', prev, 'HEAD').split('\n').filter(Boolean);
  } catch {
    return undefined;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const site = process.env.CK_PRIVATE_SITE_KEY ? 'private' : 'public';
  const branch = process.env.VERCEL_GIT_COMMIT_REF;
  const skip = branchSkip(site, branch, process.env.VERCEL_ENV);
  if (skip) {
    console.log(`${branch}: ${skip}: no build.`);
    process.exit(0);
  }
  const preview = site === 'public' && branch === 'main';
  const prev = process.env.VERCEL_GIT_PREVIOUS_SHA;
  const files = prev ? changedSince(prev) : undefined;
  if (files && (preview ? onlyDocsOrData : onlyDocs)(files)) {
    console.log(`Only Markdown${preview ? ' or data' : ''} changed since ${prev.slice(0, 7)} (${files.join(', ')}): no build.`);
    process.exit(0);
  }
  console.log(files ? `Changed since ${prev.slice(0, 7)}: ${files.length} file(s): build.` : 'No last deploy to compare with: build.');
  process.exit(1);
}
