// CK-90: "Hide the Cup tab" in Options (on every page): the Cup leaves the main tabs, remembered after a reload; a Cup
// link still opens the Cup (its tab shows, lit, while it is open); switched off, the four tabs come back.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { destination } from './nav';

type RawGame = { gameDateEst: string; gameSubtype?: string };
const raw = JSON.parse(readFileSync('public/data/schedule.json', 'utf8')) as { leagueSchedule: { gameDates: { games: RawGame[] }[] } };
const GAMES = raw.leagueSchedule.gameDates.flatMap((d) => d.games).filter((g) => g.gameDateEst >= '2026-10-20');
const CUP_NIGHT = GAMES.find((g) => g.gameSubtype === 'in-season' && g.gameDateEst.slice(0, 10) >= '2026-11-20')!.gameDateEst.slice(0, 10);

test.beforeEach(({}, info) => test.skip(!info.project.name.startsWith('desktop'), 'desktop only'));

const tabs = (page: Page) => page.getByTestId('where-tabs').getByRole('button');
const toggle = async (page: Page, on: boolean) => {
  await page.getByTestId('options-button').click();
  const box = page.getByTestId('options-button-pop').getByLabel('Hide the Cup tab');
  if (on) await box.check();
  else await box.uncheck();
  await page.keyboard.press('Escape');
};

test('switch on → three tabs, kept after reload; a Cup link still opens the Cup; switch off → four tabs', async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${CUP_NIGHT}T15:00:00Z`));
  await page.goto(`${APP}?view=league&layout=slate&date=${CUP_NIGHT}`);
  await expect(page.locator('[data-testid="slate"] .ck-slate-card').first()).toBeVisible();
  await expect(tabs(page)).toHaveText(['Slate', 'Schedule', 'Cup', 'Standings']);
  await toggle(page, true);
  await expect(tabs(page)).toHaveText(['Slate', 'Schedule', 'Standings']);
  await page.reload();
  await expect(page.locator('[data-testid="slate"] .ck-slate-card').first()).toBeVisible();
  await expect(tabs(page)).toHaveText(['Slate', 'Schedule', 'Standings']);
  // a Cup label on a card still opens the Cup; its tab shows, lit, while there
  await page.locator('[data-testid="slate"] a[data-testid="cup-label"]').first().click();
  await expect(page.getByTestId('cup')).toBeVisible();
  await expect(tabs(page)).toHaveText(['Slate', 'Schedule', 'Cup', 'Standings']);
  await expect(destination(page, 'Cup')).toHaveAttribute('aria-current', 'page');
  // the Options button is in the header on the Cup page too
  await toggle(page, false);
  await destination(page, 'Standings').click();
  await expect(tabs(page)).toHaveText(['Slate', 'Schedule', 'Cup', 'Standings']);
  await toggle(page, true);
  await expect(tabs(page)).toHaveText(['Slate', 'Schedule', 'Standings']);
  await toggle(page, false);
  await expect(tabs(page)).toHaveText(['Slate', 'Schedule', 'Cup', 'Standings']);
  await page.reload();
  await expect(tabs(page)).toHaveText(['Slate', 'Schedule', 'Cup', 'Standings']);
});

test('the Cup address opens the Cup with the tab hidden; leaving it hides the tab again', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=list`);
  await toggle(page, true);
  await page.goto(`${APP}?view=cup&cup=standings`);
  await expect(page.getByTestId('cup')).toBeVisible();
  await expect(destination(page, 'Cup')).toHaveAttribute('aria-current', 'page');
  await destination(page, 'Schedule').click();
  await expect(tabs(page)).toHaveText(['Slate', 'Schedule', 'Standings']);
});
