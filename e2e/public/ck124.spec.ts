// CK-124: the real public build passes its own scan; with something private planted in it the scan fails, and passes again
// once it is out. (Each entry of the blocklist: tests/ck124.test.ts.) A copy is planted, never the build being served.

import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

test('the scan: clean, planted, clean', ({}, info) => {
  const dir = info.outputPath('site');
  cpSync('dist-public', dir, { recursive: true });
  const scan = () => spawnSync(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'scripts/scan-public.ts', dir], { encoding: 'utf8' });
  const clean = scan();
  expect(clean.status, clean.stderr).toBe(0);
  expect(clean.stdout).toContain('nothing private');

  const script = join(dir, 'assets', readdirSync(join(dir, 'assets')).find((f) => f.endsWith('.js'))!);
  const before = readFileSync(script);
  appendFileSync(script, '\n"https://sportsbook.fanduel.com/"');
  const planted = scan();
  expect(planted.status).toBe(1);
  expect(planted.stderr).toMatch(/FanDuel/);

  writeFileSync(script, before);
  expect(scan().status).toBe(0);
});
