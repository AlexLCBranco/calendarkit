// The parts of the full check and how one part is run (CK-175): each is a command of its own with a time limit twice
// its slowest measured time. A part over its limit is stopped with everything it started, and named; nothing is started
// again by itself. Used by scripts/check-all.ts (`npm run full-check`, the whole check) and scripts/e2e-all.ts
// (`npm run e2e:all`, the browser groups only).

import { spawn, spawnSync } from 'node:child_process';

export interface Part {
  name: string;
  command: string;
  limitS: number;
  /** Parts this one needs (a build): when one of them did not pass, this one is not run. */
  needs?: string[];
}
export interface Result {
  name: string;
  ms: number;
  /** null = not run, a part it needs did not pass */
  code: number | null;
  over: boolean;
}

/** The browser suite's groups (CK-174: desktop has only the @size tests). CI's e2e jobs mirror this list (ci.yml). */
export const GROUPS = ['--project=desktop-xl --shard=1/2', '--project=desktop-xl --shard=2/2', '--project=desktop'];
export const groupName = (group: string) => `browser tests, ${group.replaceAll('--project=', '').replace('--shard=', '')}`;

/** Seconds, the slowest of three rounds alone on a quiet PC (CLAUDE.md, "The full check"); the limit is twice this. */
export const SLOWEST_S: Record<string, number> = {
  'lists and version': 15,
  lint: 12,
  types: 19,
  'unit tests': 219,
  'private build': 23,
  'public build': 19,
  [groupName(GROUPS[0]!)]: 382, // one run with CK-201's walk of the small windows in it (2026-12-31); 269 before
  [groupName(GROUPS[1]!)]: 571,
  [groupName(GROUPS[2]!)]: 426,
  'speed check': 131,
  'public browser tests': 180, // one run with CK-202's walk over eleven widths in it (2027-01-01); 40 before
};
export const limitOf = (name: string) => {
  const s = SLOWEST_S[name];
  if (!s) throw new Error(`no measured time for "${name}" (scripts/check-parts.ts)`);
  return 2 * s;
};
const part = (name: string, command: string, needs?: string[]): Part => ({ name, command, limitS: limitOf(name), ...(needs && { needs }) });

/** The whole check, in order. */
export const PARTS: Part[] = [
  part('lists and version', 'npm run check-version && npm run check-shared'),
  part('lint', 'npm run lint'),
  part('types', 'npm run typecheck'),
  part('unit tests', 'npm test'),
  part('private build', 'npm run build'),
  part('public build', 'npm run build:public'), // ends with the scan of its files
  ...GROUPS.map((g) => part(groupName(g), `npx playwright test ${g} --reporter=line`, ['private build'])),
  part('speed check', 'npx playwright test --project=perf --no-deps --reporter=line', ['private build']),
  part('public browser tests', 'npx playwright test --config playwright.public.config.ts --reporter=line', ['public build']),
];

/** Stops a command and everything it started. */
function stopTree(pid: number) {
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
  else
    try {
      process.kill(-pid, 'SIGKILL');
    } catch {
      // it ended already
    }
}

export function runPart({ name, command, limitS }: Part, env: NodeJS.ProcessEnv = {}): Promise<Result> {
  return new Promise((done) => {
    const from = Date.now();
    let over = false;
    const child = spawn(command, { shell: true, stdio: 'inherit', detached: process.platform !== 'win32', env: { ...process.env, ...env } });
    const timer = setTimeout(() => {
      over = true;
      stopTree(child.pid!);
    }, limitS * 1000);
    const end = (code: number) => {
      clearTimeout(timer);
      done({ name, ms: Date.now() - from, code: over ? 124 : code, over });
    };
    child.on('error', () => end(1));
    child.on('exit', (code) => end(code ?? 1));
  });
}

const sec = (ms: number) => `${Math.round(ms / 1000)} s`;
export const resultLine = (r: Result, limitS: number) =>
  `${r.name}: ${r.code === null ? 'NOT RUN (its build failed)' : r.over ? `STOPPED, over its limit of ${limitS} s` : r.code === 0 ? sec(r.ms) : `FAILED after ${sec(r.ms)}`}`;

/** Runs the parts one after another, each once. `before` runs ahead of a part (the server); its answer is the part's env. */
export async function runParts(parts: Part[], say: (line: string) => void = console.log, before?: (p: Part) => Promise<NodeJS.ProcessEnv>): Promise<boolean> {
  const from = Date.now();
  const results: Result[] = [];
  const passed = (name: string) => results.some((r) => r.name === name && r.code === 0);
  for (const p of parts) {
    let r: Result = { name: p.name, ms: 0, code: null, over: false };
    if ((p.needs ?? []).every(passed)) {
      say(`[check] ${p.name} (limit ${p.limitS} s)…`);
      r = await runPart(p, await before?.(p));
    }
    results.push(r);
    say(`[check] ${resultLine(r, p.limitS)}`);
  }
  const ok = results.every((r) => r.code === 0);
  say(['', ...results.map((r, i) => `  ${resultLine(r, parts[i]!.limitS)}`)].join('\n'));
  say(`full check ${Math.round((Date.now() - from) / 60_000)} min: ${ok ? 'passed' : `did not pass (${results.filter((r) => r.code !== 0).map((r) => r.name).join('; ')})`}`);
  return ok;
}
