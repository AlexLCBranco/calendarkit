// CK-114: no "⧉ Pop out live scores" button (CK-23) and no "⏱ Countdown" button (CK-22) on any screen, nor in the
// kit's Slate (the gauntlet's widget); the Slate header's Underdog link sits where the Countdown was, no gap; the
// cards and lists still show the scores. The browser is given Document Picture-in-Picture, so the old pop-out button
// (shown only where that exists) would have been there.
import { expect, test } from './fixtures';
import { APP } from './app';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'once, at desktop size');
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
  await page.addInitScript(() => {
    (window as unknown as { documentPictureInPicture: unknown }).documentPictureInPicture = { requestWindow: () => new Promise(() => {}) };
  });
  await page.route('**/api/odds**', (r) => r.fulfill({ json: { date: '2026-11-15', games: {} } }));
});

const GONE = '[data-testid="live-popout"], [data-testid="slate-countdown"], .ck-slate-countdown-link';
const SCREENS = [
  `?view=league&layout=slate&date=2026-11-15`,
  `?view=league&layout=slate&date=2026-11-02`,
  `?view=league&layout=list&date=2026-11-02`,
  `?view=league`,
  `?view=team&layout=calendar&team=BOS`,
  `?view=team&layout=list&team=BOS`,
  `?view=standings`,
  `?view=cup&cup=bracket`,
  `slate.html?date=2026-11-16&copy=1`,
  `slate.html?date=2026-11-16`,
];

test('neither button on any screen, and no text naming them @size', async ({ page }) => {
  for (const s of SCREENS) {
    await page.goto(`${APP}${s}`);
    await expect(page.locator('[data-testid="top-bar"], .ck-slate-card').first(), s).toBeVisible();
    await expect(page.locator(GONE), s).toHaveCount(0);
    const text = await page.locator('body').innerText();
    expect(text, s).not.toContain('Pop out live scores');
    expect(text, s).not.toContain('⏱ Countdown');
  }
});

test('the Slate header: Underdog right after the label, no gap where the Countdown was @size', async ({ page }) => {
  for (const url of [`${APP}?view=league&layout=slate&date=2026-11-16`, `${APP}slate.html?date=2026-11-16&copy=1`]) {
    await page.goto(url);
    const header = page.getByTestId('slate-header').first();
    const link = header.getByTestId('underdog-link');
    await expect(link, url).toBeVisible();
    // the link's left neighbour is the label (or the big-day label beside it), 10 px off as the Countdown pill was
    const gap = await link.evaluate((a) => {
      const prev = [...a.parentElement!.children].slice(0, [...a.parentElement!.children].indexOf(a)).filter((e) => e.getBoundingClientRect().width > 0).at(-1)!;
      return a.getBoundingClientRect().left - prev.getBoundingClientRect().right;
    });
    expect(gap, url).toBeGreaterThanOrEqual(4);
    expect(gap, url).toBeLessThanOrEqual(12);
  }
});

test('cards and lists still show the scores of played games @size', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate&date=2026-11-02`);
  await expect(page.locator('.ck-slate-card').first()).toBeVisible();
  expect(await page.locator('.ck-slate-card a.ck-score-link').count()).toBeGreaterThan(0);
  await page.goto(`${APP}?view=league&layout=list&date=2026-11-02`);
  await expect(page.locator('a.ck-score-link').first()).toBeVisible();
  expect(await page.locator('a.ck-score-link').first().innerText()).toMatch(/\d/);
});
