import { defineConfig } from 'vitest/config';
import { loadEnv, type Plugin } from 'vite';
import { relative, resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import { cpSync, readFileSync } from 'node:fs';
import { NO_INDEX } from './src/public/settings';
import { CALENDARKIT_BASE } from './src/data/address';
import { buildSite, PRIVATE_KEY_ENV, type Site } from './scripts/site';

// Site version: package.json's "version" (MAJOR.MINOR.PATCH, bumped with every app change; scripts/check-version.ts
// enforces it in CI), shown in the page's bottom-right corner, plus the commit it was built from (Vercel and GitHub
// Actions pass it; locally git, "+" when the working tree has uncommitted changes). Both are in /version.json.
const git = (cmd: string) => {
  try {
    return execSync(`git ${cmd}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
};
const sha = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || git('rev-parse HEAD')).slice(0, 7);
const dirty = !process.env.VERCEL_GIT_COMMIT_SHA && !process.env.GITHUB_SHA && git('status --porcelain') !== '';
const BUILD = { version: (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version, commit: sha ? `${sha}${dirty ? '+' : ''}` : 'dev', builtAt: new Date().toISOString() };

// Time-zone-sensitive tests run once per zone. The zone is set here (process.env.TZ in the test workers), not by
// a shell prefix, so `npm test` behaves the same on Windows, Linux and CI.
const TIME_ZONES = ['America/New_York', 'America/Sao_Paulo'];
const TZ_TESTS = ['tests/**/*.tz.test.ts', 'tests/**/*.tz.test.tsx'];

// Round 14 (item 4): /calendar/api/odds is a Vercel function (api/odds.ts). Locally: `vite` (dev) runs the real one
// (live ESPN odds while working on the page); `vite preview` — what the e2e tests run against — answers "no odds" (200,
// empty), so tests never depend on ESPN; the odds tests route the request to fixtures, the live CI job checks the real one.
const ODDS_PATH = `${CALENDARKIT_BASE}api/odds`;
const oddsDev: Plugin = {
  name: 'odds-api',
  configureServer(server) {
    server.middlewares.use(ODDS_PATH, async (req, res) => {
      process.env[PRIVATE_KEY_ENV] ??= loadEnv(server.config.mode, process.cwd(), 'CK_')[PRIVATE_KEY_ENV] ?? ''; // api/odds.ts answers the private site only
      const { GET } = await server.ssrLoadModule('/api/odds.ts');
      const r: Response = await GET(new Request(new URL(req.url ?? '', 'http://localhost' + ODDS_PATH)));
      res.statusCode = r.status;
      res.setHeader('content-type', 'application/json');
      res.end(await r.text());
    });
  },
  configurePreviewServer(server) {
    server.middlewares.use(ODDS_PATH, (req, res) => {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ date: new URL(req.url ?? '', 'http://localhost').searchParams.get('date'), games: {} }));
    });
  },
};

// CK-120: which site this build makes (scripts/site.ts: public unless the private key is set; `--mode public` forces it).
// The public build swaps the one gate to the private code (src/gate.ts) for its stand-ins (src/gate.public.tsx), so
// nothing under src/private/ is in its files, and names the page Hoops Calendar. Tests (vitest) always see the real gate.
const GATE = resolve('src/gate.ts');
const GATE_PUBLIC = resolve('src/gate.public.tsx');
const publicGate: Plugin = {
  name: 'ck-public-gate',
  enforce: 'pre',
  async resolveId(source, importer, options) {
    if (!/(^|\/)gate$/.test(source)) return null;
    const r = await this.resolve(source, importer, { ...options, skipSelf: true });
    return r && resolve(r.id) === GATE ? GATE_PUBLIC : r;
  },
  // CK-202: the tablet and phone styles, right after the shared ones they correct; the private build never carries them.
  transform(code, id) {
    if (resolve(id) !== resolve('src/components/CalendarView.tsx')) return null;
    const shared = "import './calendar.css';";
    if (!code.includes(shared)) this.error('CalendarView.tsx no longer imports calendar.css: the phone styles have no place');
    return { code: code.replace(shared, shared + " import '../public/phone.css';"), map: null };
  },
  transformIndexHtml: (html) => ({
    html: html.replace(/<title>CalendarKit/, '<title>Hoops Calendar'),
    // CK-123: not listed by search engines until the owner launches (src/public/settings.ts)
    tags: NO_INDEX ? [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' }] : [],
  }),
};

// CK-124: styles of private things in the stylesheets both sites share: their rules are dropped from the public build.
const PRIVATE_CLASSES = /\.ck-(slate-odds|slate-underdog|team-injuries|pop-injuries)\b/;
const privateCss = {
  postcssPlugin: 'ck-private-css',
  Rule(rule: { selectors: string[]; remove(): void }) {
    const keep = rule.selectors.filter((s) => !PRIVATE_CLASSES.test(s));
    if (!keep.length) rule.remove();
    else if (keep.length < rule.selectors.length) rule.selectors = keep;
  },
};

// CK-121: files of public/ the public build doesn't get: the team logos and everything built from ESPN.
const PRIVATE_FILES = ['logos', 'data/ratings.json', 'data/history', 'data/past-seasons.json'];
let outDir = 'dist';
const publicFiles: Plugin = {
  name: 'ck-public-files',
  apply: 'build',
  config: () => ({ build: { copyPublicDir: false } }),
  configResolved: (c) => void (outDir = resolve(c.root, c.build.outDir)),
  // CK-124: no module of src/private/ in any part of the site, whatever its code looks like once minified
  generateBundle(_, bundle) {
    for (const part of Object.values(bundle))
      for (const id of part.type === 'chunk' ? part.moduleIds : []) if (/[\\/]src[\\/]private[\\/]/.test(id)) this.error(`private code in the public build: ${id} (in ${part.fileName})`);
  },
  writeBundle() {
    cpSync('public', outDir, { recursive: true, filter: (f) => !PRIVATE_FILES.includes(relative('public', f).replaceAll('\\', '/')) });
  },
};

export default defineConfig(({ mode }) => {
  const site: Site = mode === 'test' ? 'private' : buildSite(mode);
  if (mode !== 'test') console.log(`[site] building the ${site} site (${site === 'private' /* @site site-name */ ? 'CalendarKit' : 'Hoops Calendar'})`);
  // @site site-search-engines public: Search engines are asked not to list the site (until launch day)
  return {
    // round 10: served under the gauntlet's address, gauntlet-home.vercel.app/calendar/ (src/data/address.ts)
    base: CALENDARKIT_BASE,
    plugins: [...(site === 'public' /* @site site-name, site-search-engines, team-logos, standings-ratings, standings-seasons, series-past, cup-history */ ? [publicGate, publicFiles] : []), react(), oddsDev, { name: 'version-json', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(BUILD) }); } }],
    ...(site === 'public' /* @site slate-odds, slate-underdog, team-injuries */ ? { css: { postcss: { plugins: [privateCss] } } } : {}),
    define: { __APP_VERSION__: JSON.stringify(BUILD.version), __APP_COMMIT__: JSON.stringify(BUILD.commit), __BUILT_AT__: JSON.stringify(BUILD.builtAt) },
    test: {
      setupFiles: ['tests/setup.ts'],
      // whole-widget renders (header, chips, a team's season) take a few seconds each under a full parallel run
      testTimeout: 15_000,
      projects: [
        { extends: true, test: { name: 'unit', include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx', 'src/**/*.test.ts'], exclude: TZ_TESTS, env: { TZ: 'UTC' } } },
        ...TIME_ZONES.map((tz) => ({ extends: true, test: { name: `tz:${tz}`, include: TZ_TESTS, env: { TZ: tz } } })),
      ],
    },
  };
});
