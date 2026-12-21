// CK-131: the private site keeps today's back-to-back badge ("B2B" with the leg dot); the public site tries another one
// (e2e/public/ck131.spec.ts).

import { expect, test } from './fixtures';

test('the private site: the dot badge, never "B2B 1/2"', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'one size is enough');
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
  for (const layout of ['slate', 'list']) {
    await page.goto(`/calendar/?view=league&layout=${layout}&date=2026-11-15`);
    const badges = page.locator('[data-testid="fatigue"] .ck-fx-b2b');
    await expect(badges.first()).toBeVisible();
    expect(new Set(await badges.allTextContents())).toEqual(new Set(['B2B']));
    expect(await badges.locator('.ck-fx-leg').count()).toBe(await badges.count());
  }
  await expect(page.locator('body')).not.toContainText(/B2B [12]\/2/);
});
