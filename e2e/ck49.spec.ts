// CK-49 against the built app: every League List row is one line and the same height, a national TV game or not; a TV
// game shows a short "TV" pill whose hover names the networks; "↗" and the season-series chip stay at the line's right end.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only');
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
});

/** Every row of the day on show: its height, its TV pill's text, and where ↗ and the series chip sit against the row. */
const rows = (page: Page) =>
  page.locator('[data-testid="league-list"] .ck-card').evaluateAll((cards) =>
    cards.map((c) => {
      const r = c.getBoundingClientRect();
      const right = (sel: string) => {
        const el = c.querySelector(sel);
        return el ? r.right - el.getBoundingClientRect().right : undefined;
      };
      const tv = c.querySelector<HTMLElement>('[data-testid="tv-badge"]');
      return { id: (c as HTMLElement).dataset.gameId!, h: Math.round(r.height), tv: tv?.textContent?.trim(), tip: tv?.dataset.tip, link: right('[data-testid="game-link"]'), series: right('[data-testid="series-chip"]') };
    }),
  );

test('a week of nights: every row one line, the same height; TV games show a short pill; ↗ and the series chip at the right end', async ({ page }) => {
  let tvRows = 0;
  for (let d = 9; d <= 15; d++) {
    const date = `2026-11-${String(d).padStart(2, '0')}`;
    await page.goto(`${APP}?view=league&layout=list&date=${date}`);
    await expect(page.locator('[data-testid="league-list"] .ck-card').first()).toBeVisible();
    const all = await rows(page);
    const heights = new Set(all.map((r) => r.h));
    expect([...heights], `${date} ${JSON.stringify(all.map((r) => [r.id.slice(-3), r.h, r.link, r.tv]))}`).toHaveLength(1);
    expect(Math.max(...heights), date).toBeLessThan(60); // one line
    for (const r of all.filter((x) => x.tip)) {
      tvRows++;
      expect(r.tv, `${date} ${r.id}`).toBe('TV');
    }
    // ↗ ends every row at one x; the series chip just before it, also at one x
    const links = new Set(all.map((r) => Math.round(r.link ?? -1)));
    expect(links.size, `${date} ${JSON.stringify(all.map((r) => [r.id.slice(-3), r.h, r.link, r.tv]))}`).toBe(1);
    const series = new Set(all.filter((r) => r.series !== undefined).map((r) => Math.round(r.series!)));
    expect(series.size, date).toBeLessThanOrEqual(1);
  }
  expect(tvRows).toBeGreaterThan(0);
});

test('hovering the TV pill names the networks in full', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=list&date=2026-11-11`);
  const pill = page.locator('[data-testid="league-list"] [data-testid="tv-badge"]').first();
  await expect(pill).toBeVisible();
  await page.screenshot({ path: `test-output/ck49/${test.info().project.name}-2026-11-11.png` });
  await expect(pill).toHaveText('TV');
  const tip = (await pill.getAttribute('data-tip'))!;
  expect(tip.length).toBeGreaterThan(2);
  await pill.hover();
  await expect(page.getByTestId('tooltip')).toContainText(tip.split(' · ')[0]!);
  // the TV green stays (the pill's text and edge)
  expect(await pill.evaluate((p) => [getComputedStyle(p).color, getComputedStyle(p).borderTopColor])).toEqual(['rgb(63, 182, 139)', 'rgb(63, 182, 139)']);
});

test("a row's hover copy button covers neither ↗ nor the map (v1.104.1 put it over the map's edge at 1920)", async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=list&date=2026-11-02`);
  await expect(page.locator('[data-testid="league-map"] .ck-map-svg')).toBeVisible();
  const card = page.locator('[data-testid="league-list"] .ck-card').first();
  await card.hover();
  await expect(card.locator('> [data-testid="share-game"]')).toHaveCSS('opacity', '1');
  const r = await page.evaluate(() => {
    const map = document.querySelector('[data-testid="league-map"]')!.getBoundingClientRect();
    return [...document.querySelectorAll<HTMLElement>('[data-testid="league-list"] .ck-card')].map((c) => {
      const b = c.querySelector(':scope > [data-testid="share-game"]')!.getBoundingClientRect();
      const l = c.querySelector('[data-testid="game-link"]')!.getBoundingClientRect();
      return { id: c.dataset.gameId, overLink: b.left < l.right && b.right > l.left && b.top < l.bottom && b.bottom > l.top, pastMap: b.right - map.left, w: b.width };
    });
  });
  for (const x of r) {
    expect(x.overLink, x.id).toBe(false);
    expect(x.pastMap, x.id).toBeLessThanOrEqual(0);
    expect(x.w, x.id).toBeGreaterThan(0);
  }
});
