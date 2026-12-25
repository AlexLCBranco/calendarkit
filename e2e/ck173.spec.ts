// CK-173: between two months of a team's list there is a thin line with the month's name at its far right, not a row that
// reads as a day off: the days on both sides stand as close as any two, and a back-to-back across the month's end keeps
// its chip and its bracket.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { asOf } from './snapshot';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths');
  await asOf(page, '2026-12-22');
  await page.clock.setFixedTime(new Date('2026-12-22T15:00:00Z'));
});

/** December, then January under it. */
async function twoMonths(page: Page, team: string) {
  await page.goto(`${APP}?view=team&layout=list&team=${team}`);
  await page.getByTestId('load-more').click();
  await expect(page.locator('.ck-month-divider')).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
}
/** The month break, the rows on both sides of it, the gap between any other two rows, and the name on it. */
const measure = (page: Page) =>
  page.evaluate(() => {
    const line = document.querySelector('.ck-month-divider')!;
    const [a, b] = [line.previousElementSibling!, line.nextElementSibling!];
    const box = (e: Element) => e.getBoundingClientRect();
    const name = line.querySelector('.ck-month-name')!;
    // a name over the words of a row beside it
    const words = [a, b].flatMap((row) => {
      const out: DOMRect[] = [];
      const w = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const r = document.createRange();
        r.selectNodeContents(w.currentNode);
        out.push(...r.getClientRects());
      }
      return out;
    });
    const n = box(name);
    return {
      dates: [a, b].map((e) => e.getAttribute('data-row-date')),
      height: box(line).height,
      row: box(document.querySelector('.ck-team-rows .ck-card')!).height,
      apart: box(b).top - box(a).bottom,
      usual: box(a).top - box(a.previousElementSibling!).bottom,
      right: box(line).right - n.right,
      name: name.textContent,
      over: words.filter((r) => r.width && r.left < n.right && n.left < r.right && r.top < n.bottom && n.top < r.bottom).length,
      rest: getComputedStyle(document.querySelector('.ck-rest')!).color,
      color: getComputedStyle(name).backgroundColor,
    };
  });

test('a day off before the month, a game after it: a line in the usual gap, the name small at the far right @size', async ({ page }) => {
  await twoMonths(page, 'DET');
  const m = await measure(page);
  expect(m.dates).toEqual(['2026-12-31', '2027-01-01']);
  expect(m.height).toBeLessThan(m.row / 3);
  expect(m.apart).toBeCloseTo(m.usual, 0);
  expect(m.apart).toBeLessThan(m.row);
  expect(m.name).toBe('January 2027');
  expect(m.right).toBeLessThan(20);
  expect(m.over).toBe(0);
  expect(m.color).not.toBe(m.rest);
});

test('games on Dec 31 and Jan 1 (LAC): as close as any two rows, the second one with its B2B chip, the bracket joined @size', async ({ page }) => {
  await twoMonths(page, 'LAC');
  const m = await measure(page);
  expect(m.dates).toEqual(['2026-12-31', '2027-01-01']);
  expect(m.apart).toBeCloseTo(m.usual, 0);
  expect(m.over).toBe(0);
  const [last, first] = ['2026-12-31', '2027-01-01'].map((d) => page.locator(`.ck-team-rows .ck-card[data-row-date="${d}"]`));
  await expect(last!).toHaveAttribute('data-b2b', /1/);
  await expect(first!).toHaveAttribute('data-b2b', /2/);
  await expect(first!).toContainText('B2B');
});
