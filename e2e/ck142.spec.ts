// CK-142: the Notes page starts at the page's left edge: its filters in a left column that stays while the notes scroll,
// the notes in one wide column of Slate-style cards with the date in the rail; without notes, one line says what notes
// are and where to write them.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

const IDS = ['0022600102', '0022600026', '0022600240'];
const long = 'Won by 39, a long note. '.repeat(60);

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'desktop widths, set per test');
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
});

async function open(page: Page, notes: object) {
  await page.goto(`${APP}?view=league&layout=notes`);
  await page.evaluate((v) => localStorage.setItem('ck:notes:v1', v), JSON.stringify(notes));
  await page.reload();
  await expect(page.getByTestId('notes-page')).toBeVisible();
}
const box = async (page: Page, id: string) => (await page.getByTestId(id).first().boundingBox())!;

for (const width of [1900, 1366, 1100])
  test(`the filters in a left column, the notes fill the rest (${width})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await open(page, Object.fromEntries(IDS.map((id) => [id, { pre: long, live: long, post: long, shown: 'pre' }])));
    const filters = await box(page, 'notes-filters');
    const list = await box(page, 'notes-list');
    const back = await box(page, 'top-bar');
    expect(filters.x - back.x).toBeLessThanOrEqual(24); // at the left edge
    expect(filters.x + filters.width).toBeLessThan(list.x);
    expect(Math.abs(filters.y - list.y)).toBeLessThanOrEqual(1);
    expect(width - (list.x + list.width)).toBeLessThanOrEqual(60); // up to the right margin
    // every filter is in the column, one under another
    const parts = await page.getByTestId('notes-filters').evaluate((f) => {
      const F = f.getBoundingClientRect();
      const els = ['[data-testid="all-teams"]', '[data-testid="team-picker"]', '[data-testid="notes-month"]', '[role="tablist"]', '[data-testid="notes-search"]'].map((s) => f.querySelector(s)!.getBoundingClientRect());
      return { inside: els.every((r) => r.left >= F.left - 1 && r.right <= F.right + 1), stacked: els.every((r, i) => !i || r.top >= els[i - 1]!.bottom - 1) };
    });
    expect(parts).toEqual({ inside: true, stacked: true });
    // a card: the date in a rail down its whole left side, uncut
    const rail = await page.getByTestId('notes-game').first().evaluate((g) => {
      const G = g.getBoundingClientRect();
      const d = g.querySelector<HTMLElement>('[data-testid="notes-night"]')!;
      const r = d.getBoundingClientRect();
      return { x: Math.round(r.left - G.left), top: Math.round(r.top - G.top), bottom: Math.round(G.bottom - r.bottom), cut: d.scrollWidth > d.clientWidth, right: r.right, line: g.querySelector('[data-testid="notes-line"]')!.getBoundingClientRect().left };
    });
    expect(rail).toMatchObject({ x: 1, top: 1, bottom: 1, cut: false });
    expect(rail.line).toBeGreaterThan(rail.right);
    // the notes scroll, the filters stay in view under the header
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(async () => (await box(page, 'notes-list')).y).toBeLessThan(0);
    const bar = await box(page, 'top-bar');
    const stuck = await box(page, 'notes-filters');
    expect(stuck.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    expect(stuck.y).toBeLessThan(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });

test('no notes: one line, at the left, says what notes are and where to write them; its steps work', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await open(page, {});
  const line = page.getByTestId('notes-empty');
  await expect(line).toContainText('your own words on a game');
  await expect(line).toContainText('written on the Slate');
  const b = (await line.boundingBox())!;
  expect(b.height).toBeLessThan(30);
  expect(b.x).toBeLessThanOrEqual(32);
  await page.getByTestId('notes-to-slate').click();
  await page.getByRole('button', { name: 'Show notes' }).click();
  await expect(page.locator('.ck-slate-card').first().getByTestId('note-text')).toBeVisible();
});
