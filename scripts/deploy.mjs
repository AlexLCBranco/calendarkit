// backlogkit BL-74: decides which deployments a push to main needs, and starts them (.github/workflows/deploy.yml).
// Vercel counts every deployment against the free plan's 100 a day, also one that scripts/ignore-build.mjs then skips, and
// two projects build this repo. So their automatic deployments are off for main (vercel.json), and this starts only the
// ones that ignore-build.mjs would let through, by the same rules, each through its own Deploy Hook. ignore-build.mjs still
// runs on Vercel. public-release is not touched: Vercel deploys that branch by itself, as before.
// A hook builds the newest commit on main. Anything unclear deploys; any failure exits 1 (red check).
// CK-187: while the repository variable AUTO_PUBLISH is "on", a push that would make hoops-calendar's preview publishes
// Hoops Calendar instead, once CI is green (ci.yml, "publish"): as many deployments as with the switch off.
// Usage: node scripts/deploy.mjs [--check]   (BEFORE = the commit before the push, AUTO_PUBLISH = the switch; --check
// starts nothing, it only answers CI: needed=true/false for the private site, the one CI checks live, and publish=true/false)
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { onlyDocs, onlyDocsOrData } from './ignore-build.mjs';

/** The projects that build main, the secret with each one's hook, and the pushes it needs no deployment for. */
export const SITES = [
  { name: 'calendarkit', secret: 'VERCEL_DEPLOY_HOOK', skips: onlyDocs },
  { name: 'hoops-calendar (its preview of main)', secret: 'VERCEL_DEPLOY_HOOK_HOOPS', skips: onlyDocsOrData },
];

/** Only the word "on": a missing or misspelt switch leaves Hoops Calendar as it is. */
export const autoPublish = (env = process.env) => env.AUTO_PUBLISH?.trim().toLowerCase() === 'on';

/** The files changed between `base` and HEAD in `cwd`; null when git can't tell. A renamed file counts under both names. */
export function changedFiles(base, cwd = process.cwd()) {
  try {
    return execFileSync('git', ['diff', '--name-only', '--no-renames', base, 'HEAD'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').map((l) => l.trim()).filter(Boolean);
  } catch {
    return null;
  }
}

/** The sites a push needs a deployment for. `files`: what it changed; null when git can't tell (then all of them). */
export const sitesToDeploy = (files) => SITES.filter((s) => !files || !s.skips(files));

/** What a push gets: the deployments to start now, and whether Hoops Calendar is published once its checks are green. */
export function pushPlan(files, auto) {
  const sites = sitesToDeploy(files);
  const publish = auto && sites.includes(SITES[1]);
  return { sites: publish ? sites.filter((s) => s !== SITES[1]) : sites, publish };
}

/** Calls each site's hook once (no retry: a second call could make a second deployment). Returns what went wrong. */
export async function startDeploys(sites, env = process.env, fetchFn = fetch) {
  const errors = [];
  for (const { name, secret } of sites) {
    try {
      if (!env[secret]) throw new Error(`the secret ${secret} is missing`);
      const r = await fetchFn(env[secret], { method: 'POST', signal: AbortSignal.timeout(30_000) });
      if (!r.ok) throw new Error(`Vercel refused the deployment (HTTP ${r.status})`);
      console.log(`${name}: deployment started on Vercel.`);
    } catch (e) {
      errors.push(`${name} was not deployed: ${e.message}.`);
    }
  }
  return errors;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const files = changedFiles(process.env.BEFORE || 'no-earlier-commit');
  const { sites, publish } = pushPlan(files, autoPublish());
  console.log(files ? `Changed: ${files.join(', ') || 'nothing'}` : 'Changed files unknown.');
  console.log(sites.length ? `Needs a deployment: ${sites.map((s) => s.name).join(', ')}` : 'Only Markdown changed: no deployment.');
  if (publish) console.log('AUTO_PUBLISH is on: Hoops Calendar is published when the checks are green, so no preview of it.');
  if (process.argv.includes('--check')) {
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `needed=${sites.includes(SITES[0])}\npublish=${publish}\n`);
  } else {
    for (const e of await startDeploys(sites)) {
      console.error(`::error::${e}`);
      process.exitCode = 1;
    }
  }
}
