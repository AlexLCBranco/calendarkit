// CK-192: a finished game's Slate card says when it started, in the time's place, smaller and grey; the card and its
// strip keep their sizes. The site's Slate page and the whiteboard's widget, which draw the same card.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';
import { asOf } from './snapshot';

const DAY = '2026-11-02'; // 15 games, all played

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(new Date('2026-12-26T15:00:00Z'));
});

const cards = (page: Page) =>
  page.locator('.ck-slate-card').evaluateAll((cs) =>
    cs.map((c) => {
      const time = c.querySelector<HTMLElement>('[data-testid="slate-began"], [data-testid="tipoff"]');
      const line = c.querySelector('.ck-slate-status')!;
      const [box, strip, l] = [c, c.querySelector('.ck-slate-strip')!, line].map((e) => e.getBoundingClientRect());
      return { id: c.getAttribute('data-game-id'), time: time?.textContent, size: [box!.width, box!.height], font: time && parseFloat(getComputedStyle(time).fontSize), color: getComputedStyle(line).color, inside: l!.left >= strip!.left - 0.5 && l!.right <= strip!.right + 0.5 };
    }),
  );

for (const [name, url, notes] of [
  ['the Slate page', `${APP}?view=league&layout=slate&date=${DAY}`, false],
  ['the Slate page with notes', `${APP}?view=league&layout=slate&date=${DAY}`, true],
  ['the whiteboard’s Slate', `${APP}slate.html?date=${DAY}&notes=0`, undefined],
] as const)
  test(`${name}: the start time stays after the game, smaller, no card changes size @size`, async ({ page }) => {
    const open = async (sel: string) => {
      await expect(page.getByTestId(sel)).toHaveCount(15);
      await page.evaluate(() => document.fonts.ready);
      if (notes !== undefined) await setNotes(page, notes);
      return cards(page);
    };
    await page.goto(url);
    const after = await open('slate-began');
    await asOf(page, DAY);
    await page.reload();
    const before = await open('tipoff');
    expect(after.map((c) => [c.id, c.time, c.size])).toEqual(before.map((c) => [c.id, c.time, c.size]));
    for (const [i, c] of after.entries()) {
      expect(c.time).toMatch(/^\d\d:\d\d$/);
      expect(c.font!).toBeLessThan(before[i]!.font!);
      expect(c.color).not.toBe(before[i]!.color);
      expect(c.inside, `${c.id} inside the strip`).toBe(true);
    }
  });
