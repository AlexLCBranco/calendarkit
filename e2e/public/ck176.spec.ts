// CK-176 is on both sites: on the public one (tricode badges) an unplayed game in a team's list has no empty slots either.
import { expect, test } from '@playwright/test';
import { asOf } from '../snapshot';

test('an unplayed game\'s teams sit beside the "@", in line with the played games\' "@"', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await asOf(page, '2026-12-18');
  await page.clock.setFixedTime(new Date('2026-12-18T15:00:00Z'));
  await page.goto('/calendar/?view=team&layout=list&team=BKN');
  await expect(page.locator('.ck-team-rows > .ck-card-closed').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const rows = await page.locator('.ck-team-rows > .ck-card').evaluateAll((cs) =>
    cs.map((c) => {
      const at = c.querySelector('.ck-vsat')!.getBoundingClientRect();
      const near = [...c.querySelectorAll(c.querySelector('.ck-score') ? '.ck-score' : '.ck-matchup .ck-team')].map((e) => e.getBoundingClientRect());
      return { played: !!c.querySelector('.ck-score'), at: Math.round(at.left), gaps: [at.left - near[0]!.right, near[1]!.left - at.right].map(Math.round).join(' ') };
    }),
  );
  expect(new Set(rows.map((r) => r.played)).size).toBe(2);
  expect(new Set(rows.map((r) => r.at)).size).toBe(1);
  expect(new Set(rows.map((r) => r.gaps)).size).toBe(1);
});
