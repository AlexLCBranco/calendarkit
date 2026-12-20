// CK-129: a past season's Standings opened straight from a link (no visit to this season first) shows its tables
// styled: West and East side by side, each a bordered table. Their styles used to come only with this season's code.
import { expect, test } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once, at 1920 px'));

test('a fresh load of a past season\'s link: the two tables side by side, styled', async ({ page }) => {
  const files: string[] = [];
  page.on('request', (r) => files.push(new URL(r.url()).pathname));
  await page.goto(`${APP}?view=standings&season=2026`);
  const h = page.getByTestId('nba-history');
  await expect(h).toHaveAttribute('data-year', '2026');
  const [west, east] = await Promise.all(['West', 'East'].map((c) => h.locator(`[data-conference="${c}"]`).first().boundingBox()));
  expect(Math.abs(west!.y - east!.y), 'side by side').toBeLessThan(2);
  expect(east!.x).toBeGreaterThan(west!.x + west!.width - 1);
  const table = h.locator('.ck-st-table').first();
  expect(await table.evaluate((t) => getComputedStyle(t).borderTopStyle)).toBe('solid');
  expect(await table.evaluate((t) => getComputedStyle(t).borderTopLeftRadius)).toBe('10px');
  // this season's standings code itself is not what brings them
  expect(files.some((f) => /\/Standings-[^/]*\.js$/.test(f))).toBe(false);
});
