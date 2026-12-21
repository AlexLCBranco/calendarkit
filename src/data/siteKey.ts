// Which site a key makes (CK-120). Apart from scripts/site.ts (which reads the build's own setting through Vite) so the
// server function (api/odds.ts) can ask too, at run time.

import { createHash } from 'node:crypto';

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
