// CK-157: Standings' short column sets sit beside the team's name, the key under the tables is two lines at the tables'
// text size, no "vs" in the Playoff race. (The day arrows' first click back: standings-date.spec.ts.)
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'its own window size: once');
  await page.setViewportSize({ width: 1900, height: 870 });
});
const open = async (page: Page, set: string) => {
  await page.goto(`${APP}?view=standings&set=${set}`);
  await expect(page.locator('[data-testid="standings-table"] tr[data-team]')).toHaveCount(30);
  await page.evaluate(() => document.fonts.ready);
};

for (const set of ['splits', 'extended', 'form', 'schedule', 'ratings'])
  test(`${set}: the columns close together after the team, the table as wide as before @size`, async ({ page }) => {
    await open(page, set);
    if (set === 'ratings') await expect(page.locator('td[data-col="net"] .ck-st-rank').first()).toBeVisible();
    const r = await page.locator('[data-testid="standings-table"]').evaluateAll((ts) =>
      ts.map((t) => {
        const tr = t.querySelector('tbody tr')!;
        const cols = [...tr.querySelectorAll('td[data-col]')].map((c) => c.getBoundingClientRect());
        const longest = Math.max(...[...t.querySelectorAll('.ck-st-teamcell')].map((c) => c.getBoundingClientRect().right));
        return { table: Math.round(t.getBoundingClientRect().width), toFirst: cols[0]!.left - longest, widest: Math.max(...cols.map((c) => c.width)) };
      }),
    );
    for (const t of r) {
      expect(t.toFirst).toBeLessThan(12); // beside the longest name
      expect(t.widest).toBeLessThan(90);
      expect(t.table).toBe(912);
    }
  });

test('the key: two lines, the tables’ text size, neither wrapped @size', async ({ page }) => {
  for (const set of ['games', 'main']) {
    await open(page, set);
    const r = await page.getByTestId('standings-legend').evaluate((e) => ({ font: getComputedStyle(e).fontSize, cell: getComputedStyle(document.querySelector('.ck-st-table td')!).fontSize, lines: [...e.children].map((p) => Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight))) }));
    expect(r).toEqual({ font: '13px', cell: '13px', lines: [1, 1] });
    await expect(page.getByTestId('standings-legend')).toBeInViewport({ ratio: 1 });
  }
});

test('Playoff race: the next games are the opponent alone at home, "@" away, never "vs"', async ({ page }) => {
  await open(page, 'main');
  await page.getByTestId('race-toggle').click();
  const chips = page.getByTestId('race-next');
  await expect(chips.first()).toBeVisible();
  const text = await chips.allInnerTexts();
  expect(text.length).toBeGreaterThan(30);
  for (const t of text) expect(t.replace(/\s/g, '')).toMatch(/^[@N]?[A-Z]{3}$/);
  await expect(page.getByTestId('playoff-race')).not.toContainText(/\bvs\b/);
});
