// CK-95 against the built app: the League List never scrolls left–right. Every row (its hover copy button included)
// fits the list's width at the owner's 1920 window and at 1366, on a 13-game night with B2B and stretch chips on both
// sides, and on every other day of the season. Rows stay one line (CK-49).
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'sets its own window sizes');
  await page.clock.setFixedTime(new Date('2026-12-16T15:00:00Z'));
});

const list = (page: Page) => page.locator('[data-testid="league-list"]');

/** The list's widths, its rows' heights, and each row's copy button against the row and its "↗". */
const measure = (page: Page) =>
  list(page).evaluate((l) => ({
    scrollWidth: l.scrollWidth,
    clientWidth: l.clientWidth,
    rows: [...l.querySelectorAll<HTMLElement>('.ck-card')].map((c) => {
      const r = c.getBoundingClientRect();
      const b = c.querySelector(':scope > [data-testid="share-game"]')!.getBoundingClientRect();
      const link = c.querySelector('[data-testid="game-link"]')?.getBoundingClientRect();
      return { id: c.dataset.gameId!, h: r.height, copyInside: b.left >= r.left - 0.5 && b.right <= r.right + 0.5, copyAfterLink: !link || b.left >= link.right - 0.5 };
    }),
  }));

for (const width of [1920, 1366]) {
  test(`${width} wide: a 13-game night with B2B and stretch chips on both sides fits side to side @size`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(`${APP}?view=league&layout=list&date=2027-02-17`);
    await expect(list(page).locator('.ck-card')).toHaveCount(13);
    await expect(page.locator('[data-testid="league-map"]')).toBeVisible(); // the map beside the list
    const m = await measure(page);
    await page.screenshot({ path: `test-output/ck95/${width}.png` });
    expect(m.scrollWidth, JSON.stringify(m)).toBe(m.clientWidth);
    for (const r of m.rows) {
      expect(r.h, r.id).toBeLessThan(60); // one line
      expect(r.copyInside, r.id).toBe(true);
      expect(r.copyAfterLink, r.id).toBe(true);
    }
    // hovering a row shows its copy button and still no sideways scroll
    await list(page).locator('.ck-card').nth(1).hover();
    await expect(list(page).locator('.ck-card').nth(1).locator('> [data-testid="share-game"]')).toHaveCSS('opacity', '1');
    expect(await list(page).evaluate((l) => l.scrollWidth - l.clientWidth)).toBe(0);
  });

  test(`${width} wide: every day of the season fits side to side @size`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(`${APP}?view=league&layout=list&date=2026-10-20`);
    await expect(list(page).locator('.ck-card').first()).toBeVisible();
    const over: string[] = [];
    let days = 0;
    for (let prev = ''; ; ) {
      const day = new URL(page.url()).searchParams.get('date') ?? 'today'; // today is not named (CK-186)
      if (day === prev) break;
      const m = await measure(page);
      days++;
      if (m.scrollWidth !== m.clientWidth || m.rows.some((r) => r.h >= 60 || !r.copyInside || !r.copyAfterLink)) over.push(`${day} ${m.scrollWidth}/${m.clientWidth}`);
      prev = day;
      await page.keyboard.press('ArrowRight');
      await page.waitForURL((u) => (u.searchParams.get('date') ?? 'today') !== prev, { timeout: 2000 }).catch(() => {});
    }
    expect(days).toBeGreaterThan(100);
    expect(over).toEqual([]);
  });
}
