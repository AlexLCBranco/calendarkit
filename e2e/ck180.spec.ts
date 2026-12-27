// CK-180: in the All teams Grid every second team's row is a band a shade lighter, so a row can be followed across.

import { expect, test, type Page } from './fixtures';
import { copyViewButton } from './shareMenu';
import { asOf } from './snapshot';

const OWNER = { width: 1900, height: 870 };
const BAND = 'rgb(25, 29, 37)';
const NONE = 'rgba(0, 0, 0, 0)';

async function open(page: Page, date: string) {
  await page.setViewportSize(OWNER);
  await page.clock.setFixedTime(new Date(`${date}T15:00:00Z`));
  await asOf(page, date);
  await page.goto(`/calendar/?view=league&layout=grid&date=${date}`);
  await expect(page.locator('.ck-lgrid [data-team]')).toHaveCount(30);
}
const bgs = (page: Page) => page.locator('.ck-lgrid-table [data-team]').evaluateAll((rows) => rows.map((r) => getComputedStyle(r).backgroundColor));
const light = (rgb: string) => rgb.match(/\d+/g)!.slice(0, 3).reduce((s, n) => s + Number(n), 0);

test('CK-180: the 2nd, 4th, 6th … row is a lighter band from the logo to the Games number; a second night is the same yellow on both; the row under the pointer is stronger', async ({ page }) => {
  await open(page, '2026-12-24');
  await page.mouse.move(5, 5);
  expect(await bgs(page)).toEqual(Array.from({ length: 30 }, (_, i) => (i % 2 ? BAND : NONE)));
  // the band runs under the whole row
  const [row, team, n] = await page.evaluate(() => ['', ' .ck-lgrid-team', ' .ck-lgrid-n'].map((s) => document.querySelector(`.ck-lgrid-alt${s}`)!.getBoundingClientRect()).map((r) => [r.left, r.right]));
  expect(row![0]).toBeLessThanOrEqual(team![0]!);
  expect(row![1]).toBeGreaterThanOrEqual(n![1]!);
  // … and shows through the days off
  expect(await page.evaluate(() => [...new Set([...document.querySelectorAll('.ck-lgrid-table .ck-lgrid-cell')].map((e) => getComputedStyle(e).backgroundColor))])).toEqual([NONE]);
  // the games' own colours do not follow the band
  const colours = (cls: string) =>
    page.evaluate((cls) => [0, 1].map((odd) => [...new Set([...document.querySelectorAll('.ck-lgrid-table [data-team]')].filter((_, i) => i % 2 === odd).flatMap((r) => [...r.querySelectorAll(cls)]).map((e) => getComputedStyle(e).backgroundColor))]), cls);
  for (const cls of ['.ck-gcell-n2', '.ck-gcell-away:not(.ck-gcell-n2)', '.ck-gcell-home:not(.ck-gcell-n2)']) {
    const [plain, band] = await colours(cls);
    expect(plain, cls).toHaveLength(1);
    expect(band, cls).toEqual(plain);
  }
  // the row under the pointer, with and without a band
  for (const i of [2, 3]) {
    await page.locator('.ck-lgrid-table [data-team]').nth(i).locator('.ck-lgrid-n').hover();
    const all = await bgs(page);
    expect(light(all[i]!), all[i]).toBeGreaterThan(light(BAND) + 40);
    expect(all.filter((c) => c === all[i])).toHaveLength(1);
  }
  await page.screenshot({ path: 'test-output/ck180/hover.png' });
  await page.mouse.move(5, 5);
  await page.screenshot({ path: 'test-output/ck180/grid.png' });
});

test('CK-180: the copied picture has the 15 bands too', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, '2026-12-24');
  const copy = await copyViewButton(page);
  await copy.click();
  await expect(copy).toHaveAttribute('data-state', 'copied', { timeout: 60_000 });
  const bands = await page.evaluate(async () => {
    const item = (await navigator.clipboard.read()).find((i) => i.types.includes('image/png'))!;
    const img = await createImageBitmap(await item.getType('image/png'));
    const c = new OffscreenCanvas(img.width, img.height).getContext('2d')!;
    c.drawImage(img, 0, 0);
    // down the picture, just inside the right end of the rows (its margin is 12 px, CAPTURE_PAD): beside the Games number
    const at = document.querySelector('.ck-lgrid-n')!.closest('.ck-root')!.getBoundingClientRect().width;
    const x = Math.round((img.width / (at + 2 * 12)) * (12 + at - 6));
    const d = c.getImageData(x, 0, 1, img.height).data;
    let n = 0;
    let on = false;
    for (let y = 0; y < img.height; y++) {
      const hit = Math.abs(d[y * 4]! - 25) < 3 && Math.abs(d[y * 4 + 1]! - 29) < 3 && Math.abs(d[y * 4 + 2]! - 37) < 3;
      if (hit && !on) n++;
      on = hit;
    }
    return n;
  });
  expect(bands).toBe(15);
});
