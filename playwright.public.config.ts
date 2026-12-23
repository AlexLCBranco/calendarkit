import { defineConfig, devices } from '@playwright/test';
import { freePort } from './scripts/free-port';

// CK-120: the public build (Hoops Calendar), built by `npm run build:public` into dist-public/ and served by `vite
// preview` on a free port; only the specs in e2e/public/. `npm run e2e:public`. (The main config, playwright.config.ts,
// runs everything else against the private build and leaves e2e/public/ out.)
process.env.E2E_PUBLIC_PORT ??= String(await freePort());
const baseURL = `http://localhost:${process.env.E2E_PUBLIC_PORT}`;

export default defineConfig({
  testDir: 'e2e/public',
  timeout: 60_000,
  globalTimeout: 10 * 60_000,
  workers: 2,
  reporter: [['list']],
  use: { baseURL, trace: 'off', timezoneId: 'America/Sao_Paulo' },
  webServer: {
    // the full check has built dist-public/ already (scripts/check-all.ts)
    command: `${process.env.E2E_PUBLIC_BUILT ? '' : 'npm run build:public && '}node node_modules/vite/bin/vite.js preview --mode public --outDir dist-public --port ${process.env.E2E_PUBLIC_PORT} --strictPort`,
    url: `${baseURL}/calendar/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [{ name: 'public', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } } }],
});
