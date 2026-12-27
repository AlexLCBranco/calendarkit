// CK-186 on the public site: the landing page's address names no day while it is today, another day's does.
import { expect, test } from '@playwright/test';

test('a bookmark of the landing page opens on the day it is opened', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date('2026-12-26T15:00:00Z'));
  await page.goto('/calendar/');
  await expect(page).toHaveTitle('League · Today — Hoops Calendar');
  const saved = page.url();
  expect(new URL(saved).searchParams.has('date')).toBe(false);
  await page.getByLabel('Next day').click();
  await expect(page).toHaveTitle('League · Dec 27 — Hoops Calendar');
  expect(new URL(page.url()).searchParams.get('date')).toBe('2026-12-27');
  const next = await context.newPage();
  await next.clock.setFixedTime(new Date('2026-12-28T15:00:00Z'));
  await next.goto(saved);
  await expect(next.getByTestId('day-title')).toHaveText(/28$/);
  await expect(next).toHaveTitle('League · Today — Hoops Calendar');
});
