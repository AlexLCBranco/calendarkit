// CK-176: in one team's lists a game with no score closes up around its "@": the two teams as near to it as a score is on a
// played row, logos and fatigue chips moved in with them; the "@" and every column after it in one place down the list.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { asOf } from './snapshot';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths');
  await asOf(page, '2026-12-18');
  await page.clock.setFixedTime(new Date('2026-12-18T15:00:00Z'));
});

/** Each game row's places, px from the row's left edge. */
const places = (page: Page, rows: string) =>
  page.locator(rows).evaluateAll((cards) =>
    cards.map((c) => {
      const x0 = c.getBoundingClientRect().left;
      const box = (e: Element) => e.getBoundingClientRect();
      const at = box(c.querySelector('.ck-vsat')!);
      const teams = [...c.querySelectorAll('.ck-matchup .ck-team')].map(box);
      const scores = [...c.querySelectorAll('.ck-matchup .ck-score')].map(box);
      const logos = [...c.querySelectorAll('.ck-matchup .ck-logo-backing')].map(box);
      const fats = [...c.querySelectorAll(':scope > .ck-fat')].map(box);
      const near = scores.length ? scores : teams;
      return {
        text: c.textContent,
        played: scores.length === 2,
        at: at.left + at.width / 2 - x0,
        gaps: [at.left - near[0]!.right, near[1]!.left - at.right],
        logoGaps: [teams[0]!.left - logos[0]!.right, logos[1]!.left - teams[1]!.right],
        fatGaps: [logos[0]!.left - fats[0]!.right, fats[1]!.left - logos[1]!.right],
        after: [...c.querySelectorAll(':scope > .ck-row-links, :scope > .ck-tags, :scope.ck-card-trow > .ck-season')].map((e) => Math.round(box(e).left - x0)).join(' '),
        empty: c.querySelectorAll('.ck-score-slot, .ck-ot-slot').length,
      };
    }),
  );

const check = (rows: Awaited<ReturnType<typeof places>>) => {
  const played = rows.filter((r) => r.played);
  const next = rows.filter((r) => !r.played);
  expect(played.length).toBeGreaterThan(1);
  expect(next.length).toBeGreaterThan(1);
  const ref = played[0]!;
  for (const r of rows) {
    expect(Math.abs(r.at - ref.at), `"@" of ${r.text}`).toBeLessThan(0.6);
    expect(r.after, r.text!).toBe(ref.after);
  }
  for (const r of next) {
    expect(r.empty, r.text!).toBe(0);
    for (const k of ['gaps', 'logoGaps', 'fatGaps'] as const) for (const i of [0, 1]) expect(Math.abs(r[k][i]! - ref[k][i]!), `${k} ${i} of ${r.text}`).toBeLessThan(1);
  }
};

test('One team, List: an unplayed game closes up around the "@", which stays in line @size', async ({ page }) => {
  // Brooklyn's December has an overtime game (its "OT" column)
  for (const team of ['BKN', 'DET']) {
    await page.goto(`${APP}?view=team&layout=list&team=${team}`);
    await expect(page.locator('.ck-team-rows > .ck-card').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    check(await places(page, '.ck-team-rows > .ck-card'));
  }
});

test('the two-schedules lists: the same', async ({ page }) => {
  await page.goto(`${APP}?view=matchup&game=0022600388&layout=list`);
  await expect(page.locator('.ck-mlists .ck-card').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const side of ['away', 'home']) check(await places(page, `.ck-mlist-${side} .ck-mlist-game > .ck-card`));
});
