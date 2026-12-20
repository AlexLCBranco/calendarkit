// CK-120: the "public" switch. Public is the default: only the private key (its SHA-256 in scripts/site.ts) makes a
// private build; the public build's gate stand-ins match the real gate; a lint rule keeps private code behind the gate.

import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ESLint } from 'eslint';
import { loadEnv } from 'vite';
import { buildSite, PRIVATE_KEY_ENV, PRIVATE_KEY_SHA256, siteFor } from '../scripts/site';
import * as gate from '../src/gate';
import * as publicGate from '../src/gate.public';

const TEST_KEY = 'a-test-key-not-the-real-one';
const TEST_HASH = createHash('sha256').update(TEST_KEY).digest('hex');

describe('siteFor', () => {
  it('no setting: the public site', () => {
    expect(siteFor(undefined)).toBe('public');
    expect(siteFor('')).toBe('public');
    expect(siteFor('   ')).toBe('public');
  });
  it('a wrong, misspelt or "true" setting: the public site', () => {
    for (const k of ['true', '1', 'private', 'yes', TEST_KEY.slice(1), TEST_KEY.toUpperCase()]) expect(siteFor(k, 'production', TEST_HASH)).toBe('public');
    expect(siteFor(TEST_KEY)).toBe('public'); // the test key is not the real one
  });
  it('the right key: the private site (spaces around it are forgiven)', () => {
    expect(siteFor(TEST_KEY, 'production', TEST_HASH)).toBe('private');
    expect(siteFor(` ${TEST_KEY}\n`, undefined, TEST_HASH)).toBe('private');
  });
  it('--mode public: the public site even with the right key', () => {
    expect(siteFor(TEST_KEY, 'public', TEST_HASH)).toBe('public');
  });
  it('the real key, where it is set (CI, the owner\'s .env.local), opens the private site', () => {
    if (!(process.env[PRIVATE_KEY_ENV] ?? loadEnv('production', process.cwd(), 'CK_')[PRIVATE_KEY_ENV])) return;
    expect(buildSite('production')).toBe('private');
    expect(buildSite('public')).toBe('public');
  });
  it('the repo holds only the hash, not the key', () => {
    expect(PRIVATE_KEY_SHA256).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('the gate', () => {
  it('the public stand-ins have the same names as the real gate', () => {
    expect(Object.keys(publicGate).sort()).toEqual(Object.keys(gate).sort());
  });
  it('real gate: CalendarKit, private, a mark', () => {
    expect(gate.PRIVATE_SITE).toBe(true);
    expect(gate.SITE_NAME).toBe('CalendarKit');
  });
  it('public stand-ins: Hoops Calendar, not private, no mark, no Rotations', () => {
    expect(publicGate.PRIVATE_SITE).toBe(false);
    expect(publicGate.SITE_NAME).toBe('Hoops Calendar');
    expect(publicGate.PrivateMark()).toBeNull();
    expect(publicGate.openGameHandler()).toBeUndefined();
  });
});

describe('the lint rule', () => {
  const lint = async (filePath: string, code: string) => (await new ESLint().lintText(code, { filePath }))[0]!.messages.filter((m) => m.ruleId === 'no-restricted-imports');
  it('stops code outside src/private/ from importing it, except the gate', async () => {
    expect(await lint('src/components/X.ts', "import { SITE_NAME } from '../private';\nexport const x = SITE_NAME;\n")).toHaveLength(1);
    expect(await lint('src/X.ts', "import { openGameHandler } from './private/rotationkit';\nexport const x = openGameHandler;\n")).toHaveLength(1);
    expect(await lint('src/slate/X.ts', "import { SITE_NAME } from '../gate';\nexport const x = SITE_NAME;\n")).toHaveLength(0);
    expect(await lint('src/gate.ts', "export { SITE_NAME } from './private';\n")).toHaveLength(0);
  }, 60_000);
});
