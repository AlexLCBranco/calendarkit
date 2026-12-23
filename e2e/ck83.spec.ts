// CK-83: "Zoom on these days" in the Team List's selection bar too, on CK-79's rule (2 to 14 days from the first to the
// last selected game). It opens the same zoom view; Back returns to the List at the same place, not to the Calendar.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

async function teamList(page: Page) {
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=list&team=BOS`);
  await expect(page.locator('[data-testid="team-list"] [data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const daysApart = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** The game rows loaded in the list: [date, game id]. */
const gameRows = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-testid="team-list"] .ck-daylist > [data-row-date]')].flatMap((r) => {
      const g = r.matches('[data-game-id]') ? r : r.querySelector<HTMLElement>('[data-game-id]');
      return g ? [[r.dataset.rowDate!, g.dataset.gameId!] as const] : [];
    }),
  );

/** Scrolls the row of `date` 80 px under the list's top and drags across it (Shift: added to the selection). */
async function pick(page: Page, date: string, shift = false) {
  const box = await page.evaluate((date) => {
    const list = document.querySelector<HTMLElement>('[data-testid="team-list"]')!;
    const row = list.querySelector<HTMLElement>(`.ck-daylist > [data-row-date="${date}"]`)!;
    list.scrollTop += row.getBoundingClientRect().top - list.getBoundingClientRect().top - 80;
    return row.getBoundingClientRect().toJSON() as DOMRect;
  }, date);
  await page.waitForTimeout(100);
  const fresh = (await page.locator(`[data-testid="team-list"] .ck-daylist > [data-row-date="${date}"]`).boundingBox()) ?? box;
  if (shift) await page.keyboard.down('Shift');
  await page.mouse.move(fresh.x + 200, fresh.y + 4);
  await page.mouse.down();
  await page.mouse.move(fresh.x + 260, fresh.y + fresh.height - 4, { steps: 6 });
  await page.mouse.up();
  if (shift) await page.keyboard.up('Shift');
}

/** Two loaded games `apart` days apart or the nearest pair a bit further (the first game is in December). */
async function pair(page: Page, apart: number) {
  const rows = await gameRows(page);
  for (const [a] of rows) {
    if (a < '2026-12-01') continue;
    const b = rows.find(([d]) => d === addDays(a, apart));
    if (b) return [a, b[0]] as const;
  }
  throw new Error(`no two games ${apart} days apart`);
}

test('select games 9 days apart: the zoom view shows those days; Back lands on the List @size', async ({ page }) => {
  await teamList(page);
  const [from, to] = await pair(page, 9);
  await pick(page, from);
  await pick(page, to, true);
  await expect(page.getByTestId('selection-count')).toHaveText('2 games selected');
  const button = page.getByTestId('zoom-days');
  await expect(button).toBeEnabled();
  await expect(button).toHaveAttribute('data-days', '10');
  await button.click();
  const view = page.getByTestId('zoom-view');
  await expect(view).toBeVisible();
  await expect(view).toHaveAttribute('data-from', from);
  await expect(view).toHaveAttribute('data-to', to);
  expect((await page.locator('.ck-stretch .ck-day-cell').evaluateAll((els) => els.flatMap((e) => (e as HTMLElement).dataset.dates?.split(' ') ?? [''])))).toHaveLength(daysApart(from, to) + 1);
  await expect(page).toHaveURL(/layout=list/);
  await expect(page).toHaveURL(new RegExp(`zoom=${from}\\.\\.${to}`));
  await expect(page.getByTestId('zoom-back')).toHaveText('← Back to list');
  // a reload keeps it
  await page.reload();
  await expect(page.getByTestId('zoom-view')).toHaveAttribute('data-from', from);
  await page.getByTestId('zoom-back').click();
  await expect(page.getByTestId('zoom-view')).toHaveCount(0);
  await expect(page.getByTestId('team-list')).toBeVisible();
  await expect(page.locator('.ck-team-grid')).toHaveCount(0); // the List, not the Calendar
  await expect(page).not.toHaveURL(/zoom=/);
  await expect(page).toHaveURL(/layout=list/);
});

test('Back without a reload: the List keeps its scroll place @size', async ({ page }) => {
  await teamList(page);
  const [from, to] = await pair(page, 9);
  await pick(page, to);
  await pick(page, from, true);
  const before = await page.evaluate(() => {
    const list = document.querySelector<HTMLElement>('[data-testid="team-list"]')!;
    const top = list.getBoundingClientRect().top;
    const row = [...list.querySelectorAll<HTMLElement>('.ck-daylist > [data-row-date]')].find((r) => r.getBoundingClientRect().bottom > top + 1)!;
    return { date: row.dataset.rowDate, scroll: list.scrollTop };
  });
  await page.getByTestId('zoom-days').click();
  await expect(page.getByTestId('zoom-view')).toBeVisible();
  await page.getByTestId('zoom-back').click();
  await expect(page.getByTestId('team-list')).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const list = document.querySelector<HTMLElement>('[data-testid="team-list"]')!;
        const top = list.getBoundingClientRect().top;
        return [...list.querySelectorAll<HTMLElement>('.ck-daylist > [data-row-date]')].find((r) => r.getBoundingClientRect().bottom > top + 1)?.dataset.rowDate;
      }),
    )
    .toBe(before.date);
});

test('a 20-day selection greys the button @size', async ({ page }) => {
  await teamList(page);
  const [from, to] = await pair(page, 19);
  await pick(page, from);
  await pick(page, to, true);
  const button = page.getByTestId('zoom-days');
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('data-days', '20');
  await expect(button).toHaveText('14 days at most');
  await expect(button).toHaveAttribute('title', '14 days at most (20 touched)');
});
