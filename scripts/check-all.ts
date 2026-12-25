// The whole check before a push, one command: `npm run full-check` (CK-175). It goes through the PC's one-check-at-a-time
// lock (scripts/full-check.mjs) and runs PARTS (check-parts.ts) in order, each with its own limit. Run once, on a clean
// tree. Its last line has the minutes it took ("full check 24 min").

import { execFileSync } from 'node:child_process';
import { PARTS, runParts } from './check-parts';
import { serveBuild } from './serve-build';

const dirty = execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim();
if (dirty) {
  console.error(`full check: the tree is not clean, commit first:\n${dirty}`);
  process.exit(2);
}

let server: Awaited<ReturnType<typeof serveBuild>> | undefined;
const ok = await runParts(PARTS, console.log, async (p) => {
  if (p.needs?.includes('private build')) return (server ??= await serveBuild()).env;
  return p.needs ? { E2E_PUBLIC_BUILT: '1' } : {};
});
server?.stop();
process.exit(ok ? 0 : 1);
