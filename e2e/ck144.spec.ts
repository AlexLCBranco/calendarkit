// CK-144: in the week strip above the league list the selected day is a filled cell of its neighbours' size.
import { expect, test } from './fixtures';
import { APP } from './app';

test('the selected day is a filled cell, the same size as the others @size', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-15T15:00:00Z'));
  for (const day of ['2026-12-15', '2026-12-16']) {
    await page.goto(`${APP}?view=league&layout=list&date=${day}`);
    const cells = page.locator('.ck-league-list .ck-strip-day');
    await expect(cells).toHaveCount(7);
    await page.mouse.move(2, 2);
    const all = await cells.evaluateAll((cs) =>
      cs.map((c) => {
        const r = c.getBoundingClientRect();
        const s = getComputedStyle(c);
        return { on: c.getAttribute('aria-selected') === 'true', date: (c as HTMLElement).dataset.date, w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.y), radius: s.borderRadius, shadow: s.boxShadow, bg: s.backgroundColor, num: getComputedStyle(c.querySelector('.ck-strip-num')!).color };
      }),
    );
    const on = all.filter((c) => c.on);
    expect(on.map((c) => c.date)).toEqual([day]);
    const shape = ({ w, h, y, radius, shadow }: (typeof all)[number]) => ({ w, h, y, radius, shadow });
    for (const c of all) expect(shape(c), c.date).toEqual(shape(on[0]!));
    expect(on[0]).toMatchObject({ radius: '8px', shadow: 'none', bg: 'rgb(78, 161, 255)', num: 'rgb(11, 18, 32)' });
    expect(new Set(all.filter((c) => !c.on).map((c) => c.bg))).toEqual(new Set(['rgba(0, 0, 0, 0)']));
  }
});
