// CK-126: after a new version the old code files are gone, so opening a part not loaded yet (Standings, a past
// season) fails to load its file. The page reloads itself once; if the file fails again, one line with a Reload
// button sits where the part would be, under the header. Never a blank page.
import { expect, test } from './fixtures';
import { APP } from './app';
import { destination } from './nav';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'one desktop project: no layout here'));

test('a part whose code file is gone: one reload, then the line with Reload under the header; Reload brings it back @size', async ({ page }) => {
  let gone = true;
  await page.route(/\/assets\/Standings-[^/]*\.js$/, (r) => (gone ? r.fulfill({ status: 404, body: 'gone' }) : r.continue()));
  let loads = 0;
  page.on('load', () => loads++);
  await page.goto(`${APP}?view=league&layout=list`);
  await expect(page.getByTestId('top-bar')).toBeVisible();
  expect(loads).toBe(1);

  await destination(page, 'Standings').click();
  // the reload, then the same failure: the line, the header still there
  await expect(page.getByTestId('part-failed')).toBeVisible();
  expect(loads).toBe(2);
  await expect(page.getByTestId('part-failed')).toHaveText(/didn't load/);
  await expect(page.getByTestId('top-bar')).toBeVisible();
  await expect(destination(page, 'Standings')).toBeVisible();
  // no third load on its own
  await page.waitForTimeout(500);
  expect(loads).toBe(2);

  // the file is back: Reload shows the standings
  gone = false;
  await page.getByTestId('part-failed').getByRole('button', { name: 'Reload' }).click();
  await expect(page.locator('[data-testid="standings-table"]').first()).toBeVisible();
  expect(loads).toBe(3);
});

test('a failed load once (a new version): the reload alone brings the part, no line @size', async ({ page }) => {
  let fails = 1;
  await page.route(/\/assets\/Standings-[^/]*\.js$/, (r) => (fails-- > 0 ? r.fulfill({ status: 404, body: 'gone' }) : r.continue()));
  await page.goto(`${APP}?view=league&layout=list`);
  await destination(page, 'Standings').click();
  await expect(page.locator('[data-testid="standings-table"]').first()).toBeVisible();
  await expect(page.getByTestId('part-failed')).toHaveCount(0);
});
