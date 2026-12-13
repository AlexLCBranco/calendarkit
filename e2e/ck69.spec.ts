// CK-69 against the built app: a neutral-court game writes "N" where the "@" is (the Cup Championship on the Slate,
// a Global Game in the League List), with its own tooltip; a game with a home team keeps its "@".
import { expect, test } from './fixtures';
import { APP } from './app';

const TIP = 'Neutral court: nobody is at home';
const FINAL = '0062600001'; // SAS – BOS, Hinkle Fieldhouse, 2026-12-11 (the snapshot's Cup Championship)
const MEXICO = '0022600189'; // DEN – IND, Arena CDMX, 2026-11-07

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'once, at the whiteboard size');
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
});

test('the Cup Championship Slate card shows "N" and no "@"', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate&date=2026-12-11`);
  const card = page.locator(`.ck-slate-card[data-game-id="${FINAL}"]`);
  await expect(card).toBeVisible();
  const at = card.locator('.ck-slate-row[data-side="home"] .ck-slate-at');
  await expect(at).toHaveText('N');
  await expect(at).toHaveAttribute('title', TIP);
  await expect(card.locator('.ck-slate-at', { hasText: '@' })).toHaveCount(0);
  // the venue chip stays
  await expect(card.getByTestId('venue-neutral')).toContainText('Hinkle Fieldhouse');
});

test('a Global Game in the League List shows "N"; the other games of the night keep "@"', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=list&date=2026-11-07`);
  const row = page.locator(`[data-game-id="${MEXICO}"] .ck-vsat`).first();
  await expect(row).toHaveText('N');
  await expect(row).toHaveAttribute('title', TIP);
  const others = page.locator(`[data-game-id]:not([data-game-id="${MEXICO}"]) .ck-vsat`);
  expect(await others.count()).toBeGreaterThan(0);
  for (const t of await others.allTextContents()) expect(t.trim()).toBe('@');
});

test('a Slate card with a home team keeps its "@"', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate&date=2026-11-15`);
  const at = page.locator('.ck-slate-card .ck-slate-row[data-side="home"] .ck-slate-at').first();
  await expect(at).toHaveText('@');
  await expect(at).not.toHaveAttribute('title', TIP);
});
