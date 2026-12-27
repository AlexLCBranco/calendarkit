// CK-124: the public build checks itself. Reads every file of a built public site for scripts/public-blocklist.ts and for
// the names of the files in src/private/; a hit is an error, so the build fails, nothing is deployed and the last good
// version stays up. scripts/build.ts runs it after every public build; by hand: npx tsx scripts/scan-public.ts [folder]

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BLOCKLIST, type Blocked } from './public-blocklist';
import { linesOf, readFiles } from './sites';

export interface Hit {
  file: string;
  what: string;
  why: string;
  /** the words around it; none: the file itself */
  near?: string;
}

const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

/** Names of the private folder's files ("private/rotationkit"), as an import or a source path would write them. */
const privateFiles = (dir = 'src/private'): Blocked => ({
  what: 'a file of the private folder',
  why: 'private code never reaches the public site (CK-120)',
  text: new RegExp(`private/(${walk(dir).map((f) => relative(dir, f).replaceAll('\\', '/').replace(/\.\w+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'g'),
});

/** The list of what differs between the two sites (CK-188): its file, its comments' mark, and every line of it. */
export const siteList = (lines = linesOf(readFiles()).map((l) => l.text)): Blocked => ({
  what: 'the list of what differs between the two sites',
  why: 'it names private things (CK-188)',
  text: new RegExp(['@site [\\w-]+', 'SITES\\.md', ...lines.map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))].join('|'), 'g'),
  file: /(^|\/)SITES\.md$/i,
});

/** Every blocked thing in one file's text. */
export function scanText(text: string, file: string, list: Blocked[]): Hit[] {
  return list.flatMap(({ what, why, text: re, allow = [] }) =>
    !re
      ? []
      : [...text.matchAll(re)]
          .filter((m) => !allow.some((a) => {
            // the match sits inside one of the exact allowed texts
            for (let at = text.indexOf(a, Math.max(0, m.index - a.length)); at >= 0 && at <= m.index; at = text.indexOf(a, at + 1)) if (at + a.length >= m.index + m[0].length) return true;
            return false;
          }))
          .map((m) => ({ file, what, why, near: text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).replace(/\s+/g, ' ') })),
  );
}

/** Every blocked thing in one file: its path, then its text. */
export const scanFile = (file: string, text: string, list: Blocked[] = BLOCKLIST): Hit[] => [...list.filter((b) => b.file?.test(file)).map(({ what, why }) => ({ file, what, why })), ...scanText(text, file, list)];

export function scanPublic(dir: string): Hit[] {
  if (!existsSync(join(dir, 'index.html'))) throw new Error(`${dir} is not a built site`);
  const list = [...BLOCKLIST, privateFiles(), siteList()];
  // every file, whatever it is called; a font's bytes simply hold none of it
  return walk(dir).flatMap((path) => scanFile(relative(dir, path).replaceAll('\\', '/'), readFileSync(path, 'utf8'), list));
}

/** Prints the hits; false when there are any. */
export function reportScan(dir: string): boolean {
  const hits = scanPublic(dir);
  for (const h of hits.slice(0, 40)) console.error(`[scan-public] ${h.file}: ${h.what} — ${h.why}${h.near ? `\n    …${h.near}…` : ' (the file itself)'}`);
  if (hits.length) console.error(`[scan-public] ${hits.length} private thing${hits.length === 1 ? '' : 's'} in the public build: the build fails (the list: scripts/public-blocklist.ts)`);
  else console.log(`[scan-public] ${dir}: nothing private in ${walk(dir).length} files`);
  return hits.length === 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(reportScan(process.argv[2] ?? 'dist-public') ? 0 : 1);
