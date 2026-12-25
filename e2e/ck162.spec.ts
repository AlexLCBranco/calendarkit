// CK-162: Cup › Groups: the opponents' names in the game squares as big as the teams' names, the "Who advances" box as tall
// as its text, one line under the groups saying what the star and "WC" mean; all of it still on one screen.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'fixed window sizes: one desktop project'));

const open = async (page: Page, size = { width: 1900, height: 870 }) => {
  await page.setViewportSize(size);
  await page.goto(`${APP}?view=cup&cup=standings`);
  await expect(page.getByTestId('cup-group')).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
};

test('the key line under the groups explains the star and "WC"', async ({ page }) => {
  await open(page);
  const key = page.getByTestId('cup-marks-key');
  await expect(key).toBeVisible();
  await expect(key).toHaveText(/^★ (leads|won) its group\s*WC (holds )?the wild card: the best 2nd-place team in its conference\s*They (go|went) to the quarterfinals$/);
  const at = await page.evaluate(() => {
    const b = (s: string) => document.querySelector(s)!.getBoundingClientRect();
    return { grid: b('.ck-cup-grid').bottom, top: b('[data-testid="cup-marks-key"]').top, h: b('[data-testid="cup-marks-key"]').height, bottom: b('[data-testid="cup-marks-key"]').bottom, panels: b('.ck-cup-panels').top };
  });
  expect(at.top).toBeGreaterThanOrEqual(at.grid);
  expect(at.bottom).toBeLessThanOrEqual(at.panels);
  expect(at.h, 'one line').toBeLessThan(24);
});

for (const size of [{ width: 1900, height: 870 }, { width: 1600, height: 1000 }])
  test(`${size.width}×${size.height}: the opponents' names at the team names' size, each inside its square, clear of the team's name`, async ({ page }) => {
    await open(page, size);
    const r = await page.locator('.ck-cup-pill').evaluateAll((pills) =>
      pills.map((p) => {
        const px = (e: Element) => getComputedStyle(e).fontSize;
        const slots = [...p.querySelectorAll('.ck-cup-slot')];
        return {
          team: (p as HTMLElement).dataset.team,
          name: px(p.querySelector('.ck-cup-name')!),
          opps: [...new Set(slots.map((s) => px(s.querySelector('.ck-cup-slot-opp')!)))],
          spare: p.querySelector('.ck-cup-slots')!.getBoundingClientRect().left - p.querySelector('.ck-cup-name')!.getBoundingClientRect().right,
          out: slots.filter((s) => [...s.children].some((c) => { const a = c.getBoundingClientRect(); const b = s.getBoundingClientRect(); return a.left < b.left - 0.5 || a.right > b.right + 0.5 || a.top < b.top - 0.5 || a.bottom > b.bottom + 0.5; })).length,
        };
      }),
    );
    expect(r).toHaveLength(30);
    console.log(`[cup squares] ${size.width}: tightest name to squares ${Math.min(...r.map((x) => x.spare)).toFixed(1)} px`);
    for (const x of r) {
      expect(x.opps, x.team).toEqual([x.name]);
      expect(x.out, x.team).toBe(0);
      // 4 px is the least gap the row can have: at 4 the squares may already be squeezed (Linux letters need ~4 px more)
      expect(x.spare, x.team).toBeGreaterThanOrEqual(6);
    }
  });

test('"Who advances" is as tall as its text; everything above the footer with no scrolling', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => {
    const box = document.querySelector('[data-testid="cup-rules"]')!;
    const text = Math.max(...[...box.querySelectorAll('p, li')].map((e) => e.getBoundingClientRect().bottom));
    return { empty: box.getBoundingClientRect().bottom - text, low: document.querySelector('[data-testid="cup"]')!.getBoundingClientRect().bottom, footer: document.querySelector('[data-testid="tz-note"]')!.getBoundingClientRect().top, scroll: document.documentElement.scrollHeight - innerHeight };
  });
  expect(r.empty).toBeLessThan(16);
  expect(r.scroll).toBeLessThanOrEqual(0);
  expect(r.low).toBeLessThanOrEqual(r.footer);
});
