// CK-126 part 2: Vercel's "Ignored Build Step" (vercel.json `ignoreCommand`). A push that changes only `.md` files
// (the lists, reports, docs) does not deploy: every deploy renames the code files, and a tab left open on the site then
// fails to load a part it hasn't opened yet. Exit 0 = skip the build, exit 1 = build.
// The change is measured from the last deployed commit (VERCEL_GIT_PREVIOUS_SHA), not the commit before, so a push of
// a code commit followed by a docs commit still deploys. When that can't be worked out, it builds.

import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

/** True when every changed path is a Markdown file (and there is at least one). */
export const onlyDocs = (files) => files.length > 0 && files.every((f) => /\.md$/i.test(f.trim()));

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
  const prev = process.env.VERCEL_GIT_PREVIOUS_SHA;
  const files = prev ? changedSince(prev) : undefined;
  if (files && onlyDocs(files)) {
    console.log(`Only Markdown changed since ${prev.slice(0, 7)} (${files.join(', ')}): no build.`);
    process.exit(0);
  }
  console.log(files ? `Changed since ${prev.slice(0, 7)}: ${files.length} file(s), not only Markdown: build.` : 'No last deploy to compare with: build.');
  process.exit(1);
}
