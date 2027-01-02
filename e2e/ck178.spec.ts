// CK-178 against the built app: a back-to-back mark's pop-up draws the games around tonight's as day squares; the sentence
// with the dates and the matchups is gone, wherever the mark is hovered.
import { expect, test, type Locator, type Page } from './fixtures';
import { asOf } from './snapshot';

const OWNER = { width: 1900, height: 870 };
const DAY = '2026-12-26';
const SENTENCE = /→ [A-Z][a-z]{2} \d|\((home|away)\)|last played|plays again/;

async function open(page: Page, query: string) {
  await page.setViewportSize(OWNER);
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
  await asOf(page, DAY);
  await page.goto(`/calendar/?${query}`);
}
/** Hovers a mark: its tooltip, once its squares show. */
async function hover(page: Page, mark: Locator, shot: string) {
  await mark.scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); // a tip closes on scroll
  await mark.hover();
  const tip = page.getByTestId('tooltip');
  await expect(tip.locator('[data-testid="tip-day"][data-b2b]').first()).toBeVisible();
  await expect(tip).not.toHaveText(SENTENCE);
  await page.waitForTimeout(300); // the logos
  await page.screenshot({ path: `test-output/ck178/${shot}.png` });
  return tip;
}
const days = (tip: Locator) =>
  tip.getByTestId('tip-day').evaluateAll((els) => els.map((e) => ({ date: (e as HTMLElement).dataset.date!, kind: (e as HTMLElement).dataset.kind!, b2b: e.hasAttribute('data-b2b'), text: e.querySelector('.ck-tip-match')?.textContent?.trim() ?? '' })));

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'the owner’s window'));

test('Slate: WAS on Dec 26, a first night after a break: the last game, the empty days, the pair', async ({ page }) => {
  await open(page, `view=league&layout=slate&date=${DAY}`);
  const tip = await hover(page, page.locator('.ck-slate-card [data-tip^="WAS — 1/2"]').first(), 'slate');
  const row = await days(tip);
  expect(row.map((d) => [d.date.slice(8), d.kind, d.b2b])).toEqual([['23', 'game', false], ['24', 'rest', false], ['25', 'rest', false], ['26', 'tonight', true], ['27', 'game', true]]);
  expect(row.filter((d) => d.text).map((d) => d.text.slice(-3))).toEqual(['CLE', 'POR', 'CLE']);
  await expect(tip.getByTestId('tip-score')).toHaveText(/^\d{2,3}-\d{2,3}$/);
  await expect(tip).toContainText('WAS — 1/2 · HA (1st night of a back-to-back)');
  // every word and score inside its square, with room for Linux's wider letters
  const spare = await tip.locator('.ck-tip-sq').evaluateAll((els) => Math.min(...els.flatMap((sq) => [...sq.querySelectorAll('.ck-tip-match, .ck-tip-score')].map((e) => sq.clientWidth - e.getBoundingClientRect().width))));
  expect(spare).toBeGreaterThanOrEqual(3);
  expect(await tip.locator('.ck-tip-sq').evaluateAll((els) => els.every((sq) => sq.scrollHeight <= sq.clientHeight))).toBe(true);
});

test('Grid: a night of a back-to-back shows the squares under the game’s own line', async ({ page }) => {
  await open(page, `view=league&layout=grid&date=${DAY}`);
  const tip = await hover(page, page.locator('.ck-lgrid [data-team="WAS"] .ck-gcell-n1').first(), 'grid');
  await expect(tip).toContainText(/^Sat, Dec 26, .* · POR @ WAS/);
  expect((await days(tip)).filter((d) => d.b2b)).toHaveLength(2);
});

test('the lists, the team calendar with the opponent’s mark, Spots, the two-schedules Calendar', async ({ page }) => {
  await open(page, `view=league&layout=list&date=${DAY}`);
  await hover(page, page.locator('[data-testid="league-list"] [data-testid="fatigue"][data-night] > :first-child').first(), 'league-list') /* its B2B mark: the icon with a count has the trip's own tip (CK-204) */;
  await open(page, `view=team&layout=list&team=WAS`);
  await hover(page, page.locator('[data-testid="fatigue-team"] [data-testid="fatigue"][data-night]').first(), 'team-list');
  await open(page, `view=team&layout=calendar&team=WAS`);
  await hover(page, page.locator('.ck-team-grid .ck-b2b-label').first(), 'team-calendar');
  const opp = page.locator('.ck-team-grid [data-testid="opp-b2b"]').first();
  const tri = await opp.evaluate((e) => e.closest('[data-testid="opp-line"]')!.getAttribute('data-team'));
  await expect(await hover(page, opp, 'team-calendar-opponent')).toContainText(`${tri} — `);
  await open(page, `view=league&layout=spots&date=${DAY}`);
  await hover(page, page.getByTestId('spot-b2b').first(), 'spots');
  await open(page, `view=league&layout=list&date=${DAY}`);
  await page.locator('[data-testid="league-list"] [data-testid="matchup-at"]').first().click();
  await page.getByRole('tab', { name: 'Calendar' }).click();
  await expect(await hover(page, page.locator('[data-testid="lane-cell"] .ck-fm-n1, [data-testid="lane-cell"] .ck-fm-n2').first(), 'two-schedules')).toContainText('’s days:');
});
