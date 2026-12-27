// @vitest-environment node
// backlogkit BL-74: which of the two Vercel projects a push to main starts a deployment for: none for Markdown only, the
// private site only for data, both for anything else, by the same rules as scripts/ignore-build.mjs.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { autoPublish, changedFiles, pushPlan, SITES, sitesToDeploy, startDeploys } from '../scripts/deploy.mjs';

const secrets = (files: string[] | null) => sitesToDeploy(files).map((s) => s.secret);
const BOTH = ['VERCEL_DEPLOY_HOOK', 'VERCEL_DEPLOY_HOOK_HOOPS'];
const LISTS = ['FEATURE_BACKLOG.md', 'BUILT.md', 'IDEAS.md', 'REPORTS.md', 'GO_PUBLIC.md'];

describe('BL-74: which deployments a push starts', () => {
  it('only lists or other Markdown → none', () => {
    for (const f of [...LISTS, 'docs/x.md']) expect(secrets([f])).toEqual([]);
    expect(secrets(LISTS)).toEqual([]);
  });

  it('data → the private site only; code → both; a mix, an empty or an unreadable push → both', () => {
    expect(secrets(['public/data/schedule.json', 'BUILT.md'])).toEqual(['VERCEL_DEPLOY_HOOK']);
    expect(secrets(['src/App.tsx'])).toEqual(BOTH);
    expect(secrets(['BUILT.md', 'src/App.tsx'])).toEqual(BOTH);
    expect(secrets([])).toEqual(BOTH);
    expect(secrets(null)).toEqual(BOTH);
  });

  it('CK-187: with AUTO_PUBLISH on, code → the private site and a publish, no preview; off, as before; lists or data publish nothing', () => {
    const plan = (files: string[] | null, auto: boolean) => {
      const { sites, publish } = pushPlan(files, auto);
      return [sites.map((s) => s.secret), publish];
    };
    for (const code of [['src/App.tsx'], ['BUILT.md', 'src/App.tsx'], [], null]) {
      expect(plan(code, true)).toEqual([['VERCEL_DEPLOY_HOOK'], true]);
      expect(plan(code, false)).toEqual([BOTH, false]);
    }
    for (const auto of [true, false]) {
      expect(plan(LISTS, auto)).toEqual([[], false]);
      expect(plan(['public/data/schedule.json', 'BUILT.md'], auto)).toEqual([['VERCEL_DEPLOY_HOOK'], false]);
    }
  });

  it('CK-187: only the word "on" turns the switch on', () => {
    expect(['on', ' On\n'].map((v) => autoPublish({ AUTO_PUBLISH: v }))).toEqual([true, true]);
    expect(['', 'off', 'true', '1', undefined].map((v) => autoPublish({ AUTO_PUBLISH: v }))).toEqual([false, false, false, false, false]);
  });

  it('CK-187: every workflow that starts deployments, or decides on them, is told about the switch', () => {
    for (const f of ['deploy', 'schedule-update', 'ci']) {
      const s = readFileSync(`.github/workflows/${f}.yml`, 'utf8');
      expect(s.match(/run: node scripts\/deploy\.mjs/g), f).toHaveLength(1);
      expect(s.slice(s.indexOf('run: node scripts/deploy.mjs')), f).toMatch(/^.*\r?\n\s+env:\r?\n(\s+[A-Z_]+: .*\r?\n)*?\s+AUTO_PUBLISH: \$\{\{ vars\.AUTO_PUBLISH \}\}/);
    }
  });

  it('reads every commit of the push, and a code file renamed to a list file still deploys', () => {
    const dir = mkdtempSync(join(tmpdir(), 'deploy-'));
    const git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const commit = (file: string, text: string) => {
      writeFileSync(join(dir, file), text);
      git('add', '-A');
      git('commit', '-qm', file);
      return git('rev-parse', 'HEAD');
    };
    try {
      git('init', '-q');
      const start = commit('app.ts', 'one\ntwo\nthree\n');
      const code = commit('app.ts', 'one\ntwo\nthree\nfour\n');
      const list = commit('IDEAS.md', 'idea\n');
      expect(secrets(changedFiles(start, dir))).toEqual(BOTH);
      expect(secrets(changedFiles(code, dir))).toEqual([]);
      git('mv', 'app.ts', 'BUILT.md');
      git('commit', '-qm', 'rename');
      expect(secrets(changedFiles(list, dir))).toEqual(BOTH);
      expect(secrets(changedFiles('0'.repeat(40), dir))).toEqual(BOTH);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);

  it('calls each hook once; one that is missing or refused is reported and does not hold back the other', async () => {
    const env = { VERCEL_DEPLOY_HOOK: 'https://hook.test/a', VERCEL_DEPLOY_HOOK_HOOPS: 'https://hook.test/b' };
    const ok = vi.fn(async () => ({ ok: true, status: 201 }));
    expect(await startDeploys(SITES, env, ok)).toEqual([]);
    expect(ok).toHaveBeenCalledTimes(2);
    ok.mockClear();
    expect(await startDeploys(SITES, { ...env, VERCEL_DEPLOY_HOOK: '' }, ok)).toEqual(['calendarkit was not deployed: the secret VERCEL_DEPLOY_HOOK is missing.']);
    expect(ok).toHaveBeenCalledTimes(1);
    const no = vi.fn(async () => ({ ok: false, status: 404 }));
    expect((await startDeploys(SITES, env, no)).join()).toMatch(/calendarkit.*HTTP 404.*hoops-calendar.*HTTP 404/);
    expect(no).toHaveBeenCalledTimes(2);
  });

  it("Vercel's own deployments are off for main only, and the daily job deploys its own push", () => {
    expect(JSON.parse(readFileSync('vercel.json', 'utf8')).git.deploymentEnabled).toEqual({ main: false });
    const s = readFileSync('.github/workflows/schedule-update.yml', 'utf8');
    expect(s.indexOf('git push\n')).toBeLessThan(s.indexOf('run: node scripts/deploy.mjs'));
    expect(s.indexOf('run: node scripts/deploy.mjs')).toBeLessThan(s.indexOf('scripts/verify-deploy.ts'));
  });
});
