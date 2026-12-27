// CK-125: Hoops Calendar's own Vercel project. Which project builds which branch, publishing (real git, throwaway
// repos), and the workflows that publish, carry the daily data over and check the live site.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error a plain .mjs script, no types
import { branchSkip, onlyDocsOrData } from '../scripts/ignore-build.mjs';
import { publish } from '../scripts/publish-public';
import { scanFile } from '../scripts/scan-public';

const root = mkdtempSync(join(tmpdir(), 'ck125-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const bare = join(root, 'origin.git');
const dir = join(root, 'work');
const git = (...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const put = (file: string, text: string) => {
  mkdirSync(join(dir, file, '..'), { recursive: true });
  writeFileSync(join(dir, file), text);
};
const commit = (files: Record<string, string>) => {
  for (const [f, t] of Object.entries(files)) put(f, t);
  git('add', '-A');
  git('commit', '-q', '-m', Object.keys(files).join(' '));
  git('push', '-q', 'origin', 'HEAD');
  return git('rev-parse', 'HEAD');
};
const onPublic = (file: string) => git('show', `origin/public-release:${file}`);
const setup = () => {
  mkdirSync(dir);
  execFileSync('git', ['init', '-q', '--bare', bare]);
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 't');
  git('config', 'user.email', 't@t');
  git('config', 'core.autocrlf', 'false');
  git('remote', 'add', 'origin', bare);
  const v1 = commit({ 'package.json': '{"version":"1.0.0"}', 'app.ts': 'one', 'public/data/schedule.json': 'day 1', 'public/data/ratings.json': 'r1' });
  git('push', '-q', 'origin', 'main:public-release');
  return v1;
};

describe('which project builds which branch', () => {
  it('the private site never builds public-release; the public site builds only public-release and main', () => {
    expect(branchSkip('private', 'public-release')).toBeTruthy();
    expect(branchSkip('private', 'main')).toBeUndefined();
    expect(branchSkip('private', 'claude/x')).toBeUndefined();
    expect(branchSkip('public', 'public-release')).toBeUndefined();
    expect(branchSkip('public', 'main', 'preview')).toBeUndefined();
    expect(branchSkip('public', 'claude/x')).toBeTruthy();
  });
  it('main never goes live on the public site, even if Vercel calls it production; the private site does', () => {
    expect(branchSkip('public', 'main', 'production')).toBeTruthy();
    expect(branchSkip('public', 'public-release', 'production')).toBeUndefined();
    expect(branchSkip('private', 'main', 'production')).toBeUndefined();
  });
  it('data files and Markdown count as no preview, anything else does', () => {
    expect(onlyDocsOrData(['public/data/schedule.json', 'BUILT.md'])).toBe(true);
    expect(onlyDocsOrData(['public/data/schedule.json', 'src/App.tsx'])).toBe(false);
    expect(onlyDocsOrData([])).toBe(false);
  });
});

describe('publishing, in a real repo', () => {
  const v1 = setup();
  const ignore = (branch: string, key: string, prev: string) =>
    spawnSync(process.execPath, [resolve('scripts/ignore-build.mjs')], { cwd: dir, env: { ...process.env, CK_PRIVATE_SITE_KEY: key, VERCEL_GIT_COMMIT_REF: branch, VERCEL_ENV: 'preview', VERCEL_GIT_PREVIOUS_SHA: prev } }).status;

  it('nothing new, or only Markdown: nothing is pushed', () => {
    expect(publish('', dir)).toBeUndefined();
    commit({ 'BUILT.md': 'a line' });
    expect(publish('', dir)).toBeUndefined();
  });

  it('a data push: the private site and public-release build, the public site makes no preview of main', () => {
    commit({ 'public/data/schedule.json': 'day 2' });
    expect(ignore('main', 'k', v1)).toBe(1);
    expect(ignore('main', '', v1)).toBe(0);
    expect(ignore('public-release', '', v1)).toBe(1);
    expect(ignore('public-release', 'k', v1)).toBe(0);
  });

  it('code on main stays off the public site until it is published; then it goes with the latest data', () => {
    const v2 = commit({ 'app.ts': 'two', 'package.json': '{"version":"1.1.0"}' });
    commit({ 'public/data/schedule.json': 'day 3' });
    commit({ 'app.ts': 'three, not looked at yet' });
    git('fetch', '-q');
    expect(onPublic('app.ts')).toBe('one');
    const before = git('rev-parse', 'origin/public-release');
    const sha = publish(v2, dir)!;
    git('fetch', '-q');
    expect(git('rev-parse', 'origin/public-release')).toBe(sha);
    expect(onPublic('app.ts')).toBe('two');
    expect(onPublic('public/data/schedule.json')).toBe('day 3');
    // on top of what was live: no history rewritten
    expect(git('merge-base', before, sha)).toBe(before);
    expect(git('log', '-1', '--format=%s', sha)).toBe(`Publish Hoops Calendar v1.1.0 (${v2.slice(0, 7)})`);
    expect(git('status', '--porcelain')).toBe('');
  });

  it('an older commit goes back to that code and keeps today\'s data', () => {
    publish(v1, dir);
    git('fetch', '-q');
    expect(onPublic('app.ts')).toBe('one');
    expect(onPublic('public/data/schedule.json')).toBe('day 3');
  });

  it('CK-187, after each push: a newer commit goes live, one the site has or is past does not', () => {
    const a = commit({ 'app.ts': 'a' });
    const b = commit({ 'app.ts': 'b' });
    expect(publish(b, dir, true)).toBeTruthy();
    for (const old of [a, b, v1]) expect(publish(old, dir, true)).toBeUndefined();
    git('fetch', '-q');
    expect(onPublic('app.ts')).toBe('b');
    // by hand an older one still goes back
    expect(publish(a, dir)).toBeTruthy();
    git('fetch', '-q');
    expect(onPublic('app.ts')).toBe('a');
  });

  it('a commit that is not on main is refused', () => {
    git('checkout', '-q', '-b', 'side');
    const side = commit({ 'app.ts': 'side' });
    const before = git('ls-remote', 'origin', 'public-release');
    expect(() => publish(side, dir)).toThrow(/not on main/);
    expect(git('ls-remote', 'origin', 'public-release')).toBe(before);
  });
});

describe('the workflows', () => {
  const yml = (f: string) => readFileSync(`.github/workflows/${f}.yml`, 'utf8').replaceAll('\r\n', '\n');
  it('code is published by hand, or by CI after all its other jobs are green and the switch says so (CK-187)', () => {
    const on = /\non:\n([\s\S]*?)\npermissions:/.exec(yml('publish-public'))![1]!;
    expect(on).toContain('workflow_dispatch:');
    expect(on).not.toMatch(/push:|schedule:|pull_request/);
    expect(on).toContain('workflow_call:');
    const ci = yml('ci');
    const jobs = [...ci.slice(ci.indexOf('\njobs:')).matchAll(/^ {2}([\w-]+):$/gm)].map((m) => m[1]!);
    const job = ci.slice(ci.indexOf('\n  publish:\n'));
    expect(/needs: \[(.*)\]/.exec(job)![1]!.split(', ').sort()).toEqual(jobs.filter((j) => j !== 'publish').sort());
    // no always(): one red job and nothing is published
    expect(job).toMatch(/\n {4}if: needs\.live\.outputs\.publish == 'true'\n/);
    expect(job).toMatch(/commit: \$\{\{ github\.sha \}\}\n\s+newer_only: true/);
    expect(ci.match(/publish-public\.yml$/gm)).toHaveLength(1);
  });
  it('the daily job takes only the data files to public-release, tests them there, and never forces a push', () => {
    const s = yml('schedule-update');
    const pub = s.slice(s.indexOf('\n  public:'));
    expect(pub).toMatch(/if: always\(\) && needs\.update\.outputs\.committed == 'true'/);
    expect(pub).toMatch(/ref: public-release/);
    expect(pub).toContain('git checkout FETCH_HEAD -- public/data/schedule.json public/data/ratings.json\n');
    expect(pub.indexOf('npm test')).toBeLessThan(pub.indexOf('git push'));
    expect(s).not.toMatch(/push.*(--force|-f\b)|merge/);
  });
  it('one live check after each public deploy; the freshness alarm watches the public site too', () => {
    for (const f of ['publish-public', 'schedule-update']) expect(yml(f).match(/scripts\/check-public\.ts/g)).toHaveLength(1);
    expect(yml('data-freshness')).toMatch(/if: always\(\)\s*\n\s*run: npx tsx scripts\/check-live-data\.ts https:\/\/hoops-calendar\.vercel\.app\//);
  });
});

it('the live check reads a file like the build scan does: its text and its address', () => {
  expect(scanFile('/calendar/assets/a.js', 'x="https://sportsbook.fanduel.com"')[0]).toMatchObject({ what: 'FanDuel' });
  expect(scanFile('/calendar/logos/BOS.svg', '').map((h) => h.what)).toContain('team logos');
  expect(scanFile('/calendar/assets/a.js', 'nothing here')).toEqual([]);
});
