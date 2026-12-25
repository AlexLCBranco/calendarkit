// The browser suite alone, `npm run e2e:all` — no manual splitting. (The whole check before a push is
// `npm run full-check`, scripts/check-all.ts.)
// Builds once and serves the build (the groups reuse the server: Playwright's webServer would rebuild per process),
// then runs the groups (GROUPS in check-parts.ts, the one list; ci.yml mirrors it) one after another, each its own
// Playwright process with its own time limit, the blob reports merged at the end into the list + html reports. The perf
// guard is separate (`npm run perf`): it must run alone. The public site's tests (e2e/public/, their own build) run last.
//   npm run e2e:all                 every group, its measured limit each
//   npm run e2e:all -- 240          240 s each
//   npm run e2e:all -- 300 -g Slate     extra arguments go to Playwright

import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { GROUPS, groupName, limitOf, resultLine, runPart } from './check-parts';
import { serveBuild } from './serve-build';

const [limitArg, ...rest] = process.argv.slice(2);
const BLOB = 'test-output/blob-report';
const extra = rest.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ');
const t0 = Date.now();

console.log('[e2e:all] building…');
if (spawnSync('npm run build', { stdio: 'inherit', shell: true }).status !== 0) process.exit(1);
const server = await serveBuild();
console.log(`[e2e:all] serving the build on port ${server.port}`);

let failed = false;
const times: string[] = [];
const run = async (name: string, command: string, env?: NodeJS.ProcessEnv) => {
  const limitS = limitArg ? Number(limitArg) : limitOf(name);
  const r = await runPart({ name, command: `${command} ${extra}`, limitS }, env);
  times.push(resultLine(r, limitS));
  if (r.code !== 0) failed = true;
};
try {
  rmSync(BLOB, { recursive: true, force: true });
  mkdirSync(BLOB, { recursive: true });
  for (const [i, group] of GROUPS.entries())
    await run(groupName(group), `npx playwright test ${group} --reporter=line,blob`, { ...server.env, PLAYWRIGHT_BLOB_OUTPUT_DIR: BLOB, PLAYWRIGHT_BLOB_FILE_NAME: `shard-${i + 1}.zip`, PLAYWRIGHT_BLOB_DO_NOT_REMOVE: '1' });
} finally {
  server.stop();
}
// the public site's own project (playwright.public.config.ts: another build, another server), CK-124
await run('public browser tests', 'npx playwright test --config playwright.public.config.ts --reporter=line --pass-with-no-tests');
spawnSync(`npx playwright merge-reports --reporter=list,html ${BLOB}`, { stdio: 'inherit', shell: true });
console.log(`[e2e:all] ${times.join(' · ')} · total ${Math.round((Date.now() - t0) / 1000)} s (build included)`);
process.exit(failed ? 1 : 0);
