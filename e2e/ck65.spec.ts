// CK-65: the date control is one box (‹, the date, ›, the calendar button in one outline, no box around each part), a
// day written short without the year ("Fri, Dec 11"), "Today" its own box after it; the arrows, the calendar button and
// Today still change the day.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

const DAY = '2026-12-11';
test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only');
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
});

const open = async (page: Page, search: string) => {
  await page.goto(`${APP}${search}`);
  await expect(page.getByTestId('date-box')).toBeVisible();
};

const outline = (page: Page) =>
  page.getByTestId('date-box').evaluate((box) => {
    const w = (e: Element) => {
      const s = getComputedStyle(e);
      return ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(s.getPropertyValue(`border-${k.toLowerCase()}-width`)));
    };
    const parts = [...box.children];
    return {
      box: w(box),
      kinds: parts.map((e) => (e.classList.contains('ck-nav-title') ? 'date' : e.classList.contains('ck-date-pick') ? 'pick' : e.textContent!.trim())),
      // each part: no top or bottom border, so none has a box of its own
      partBoxes: parts.map((e) => w(e)[0]! + w(e)[2]!),
      dateSides: (() => {
        const t = box.querySelector('.ck-nav-title')!;
        return [w(t)[3], w(t)[1]];
      })(),
      today: box.nextElementSibling?.getAttribute('data-testid'),
      heights: parts.map((e) => Math.round(e.getBoundingClientRect().height)),
      boxHeight: Math.round(box.getBoundingClientRect().height),
    };
  });

for (const [name, search] of [
  ['League List', '?view=league&layout=list'],
  ['Slate', '?view=league&layout=slate'],
  ['Team List', '?view=team&layout=list&team=HOU'],
  ['Team Calendar', '?view=team&layout=calendar&team=HOU'],
] as const) {
  test(`${name}: ‹ date › calendar in one outline, thin lines either side of the date, Today after it`, async ({ page }) => {
    await open(page, search);
    const o = await outline(page);
    expect(o.box).toEqual([1, 1, 1, 1]);
    expect(o.kinds).toEqual(['‹', 'date', '›', 'pick']);
    expect(o.partBoxes).toEqual([0, 0, 0, 0]);
    expect(o.dateSides).toEqual([1, 1]);
    expect(o.today).toBe('today');
    expect(o.boxHeight).toBe(32);
    expect(o.heights.every((h) => h === 30)).toBe(true);
  });
}

test('the league list says "Fri, Dec 11"; the arrows, the calendar button and Today change the day', async ({ page }) => {
  await open(page, '?view=league&layout=list');
  const title = page.getByTestId('day-title');
  await expect(title).toHaveText('Fri, Dec 11');
  await page.getByRole('button', { name: 'Next day' }).click();
  await expect(title).toHaveText('Sat, Dec 12');
  await page.getByRole('button', { name: 'Previous day' }).click();
  await page.getByRole('button', { name: 'Previous day' }).click();
  await expect(title).toHaveText('Thu, Dec 10');
  await page.getByTestId('today').click();
  await expect(title).toHaveText('Fri, Dec 11');
  await page.getByTestId('date-pick').click();
  const pop = page.getByTestId('date-picker');
  await expect(pop).toBeVisible();
  await pop.locator('[data-date="2026-12-15"]').click();
  await expect(title).toHaveText('Tue, Dec 15');
});

test('a month keeps "December 2026"; the team list day is short too', async ({ page }) => {
  await open(page, '?view=team&layout=calendar&team=HOU');
  await expect(page.getByTestId('period-title')).toHaveText('December 2026');
  await open(page, '?view=team&layout=list&team=HOU');
  await expect(page.getByTestId('team-day-title')).toHaveText(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat), [A-Z][a-z]{2} \d{1,2}$/);
});
