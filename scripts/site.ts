// CK-120: one code, two sites. Which site a build makes: "private" (CalendarKit, the owner's, at
// gauntlet-home.vercel.app/calendar) or "public" (Hoops Calendar). PUBLIC IS THE DEFAULT: a build is private only when
// CK_PRIVATE_SITE_KEY holds the one secret value whose SHA-256 is in src/data/siteKey.ts. That value exists only on the private Vercel
// project, in this repo's GitHub Actions secrets and in the owner's untracked `.env.local`; it is never in the repo. No
// setting, a wrong or misspelt value, or "true" all give the public site. `--mode public` (npm run build:public) gives
// the public site whatever the setting says.

import { loadEnv } from 'vite';
import { PRIVATE_KEY_ENV, siteFor, type Site } from '../src/data/siteKey';

export { PRIVATE_KEY_ENV, PRIVATE_KEY_SHA256, siteFor, type Site } from '../src/data/siteKey';

/** The site a Vite build in `mode` makes: the key from the environment, else from `.env.local` (`.env.<mode>.local`). */
export const buildSite = (mode: string): Site => siteFor(process.env[PRIVATE_KEY_ENV] ?? loadEnv(mode, process.cwd(), 'CK_')[PRIVATE_KEY_ENV], mode);

/** The gauntlet's Slate builds (vite.slate.config.ts, vite.slatekit.config.ts) refuse to make anything for the public site. */
export function privateOnly(what: string, mode: string) {
  if (buildSite(mode) !== 'private' /* @site whiteboard-slate */) throw new Error(`${what} is the private site's only: this build is the public one (no ${PRIVATE_KEY_ENV}, or not the right one)`);
}
