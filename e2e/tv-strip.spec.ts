// CK-104 in a real browser: a busy-stretch / road-trip pop-up marks its US national TV games with a "TV" tag on that
// square only; the tag stays when a host hides the results' colours (the gauntlet's "Hide scores" drops the
// data-result fills); hovering the square names the broadcasters. Logic: tests/daystrip.test.tsx.
import { expect, test, type Page } from './fixtures';

const NOW = new Date('2026-11-15T15:00:00Z');
test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

/** Hovers the team's stretch / trip marks until a pop-up has a national TV game; returns the tooltip. */
async function stripWithTv(page: Page) {
  const tip = page.getByTestId('tooltip');
  const marks = page.locator('[data-tip-days][data-tip-games]');
  const n = Math.min(await marks.count(), 30);
  for (let i = 0; i < n; i++) {
    const m = marks.nth(i);
    await m.scrollIntoViewIfNeeded();
    await m.hover();
    await expect(tip.getByTestId('tip-days')).toBeVisible();
    if ((await tip.getByTestId('tip-tv').count()) > 0) return tip;
    await page.mouse.move(5, page.viewportSize()!.height - 5);
    await expect(tip).toHaveCount(0);
  }
  throw new Error('no stretch with a national TV game');
}

for (const hideScores of [false, true]) {
  test(`a stretch pop-up marks its national TV games${hideScores ? ' (results hidden by the host)' : ''} @size`, async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    await page.goto('/calendar/?view=team&layout=list&team=LAL');
    await page.waitForFunction(() => !!document.querySelector('[data-game-id]'));
    if (hideScores) await page.addStyleTag({ content: '.ck-tip-sq[data-result] { background: transparent !important; border-color: #7c4dcc !important; }' });
    const tip = await stripWithTv(page);
    // the tag sits on exactly the national TV days: each tagged day's game has US national broadcasters
    const tagged = await tip.locator('[data-testid="tip-day"]:has([data-testid="tip-tv"])').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.date!));
    const days = await tip.getByTestId('tip-day').count();
    expect(tagged.length).toBeGreaterThan(0);
    expect(tagged.length).toBeLessThan(days + 1);
    const tag = tip.getByTestId('tip-tv').first();
    await expect(tag).toBeVisible();
    await expect(tag).toHaveText('TV');
    // the tag is inside its square's box (top-right corner), the square keeps its size
    const day = tip.locator(`[data-testid="tip-day"][data-date="${tagged[0]}"]`);
    const sq = (await day.locator('.ck-tip-sq').boundingBox())!;
    const t = (await tag.boundingBox())!;
    expect(t.x + t.width).toBeLessThanOrEqual(sq.x + sq.width + 0.5);
    expect(t.y).toBeGreaterThanOrEqual(sq.y - 0.5);
    expect(Math.round(sq.width)).toBe(56);
    // hovering the square names the broadcasters
    await day.locator('.ck-tip-sq').hover();
    await expect(tip.getByTestId('tip-tv-text')).toHaveText(/^National TV: \S/);
    await expect(tip.getByTestId('tip-tv-text')).not.toContainText('NBA TV');
  });
}
