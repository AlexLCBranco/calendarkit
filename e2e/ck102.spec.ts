// CK-102: the travel map easier to read, in a real browser. WAS @ BOS on 2026-12-16 (both teams in Boston since the
// 14th, WAS home to Washington next): one "already here" label, "394 mi" on the leg, then 634 km after Options →
// Distances: km (the map, its table and the legend; remembered after a reload); the time zones named along the top.

import { expect, test } from './fixtures';

const desktop = (p: string) => p === 'desktop' || p === 'desktop-xl';
test.beforeEach(({}, info) => test.skip(!desktop(info.project.name), 'the League map: desktop widths'));

test('WAS @ BOS: one "already here" label, 394 mi → 634 km, time zones named @size', async ({ page }, info) => {
  await page.clock.setFixedTime(new Date('2026-12-16T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=list&date=2026-12-16');
  const map = page.getByTestId('league-map');
  await expect(map.locator('.ck-map-svg')).toBeVisible();
  // nothing focused: the whole map, the four zones along the top
  await page.mouse.move(2, 2);
  await expect(map.getByTestId('map-zone')).toHaveText(['PT', 'MT', 'CT', 'ET']);

  const card = page.locator('[data-testid="league-list"] .ck-card[data-game-id]').filter({ hasText: 'WAS' }).filter({ hasText: 'BOS' });
  await card.locator('.ck-time').click();
  await page.mouse.move(2, 2);
  await expect(map).toHaveAttribute('data-pinned', '');
  await expect(map.locator('.ck-map-label', { hasText: 'already here' })).toHaveCount(1);
  const here = map.locator('.ck-map-label', { hasText: 'already here' });
  // one line on a wide map, two on a narrow one: the words are the same
  expect((await here.innerText()).replace(/\s+/g, ' ')).toContain('WAS and BOS already here since Mon, Dec 14');
  await page.waitForTimeout(400); // the zoom's transition
  // inside the map, whole
  const [lb, mb] = [(await here.boundingBox())!, (await map.locator('.ck-map-box').boundingBox())!];
  expect(lb.x).toBeGreaterThanOrEqual(mb.x);
  expect(lb.x + lb.width).toBeLessThanOrEqual(mb.x + mb.width + 0.5);
  await expect(map.locator('.ck-map-label', { hasText: /stay/ })).toHaveCount(0);
  await expect(map.locator('[data-dist]')).toHaveText(['394 mi']);
  await expect(map.getByTestId('map-zone')).toHaveText(['ET']);
  // the table keeps its rows
  await expect(map.getByTestId('map-panel').locator('[data-leg="prev"]')).toHaveCount(2);
  await expect(map.getByTestId('map-panel')).toContainText('394 mi');
  await page.waitForTimeout(400); // the zoom's transition
  await map.screenshot({ path: `test-output/ck102/${info.project.name}-mi.png` });

  // Options → Distances: km
  await page.getByTestId('options-button').click();
  await page.getByRole('radio', { name: 'km' }).check();
  await expect(map.locator('[data-dist]')).toHaveText(['634 km']);
  await expect(map.getByTestId('map-panel')).toContainText('634 km');
  await expect(map.getByTestId('map-panel')).not.toContainText(' mi');
  await expect(map.getByTestId('map-unit-note')).toHaveText('straight-line km');
  await page.keyboard.press('Escape');
  await page.mouse.move(2, 2);
  await map.screenshot({ path: `test-output/ck102/${info.project.name}-km.png` });

  // remembered
  await page.reload();
  await card.locator('.ck-time').click(); // pinned: stays while Options is open
  await expect(map.locator('[data-dist]')).toHaveText(['634 km']);
  await page.getByTestId('options-button').click();
  await expect(page.getByRole('radio', { name: 'km' })).toBeChecked();
  await page.getByRole('radio', { name: 'miles' }).check();
  await expect(map.locator('[data-dist]')).toHaveText(['394 mi']);
});

test('zoomed days: "miles since last game" follows Distances too', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T15:00:00Z'));
  await page.goto('/calendar/?view=team&layout=calendar&team=BOS&zoom=2026-12-13..2026-12-14');
  const trip = page.locator('[data-testid="stretch-card"][data-date="2026-12-14"]').getByTestId('zoom-miles');
  const mi = Number(await trip.getAttribute('data-miles'));
  expect(mi).toBeGreaterThan(100); // Brooklyn → Boston
  await expect(trip).toContainText(`${mi} mi`);
  await page.getByTestId('options-button').click();
  await page.getByRole('radio', { name: 'km' }).check();
  await expect(trip).toContainText(`${Math.round(mi * 1.609344)} km`);
  await page.getByRole('radio', { name: 'miles' }).check();
  await expect(trip).toContainText(`${mi} mi`);
});

test('Spots: the travel column and the "1,000+ miles" chip follow Distances', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T15:00:00Z'));
  await page.goto('/calendar/?view=league&layout=spots&date=2026-12-16');
  await expect(page.getByTestId('spots-table')).toBeVisible();
  const cells = page.locator('[data-testid="spot-row"] .ck-spots-miles');
  const miles = (await cells.allInnerTexts()).map((t) => t.trim()).filter((t) => / mi$/.test(t));
  expect(miles.length).toBeGreaterThan(3);
  const chip = page.getByTestId('spot-chip-miles');
  await expect(chip).toContainText('1,000+ miles since last game');
  await page.getByTestId('options-button').click();
  await page.getByRole('radio', { name: 'km' }).check();
  const km = (n: string) => `${Math.round(Number(n.replace(/\D/g, '')) * 1.609344).toLocaleString('en-US')} km`;
  await expect.poll(async () => (await cells.allInnerTexts()).map((t) => t.trim()).filter((t) => / km$/.test(t))).toEqual(miles.map(km));
  await expect(chip).toContainText('1,609+ km since last game');
  await page.getByRole('radio', { name: 'miles' }).check();
  await expect(chip).toContainText('1,000+ miles since last game');
});
