// backlogkit BL-74: decides which deployments a push to main needs, and starts them (.github/workflows/deploy.yml).
// Vercel counts every deployment against the free plan's 100 a day, also one that scripts/ignore-build.mjs then skips, and
// two projects build this repo. So their automatic deployments are off for main (vercel.json), and this starts only the
// ones that ignore-build.mjs would let through, by the same rules, each through its own Deploy Hook. ignore-build.mjs still
// runs on Vercel. public-release is not touched: Vercel deploys that branch by itself, as before.
// A hook builds the newest commit on main. Anything unclear deploys; any failure exits 1 (red check).
// Usage: node scripts/deploy.mjs [--check]   (BEFORE = the commit before the push; --check only says needed=true/false
// for the private site, the one CI checks live)
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { onlyDocs, onlyDocsOrData } from './ignore-build.mjs';

/** The projects that build main, the secret with each one's hook, and the pushes it needs no deployment for. */
export const SITES = [
  { name: 'calendarkit', secret: 'VERCEL_DEPLOY_HOOK', skips: onlyDocs },
  { name: 'hoops-calendar (its preview of main)', secret: 'VERCEL_DEPLOY_HOOK_HOOPS', skips: onlyDocsOrData },
];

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
  const sites = sitesToDeploy(files);
  console.log(files ? `Changed: ${files.join(', ') || 'nothing'}` : 'Changed files unknown.');
  console.log(sites.length ? `Needs a deployment: ${sites.map((s) => s.name).join(', ')}` : 'Only Markdown changed: no deployment.');
  if (process.argv.includes('--check')) {
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `needed=${sites.includes(SITES[0])}\n`);
  } else {
    for (const e of await startDeploys(sites)) {
      console.error(`::error::${e}`);
      process.exitCode = 1;
    }
  }
}
