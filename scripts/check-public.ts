// CK-125: the one live check after each deploy of the public site. Loads the page once in a browser (a few dozen
// requests, Vercel's are a budget) and fails when it doesn't start, a file is missing, the version on the page isn't the
// deployed one, search engines aren't kept out, or anything it was sent is on CK-124's blocklist.
// Usage: npx tsx scripts/check-public.ts [address]

import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { NO_INDEX } from '../src/public/settings';
import { scanFile } from './scan-public';

export const PUBLIC_URL = 'https://hoops-calendar.vercel.app/';

/** The only other site the page asks (the cold-weather flag and the map). */
const WEATHER = 'https://api.open-meteo.com';

/** Problems found (empty = fine). */
export async function checkPublic(url = PUBLIC_URL): Promise<string[]> {
  const out: string[] = [];
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const origin = new URL(url).origin;
    const reads: Promise<void>[] = [];
    let count = 0;
    page.on('pageerror', (e) => out.push(`error on the page: ${e.message}`));
    page.on('response', (r) => {
      const at = new URL(r.url());
      if (at.origin === WEATHER) return;
      if (at.origin !== origin) return void out.push(`asks another site: ${at.origin}`);
      count++;
      if (r.status() >= 400) return void out.push(`${at.pathname}: HTTP ${r.status()}`);
      reads.push(r.text().then((t) => void out.push(...scanFile(at.pathname, t).map((h) => `${h.file}: ${h.what} — ${h.why}`)), () => undefined)); // no body (a redirect, 304)
    });
    await page.goto(url);
    await page.getByTestId('top-bar').waitFor({ timeout: 30_000 });
    await page.waitForLoadState('networkidle');
    await Promise.all(reads);
    if (!/Hoops Calendar/.test(await page.title())) out.push(`the page is called "${await page.title()}"`);
    if (NO_INDEX && !(await page.locator('meta[name=robots][content=noindex]').count())) out.push('no noindex tag');
    const deployed = ((await (await page.request.get(new URL('/calendar/version.json', url).href)).json()) as { version?: string }).version;
    if (!deployed || !(await page.locator('body').innerText()).includes(`v${deployed}`)) out.push(`the page doesn't show v${deployed}`);
    console.log(`${url}: v${deployed}, ${count + 1} requests`);
  } catch (e) {
    out.push((e as Error).message);
  } finally {
    await browser.close();
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const problems = await checkPublic(process.argv[2]);
  for (const p of problems) console.error(`::error::Public site check: ${p}`);
  process.exitCode = problems.length ? 1 : 0;
}
