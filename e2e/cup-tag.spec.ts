// A Cup group game's tag outside the Cup section has no group: "Cup" in the League List's one-line rows (CK-49), "NBA Cup"
// in its name (and the Slate's); the Cup schedule keeps the group ("West A"). Fri Nov 6 is a Cup night in the snapshot.

import { expect, test } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

test('the Cup label without the group in the League List and the Slate; the group in the Cup schedule', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-06T15:00:00Z'));
  await page.goto(`${APP}?view=league&layout=list&date=2026-11-06`);
  const listTags = page.locator('.ck-tag.ck-cup');
  await expect(listTags.first()).toBeVisible();
  for (const t of await listTags.allTextContents()) expect(t).toBe('Cup');
  // the label is a link to the Cup page (CK-26): its name says both
  for (const t of await listTags.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))) expect(t).toBe('NBA Cup. Open the NBA Cup page');

  await page.goto(`${APP}?view=league&layout=slate&date=2026-11-06`);
  const slateTags = page.locator('[data-testid="slate"] .ck-tag.ck-cup');
  await expect(slateTags.first()).toBeVisible();
  for (const t of await slateTags.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))) expect(t).toBe('NBA Cup. Open the NBA Cup page');
  await expect(page.getByTestId('slate')).not.toContainText(/Group [ABC]|(West|East) [ABC]/);

  await page.goto(`${APP}?view=cup&cup=standings`);
  await page.getByRole('tablist', { name: 'Cup view' }).getByRole('tab', { name: 'Schedule' }).click();
  await page.getByRole('tablist', { name: 'Cup layout' }).getByRole('tab', { name: 'By date' }).click();
  await expect(page.getByTestId('cup-league')).toContainText(/(West|East) [ABC]/);
});
