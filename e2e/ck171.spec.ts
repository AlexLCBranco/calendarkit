// CK-171: every "Rest" line of a team's list looks the same: no tinted band inside a road trip or a homestand; the stripe at
// the left edge still runs through the trip. The two-schedules lists have the same lines.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { asOf } from './snapshot';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths');
  await asOf(page, '2026-12-14');
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
});

/** How each rest line looks (a holiday's label in one makes no difference to its box), by the run it is in. */
const looks = (page: Page) =>
  page.locator('.ck-team-rows .ck-rest-row').evaluateAll((rows) =>
    rows.map((r) => {
      const s = getComputedStyle(r);
      const text = getComputedStyle(r.querySelector('.ck-rest')!);
      const stripe = getComputedStyle(r, '::after');
      return {
        run: r.getAttribute('data-run') ?? '',
        look: [s.backgroundColor, s.backgroundImage, r.getBoundingClientRect().height, text.color, text.fontSize, text.fontStyle].join(' | '),
        stripe: stripe.content !== 'none' && parseFloat(stripe.width) === 3 && stripe.backgroundColor !== 'rgba(0, 0, 0, 0)',
      };
    }),
  );

test('One team, List: rest lines inside a road trip, a homestand and outside have one background, height and text; the stripe goes on @size', async ({ page }) => {
  await page.goto(`${APP}?view=team&layout=list&team=LAC`);
  await expect(page.locator('.ck-rest-row[data-run="road"]').first()).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  const rows = await looks(page);
  expect(new Set(rows.map((r) => r.run))).toEqual(new Set(['', 'road', 'home']));
  expect([...new Set(rows.map((r) => r.look))]).toHaveLength(1);
  expect(rows.filter((r) => r.run).every((r) => r.stripe)).toBe(true);
  expect(rows.filter((r) => !r.run).some((r) => r.stripe)).toBe(false);
  // the run's games keep their band
  expect(await page.locator('.ck-team-rows .ck-card[data-run="road"]').first().evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('gradient');
});

test('the two-schedules lists: no band on a rest line either', async ({ page }) => {
  await page.goto(`${APP}?view=matchup&game=0022600026&layout=list`);
  await expect(page.locator('.ck-mlists .ck-rest-row[data-run]').first()).toBeAttached();
  expect(new Set((await looks(page)).map((r) => r.look.split(' | ')[1]))).toEqual(new Set(['none']));
});
