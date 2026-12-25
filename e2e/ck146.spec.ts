// CK-146 / CK-147 in a real browser: the League map as tall as the list with its key right under it; the key without
// the travel lines until a game is hovered; nothing said about a clock that doesn't move; an underlined tricode says
// why; the map on screen with the list; the team's colour only on its name.

import { expect, test, type Page } from './fixtures';

const desktop = (p: string) => p === 'desktop' || p === 'desktop-xl';
test.beforeEach(({}, info) => test.skip(!desktop(info.project.name), 'the maps: desktop widths'));

const DAY = '2026-12-23';
async function open(page: Page) {
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(`/calendar/?view=league&layout=list&date=${DAY}`);
  await expect(page.getByTestId('league-map').locator('.ck-map-svg')).toBeVisible();
  await page.mouse.move(2, 2);
}
const rowOf = (page: Page, a: string, b: string) => page.locator('[data-testid="league-list"] .ck-card[data-game-id]').filter({ hasText: a }).filter({ hasText: b });

test("the owner's window: the map and its key end with the list, hovering a game moves neither", async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'sets its own window');
  await page.setViewportSize({ width: 1905, height: 870 });
  await open(page);
  const boxes = () => page.evaluate(() => Object.fromEntries(['.ck-league-list', '.ck-map', '.ck-map-box', '.ck-map-legend'].map((s) => { const r = document.querySelector(s)!.getBoundingClientRect(); return [s, { top: r.top, bottom: r.bottom }]; })));
  const idle = await boxes();
  expect(Math.abs(idle['.ck-map']!.bottom - idle['.ck-league-list']!.bottom)).toBeLessThanOrEqual(2);
  expect(idle['.ck-map-legend']!.top - idle['.ck-map-box']!.bottom).toBeLessThanOrEqual(10);
  await rowOf(page, 'OKC', 'NOP').locator('.ck-time').hover();
  await expect(page.getByTestId('map-panel')).toBeVisible();
  const focused = await boxes();
  expect(focused['.ck-map-legend']).toEqual(idle['.ck-map-legend']);
  // every key on its lines, none cut off
  const cut = await page.getByTestId('map-legend').evaluate((e) => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]);
  expect(Math.max(...cut)).toBeLessThanOrEqual(0);
});

test('nothing hovered: no line keys; a hovered game adds them, its legs without a clock change say nothing of it', async ({ page }) => {
  await open(page);
  const key = page.getByTestId('map-legend');
  await expect(key.getByTestId('map-key-b2b')).toBeVisible();
  await expect(key.getByTestId('map-key-plain')).toBeVisible();
  await expect(key.locator('.ck-key-line')).toHaveCount(0);
  await expect(key.getByTestId('map-key-stretch')).toContainText('in a packed stretch: 3 games in 4 days');
  await rowOf(page, 'OKC', 'NOP').locator('.ck-time').hover();
  await expect(key.locator('.ck-key-line')).toHaveCount(4);
  const panel = page.getByTestId('map-panel');
  await expect(panel).not.toContainText('TZ');
  for (const leg of await panel.locator('[data-tz]').all()) {
    const tz = await leg.getAttribute('data-tz');
    if (tz === 'none') await expect(leg).not.toContainText('clock');
    else await expect(leg).toContainText(`clock ${tz}`);
  }
  // the colour is on the team's name; its lines are the page's own text colour
  const color = (sel: string) => panel.locator(sel).first().evaluate((e) => getComputedStyle(e).color);
  expect(await color('.ck-tv-tri')).toBe('rgb(255, 122, 184)');
  expect(await color('.ck-tv-row')).toBe(await page.locator('body').evaluate((e) => { const s = document.createElement('span'); s.style.color = 'var(--ck-text)'; document.querySelector('.ck-root')!.append(s); const c = getComputedStyle(s).color; s.remove(); return c || getComputedStyle(e).color; }));
  await page.mouse.move(2, 2);
  await expect(key.locator('.ck-key-line')).toHaveCount(0);
});

test('an underlined tricode says why on hover', async ({ page }) => {
  await open(page);
  const tri = page.getByTestId('league-list').locator('.ck-fm-tif').first();
  await tri.hover();
  await expect(page.getByRole('tooltip')).toContainText(/\d games in \d+ days/);
});

test('the map is there as soon as the list is', async ({ page }) => {
  // the map's file is asked for before the schedule has arrived, not after the list is drawn
  let mapAsked = 0;
  let scheduleSent = 0;
  await page.route('**/data/schedule.json*', async (r) => {
    await new Promise((ok) => setTimeout(ok, 1500));
    scheduleSent = Date.now();
    await r.continue();
  });
  page.on('request', (r) => /LeagueMap-.*\.js/.test(r.url()) && (mapAsked ||= Date.now()));
  await page.goto('/calendar/?view=league&layout=list');
  await expect(page.locator('.ck-map-svg')).toBeVisible();
  expect(mapAsked).toBeGreaterThan(0);
  expect(mapAsked).toBeLessThan(scheduleSent);
});

test('Spots: a leg across time zones says "clock +1h", in words @size', async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(`/calendar/?view=league&layout=spots&date=${DAY}`);
  const tz = page.locator('.ck-spots-tz');
  await expect(tz.first()).toBeVisible();
  for (const t of await tz.allInnerTexts()) expect(t.trim()).toMatch(/^clock [+−]\d(\.5)?h$/);
  await expect(page.locator('[data-tip*="clock none"]')).toHaveCount(0);
  const over = await page.getByTestId('spots-table').evaluate((e) => e.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
});
