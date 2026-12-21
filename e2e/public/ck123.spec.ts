// CK-123: the public site's bottom line, on every page, with nothing cut off or scrolling because of it.

import { expect, test, type Page } from '@playwright/test';
import { build, preview, type Plugin } from 'vite';

const DAY = '2026-11-15';
const VIEWS = {
  slate: `?view=league&layout=slate&date=${DAY}`,
  list: `?view=league&layout=list&date=${DAY}`,
  week: `?view=league&layout=calendar&date=${DAY}`,
  spots: `?view=league&layout=spots&date=${DAY}`,
  month: `?view=team&layout=calendar&team=BOS&on=${DAY}`,
  teamList: `?view=team&layout=list&team=BOS&on=${DAY}`,
  standings: '?view=standings',
  bracket: '?view=cup&cup=bracket',
  groups: '?view=cup&cup=standings',
};

async function open(page: Page, url: string) {
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(url);
  await expect(page.getByTestId('top-bar')).toBeVisible();
}

test.use({ viewport: { width: 1900, height: 870 } });

for (const [name, url] of Object.entries(VIEWS))
  test(`the bottom line: ${name}`, async ({ page }) => {
    await open(page, `/calendar/${url}`);
    await expect(page.locator('.ck-root')).not.toContainText('Loading');
    await page.waitForLoadState('networkidle');
    const foot = page.getByTestId('site-footer');
    await expect(foot).toContainText('Data: NBA.com · A fan site. Not affiliated with the NBA or its teams.');
    await expect(foot.getByRole('link', { name: 'NBA.com' })).toHaveAttribute('href', 'https://www.nba.com/');
    await expect(foot.getByTestId('site-version')).toHaveText(/^v\d+\.\d+\.\d+$/);
    await expect(page.getByTestId('feedback')).toHaveCount(0);
    const box = (await foot.boundingBox())!;
    expect(box).toMatchObject({ x: 0, y: 846, height: 24 });
    // scrolled to its end the page's last thing is above the line, and a page that filled the window still doesn't scroll
    const fit = await page.evaluate(() => {
      const el = document.scrollingElement!;
      const over = el.scrollHeight - innerHeight;
      el.scrollTop = el.scrollHeight;
      return { over, bottom: document.querySelector('.ck-root')!.getBoundingClientRect().bottom };
    });
    expect(fit.over).toBeLessThanOrEqual(0);
    expect(fit.bottom).toBeLessThanOrEqual(box.y);
  });

test('search engines are asked not to list the site', async ({ request }) => {
  expect(await (await request.get('/calendar/')).text()).toMatch(/<meta name="robots" content="noindex">/);
});

test('with the feedback address set, the line has the link', async ({ page }, info) => {
  test.setTimeout(180_000);
  // the public build again, its one setting filled in
  const URL_SET = 'https://tally.so/r/test';
  const setting: Plugin = { name: 'set-feedback', enforce: 'pre', transform: (code, id) => (/src\/public\/settings\.ts$/.test(id) ? code.replace("FEEDBACK_URL: string = ''", `FEEDBACK_URL: string = '${URL_SET}'`) : undefined) };
  const outDir = info.outputPath('site');
  await build({ mode: 'public', logLevel: 'error', plugins: [setting], build: { outDir, emptyOutDir: true } });
  const server = await preview({ mode: 'public', logLevel: 'error', build: { outDir }, preview: { port: 0, strictPort: false } });
  try {
    await open(page, server.resolvedUrls!.local[0]!);
    await expect(page.getByTestId('feedback')).toHaveText('Send feedback');
    await expect(page.getByTestId('feedback')).toHaveAttribute('href', URL_SET);
  } finally {
    await server.close();
  }
});
