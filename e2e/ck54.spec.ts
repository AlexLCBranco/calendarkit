// CK-54 against the built app: the Slate's top line has one "Underdog ↗" link to Underdog NBA's page on X, opening in a
// new tab, and the copied Slate image doesn't have it.
import { expect, test } from './fixtures';
import { APP } from './app';
import { copySlate } from './slatecopy';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'once, at the whiteboard size');
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
});

test('the Slate top line links to Underdog NBA on X, in a new tab', async ({ page, context }) => {
  // the click's new tab is answered locally: no request leaves for x.com
  await context.route('https://x.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>x</title>' }));
  await page.goto(`${APP}?view=league&layout=slate`);
  await expect(page.getByTestId('slate')).toBeVisible();
  const link = page.getByTestId('underdog-link');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveText('Underdog ↗');
  await expect(link).toHaveAttribute('href', 'https://x.com/UnderdogNBA');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('title', 'Underdog NBA on X: who is in, who is out, starting fives');
  // on the top line (the toolbar above the cards), not inside the cards
  await expect(page.locator('.ck-slate > .ck-slate-tools [data-testid="underdog-link"]')).toHaveCount(1);
  await expect(page.locator('[data-testid="slate"] [data-testid="underdog-link"]')).toHaveCount(0);
  const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);
  expect(popup.url()).toBe('https://x.com/UnderdogNBA');
  await popup.close();
});

test('the copied Slate image has no Underdog link', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(`${APP}?view=league&layout=slate`);
  await expect(page.getByTestId('underdog-link')).toBeVisible();
  const r = await copySlate(page, 'copy-view', 'ck54-slate');
  expect(r.stage.underdog).toBe(false);
});
