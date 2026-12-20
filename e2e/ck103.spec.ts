// CK-103 against the built app: Share — the header's menu (Copy link, Copy picture, Save picture), links that open the
// same view in a fresh browser (no history, no test hook: the address alone), a game's menu beside its "↗", a
// selection's "Copy link", the site's name under the pictures, the keyboard.
import { expect, test, type Browser, type Page } from './fixtures';
import { APP } from './app';

const TODAY = '2026-12-16';
// every parameter a shared link may carry: the view's own, nothing personal
const ALLOWED = new Set(['view', 'layout', 'team', 'tv', 'span', 'zoom', 'game', 'season', 'set', 'cup', 'hs', 'hv', 'cg', 'cl', 'by', 'ct', 'on', 'sf', 'games']);

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'desktop, one width');
  await page.clock.setFixedTime(new Date(`${TODAY}T15:00:00Z`));
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
});

const shareLine = async (page: Page, testId: string) => {
  if ((await page.getByTestId('share-button').getAttribute('aria-expanded')) !== 'true') await page.getByTestId('share-button').click();
  const line = page.getByTestId(testId);
  await expect(line).toBeVisible();
  return line;
};
const clipText = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
/** The PNG on the clipboard: its size in pixels. */
const clipImage = (page: Page) =>
  page.evaluate(async () => {
    for (let t = 0; t < 50; t++) {
      const item = (await navigator.clipboard.read()).find((i) => i.types.includes('image/png'));
      if (item) {
        const bmp = await createImageBitmap(await item.getType('image/png'));
        return { w: bmp.width, h: bmp.height };
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    return null;
  });

async function copyLink(page: Page): Promise<string> {
  await page.evaluate(() => navigator.clipboard.writeText(''));
  const line = await shareLine(page, 'share-link');
  await line.click();
  await expect(line).toHaveText('Copied ✓');
  const url = await clipText(page);
  const keys = [...new URL(url).searchParams.keys()];
  expect(keys.filter((k) => !ALLOWED.has(k)), `only the view's own parameters in ${url}`).toEqual([]);
  return url;
}

/** What makes a view the same: the address the app writes for it, its title, and what the view itself says. */
const viewOf = (page: Page) =>
  page.evaluate(() => {
    const p = new URLSearchParams(location.search);
    p.sort();
    const spots = document.querySelector('[data-testid="spots"]');
    return {
      address: p.toString(),
      title: document.title,
      spotsDay: spots?.getAttribute('data-day') ?? null,
      spotsFilter: [...document.querySelectorAll('[data-testid^="spot-chip-"][aria-pressed="true"]')].map((c) => c.getAttribute('data-testid')),
      selected: document.querySelector('[data-testid="selection-count"]')?.textContent ?? null,
    };
  });

/** The link opened in a browser of its own: a new context (no history, no storage), the plain address, same clock. */
async function openFresh(browser: Browser, url: string) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1000 }, timezoneId: 'America/Sao_Paulo' });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(`${TODAY}T15:00:00Z`));
  await page.goto(url);
  await expect(page.getByTestId('top-bar')).toBeVisible();
  return { page, close: () => context.close() };
}

// [name, address, on screen, what the person did there before sharing]
const VIEWS: [string, string, (page: Page) => Promise<void>, ((page: Page) => Promise<void>)?][] = [
  ['the Slate on a day far ahead', `?view=league&layout=slate&on=2027-03-30`, async (page) => void (await expect(page.getByTestId('slate')).toBeVisible())],
  ['a team calendar, 2 weeks, in February', `?view=team&layout=calendar&team=LAL&span=2w&on=2027-02-07`, async (page) => void (await expect(page.locator('.ck-team-grid')).toBeVisible())],
  ['a team list on a past day', `?view=team&layout=list&team=BOS&on=2026-11-05`, async (page) => void (await expect(page.getByTestId('team-list')).toBeVisible())],
  ['zoomed days', `?view=team&layout=calendar&team=BOS&zoom=2026-12-10..2026-12-19`, async (page) => void (await expect(page).toHaveTitle(/Dec 10 – 19/))],
  ['a Cup History season', `?view=cup&cup=history&hs=2024`, async (page) => void (await expect(page.getByTestId('cup-history')).toBeVisible())],
  ['a past Standings season', `?view=standings&season=2016`, async (page) => void (await expect(page.getByTestId('nba-history')).toBeVisible())],
  [
    'Spots with its filter',
    `?view=league&layout=spots&on=${TODAY}`,
    async (page) => void (await expect(page.getByTestId('spots')).toBeVisible()),
    async (page) => {
      await page.getByTestId('spot-chip-b2b2').click();
      await expect(page.getByTestId('spot-chip-b2b2')).toHaveAttribute('aria-pressed', 'true');
    },
  ],
];

for (const [name, query, ready, act] of VIEWS) {
  test(`Copy link: ${name} opens the same in a fresh browser`, async ({ page, browser }) => {
    await page.goto(`${APP}${query}`);
    await ready(page);
    await act?.(page);
    const want = await viewOf(page);
    const url = await copyLink(page);
    expect(new URL(url).searchParams.has('date'), 'date= is never read: the day travels as on=').toBe(false);
    const fresh = await openFresh(browser, url);
    try {
      await ready(fresh.page);
      await expect.poll(() => viewOf(fresh.page)).toEqual(want);
    } finally {
      await fresh.close();
    }
  });
}

test('the matchup page (two schedules side by side) travels too', async ({ page, browser }) => {
  await page.goto(`${APP}?view=league&layout=slate&on=2027-01-15`);
  const id = await page.locator('.ck-slate-card').first().getAttribute('data-game-id');
  await page.goto(`${APP}?view=matchup&layout=list&game=${id}`);
  await expect(page.getByTestId('matchup-lists')).toBeVisible();
  const want = await viewOf(page);
  const fresh = await openFresh(browser, await copyLink(page));
  try {
    await expect(fresh.page.getByTestId('matchup-lists')).toBeVisible();
    expect(await viewOf(fresh.page)).toEqual(want);
  } finally {
    await fresh.close();
  }
});

test('Copy picture puts an image on the clipboard; the strip adds the site line under it, and is remembered', async ({ page }) => {
  await page.goto(`${APP}?view=standings`);
  await expect(page.getByTestId('standings-capture')).toBeVisible();
  const copy = async () => {
    await page.evaluate(() => navigator.clipboard.writeText(''));
    const line = await shareLine(page, 'copy-view');
    await line.click();
    await expect(line).toHaveAttribute('data-state', 'copied', { timeout: 60_000 });
    return (await clipImage(page))!;
  };
  // the owner's site: off by default
  await shareLine(page, 'share-strip');
  await expect(page.getByTestId('share-strip')).not.toBeChecked();
  const plain = await copy();
  expect(plain.w).toBeGreaterThan(500);
  await page.getByTestId('share-strip').check();
  const strip = await copy();
  expect(strip.w).toBe(plain.w);
  // 22 CSS px at the picture's own pixel density
  const density = plain.w / (await page.getByTestId('standings-capture').evaluate((e) => e.scrollWidth));
  expect(Math.abs(strip.h - plain.h - 22 * density)).toBeLessThanOrEqual(2);
  await page.reload();
  await shareLine(page, 'share-strip');
  await expect(page.getByTestId('share-strip')).toBeChecked();
  await page.getByTestId('share-strip').uncheck();
  expect(await page.evaluate(() => localStorage.getItem('ck:sharestrip:v1'))).toBeNull();
});

test('Save picture downloads a PNG; no "Share…" line on a desktop', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=list&on=${TODAY}`);
  await shareLine(page, 'save-view');
  await expect(page.getByTestId('share-system')).toHaveCount(0);
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), page.getByTestId('save-view').click()]);
  expect(download.suggestedFilename()).toMatch(/^calendarkit-all-teams-list-.*\.png$/);
  await expect(page.getByTestId('save-view')).toHaveText('Saved ✓');
});

test('the menu works with the keyboard', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate&on=${TODAY}`);
  const button = page.getByTestId('share-button');
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('share-button-menu')).toBeVisible();
  await expect(page.getByTestId('share-link')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('copy-view')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('share-link')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('share-button-menu')).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  // open again, Enter on "Copy link": copied, the line says so, then says its name again
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('share-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('share-link')).toHaveText('Copied ✓');
  expect(await clipText(page)).toContain('layout=slate');
  await expect(page.getByTestId('share-link')).toHaveText('Copy link', { timeout: 3000 });
});

test('a game: its menu beside "↗" copies a link to its night (outlined there) and its picture', async ({ page, browser }) => {
  await page.goto(`${APP}?view=league&layout=list&on=2026-11-18`);
  const row = page.locator('[data-testid="league-list"] .ck-card').nth(1);
  const id = (await row.getAttribute('data-game-id'))!;
  await row.hover();
  await row.getByTestId('share-game').click();
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await page.getByTestId('share-game-link').click();
  await expect(page.getByTestId('share-game-link')).toHaveText('Copied ✓');
  const url = await clipText(page);
  const p = new URL(url).searchParams;
  expect([p.get('view'), p.get('layout'), p.get('games')]).toEqual(['league', 'slate', id]);
  expect(p.get('on')).toMatch(/^2026-11-1[78]$/); // the game's ET date
  await page.getByTestId('share-game-picture').click();
  await expect(page.getByTestId('share-game-picture')).toHaveAttribute('data-state', 'copied', { timeout: 30_000 });
  expect(await clipImage(page)).not.toBeNull();

  const fresh = await openFresh(browser, url);
  try {
    await expect(fresh.page.getByTestId('slate')).toBeVisible();
    await expect(fresh.page.getByTestId('selection-count')).toHaveText('1 game selected');
    await expect(fresh.page.locator(`.ck-slate-card[data-game-id="${id}"]`)).toHaveCSS('outline-style', 'solid');
  } finally {
    await fresh.close();
  }
});

test('a selection: Copy picture stays, Copy link opens the same view with those games outlined', async ({ page, browser }) => {
  await page.goto(`${APP}?view=team&layout=calendar&team=BOS&on=2026-12-01`);
  const cards = page.locator('.ck-team-grid .ck-card');
  await expect(cards.first()).toBeVisible();
  const a = (await cards.nth(0).boundingBox())!;
  const b = (await cards.nth(1).boundingBox())!;
  await page.mouse.move(a.x + 4, a.y + 4);
  await page.mouse.down();
  await page.mouse.move(a.x + 30, a.y + 20, { steps: 4 });
  await page.mouse.move(b.x + b.width - 4, b.y + b.height - 4, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByTestId('selection-bar')).toBeVisible();
  // the outlined games
  const ids = await page.locator('.ck-team-grid .ck-card[data-game-id]').evaluateAll((cs) => cs.filter((c) => getComputedStyle(c).outlineStyle === 'solid').map((c) => c.getAttribute('data-game-id')));
  expect(new Set(ids).size).toBeGreaterThanOrEqual(2);
  await expect(page.getByTestId('copy-selection')).toBeVisible();
  await page.getByTestId('selection-link').click();
  await expect(page.getByTestId('selection-link')).toHaveText('Copied ✓');
  const url = await clipText(page);
  expect(new Set(new URL(url).searchParams.get('games')!.split(','))).toEqual(new Set(ids));
  const fresh = await openFresh(browser, url);
  try {
    await expect(fresh.page.getByTestId('selection-count')).toHaveText(`${new Set(ids).size} games selected`);
    expect(new URL(fresh.page.url()).searchParams.get('team')).toBe('BOS');
  } finally {
    await fresh.close();
  }
});

test('a Slate card: its game button\'s pop-up ends with the two Share lines; the card itself is unchanged', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate&on=2026-11-25`);
  const card = page.locator('[data-testid="slate"] .ck-slate-card').nth(2);
  const id = (await card.getAttribute('data-game-id'))!;
  await expect(card.locator('[data-testid="share-game"]')).toHaveCount(0);
  await card.getByTestId('game-menu').click();
  const pop = page.getByTestId('game-links-popup');
  await expect(pop.getByTestId('game-share-lines')).toBeVisible();
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await pop.getByTestId('share-game-link').click();
  await expect(pop.getByTestId('share-game-link')).toHaveText('Copied ✓');
  const p = new URL(await clipText(page)).searchParams;
  expect([p.get('layout'), p.get('games'), p.get('on')]).toEqual(['slate', id, '2026-11-25']);
  await pop.getByTestId('share-game-picture').click();
  await expect(pop.getByTestId('share-game-picture')).toHaveAttribute('data-state', 'copied', { timeout: 30_000 });
  const img = (await clipImage(page))!;
  const w = await card.evaluate((c) => c.getBoundingClientRect().width);
  expect(img.w / w).toBeGreaterThan(1.5); // the card at the copy's pixel density
});
