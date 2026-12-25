// CK-127: opening Cup › Bracket or Cup › History for the first time, while its code file loads: the Cup's sub-tabs
// and the part's title stay on screen and the loading line sits under them, not on a bare page.
import { expect, test } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'one desktop project: no layout here'));

for (const [tab, file, title, line, done] of [
  ['Bracket', 'CupLiveBracket', 'NBA Cup · Knockout bracket', 'Loading the bracket…', 'cup-bracket'],
  ['History', 'CupHistory', 'NBA Cup · History', 'Loading the Cup history…', 'cup-history'],
] as const)
  test(`Cup › ${tab}: while it loads, the sub-tabs, its title and the loading line @size`, async ({ page }) => {
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    await page.route(new RegExp(`/assets/${file}-[^/]*\\.js$`), async (r) => {
      await held;
      await r.continue();
    });
    await page.goto(`${APP}?view=cup&cup=standings`);
    const tabs = page.getByRole('tablist', { name: 'Cup view' });
    await tabs.getByRole('tab', { name: tab }).click();
    const loading = page.getByTestId('cup-part-loading');
    await expect(loading).toBeVisible();
    await expect(loading.getByRole('heading', { name: title })).toBeVisible();
    await expect(loading).toContainText(line);
    await expect(tabs.getByRole('tab', { name: tab })).toHaveAttribute('aria-selected', 'true');
    // the line sits under the sub-tabs, inside the page
    const [t, l] = await Promise.all([tabs.boundingBox(), loading.boundingBox()]);
    expect(l!.y).toBeGreaterThan(t!.y + t!.height);
    release();
    await expect(page.getByTestId(done)).toBeVisible();
    await expect(loading).toHaveCount(0);
  });
