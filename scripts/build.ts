// CK-120: `npm run build` and `npm run build:public`. Type-checks, builds the site, and, for the private site only, the
// gauntlet's Slate builds (slate.html, dist/slatekit/). Which site: scripts/site.ts (public unless the private key is
// set). A public build ends with a scan of its own files (scan-public.ts). `--public` forces the public site, built into dist-public/ so both builds can sit side by side locally.
//   npm run build            dist/: the private site with CK_PRIVATE_SITE_KEY (Vercel, CI, .env.local); else the public one
//   npm run build:public     dist-public/: the public site, whatever the key says

import { spawnSync } from 'node:child_process';
import { reportScan } from './scan-public';
import { buildSite } from './site';

const pub = process.argv.includes('--public');
const mode = pub ? 'public' : 'production';
const site = buildSite(mode);
const run = (args: string[]) => {
  const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
const vite = (...args: string[]) => run(['node_modules/vite/bin/vite.js', 'build', '--mode', mode, ...args]);

run(['node_modules/typescript/bin/tsc']);
vite(...(pub ? ['--outDir', 'dist-public', '--emptyOutDir'] : []));
// @site whiteboard-slate private: The Slate for the whiteboard: the site offers its files
if (site === 'private' /* @site whiteboard-slate */) {
  vite('--config', 'vite.slate.config.ts');
  vite('--config', 'vite.slatekit.config.ts');
} else {
  console.log('[site] public build: no Slate widget, no slate.html (the gauntlet\'s, private only)');
  // the public build checks itself (CK-124): anything private in its files fails the build, so nothing is deployed
  if (!reportScan(pub ? 'dist-public' : 'dist')) process.exit(1);
}
