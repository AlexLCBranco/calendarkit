// CK-201: every page of the private site at the windows the owner uses (docs/NARROW.md): his 1280 x 1024 monitor, half of
// it, half of the big screen, and two sizes between. Nothing sideways, no text over text or cut, a header of two lines,
// every control in reach. The walk sets its own window sizes, so it runs once (desktop-xl).

import { expect, test, type Page } from './fixtures';
import { misfits } from './fit';
import { asOf } from './snapshot';

const SIZES: [number, number][] = [[1280, 890], [1280, 650], [1366, 890], [1536, 890], [960, 870], [960, 650], [640, 870], [640, 650]];
const DAY = '2026-12-29';
const GAME = '0022600426';

const NOTES = {
  '0022600102': { pre: '', live: 'Lakers run in the third', post: '', shown: 'live' },
  '0022600026': { pre: 'Watch the zebra press, and who guards the ball handler when the bench comes in', live: '', post: 'Won by 39', shown: 'pre' },
  '0022600240': { pre: '', live: '', post: 'Easy home win', shown: 'post' },
};

/** Every page: its address, what shows it is drawn, and what to press on it first. */
const PAGES: Record<string, { at: string; ready: string; press?: string[] }> = {
  Slate: { at: `view=league&layout=slate&on=${DAY}`, ready: '.ck-slate-card' },
  'Slate, a Cup night': { at: 'view=league&layout=slate&on=2026-11-27', ready: '[data-testid="slate-cup"]' },
  Spots: { at: `view=league&layout=spots&on=${DAY}`, ready: '[data-testid="spot-row"]' },
  Notes: { at: 'view=league&layout=notes', ready: '[data-testid="notes-game"]' },
  'Schedule, list': { at: `view=league&layout=list&on=${DAY}`, ready: '.ck-llist .ck-card' },
  'Schedule, week': { at: `view=league&layout=calendar&on=${DAY}`, ready: '.ck-week-view .ck-month-game' },
  'Schedule, grid': { at: `view=league&layout=grid&on=${DAY}`, ready: '.ck-gcell' },
  'a team, list': { at: 'view=team&layout=list&team=BOS', ready: '.ck-team-rows .ck-card' },
  'a team, month': { at: 'view=team&layout=calendar&team=BOS', ready: '.ck-mcell' },
  'a team, 2 weeks': { at: 'view=team&layout=calendar&team=BOS&span=2w', ready: '.ck-scard' },
  'a team, zoomed days': { at: 'view=team&layout=calendar&team=BOS&zoom=2026-12-20..2026-12-29&on=2026-12-20', ready: '.ck-scard' },
  'two schedules, list': { at: `view=matchup&layout=list&game=${GAME}`, ready: '.ck-mlist-game' },
  'two schedules, calendar': { at: `view=matchup&layout=calendar&game=${GAME}`, ready: '.ck-lane-card' },
  Standings: { at: 'view=standings', ready: '.ck-sq' },
  ...Object.fromEntries(['main', 'splits', 'extended', 'form', 'schedule', 'ratings'].map((set) => [`Standings, ${set}`, { at: `view=standings&set=${set}`, ready: `.ck-st-pair[data-set="${set}"]` }])),
  'Standings, if the season ended today': { at: 'view=standings', ready: '.ck-st-pair', press: ['po-toggle', 'sim-toggle'] },
  'Standings, playoff race': { at: 'view=standings', ready: '.ck-st-pair', press: ['race-toggle'] },
  'Standings, a past season': { at: 'view=standings&season=2016', ready: '[data-testid="hist-bracket"]' },
  'Cup, groups': { at: 'view=cup&cup=standings', ready: '.ck-cup-pill' },
  'Cup, bracket': { at: 'view=cup&cup=bracket', ready: '[data-testid="lb-match"]' },
  'Cup, schedule by group': { at: 'view=cup&cup=schedule&cl=league&by=group', ready: '.ck-cg' },
  'Cup, schedule by date': { at: 'view=cup&cup=schedule&cl=league&by=date', ready: '.ck-cg' },
  'Cup, a team': { at: 'view=cup&cup=schedule&cl=team&ct=BOS', ready: '.ck-cup-team .ck-card' },
  'Cup, simulator': { at: 'view=cup&cup=simulator', ready: '.ck-kb-match' },
  'Cup, history': { at: 'view=cup&cup=history', ready: '.ck-hist-table' },
  'Cup, a past Cup': { at: 'view=cup&cup=history&hs=2025', ready: '[data-testid="hist-bracket"]' },
  'Cup, a past bracket': { at: 'view=cup&cup=history&hs=2025&hv=bracket', ready: '[data-testid="hist-full-bracket"]' },
};

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'sets its own window sizes: once is enough'));

async function start(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await asOf(page, '2026-12-30');
  await page.clock.setFixedTime(new Date('2026-12-30T15:00:00Z'));
  // the Notes page with something on it
  await page.addInitScript(([k, v]) => localStorage.setItem(k!, v!), ['ck:notes:v1', JSON.stringify(NOTES)]);
}

for (const [width, height] of SIZES)
  test(`CK-201: every page fits a ${width} x ${height} window @size`, async ({ page }) => {
    test.setTimeout(150_000);
    await start(page, width, height);
    for (const [name, { at, ready, press = [] }] of Object.entries(PAGES)) {
      await page.goto(`/calendar/?${at}`);
      await expect(page.locator(ready).first(), name).toBeVisible();
      for (const id of press) await page.getByTestId(id).click();
      await page.evaluate(() => document.fonts.ready);
      await expect.configure({ soft: true }).poll(() => misfits(page), { message: `${name} at ${width} x ${height}`, timeout: 6_000 }).toEqual([]);
    }
  });

test('CK-201: in half a small screen the page switches are behind "View", all in the window, and they work @size', async ({ page }) => {
  await start(page, 640, 650);
  await page.goto('/calendar/?view=team&layout=calendar&team=BOS');
  await expect(page.locator('.ck-mcell').first()).toBeVisible();
  await page.getByTestId('view-button').click();
  const list = page.locator('.ck-bar-view').getByRole('tab', { name: 'List', exact: true });
  await expect(list).toBeVisible();
  await expect.poll(() => misfits(page)).toEqual([]);
  await list.click();
  await expect(page).toHaveURL(/layout=list/);
  await expect(page.locator('.ck-team-rows .ck-card').first()).toBeVisible();
});

test('CK-201: what never goes: the names, the time, the score and the back-to-back, at every width @size', async ({ page }) => {
  for (const width of [1280, 960, 640]) {
    await start(page, width, 870);
    // the Slate, a night with everything on its cards: 11 Cup games, played, with back-to-backs
    await page.goto('/calendar/?view=league&layout=slate&on=2026-11-27');
    const card = page.locator('.ck-slate-cards > .ck-slate-card').filter({ has: page.locator('.ck-fx-b2b') }).first();
    for (const part of ['.ck-slate-status', '.ck-slate-name', '.ck-slate-score', '.ck-fx-b2b']) await expect(card.locator(part).first(), `${part} at ${width}`).toBeVisible();
    expect(await page.locator('.ck-slate-cards .ck-slate-name').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent)), `whole names at ${width}`).toEqual([]);
    // a team's month: its cells
    await page.goto('/calendar/?view=team&layout=calendar&team=BOS');
    const cell = page.locator('.ck-mcell').filter({ has: page.locator('[class*="b2b"]') }).first();
    for (const part of ['.ck-time', '.ck-self', '.ck-opp', '[class*="b2b"]']) await expect(cell.locator(part).first(), `${part} at ${width}`).toBeVisible();
    // Standings: name and record
    await page.goto('/calendar/?view=standings');
    for (const part of ['.ck-st-name', '[data-col="w"]', '[data-col="l"]']) await expect(page.locator('.ck-st-row').first().locator(part), `${part} at ${width}`).toBeVisible();
  }
});
