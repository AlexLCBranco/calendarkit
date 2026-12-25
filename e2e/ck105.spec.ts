// CK-105: with a stretch zoomed (CK-79) the date between ‹ and › shows the whole range. It used to keep the one-day
// width of the date box (CK-65), so "Dec 21, 2026 – Jan 3, 2027" read "c 21, 2026 – Jan 3, 20". The box grows to the
// range inside the header's controls row, which keeps its height; where the full text can't fit, the text is shortened
// (never clipped), and the arrows stay right beside it.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

const RANGES: [string, string][] = [
  ['2026-12-08', '2026-12-09'], // 2 days, inside a month
  ['2026-11-27', '2026-12-03'], // 7 days, across two months
  ['2026-12-21', '2027-01-03'], // 14 days, across two years
  ['2026-12-08', '2026-12-21'], // 14 days, inside a month
];

const WIDTHS = [1366, 1920];

async function open(page: Page, width: number, zoom?: [string, string]) {
  await page.setViewportSize({ width, height: 900 });
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&team=BOS&month=2026-12${zoom ? `&zoom=${zoom[0]}..${zoom[1]}` : ''}`);
  await expect(page.getByTestId(zoom ? 'zoom-view' : 'date-box').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(100);
}

const rowHeight = (page: Page) => page.getByTestId('head-controls').evaluate((el) => el.getBoundingClientRect().height);

for (const width of WIDTHS) {
  test(`the zoomed range is never cut short at ${width} px @size`, async ({ page }) => {
    await open(page, width);
    const plain = await rowHeight(page);
    for (const range of RANGES) {
      await open(page, width, range);
      const label = page.getByTestId('zoom-range');
      const m = await label.evaluate((el) => {
        const box = el.closest<HTMLElement>('[data-testid="date-box"]')!;
        const r = el.getBoundingClientRect();
        const arrows = [...box.querySelectorAll<HTMLElement>('.ck-arrow')].map((a) => a.getBoundingClientRect());
        const row = document.querySelector<HTMLElement>('[data-testid="head-controls"]')!.getBoundingClientRect();
        const b = box.getBoundingClientRect();
        return {
          text: el.textContent ?? '',
          over: el.scrollWidth - el.clientWidth,
          ellipsis: getComputedStyle(el).textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth,
          gapPrev: r.left - arrows[0]!.right,
          gapNext: arrows[1]!.left - r.right,
          inRow: b.left >= row.left - 0.5 && b.right <= row.right + 0.5,
          oneLine: r.height < 40,
        };
      });
      const what = `${range.join('..')} "${m.text}"`;
      expect(m.text, what).not.toContain('…');
      expect(m.over, what).toBeLessThanOrEqual(0);
      expect(m.ellipsis, what).toBe(false);
      expect(m.gapPrev, what).toBeLessThanOrEqual(2);
      expect(m.gapNext, what).toBeLessThanOrEqual(2);
      expect(m.inRow, what).toBe(true);
      expect(m.oneLine, what).toBe(true);
      // every part of both dates is there (a shortened form keeps the days, months and years)
      for (const d of range) expect(m.text, what).toContain(String(Number(d.slice(8))));
      expect(await rowHeight(page), what).toBe(plain);
    }
  });
}
