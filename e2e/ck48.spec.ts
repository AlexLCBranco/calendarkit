// CK-48 against the built app: the two-row header (the main sections Slate · Schedule · Cup · Standings on top, the open
// section's parts and the page's controls under them), still 92 px (36 + 38) on every page; the Slate one click away
// from every page; the Schedule's view switch without Slate; old addresses, back / forward and titles still work.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { destination } from './nav';

const DAY = '2026-11-21';
test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only');
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
});

const open = async (page: Page, search: string) => {
  await page.goto(`${APP}${search}`);
  await expect(page.getByTestId('head-controls')).toBeVisible();
};

const PAGES: [string, string][] = [
  ['League List', '?view=league&layout=list'],
  ['League Calendar', '?view=league&layout=calendar'],
  ['Slate', '?view=league&layout=slate'],
  ['Team List', '?view=team&layout=list&team=LAL'],
  ['Team Calendar', '?view=team&layout=calendar&team=LAL'],
  ['Cup Groups', '?view=cup&cup=standings'],
  ['Cup Bracket', '?view=cup&cup=bracket'],
  ['Cup Schedule, a team', '?view=cup&cup=schedule&cl=team&ct=LAL'],
  ['Cup History', '?view=cup&cup=history'],
  ['Standings', '?view=standings'],
  ['Standings, a past season', '?view=standings&season=2016'],
];

test('every page: 92 px header, two rows (36 + 38), the four sections all on screen, the open one lit, no menu down the side @size', async ({ page }) => {
  for (const [name, search] of PAGES) {
    await open(page, search);
    const m = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const head = box('[data-testid="top-bar"]');
      const sections = [...document.querySelectorAll<HTMLElement>('[data-testid="where-tabs"] button')].map((b) => ({ text: b.textContent, on: b.getAttribute('aria-current') === 'page', r: b.getBoundingClientRect() }));
      return {
        height: head.height,
        row1: box('.ck-head-row').height,
        row2: box('.ck-head-row2').height,
        sections: sections.map((s) => s.text),
        lit: sections.filter((s) => s.on).map((s) => s.text),
        inside: sections.every((s) => s.r.width > 0 && s.r.left >= 0 && s.r.right <= innerWidth && s.r.bottom <= head.top + 42),
        app: document.querySelector('[data-testid="app-name"]')!.textContent,
        crumbs: document.querySelectorAll('[data-testid="breadcrumb"], [data-testid="crumb"]').length,
        // nothing tall and narrow pinned at the left: no side menu
        sideMenu: [...document.querySelectorAll<HTMLElement>('nav, aside')].some((n) => {
          const r = n.getBoundingClientRect();
          return r.left < 40 && r.height > 300 && r.width < 320;
        }),
      };
    });
    expect(m.height, name).toBe(92);
    expect([m.row1, m.row2], name).toEqual([36, 38]);
    expect(m.sections, name).toEqual(['Slate', 'Schedule', 'Cup', 'Standings']);
    expect(m.lit, name).toEqual([name === 'Slate' ? 'Slate' : name.startsWith('Cup') ? 'Cup' : name.startsWith('Standings') ? 'Standings' : 'Schedule']);
    expect(m.inside, name).toBe(true);
    expect(m.app, name).toBe('CalendarKit');
    expect(m.crumbs, name).toBe(0);
    expect(m.sideMenu, name).toBe(false);
  }
});

for (const [name, search] of [
  ['a team\'s calendar', '?view=team&layout=calendar&team=BOS'],
  ['the Cup', '?view=cup&cup=standings'],
  ['Standings', '?view=standings'],
] as const)
  test(`from ${name}: one click on "Slate" opens the Slate; back returns`, async ({ page }) => {
    await open(page, search);
    const before = page.url();
    await destination(page, 'Slate').click();
    await expect(page.getByTestId('slate')).toBeVisible();
    await expect(destination(page, 'Slate')).toHaveAttribute('aria-current', 'page');
    await expect(page).toHaveURL(/view=league&layout=slate/);
    await expect(page).toHaveTitle(/^Slate · /);
    await page.goBack();
    await expect(page).toHaveURL(before);
    await expect(page.getByTestId('slate')).toHaveCount(0);
  });

test('the Schedule\'s view switch is List · Calendar (no Slate); Schedule comes back as it was left', async ({ page }) => {
  await open(page, '?view=team&layout=calendar&team=BOS');
  await expect(page.getByRole('tablist', { name: 'Layout' }).getByRole('tab')).toHaveText(['List', 'Calendar']);
  // the picked team is the lit part, with its logo and full name
  const box = page.getByTestId('team-picker');
  await expect(box).toContainText('Boston Celtics');
  await expect(box.locator('img, svg').first()).toBeVisible();
  await destination(page, 'Slate').click();
  await expect(page.getByRole('tablist', { name: 'Layout' })).toHaveCount(0);
  await destination(page, 'Schedule').click();
  await expect(page).toHaveURL(/view=team&layout=calendar&team=BOS/);
});

test('an old address (a team with layout=slate) still opens: the team\'s List, in Schedule', async ({ page }) => {
  await open(page, '?view=team&layout=slate&team=BOS');
  await expect(page.getByTestId('team-list')).toBeVisible();
  await expect(destination(page, 'Schedule')).toHaveAttribute('aria-current', 'page');
  // All teams from there is the League List, never the Slate
  await page.getByTestId('all-teams').click();
  await expect(page.getByTestId('league-list')).toBeVisible();
});
