// CK-125: what guards the public site once it is live, on the public build: the banner over old data (and its wording),
// and the live check itself (scripts/check-public.ts), which passes here and fails on a page that is sent something private.

import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test } from '@playwright/test';
import { checkPublic } from '../../scripts/check-public';

const H = 3_600_000;

test('data older than 36 hours: a banner that names nothing private; fresh data: none', async ({ page, request }) => {
  const time = Date.parse(((await (await request.get('/calendar/data/schedule.json')).json()) as { meta: { time: string } }).meta.time);
  await page.clock.setFixedTime(time + 35 * H);
  await page.goto('/calendar/');
  await expect(page.getByTestId('top-bar')).toBeVisible();
  await expect(page.getByTestId('stale-banner')).toHaveCount(0);

  await page.clock.setFixedTime(time + 73 * H);
  await page.goto('/calendar/');
  const banner = page.getByTestId('stale-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toHaveText(/^⚠ Data is 3 days old \(updated [A-Z][a-z]{2} \d+, \d\d:\d\d\): the daily update may have failed — recent scores and games may be missing$/);
  // in the bottom line (CK-123), over none of its words, and inside the window
  const b = (await banner.boundingBox())!;
  const text = (await page.locator('.app-foot-text').boundingBox())!;
  const version = (await page.locator('.app-foot .app-version').boundingBox())!;
  const facts = (await page.locator('.app-facts').boundingBox())!;
  expect(b.x).toBeGreaterThan(facts.x + facts.width);
  expect(b.x + b.width).toBeLessThan(text.x);
  expect(text.x + text.width).toBeLessThan(version.x);
  expect(b.width).toBeGreaterThan(150);
  expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  // a laptop: the strip is cut short, never the data's time
  await page.setViewportSize({ width: 1280, height: 800 });
  const whole = () => page.locator('.app-facts').evaluate((e) => e.scrollWidth <= e.clientWidth);
  await expect.poll(whole).toBe(true);
  await expect(banner).toBeVisible();
});

test('the live check passes on the public build, and fails when the page is sent something private', async ({ baseURL }) => {
  expect(await checkPublic(`${baseURL}/calendar/`)).toEqual([]);

  // the same site through a proxy that adds a betting address to the page
  const proxy: Server = createServer((req, res) => {
    void fetch(baseURL + req.url!).then(async (r) => {
      const type = r.headers.get('content-type') ?? '';
      const body = Buffer.from(await r.arrayBuffer());
      res.writeHead(r.status, { 'content-type': type }).end(type.includes('html') ? body.toString().replace('</body>', '<!-- sportsbook.fanduel.com --></body>') : body);
    });
  });
  await new Promise<void>((done) => proxy.listen(0, done));
  try {
    const problems = await checkPublic(`http://localhost:${(proxy.address() as AddressInfo).port}/calendar/`);
    expect(problems.join('\n')).toContain('FanDuel');
  } finally {
    proxy.closeAllConnections();
    proxy.close();
  }
});
