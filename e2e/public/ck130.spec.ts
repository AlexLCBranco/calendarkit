// CK-130: "Add to my calendar" in a game's menu, on a Slate card and in a list row; the link and the file it gives.

import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const DAY = '2026-12-22';
async function open(page: Page, url: string) {
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await page.goto(`/calendar/${url}`);
  await expect(page.getByTestId('top-bar')).toBeVisible();
}
async function check(page: Page) {
  await page.getByTestId('add-to-calendar').click();
  const u = new URL((await page.getByTestId('add-google').getAttribute('href'))!);
  expect(u.host).toBe('calendar.google.com');
  expect(u.searchParams.get('text')).toMatch(/^\w.+ @ \w.+$/);
  expect(u.searchParams.get('dates')).toMatch(/^2026122[23]T\d{6}Z\/2026122[23]T\d{6}Z$/);
  expect(u.searchParams.get('location')).toBeTruthy();
  const got = page.waitForEvent('download');
  await page.getByTestId('add-ics').click();
  const file = await got;
  expect(file.suggestedFilename()).toMatch(/-2026-12-22\.ics$/);
  const ics = readFileSync(await file.path(), 'utf8');
  expect(ics).toContain(`SUMMARY:${u.searchParams.get('text')}`);
  expect(ics).toContain(`DTSTART:${u.searchParams.get('dates')!.split('/')[0]}`);
}

test('a Slate card: its menu has the entry, with the link and the file', async ({ page }) => {
  await open(page, `?view=league&layout=slate&date=${DAY}`);
  await page.getByTestId('game-menu').first().click();
  await check(page);
});

test('a list row: its Share menu has the entry, the keyboard reaches it', async ({ page }) => {
  await open(page, `?view=league&layout=list&date=${DAY}`);
  const button = page.getByTestId('share-game').first();
  await button.focus();
  await page.keyboard.press('ArrowDown');
  const menu = page.getByTestId('share-game-menu');
  await expect(menu.getByTestId('share-game-link')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByTestId('add-to-calendar')).toBeFocused();
  await check(page);
});
