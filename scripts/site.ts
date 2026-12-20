// CK-120: one code, two sites. Which site a build makes: "private" (CalendarKit, the owner's, at
// gauntlet-home.vercel.app/calendar) or "public" (Hoops Calendar). PUBLIC IS THE DEFAULT: a build is private only when
// CK_PRIVATE_SITE_KEY holds the one secret value whose SHA-256 is below. That value exists only on the private Vercel
// project, in this repo's GitHub Actions secrets and in the owner's untracked `.env.local`; it is never in the repo. No
// setting, a wrong or misspelt value, or "true" all give the public site. `--mode public` (npm run build:public) gives
// the public site whatever the setting says.

import { createHash } from 'node:crypto';
import { loadEnv } from 'vite';

export type Site = 'private' | 'public';

/** The env setting that turns a build private. */
export const PRIVATE_KEY_ENV = 'CK_PRIVATE_SITE_KEY';
/** SHA-256 (hex) of the private site's key. */
export const PRIVATE_KEY_SHA256 = '9cdfa470ab6d91c2a24a46513ca593862dcd7fff0568ce5d48709ab7b9ce959e';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

/** The site a build makes from the key it was given (and Vite's mode: "public" forces the public site). */
export function siteFor(key: string | undefined, mode?: string, hash: string = PRIVATE_KEY_SHA256): Site {
  if (mode === 'public') return 'public';
  const k = key?.trim();
  return k && sha256(k) === hash ? 'private' : 'public';
}

/** The site a Vite build in `mode` makes: the key from the environment, else from `.env.local` (`.env.<mode>.local`). */
export const buildSite = (mode: string): Site => siteFor(process.env[PRIVATE_KEY_ENV] ?? loadEnv(mode, process.cwd(), 'CK_')[PRIVATE_KEY_ENV], mode);

/** The gauntlet's Slate builds (vite.slate.config.ts, vite.slatekit.config.ts) refuse to make anything for the public site. */
export function privateOnly(what: string, mode: string) {
  if (buildSite(mode) !== 'private') throw new Error(`${what} is the private site's only: this build is the public one (no ${PRIVATE_KEY_ENV}, or not the right one)`);
}
