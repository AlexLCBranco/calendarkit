// CK-158: Standings' seasons are one menu, "Season: 2026-27 ▾", on every Standings page: it lists them all, whole in the
// window, and picking one opens it.
import { expect, test } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

const label = (end: number) => `${end - 1}-${String(end).slice(2)}`;

test('the menu lists every season, all of them in the window; picking one opens it, this season comes back @size', async ({ page }) => {
  if (test.info().project.name === 'desktop-xl') await page.setViewportSize({ width: 1900, height: 870 });
  const seasons = ((await (await page.request.get(`${APP}data/history/index.json`)).json()) as { seasons: { year: number }[] }).seasons.map((r) => r.year).sort((a, b) => b - a);
  expect(seasons.length).toBeGreaterThan(20);
  await page.goto(`${APP}?view=standings`);
  const menu = page.getByTestId('season-menu');
  const list = page.getByTestId('season-list');
  await expect(menu).toHaveText(`Season: ${label(seasons[0]! + 1)} ▾`);
  await expect(page.getByRole('radiogroup', { name: 'Season' })).toHaveCount(0); // no chips
  await menu.click();
  await expect(list.getByRole('option')).toHaveText([`${label(seasons[0]! + 1)} this season`, ...seasons.map(label)]);
  await expect(list).toBeInViewport({ ratio: 1 });
  expect(await list.getByRole('option').evaluateAll((os) => os.filter((o) => o.scrollWidth > o.clientWidth).length)).toBe(0); // no words over the next column
  for (const y of [seasons[0]!, 2016, seasons.at(-1)!]) {
    if (!(await list.isVisible())) await menu.click();
    await list.getByRole('option', { name: label(y), exact: true }).click();
    await expect(page.getByTestId('nba-history')).toHaveAttribute('data-year', String(y));
    await expect(page).toHaveURL(new RegExp(`season=${y}`));
    await expect(menu).toHaveText(`Season: ${label(y)} ▾`);
    await expect(list).toHaveCount(0);
  }
  await menu.click();
  await list.getByRole('option', { name: 'this season' }).click();
  await expect(page.getByTestId('standings-table')).toHaveCount(2);
  await expect(page).not.toHaveURL(/season=/);
});

test('it is on "If the season ended today" and "Playoff race" too; the keyboard works it, Escape and a press outside close it', async ({ page }) => {
  await page.goto(`${APP}?view=standings`);
  const menu = page.getByTestId('season-menu');
  const list = page.getByTestId('season-list');
  for (const id of ['po-toggle', 'race-toggle']) {
    await page.getByTestId(id).click();
    await expect(menu).toBeVisible();
  }
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(menu).toBeFocused();
  await menu.click();
  await page.mouse.click(900, 700);
  await expect(list).toHaveCount(0);
  await menu.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('nba-history')).toHaveAttribute('data-year', '2025');
});
