// CK-151: a team's week or cut stretch has a summary line in its title, its route on a map under the cards, and its own
// entry in the "1 week · 2 weeks · Month" switch, whose ✕ goes back. GSW, 13 to 26 Dec 2026 (see ck150); BOS, 20 to 30
// Dec: a homestand, then Chicago.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function open(page: Page, search: string) {
  await page.clock.setFixedTime(new Date('2026-12-16T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&${search}`);
  await expect(page.locator('.ck-stretch [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const scroll = (page: Page) => page.evaluate(() => [Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight), Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)]);
/** Labels of the route map that touch each other, or run out of its frame. */
const badLabels = (page: Page) =>
  page.getByTestId('stretch-map').evaluate((m) => {
    const f = m.querySelector('.ck-map-box')!.getBoundingClientRect();
    const ls = [...m.querySelectorAll<HTMLElement>('.ck-map-label:not(.ck-map-city)')].map((e) => ({ t: e.textContent, r: e.getBoundingClientRect() }));
    const out = ls.filter(({ r }) => r.left < f.left - 1 || r.right > f.right + 1 || r.top < f.top - 1 || r.bottom > f.bottom + 1).map((l) => `out: ${l.t}`);
    ls.forEach((a, i) => ls.slice(i + 1).forEach((b) => a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1 && out.push(`${a.t} / ${b.t}`)));
    return out;
  });

test('a zoomed stretch has its entry in the switch, "Month" is not lit, and ✕ returns to the month @size', async ({ page }) => {
  await open(page, 'team=BOS&zoom=2026-12-20..2026-12-30');
  const entry = page.getByTestId('span-zoom');
  await expect(entry).toHaveText('Dec 20 – 30✕');
  await expect(page.getByRole('tablist', { name: 'Span' }).locator('[aria-selected="true"]')).toHaveCount(0);
  // in the switch: right beside "Month", on its line, over nothing else
  const [month, e, date] = await Promise.all([page.getByRole('tab', { name: 'Month' }).boundingBox(), entry.boundingBox(), page.getByTestId('zoom-range').boundingBox()]);
  expect(Math.abs(e!.x - (month!.x + month!.width))).toBeLessThan(3);
  expect(Math.abs(e!.y + e!.height / 2 - (month!.y + month!.height / 2))).toBeLessThan(3);
  expect(date!.x + date!.width).toBeLessThan((await page.getByRole('tablist', { name: 'Layout' }).boundingBox())!.x);
  expect(await scroll(page)).toEqual([0, 0]);
  await page.getByTestId('span-zoom-close').click();
  await expect(page.getByTestId('zoom-view')).toHaveCount(0);
  await expect(entry).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Month' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('team-month-head')).toContainText('December 2026');
  await expect(page).not.toHaveURL(/zoom=/);
});

test('cut from 1 week, ✕ goes back to the week; "Month" goes to the month', async ({ page }) => {
  await open(page, 'team=GSW&span=1w&on=2026-12-14&zoom=2026-12-14..2026-12-16');
  await expect(page.getByTestId('span-zoom-close')).toHaveAttribute('title', 'Back to week');
  await page.getByTestId('span-zoom-close').click();
  await expect(page.getByRole('tab', { name: '1 week' })).toHaveAttribute('aria-selected', 'true');
  await page.goBack();
  await expect(page.getByTestId('span-zoom')).toBeVisible();
  await page.getByRole('tab', { name: 'Month' }).click();
  await expect(page.getByTestId('span-zoom')).toHaveCount(0);
  await expect(page.getByTestId('team-month-head')).toBeVisible();
});

test('the title sums the days up: the cards and strips on show, in miles or km @size', async ({ page }) => {
  await open(page, 'team=BOS&zoom=2026-12-20..2026-12-30');
  await expect(page.getByTestId('zoom-title')).toHaveText('BOS · Dec 20 – 30 · 11 days · 5 games · 4 home, 1 away · 851 miles · 6 days off');
  expect(await page.getByTestId('zoom-title').evaluate((e) => e.getBoundingClientRect().right <= window.innerWidth && e.getClientRects().length === 1)).toBe(true);
  await open(page, 'team=GSW&on=2026-12-14&span=2w');
  const miles = await page.getByTestId('zoom-miles').evaluateAll((es) => es.reduce((n, e) => n + Number((e as HTMLElement).dataset.miles), 0));
  const cards = await page.getByTestId('stretch-card').count();
  await expect(page.getByTestId('zoom-title')).toContainText(`GSW · Dec 13 – 26 · 14 days · ${cards} games · `);
  await expect(page.getByTestId('zoom-title')).toContainText(` · ${miles.toLocaleString('en-US')} miles · ${14 - cards} days off`);
});

test('the route under the cards: a trip per leg, the title\'s miles, readable labels, no page scroll @size', async ({ page }) => {
  for (const span of ['1w', '2w']) {
    await open(page, `team=GSW&on=2026-12-14&span=${span}`);
    const map = page.getByTestId('stretch-map');
    await expect(map).toBeVisible();
    await expect(map).toHaveCount(1);
    const legs = await map.getByTestId('route-leg').evaluateAll((es) => es.map((e) => (e as SVGElement).dataset));
    expect(legs.map((l) => l.to).slice(0, 3)).toEqual(['Memphis', 'Indianapolis', 'Toronto']);
    await expect(map.getByTestId('route-miles')).toHaveCount(legs.length);
    const [rows, box] = await Promise.all([page.locator('.ck-stretch').boundingBox(), map.boundingBox()]);
    expect(box!.y).toBeGreaterThanOrEqual(rows!.y + rows!.height);
    expect(await badLabels(page), span).toEqual([]);
    // a window too narrow for the map and the trip's words has those under it (CK-195): the page then scrolls down to them
    const under = (await page.locator('.ck-trip').getAttribute('data-place')) === 'under';
    const [down, side] = await scroll(page);
    expect([under ? 0 : down, side]).toEqual([0, 0]);
  }
  // days in one arena: the place marked, no trip
  await open(page, 'team=BOS&zoom=2026-12-23..2026-12-28');
  await expect(page.getByTestId('zoom-title')).toContainText('3 home · no travel');
  await expect(page.getByTestId('stretch-map').getByTestId('route-stop')).toHaveText(/^BostonDec 23, 25, 28$/);
  await expect(page.getByTestId('route-leg')).toHaveCount(0);
});
