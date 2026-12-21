// CK-133: "Go anywhere" shows one line of examples before anything is typed; a team's two results say which page each
// opens, and open it.

import { expect, test } from './fixtures';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

test('the empty search shows the examples line, no entries; a team opens its Calendar or its List', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-21T15:00:00Z'));
  await page.goto('/calendar/');
  await expect(page.getByTestId('top-bar')).toBeVisible();
  const input = page.getByTestId('go-input');
  const items = page.getByTestId('go-item');
  for (const [view, i] of [['Calendar', 0], ['List', 1]] as const) {
    await page.keyboard.press('Control+k');
    await expect(page.getByTestId('go-examples')).toHaveText('Try: celtics, standings, cup bracket, notes');
    await expect(items).toHaveCount(0);
    await input.fill('bos');
    await expect(page.getByTestId('go-examples')).toHaveCount(0);
    await expect(items.locator('span:first-child')).toHaveText(['Boston Celtics · Calendar', 'Boston Celtics · List']);
    await items.nth(i).click();
    await expect(page.getByTestId('go-dialog')).toHaveCount(0);
    await expect(page.getByRole('tablist', { name: 'Layout' }).getByRole('tab', { name: view })).toHaveAttribute('aria-selected', 'true');
  }
  // the box empty again after a search
  await page.keyboard.press('Control+k');
  await input.fill('zzz');
  await expect(page.getByTestId('go-list')).toHaveText('Nothing matches "zzz"');
  await input.fill('');
  await expect(page.getByTestId('go-examples')).toBeVisible();
});
