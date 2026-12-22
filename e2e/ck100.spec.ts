// CK-100 against the built app: Spots, the Slate section's second page — one row per team playing on the Slate's day,
// the counts on top as filters, team links to the calendar, the next 7 days, and never a left-right scrollbar.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

const DAY = '2026-12-16';
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'desktop widths, set per test');
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
});

const openSpots = async (page: Page) => {
  await page.goto(`${APP}?view=league&layout=slate&date=${DAY}`);
  await page.getByRole('tab', { name: 'Spots', exact: true }).click();
  await expect(page.getByTestId('spots-table')).toBeVisible();
};
const teams = (page: Page) => page.getByTestId('spot-row').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-team')));

test('Slate | Spots: 26 teams on Dec 16, each game’s two teams together, the address and title say Spots', async ({ page }) => {
  await openSpots(page);
  expect(await teams(page)).toHaveLength(26);
  await expect(page).toHaveURL(/layout=spots/);
  await expect(page).toHaveTitle(/^Spots · Dec 16/);
  // a game per <tbody>, away team first: CLE @ ORL
  const cle = page.locator('tbody', { has: page.locator('[data-team="CLE"]') });
  expect(await cle.getByTestId('spot-row').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-team')))).toEqual(['CLE', 'ORL']);
  // the day arrows move Spots, not back to the cards (out of the tabs first: there the arrows move between tabs)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-testid="spots"][data-day="2026-12-17"]')).toBeVisible();
  await page.getByRole('tab', { name: 'Slate', exact: true }).click();
  await expect(page.getByTestId('slate')).toBeVisible();
});

test('the "2nd night of a B2B" chip keeps CLE and SAS (DAL and IND are on their 1st night); again shows everyone', async ({ page }) => {
  await openSpots(page);
  const chip = page.getByTestId('spot-chip-b2b2');
  await expect(chip).toHaveText('2nd night of a B2B (2)');
  await chip.click();
  expect((await teams(page)).sort()).toEqual(['CLE', 'SAS']);
  await chip.click();
  expect(await teams(page)).toHaveLength(26);
  // DAL and IND: first nights, shown in the B2B column
  await expect(page.locator('[data-team="DAL"] [data-testid="spot-b2b"]')).toHaveText(/^1st/);
  await expect(page.locator('[data-team="IND"] [data-testid="spot-b2b"]')).toHaveText(/^1st/);
});

test('a team opens its calendar', async ({ page }) => {
  await openSpots(page);
  await page.locator('[data-team="SAS"] [data-testid="spot-team"]').click();
  await expect(page).toHaveURL(/view=team&layout=calendar&team=SAS/);
});

test('next 7 days: a line per day from the Slate’s day on', async ({ page }) => {
  await openSpots(page);
  await page.getByTestId('spots-week').click();
  const days = page.getByTestId('spots-week-day');
  await expect(days).toHaveCount(7);
  await expect(days.first()).toContainText('Wed, Dec 16:');
  await expect(days.first()).toContainText('SAS 2nd night');
  await page.getByTestId('spot-chip-rest').click();
  await expect(days.first()).not.toContainText('SAS 2nd night');
});

for (const width of [1920, 1366]) {
  test(`no left-right scrollbar at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openSpots(page);
    const over = await page.evaluate(() => {
      const s = document.querySelector<HTMLElement>('[data-testid="spots-scroll"]')!;
      return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, view: s.scrollWidth - s.clientWidth };
    });
    expect(over.page).toBeLessThanOrEqual(0);
    expect(over.view).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `test-output/spots-${width}.png` });
  });
}
