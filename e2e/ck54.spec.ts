// CK-54 / CK-73 against the built app: the Slate's header line has one "Underdog ↗" link to Underdog NBA's page on X,
// opening in a new tab — on the Slate page and in the kit's live copy (the whiteboard's widget), since it is part of the
// Slate itself (CK-73) — and the copied Slate image doesn't have it.
import { expect, test } from './fixtures';
import { APP } from './app';
import { copySlate } from './slatecopy';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'once, at the whiteboard size');
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
});

const TIP = 'Underdog NBA on X: who is in, who is out, starting fives';

test('the Slate header line links to Underdog NBA on X, once, in a new tab', async ({ page, context }) => {
  // the click's new tab is answered locally: no request leaves for x.com
  await context.route('https://x.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>x</title>' }));
  await page.goto(`${APP}?view=league&layout=slate`);
  await expect(page.getByTestId('slate')).toBeVisible();
  const link = page.getByTestId('underdog-link');
  // once on the page: in the Slate's header line, not in the page's toolbar, not in the cards
  await expect(link).toHaveCount(1);
  await expect(page.locator('[data-testid="slate-header"] [data-testid="underdog-link"]')).toHaveCount(1);
  await expect(page.locator('.ck-slate-tools [data-testid="underdog-link"]')).toHaveCount(0);
  await expect(page.locator('.ck-slate-card [data-testid="underdog-link"]')).toHaveCount(0);
  await expect(link).toHaveText('Underdog ↗');
  await expect(link).toHaveAttribute('href', 'https://x.com/UnderdogNBA');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('title', TIP);
  const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);
  expect(popup.url()).toBe('https://x.com/UnderdogNBA');
  await popup.close();
});

test('the kit (the whiteboard widget build) shows the link once, in its Slate header line', async ({ page }) => {
  for (const q of ['copy=1', '']) {
    await page.goto(`${APP}slate.html?date=2026-11-16${q ? `&${q}` : ''}`);
    await expect(page.locator('.ck-slate-card').first()).toBeVisible();
    const link = page.getByTestId('underdog-link');
    await expect(link, q || 'the Slate').toHaveCount(1);
    await expect(page.locator('[data-testid="slate-header"] [data-testid="underdog-link"]')).toHaveCount(1);
    await expect(link).toHaveAttribute('href', 'https://x.com/UnderdogNBA');
    await expect(link).toHaveAttribute('target', '_blank');
  }
});

test('the copied Slate image has no Underdog link', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(`${APP}?view=league&layout=slate`);
  await expect(page.getByTestId('underdog-link')).toBeVisible();
  const r = await copySlate(page, 'copy-view', 'ck54-slate');
  expect(r.stage.underdog).toBe(false);
});
