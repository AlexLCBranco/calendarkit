// Smoke test: the app loads, league and team views render, no console errors. Screenshots for review go to
// e2e/screenshots/ (git-ignored).

import { expect, test, type Page } from './fixtures';
import { nightToCome } from './snapshot';
import { isRotationkitConfigured } from '../src/private/rotationkit';
import { pickScope, setOption, teamBox } from './nav';

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** League → Calendar is the week view where 7 columns fit a game line (desktop widths), else the count grid. */
const weekView = (project: string) => project === 'desktop' || project === 'desktop-xl';

const shot = (page: Page, name: string, project: string) => page.screenshot({ path: `e2e/screenshots/${project}-${name}.png`, fullPage: true });

test('league view and team view render without console errors @size', async ({ page }, info) => {
  const errors = collectErrors(page);
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z')); // a night with games (the real clock may land on a day without any)
  await page.goto('/calendar/');

  // League → List (default): game days with games, week strip, TV filter.
  await expect(page.getByTestId('day-title')).toBeVisible();
  await expect(page.locator('[data-game-id]').first()).toBeVisible();
  await shot(page, 'league-day', info.project.name);

  await setOption(page, 'TV games only', true);
  await expect(page.locator('[data-game-id]:not(:has([data-testid="tv-badge"]))')).toHaveCount(0);
  await setOption(page, 'TV games only', false);

  // League → Calendar (week view on desktop, count grid on tablet/phone) → click a day → list at that day.
  await page.getByRole('tab', { name: 'Calendar' }).click();
  const full = weekView(info.project.name);
  await expect(page.getByRole('region', { name: full ? 'League week' : 'Month navigator' })).toBeVisible();
  await shot(page, 'league-month', info.project.name);
  const day = page.locator(full ? '[data-testid="day-header"]:not([disabled])' : '.ck-count-cell:not([disabled])').last();
  const date = full ? await day.evaluate((b) => b.closest('[data-date]')!.getAttribute('data-date')) : await day.getAttribute('data-date');
  await day.click();
  await expect(page.locator('[data-testid="league-list"] .ck-lday[data-day]')).toHaveAttribute('data-day', date!); // That day only, not in the URL (a big night's Slate link carries data-day too)
  await expect(page.locator('[data-game-id]').first()).toBeVisible();

  // Team view (month grid).
  await page.getByRole('tab', { name: 'Calendar' }).click();
  await pickScope(page, 'Los Angeles Lakers');
  await expect(page).toHaveURL(/team=LAL/);
  await expect(page.locator('.ck-cell-game').first()).toBeVisible();
  await shot(page, 'team-month', info.project.name);

  expect(errors).toEqual([]);
});

test('league week view: every game listed with local logos, no broken images, no sideways scroll @size', async ({ page }, info) => {
  const errors = collectErrors(page);
  const cdn: string[] = [];
  page.on('request', (r) => r.url().includes('cdn.nba.com') && cdn.push(r.url()));
  await page.goto('/calendar/?view=league&date=2026-11-02'); // Nov 2: 15 games
  await page.getByRole('tab', { name: 'Calendar' }).click();
  const project = info.project.name;

  if (!weekView(project)) {
    await expect(page.getByRole('region', { name: 'Month navigator' })).toBeVisible();
    await expect(page.getByLabel('November 2: 15 games')).toBeVisible();
    await expect(page.locator('.ck-month-game')).toHaveCount(0);
  } else {
    await expect(page.getByRole('region', { name: 'League week' })).toBeVisible();
    await expect(page.locator('[data-date="2026-11-02"] .ck-month-game')).toHaveCount(15);
    // the week of Nov 15 (Nov 15: 9 games in many time groups): one column of games per day (one week only since CK-58)
    await page.goto('/calendar/?view=league&layout=calendar&date=2026-11-15');
    await expect(page.locator('[data-date="2026-11-15"] .ck-month-game')).toHaveCount(9);
    await page.waitForFunction(() => [...document.images].every((i) => i.complete));
    expect(await page.evaluate(async () => (await document.fonts.ready, document.fonts.check('600 11px "Inter ck"')))).toBe(true);
    const r = await page.evaluate(() => {
      const box = (e: Element) => e.getBoundingClientRect();
      const inner = (cell: Element) => {
        const cs = getComputedStyle(cell);
        const b = box(cell);
        return { left: b.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), right: b.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) };
      };
      const lines = [...document.querySelectorAll('.ck-month-game')];
      const cell = document.querySelector('[data-date="2026-11-15"]')!;
      const ci = inner(cell);
      const lineW = box(lines[0]!).width;
      // Nov 15 (9 games, many time groups): the day is one list down a single column.
      const nov15 = document.querySelector('[data-date="2026-11-15"]')!;
      const flow = [...nov15.querySelectorAll('.ck-mcol')].map((col) => {
        const items = [...col.querySelectorAll('.ck-tlabel, li')];
        const bottom = items.reduce((a, b) => (box(b).bottom > box(a).bottom ? b : a));
        return {
          ids: [...col.querySelectorAll('li')].map((li) => li.getAttribute('data-game-id')),
          lefts: [...new Set([...col.querySelectorAll('li')].map((li) => Math.round(box(li).left)))],
          height: box(bottom).bottom - box(items[0]!).top,
          endsWithGame: bottom.tagName === 'LI',
        };
      });
      const unit = box(nov15.querySelector('.ck-tgroup')!).height + parseFloat(getComputedStyle(nov15.querySelector('.ck-mcol')!).rowGap);
      // visual reading order: by column position, then top to bottom
      const visual = [...nov15.querySelectorAll('li')].sort((a, b) => box(a).left - box(b).left || box(a).top - box(b).top).map((li) => li.getAttribute('data-game-id'));
      const domOrder = [...nov15.querySelectorAll('li')].map((li) => li.getAttribute('data-game-id'));
      const imgs = [...document.querySelectorAll('.ck-week-view img')];
      return {
        content: box(document.querySelector('.ck-root')!).width,
        cols: cell.querySelectorAll('.ck-month-day > .ck-mcol').length,
        scale: Number(document.querySelector<HTMLElement>('.ck-week-view')!.dataset.scale),
        cellInner: ci.right - ci.left,
        lineW,
        flow,
        unit,
        visual,
        domOrder,
        lineWidths: [...new Set(lines.map((l) => Math.round(box(l).width * 100) / 100))],
        font: getComputedStyle(document.querySelector('.ck-mtri')!).fontSize,
        logo: box(document.querySelector('.ck-week-view .ck-logo-backing')!).width,
        images: document.images.length,
        broken: [...document.images].filter((i) => i.naturalWidth === 0).map((i) => i.src),
        unbacked: imgs.filter((i) => !i.parentElement!.classList.contains('ck-logo-backing')).length,
        // nothing clipped: each line inside its cell's content box; each tricode inside its column
        clipped: lines.filter((l) => { const c = inner(l.closest('.ck-cell')!); const b = box(l); return b.left < c.left - 0.5 || b.right > c.right + 0.5; }).length,
        triOverflow: [...document.querySelectorAll('.ck-mtri')].filter((t) => box(t.firstElementChild!).width > box(t).width + 0.01).length,
        visibleText: document.querySelector('.ck-week-view')!.textContent ?? '',
        // the line's own text: the fatigue row under it (.ck-mfx) has its own checks
        lineTexts: lines.map((l) => [...l.childNodes].filter((n) => !(n as Element).classList?.contains('ck-mfx')).map((n) => n.textContent).join('')),
        // the "@" sits between the away tricode and the home logo without touching either
        atClear: lines.filter((l) => { const at = box(l.querySelector('.ck-at')!); const t = l.querySelectorAll('.ck-mtri-text'); const logo = l.querySelectorAll('.ck-logo-backing')[1]!; return !(at.width > 0 && at.left >= box(t[0]!).right && at.right <= box(logo).left); }).length,
      };
    });
    console.log(`[${project}] content ${r.content}px, cols ${r.cols}, cell inner ${r.cellInner.toFixed(2)}px, line ${r.lineW.toFixed(2)}px, spare ${(r.cellInner - r.lineW).toFixed(2)}px, font ${r.font}, logo ${r.logo}px`);
    expect(r.images).toBeGreaterThanOrEqual(2 * r.lineTexts.length); // two logos per game line
    expect(r.broken).toEqual([]);
    expect(r.unbacked).toBe(0);
    expect(r.clipped).toBe(0);
    expect(r.triOverflow).toBe(0);
    expect(r.atClear).toBe(0);
    expect(r.lineWidths).toHaveLength(1); // every line the same width → columns line up across cells
    expect(r.visibleText).not.toMatch(/ESPN|NBC|Peacock|Prime Video|NBA TV|ABC|Telemundo/);
    // "HOU@ATL" on every line, a played game with its scores and any OT ("IND124@131PHI", "NYK112@108TOROT")
    // against the live site a game of the week may be on: its score so far (from 0) and "LIVE" ("POR21@37NYKLIVE")
    const line = /^[A-Z]{3}(?:@[A-Z]{3}|\d{1,3}@\d{1,3}[A-Z]{3}(?:\d?OT\d?)?)(?:TV|LIVE)*$/;
    expect(r.lineTexts.every((t) => line.test(t)), r.lineTexts.find((t) => !line.test(t))).toBe(true);
    if (project === 'desktop' || project === 'desktop-xl') {
      // the one-week lines are scaled to the day cell: at least the 11 px / 16 px two-row line at 1280; at 1920 one
      // line per game (CK-60, CK-117), 10.56 px letters and 13.4 px logos, the widest line as wide as the cell
      const one = project === 'desktop-xl';
      expect(r.scale).toBeGreaterThanOrEqual(one ? 0.96 : 1);
      expect(parseFloat(r.font)).toBeGreaterThanOrEqual(one ? 10.56 : 11);
      expect(r.logo).toBeGreaterThanOrEqual(one ? 13.4 : 16);
    }
    // the aligned 155 px line: one column of games per day at 1280 and 1920
    expect(r.cols).toBe(1);
    expect(r.flow).toHaveLength(1);
    expect(r.flow[0]!.lefts).toHaveLength(1);
    expect(r.flow[0]!.endsWithGame).toBe(true);
    expect(r.visual).toEqual(r.domOrder);
    if (project === 'desktop-xl') {
      expect(r.content).toBeGreaterThanOrEqual(1700);
      expect(r.lineW).toBeLessThanOrEqual(r.cellInner);
    }
    // TV pill tooltip: network names on hover (one floating tooltip, never clipped by the cell). A played game has
    // its score in the pill's place, so this part is on a week still to come in the snapshot.
    await page.goto(`/calendar/?view=league&date=${nightToCome()}`);
    await page.getByRole('tab', { name: 'Calendar' }).click();
    const pill = page.locator('.ck-week-view .ck-tv-pill').first();
    await pill.hover();
    await expect(page.getByTestId('tooltip')).toHaveText((await pill.getAttribute('data-tip'))!);
    await page.mouse.move(0, 0);
    await shot(page, 'league-month-nov', project);
  }
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sideways).toBeLessThanOrEqual(0);
  expect(cdn).toEqual([]);
  expect(errors).toEqual([]);
});

test('Rotations action on a finished day only when ROTATIONKIT_BASE_URL is set', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/calendar/?view=league&date=2026-10-21'); // opening night week: long over
  const day = page.locator('[data-day="2026-10-21"]');
  await expect(day.locator('[data-game-id]').first()).toBeVisible();
  const games = await day.locator('[data-game-id]').count();
  await expect(day.getByTestId('open-game')).toHaveCount(isRotationkitConfigured() ? games : 0);
  if (!isRotationkitConfigured()) await expect(page.getByTestId('open-game')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('deep link opens the team view for a team', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/calendar/?view=team&team=BOS');
  await expect(teamBox(page)).toHaveAttribute('data-team-id', '1610612738');
  await expect(page.locator('.ck-cell-game').first()).toBeVisible();
  expect(errors).toEqual([]);
});

// The odds function on the deployed site. A deploy once crashed on load (500
// FUNCTION_INVOCATION_FAILED: an extensionless ESM import) and nothing noticed: `vite preview` answers no odds without
// running it. Live only (the CI live job): a season day answers 200 with a games map, a bad date 400.
// Gated on E2E_LIVE=1 (set by CI's live job and `npm run e2e:live`), not on E2E_BASE_URL alone — a local build
// served on its own address (E2E_BASE_URL=http://localhost:…) has no odds function, so the test always failed there.
test('live: /calendar/api/odds answers (200 for a day, 400 without a date)', async ({ request }, info) => {
  test.skip(process.env.E2E_LIVE !== '1', 'live only: runs only in the CI live job (E2E_LIVE=1); a local build has no odds function (vite preview answers no odds)');
  test.skip(info.project.name !== 'desktop-xl', 'once');
  const day = await request.get('/calendar/api/odds?date=2026-11-04');
  expect(day.status()).toBe(200);
  const body = (await day.json()) as { date: string; games: Record<string, { away: number; home: number }> };
  expect(body.date).toBe('2026-11-04');
  expect(typeof body.games).toBe('object');
  for (const [k, o] of Object.entries(body.games)) {
    expect(k).toMatch(/^[A-Z]{2,3}@[A-Z]{2,3}$/);
    expect(o.away).toBeGreaterThan(1);
    expect(o.home).toBeGreaterThan(1);
  }
  expect((await request.get('/calendar/api/odds')).status()).toBe(400);
});

// CK-120: the private site wears a small "PRIVATE" mark in the header's corner, on every page, covering nothing; its
// name is CalendarKit. (This build is private only with the private key: CI's secret, the owner's .env.local.)
test('the private site: CalendarKit, with the PRIVATE mark in the header corner @size', async ({ page }) => {
  await page.goto('/calendar/');
  await expect(page).toHaveTitle(/— CalendarKit$/);
  await expect(page.getByTestId('app-name')).toHaveText('CalendarKit');
  for (const view of ['', '?view=standings', '?view=cup', '?view=league&layout=slate']) {
    if (view) await page.goto(`/calendar/${view}`);
    const mark = page.getByTestId('private-mark');
    await expect(mark).toBeVisible();
    await expect(mark).toHaveText('PRIVATE');
    const box = (await mark.boundingBox())!;
    const head = (await page.getByTestId('top-bar').boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(head.x);
    expect(box.y).toBeGreaterThanOrEqual(head.y);
    expect(box.y + box.height).toBeLessThanOrEqual(head.y + head.height);
    // in the header's left margin: left of everything in its rows
    const firstLeft = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.ck-header .ck-head-row > *, .ck-header button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => r.left)));
    expect(box.x + box.width).toBeLessThanOrEqual(firstLeft);
  }
  // still there after scrolling (the header is pinned)
  await page.mouse.wheel(0, 2000);
  await expect(page.getByTestId('private-mark')).toBeInViewport();
});
