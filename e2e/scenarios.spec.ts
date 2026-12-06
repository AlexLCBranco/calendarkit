// CK-46: saved scenarios in the simulators — the picks on screen saved under a name, switched in one click, kept over
// a reload, "•" while the picks on screen differ from the scenario. Standings' playoff bracket (always playable) in
// full; the Cup simulator with whatever the snapshot still leaves to pick.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'once'));

const match = (page: Page, key: string) => page.locator(`[data-key="${key}"]`);
const chip = (page: Page, name: string) => page.locator(`[data-testid="scenario"][data-name="${name}"]`);
const saveAs = async (page: Page, name: string) => {
  await page.getByTestId('scenario-saveas').click();
  await page.getByTestId('scenario-name').fill(name);
  await page.getByTestId('scenario-name').press('Enter');
  await expect(chip(page, name)).toHaveAttribute('aria-pressed', 'true');
};
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('ck:whatif:v1') ?? 'null') as Record<string, { name: string }[]> | null);

test('playoff bracket: save A and B, switch (bracket and tables follow), a reload keeps both, "•", rename, delete', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  const open = async () => {
    await page.goto(`${APP}?view=standings`);
    await page.getByTestId('po-toggle').click();
    await expect(page.getByTestId('playoff-picture')).toBeVisible();
  };
  await open();
  const picture = page.getByTestId('playoff-picture');
  const bar = page.getByTestId('scenarios');
  await expect(bar).toContainText('none saved yet');
  await expect(page.getByTestId('scenario-save')).toHaveCount(0);
  expect(await stored(page)).toBeNull();

  const t = await page.locator('[data-testid="po-mini"][data-conference="West"] tbody tr').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-team')!));
  const mini = page.locator('[data-testid="po-mini"][data-conference="West"]');
  const teams = (key: string) => match(page, key).getByTestId('po-team').evaluateAll((els) => els.map((e) => e.getAttribute('data-team')));

  // A: 7 beats 8, 10 beats 9, 10 takes the 8th seed
  await match(page, 'PI-West-78').getByTestId('po-team').first().click();
  await match(page, 'PI-West-910').getByTestId('po-team').last().click();
  await match(page, 'PI-West-8').getByTestId('po-team').last().click();
  await saveAs(page, 'A');
  await expect(page.getByTestId('scenario-edited')).toHaveCount(0);
  await expect(page.getByTestId('scenario-save')).toBeDisabled();

  // an unsaved change: "•" on A, Save offered
  await match(page, 'PI-West-78').getByTestId('po-team').last().click();
  await expect(chip(page, 'A').getByTestId('scenario-edited')).toBeVisible();
  await expect(page.getByTestId('scenario-save')).toBeEnabled();
  // B: 8 beats 7 (and is the 7th seed), 7 then hosts 10 and loses
  await saveAs(page, 'B');
  await expect(page.getByTestId('scenario-edited')).toHaveCount(0);
  await expect(chip(page, 'A')).toHaveAttribute('aria-pressed', 'false');

  const isA = async () => {
    await expect(match(page, 'PI-West-78')).toHaveAttribute('data-winner', t[6]!);
    expect(await teams('R1-West-4')).toEqual([t[1], t[6]]);
    expect(await teams('R1-West-1')).toEqual([t[0], t[9]]);
    await expect(mini.locator(`tr[data-team="${t[6]}"]`).getByTestId('po-in')).toHaveText('seed 7');
    await expect(picture).toHaveAttribute('data-picks', '3');
  };
  const isB = async () => {
    await expect(match(page, 'PI-West-78')).toHaveAttribute('data-winner', t[7]!);
    expect(await teams('R1-West-4')).toEqual([t[1], t[7]]);
    await expect(mini.locator(`tr[data-team="${t[7]}"]`).getByTestId('po-in')).toHaveText('seed 7');
    await expect(mini.locator(`tr[data-team="${t[6]}"]`)).toHaveAttribute('data-out', 'true');
  };
  await isB();
  await chip(page, 'A').click();
  await isA();
  await expect(chip(page, 'A')).toHaveAttribute('aria-pressed', 'true');
  await chip(page, 'B').click();
  await isB();
  // one line beside the hint: the page still fits
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= document.documentElement.clientHeight && document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await expect(bar).toBeInViewport({ ratio: 1 });

  // a reload: the picks on screen are gone, both scenarios are there, one click each
  await open();
  await expect(picture).toHaveAttribute('data-picks', '0');
  await expect(page.getByTestId('scenario')).toHaveText(['A', 'B']);
  await expect(page.locator('[data-testid="scenario"][aria-pressed="true"]')).toHaveCount(0);
  await chip(page, 'B').click();
  await isB();
  await chip(page, 'A').click();
  await isA();

  // "•" after an unsaved change; a click on the scenario goes back to what was saved; Save keeps the change
  await match(page, 'R1-West-4').getByTestId('po-team').first().click();
  await expect(chip(page, 'A').getByTestId('scenario-edited')).toBeVisible();
  await chip(page, 'A').click();
  await expect(page.getByTestId('scenario-edited')).toHaveCount(0);
  await isA();
  await match(page, 'R1-West-4').getByTestId('po-team').first().click();
  await page.getByTestId('scenario-save').click();
  await expect(page.getByTestId('scenario-edited')).toHaveCount(0);
  await chip(page, 'B').click();
  await chip(page, 'A').click();
  await expect(match(page, 'R1-West-4')).toHaveAttribute('data-winner', t[1]!);
  await expect(picture).toHaveAttribute('data-picks', '4');

  // rename, then delete (a second click confirms; the picks on screen stay)
  await page.getByTestId('scenario-rename').click();
  await page.getByTestId('scenario-name').fill('Chalk');
  await page.getByTestId('scenario-name').press('Enter');
  await expect(page.getByTestId('scenario')).toHaveText(['Chalk', 'B']);
  await expect(chip(page, 'Chalk')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('scenario-delete').click();
  await expect(page.getByTestId('scenario-delete')).toHaveText('Delete?');
  await page.getByTestId('scenario-delete').click();
  await expect(page.getByTestId('scenario')).toHaveText(['B']);
  await expect(picture).toHaveAttribute('data-picks', '4');
  expect((await stored(page))?.playoff?.map((s) => s.name)).toEqual(['B']);
  await open();
  await expect(page.getByTestId('scenario')).toHaveText(['B']);
});

test('Cup simulator: the picks on screen saved as two scenarios, switched, kept over a reload', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 950 });
  const open = async () => {
    await page.goto(`${APP}?view=cup&cup=simulator`);
    await expect(page.getByTestId('cup-sim')).toBeVisible();
  };
  await open();
  await expect(page.getByTestId('scenarios')).toContainText('none saved yet');
  // what the snapshot still leaves to pick: a group game, else a knockout game with both teams known — none once the
  // Cup is over (then the scenarios hold no picks; saving and the list still work)
  const group = page.locator('[data-testid="sim-game"]:not(.ck-sim-real)').first();
  const ko = page.locator('[data-testid="sim-bracket"] [data-key]:not(.ck-kb-real)').filter({ has: page.locator('button[data-testid="kb-team"]') }).first();
  const game = (await group.count()) ? { box: group, side: group.locator('.ck-sim-pick'), on: 'data-picked' } : (await ko.count()) ? { box: ko, side: ko.locator('button[data-testid="kb-team"]'), on: 'data-winner' } : undefined;
  const a = game && (await game.side.nth(0).getAttribute('data-team'));
  const b = game && (await game.side.nth(1).getAttribute('data-team'));

  if (game) await game.side.nth(0).click();
  await saveAs(page, 'A');
  if (game) {
    await game.side.nth(1).click();
    await expect(chip(page, 'A').getByTestId('scenario-edited')).toBeVisible();
  }
  await saveAs(page, 'B');
  await expect(page.getByTestId('scenario-edited')).toHaveCount(0);
  if (game) {
    await expect(game.box).toHaveAttribute(game.on, b!);
    await chip(page, 'A').click();
    await expect(game.box).toHaveAttribute(game.on, a!);
    await chip(page, 'B').click();
    await expect(game.box).toHaveAttribute(game.on, b!);
  }
  // the heading stays one line, inside the window
  await expect(page.getByTestId('scenarios')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

  await open();
  await expect(page.getByTestId('scenario')).toHaveText(['A', 'B']);
  await expect(page.getByTestId('sim-reset')).toBeDisabled();
  if (game) {
    await chip(page, 'A').click();
    await expect(game.box).toHaveAttribute(game.on, a!);
    await expect(page.getByTestId('sim-reset')).toBeEnabled();
  }
  expect((await stored(page))?.cup?.map((s) => s.name)).toEqual(['A', 'B']);
});
