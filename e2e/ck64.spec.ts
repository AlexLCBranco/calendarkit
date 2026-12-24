// CK-64: the Schedule's and the Slate's second row in three zones (team left, date centre, views right), at 1920 × 1080:
// the header keeps its 92 px, the date box's middle sits under the main sections' middle and stays put from page to
// page, "List | Calendar" ends at the row's right edge, "All teams" has the team box's text colour, nothing wraps.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

const DAY = '2026-12-11';
const PAGES: [string, string][] = [
  ['Team List', '?view=team&layout=list&team=HOU'],
  ['Team Calendar', '?view=team&layout=calendar&team=HOU'],
  ['League List', '?view=league&layout=list'],
  ['Slate', '?view=league&layout=slate'],
];

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${DAY}T15:00:00Z`));
});

const open = async (page: Page, search: string) => {
  await page.goto(`${APP}${search}`);
  await expect(page.getByTestId('head-controls')).toBeVisible();
  await expect(page.getByTestId('date-box')).toBeVisible();
};

const measure = (page: Page) =>
  page.evaluate(() => {
    const box = (el: Element) => el.getBoundingClientRect();
    const row = document.querySelector<HTMLElement>('[data-testid="head-controls"]')!;
    const tabs = box(document.querySelector('[data-testid="where-tabs"]')!);
    const date = box(row.querySelector('[data-testid="date-box"]')!);
    const layout = row.querySelector('[role="tablist"][aria-label="Layout"]');
    const span = row.querySelector('[role="tablist"][aria-label="Span"]');
    const seen = [...row.querySelectorAll<HTMLElement>('button, a, h2, [data-testid="team-pos"]')].filter((e) => e.offsetParent !== null);
    const mids = seen.map((e) => box(e).top + box(e).height / 2);
    const pick = row.querySelector('[data-testid="pick-days"]');
    const all = row.querySelector('[data-testid="all-teams"]');
    const picker = row.querySelector('[data-testid="team-picker"]');
    return {
      header: box(document.querySelector('[data-testid="top-bar"]')!).height,
      headBottom: box(document.querySelector('[data-testid="top-bar"]')!).bottom,
      dateMid: date.left + date.width / 2,
      tabsMid: tabs.left + tabs.width / 2,
      layoutRight: layout ? box(layout).right : null,
      spanRight: span ? box(span).right : null,
      pickLeft: pick ? box(pick).left : null,
      pickRight: pick ? box(pick).right : null,
      rowRight: box(row).right,
      lines: Math.max(...mids) - Math.min(...mids),
      bottom: Math.max(...seen.map((e) => box(e).bottom)),
      allColor: all ? getComputedStyle(all).color : null,
      pickerColor: picker ? getComputedStyle(picker).color : null,
      month: [...row.querySelectorAll('.ck-team-period')].some((e) => e.getBoundingClientRect().width > 1),
    };
  });

test('1920 × 1080: the row in three zones on the team list and calendar, the league list and the Slate', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'at 1920 × 1080');
  const mids: number[] = [];
  for (const [name, search] of PAGES) {
    await open(page, search);
    const m = await measure(page);
    expect(m.header, name).toBe(92);
    expect(m.bottom, `${name}: nothing crosses the header's line`).toBeLessThanOrEqual(m.headBottom);
    expect(Math.abs(m.dateMid - m.tabsMid), `${name}: date box under the main tabs' middle`).toBeLessThanOrEqual(4);
    expect(m.lines, `${name}: one line`).toBeLessThanOrEqual(2);
    expect(m.month, `${name}: no month text at the row's end`).toBe(false);
    if (name === 'Slate') expect(m.layoutRight, 'the Slate: nothing at the right').toBeNull();
    else if (name === 'Team Calendar') {
      // "List | Calendar", the span, then "Pick days" (CK-152) against the edge
      expect(Math.abs(m.pickRight! - m.rowRight), name).toBeLessThanOrEqual(1);
      expect(m.spanRight!).toBeLessThan(m.pickLeft!);
      expect(m.layoutRight!).toBeLessThan(m.spanRight!);
    } else expect(Math.abs(m.layoutRight! - m.rowRight), `${name}: List | Calendar at the right edge`).toBeLessThanOrEqual(1);
    if (name.startsWith('Team')) expect(m.allColor, `${name}: All teams as bright as the team box`).toBe(m.pickerColor);
    mids.push(m.dateMid);
    await page.screenshot({ path: `test-output/ck64/${name.replace(/ /g, '-').toLowerCase()}.png`, clip: { x: 0, y: 0, width: 1920, height: 150 } });
  }
  expect(Math.max(...mids) - Math.min(...mids), 'the date box stays put from page to page').toBeLessThanOrEqual(1);
});

test('All teams and the team box are one control; Injuries and the team place on the left', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'at 1920 × 1080');
  await open(page, PAGES[0]![1]);
  const join = page.getByTestId('scope-join');
  await expect(join.getByTestId('all-teams')).toBeVisible();
  await expect(join.getByTestId('team-picker')).toBeVisible();
  const r = await page.evaluate(() => {
    const b = (s: string) => document.querySelector(s)!.getBoundingClientRect();
    return { all: b('[data-testid="all-teams"]'), pick: b('[data-testid="team-picker"]'), inj: b('[data-testid="team-injuries"]'), pos: b('[data-testid="team-pos"]'), date: b('[data-testid="date-box"]') };
  });
  // no gap between the two
  expect(Math.abs(r.pick.left - r.all.right)).toBeLessThanOrEqual(1);
  expect(r.inj.left).toBeGreaterThan(r.pick.right);
  expect(r.pos.left).toBeGreaterThan(r.inj.right);
  expect(r.pos.right).toBeLessThan(r.date.left);
  await expect(page.getByTestId('team-pos')).toHaveText(/^\d+(st|nd|rd|th) in the (East|West)$/);
  // the league: All teams lit; the selected switch tab is a tint, not a fill
  await join.getByTestId('all-teams').click();
  await expect(page.getByTestId('all-teams')).toHaveAttribute('aria-pressed', 'true');
  const tab = page.getByRole('tablist', { name: 'Layout' }).getByRole('tab', { name: 'List' });
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  const look = await tab.evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, color: getComputedStyle(e).color }));
  expect(look.bg).toMatch(/rgba\(78, 161, 255, 0\.16\)/);
  expect(look.color).toBe('rgb(78, 161, 255)');
});

test('1280 wide: the row still fits, its controls overlap nothing @size', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'at 1280');
  for (const [name, search] of PAGES) {
    await open(page, search);
    const parts = await page.evaluate(() => {
      const row = document.querySelector('[data-testid="head-controls"]')!;
      const q = (s: string) => [...row.querySelectorAll<HTMLElement>(s)].filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect());
      return { zones: [...q('[data-testid="scope-join"]'), ...q('[data-testid="team-injuries"], [data-testid="team-pos"]'), ...q('[data-testid="date-box"]'), ...q('[data-testid="today"]'), ...q('[role="tablist"]')].map((r) => [r.left, r.right] as const), right: row.getBoundingClientRect().right };
    });
    const sorted = [...parts.zones].sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i]![0], `${name}: part ${i} clears the one before`).toBeGreaterThanOrEqual(sorted[i - 1]![1]);
    expect(Math.max(...sorted.map((s) => s[1])), name).toBeLessThanOrEqual(parts.right + 1);
  }
});

test('Cup and Standings rows beside it (screenshots for the report)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'at 1920 × 1080');
  for (const [name, search] of [['cup', '?view=cup&cup=standings'], ['standings', '?view=standings']] as const) {
    await page.goto(`${APP}${search}`);
    await expect(page.getByTestId('head-controls')).toBeVisible();
    await expect(page.getByTestId('top-bar')).toHaveCSS('height', '92px');
    await page.screenshot({ path: `test-output/ck64/${name}.png`, clip: { x: 0, y: 0, width: 1920, height: 150 } });
  }
});
