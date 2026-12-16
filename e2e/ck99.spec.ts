// CK-99: Standings › "If the season ended today" › Simulate — drag a team to another place (the bracket follows), pick
// the winners of games left (the records follow), save it as a scenario and get it back after a reload; off: today's page.
import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once'));

const mini = (page: Page, conf: string) => page.locator(`[data-testid="po-mini"][data-conference="${conf}"]`);
const tableOrder = (page: Page, conf: string) => mini(page, conf).locator('tbody tr').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-team')!));
const teams = (page: Page, key: string) => page.locator(`[data-testid="po-match"][data-key="${key}"]`).getByTestId('po-team').evaluateAll((els) => els.map((e) => e.getAttribute('data-team')));
const wl = async (page: Page, tri: string) => {
  const row = page.locator(`[data-testid="po-mini"] tr[data-team="${tri}"]`);
  return (await row.locator('td').nth(2).textContent())!.trim();
};

test('drag the 7th seed to 5th, pick a winner, save, reload, load; Simulate off is today’s page', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto(`${APP}?view=standings`);
  await page.getByTestId('po-toggle').click();
  const toggle = page.getByTestId('sim-toggle');
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  // off: the page as before — the play-in rules, no games panel, rows not draggable
  await expect(page.getByTestId('po-rules')).toBeVisible();
  await expect(page.getByTestId('sim-games')).toHaveCount(0);
  await expect(mini(page, 'West').locator('tbody tr').first()).not.toHaveAttribute('draggable', 'true');
  const before = await tableOrder(page, 'West');
  const beforeR1 = await teams(page, 'R1-West-2');

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('sim-games')).toBeVisible();
  await expect(page.getByTestId('po-rules')).toHaveCount(0);
  // the table and the bracket stay on one screen
  for (const part of [mini(page, 'West'), mini(page, 'East'), page.getByTestId('po-bracket')]) await expect(part).toBeInViewport({ ratio: 1 });

  // Way 1: drag West's 7th seed onto the 5th place → it is 5th, the 4 v 5 game has it, "Your order" shows
  const rows = mini(page, 'West').locator('tbody tr');
  await rows.nth(6).dragTo(rows.nth(4));
  const moved = [...before];
  moved.splice(4, 0, moved.splice(6, 1)[0]!);
  await expect.poll(() => tableOrder(page, 'West')).toEqual(moved);
  expect(await teams(page, 'R1-West-2')).toEqual([moved[3], moved[4]]);
  expect(await teams(page, 'R1-West-2')).not.toEqual(beforeR1);
  await expect(mini(page, 'West').getByTestId('sim-yours')).toBeVisible();
  await expect(mini(page, 'East').getByTestId('sim-yours')).toHaveCount(0);

  // Way 2: pick the home team of the first game left → its W-L gains a win, the game shows a pick
  const game = page.getByTestId('sim-game').first();
  const home = page.getByTestId('sim-game').first().getByTestId('sim-team').last();
  const tri = (await home.getAttribute('data-team'))!;
  const [w, l] = (await wl(page, tri)).split('-').map(Number);
  await home.click();
  await expect(home).toHaveAttribute('aria-pressed', 'true');
  await expect(game).toHaveAttribute('data-pick', tri);
  await expect.poll(() => wl(page, tri)).toBe(`${w! + 1}-${l}`);
  await expect(page.getByTestId('sim-count')).toContainText('1 of');
  // the dragged order stays over the picks
  await expect.poll(() => tableOrder(page, 'West')).toEqual(moved);

  // save, reload, load: the same order and the same pick
  await page.getByTestId('scenario-saveas').click();
  await page.getByTestId('scenario-name').fill('Sim e2e');
  await page.getByTestId('scenario-name').press('Enter');
  mkdirSync('test-output', { recursive: true });
  await page.screenshot({ path: 'test-output/ck99-simulate.png' });
  await page.reload();
  await page.getByTestId('po-toggle').click();
  await expect(page.getByTestId('sim-toggle')).toHaveAttribute('aria-checked', 'false');
  expect(await tableOrder(page, 'West')).toEqual(before);
  await page.locator('[data-testid="scenario"][data-name="Sim e2e"]').click();
  await expect(page.getByTestId('sim-toggle')).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => tableOrder(page, 'West')).toEqual(moved);
  await expect(page.getByTestId('sim-game').first()).toHaveAttribute('data-pick', tri);
  expect(await wl(page, tri)).toBe(`${w! + 1}-${l}`);
  await expect(page.getByTestId('scenario-edited')).toHaveCount(0);

  // quick fill: every game left picked; clear my picks: none
  await page.getByTestId('sim-fill').click();
  await page.getByTestId('sim-fill-better').click();
  const total = Number((await page.getByTestId('sim-count').textContent())!.match(/of (\d+)/)![1]);
  await expect(page.getByTestId('sim-games')).toHaveAttribute('data-picks', String(total));
  await page.getByTestId('sim-fill').click();
  await page.getByTestId('sim-fill-clear').click();
  await expect(page.getByTestId('sim-games')).toHaveAttribute('data-picks', '0');

  // Simulate off: today's table and the rules again
  await page.getByTestId('sim-toggle').click();
  await expect(page.getByTestId('po-rules')).toBeVisible();
  await expect(page.getByTestId('sim-games')).toHaveCount(0);
  expect(await tableOrder(page, 'West')).toEqual(before);
  expect(await wl(page, tri)).toBe(`${w}-${l}`);

  // Reset clears the order and the picks (the scenario stays saved)
  await page.getByTestId('sim-toggle').click();
  await expect.poll(() => tableOrder(page, 'West')).toEqual(moved);
  await page.getByTestId('po-reset').click();
  await expect.poll(() => tableOrder(page, 'West')).toEqual(before);
  await expect(page.getByTestId('sim-yours')).toHaveCount(0);
  await expect(page.locator('[data-testid="scenario"][data-name="Sim e2e"]')).toHaveCount(1);
});
