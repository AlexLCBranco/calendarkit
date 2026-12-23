// The Slate's self-contained part on a page of its own (slate.html: src/slate/ only, no app
// shell). Its cards show what calendarkit's Slate cards show (same day, same notes — one origin, one localStorage) in the
// tight grid's look (CK-139; its pixels: slate-same.spec.ts); nothing is drawn between them; its only requests are its own files, the snapshot (once, however many
// widgets) and the logos; nothing ticks at rest; a note typed in calendarkit shows in the widget and back, live.

import { expect, test, type Page } from './fixtures';
import { setNotes } from './nav';
import { APP } from './app';

const NOW = new Date('2026-11-15T15:00:00Z');
const DAY = '2026-11-02'; // 15 games in the snapshot: TV games, B2Bs, finals
const PLAYED = '2026-10-27';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

/** Counts timers and frames the page asks for from the moment `__ckCount.reset()` is called. */
const countTimers = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { __ckCount: { n: number; what: string[]; reset: () => void } };
    w.__ckCount = { n: 0, what: [], reset: () => ((w.__ckCount.n = 0), (w.__ckCount.what = [])) };
    for (const name of ['setTimeout', 'setInterval', 'requestAnimationFrame', 'requestIdleCallback'] as const) {
      const real = (window as unknown as Record<string, (...a: unknown[]) => unknown>)[name];
      if (!real) continue;
      (window as unknown as Record<string, unknown>)[name] = (...a: unknown[]) => {
        w.__ckCount.n++;
        w.__ckCount.what.push(name);
        return real.apply(window, a);
      };
    }
  });

async function openWidget(page: Page, query: string) {
  await page.goto(`${APP}slate.html?${query}`);
  await expect(page.getByTestId('slate-widget').first().locator('.ck-slate-card').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  await page.waitForTimeout(500); // the logos' SVGs are redrawn sharper a moment after they first show
  await page.mouse.move(0, 0);
}

async function openSlate(page: Page, date: string) {
  await page.clock.setFixedTime(NOW);
  await page.goto(`${APP}?view=league&layout=slate&date=${date}`);
  await expect(page.locator('[data-testid="slate"] .ck-slate-card').first()).toBeVisible();
  await setNotes(page, true);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  await page.waitForTimeout(500); // the logos' SVGs are redrawn sharper a moment after they first show
  await page.mouse.move(0, 0);
}

for (const date of [DAY, PLAYED]) {
  test(`the widget's cards are the Slate page's: the same games in the same order, the same words and logos, the same notes (${date})`, async ({ page, context }) => {
    const notes = { pre: 'Watch the starters', live: 'Run 12-2', post: 'Closing lineup:\nA\nB\nC\nD', shown: 'post' };
    await openSlate(page, date);
    const ids = await page.locator('[data-testid="slate"] .ck-slate-card').evaluateAll((cs) => cs.map((c) => c.getAttribute('data-game-id')!));
    await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), ['ck:notes:v1', JSON.stringify({ [ids[0]!]: notes, [ids[1]!]: { ...notes, shown: 'pre' } })]);
    await openSlate(page, date);
    // the odds are the site's only (the widget page asks for none)
    const content = (p: Page, sel: string) =>
      p.locator(`${sel} .ck-slate-card`).evaluateAll((cs) =>
        cs.map((c) => ({
          id: c.getAttribute('data-game-id'),
          label: c.getAttribute('aria-label'),
          text: [...c.querySelectorAll('.ck-slate-strip, .ck-slate-name, .ck-slate-score, .ck-slate-rec, .ck-slate-streak, [data-testid="fatigue"], [data-testid="note-slot"], [data-testid="note-text"]')].map((e) => (e.textContent ?? '').trim()),
          logos: [...c.querySelectorAll('img')].map((i) => [new URL(i.src).pathname, i.naturalWidth > 0]),
        })),
      );
    const app = await content(page, '[data-testid="slate"]');
    const widget = await context.newPage();
    await widget.clock.setFixedTime(NOW);
    await openWidget(widget, `date=${date}&width=1840`);
    expect(app.map((c) => c.id)).toEqual(ids);
    expect(await content(widget, '')).toEqual(app);
    // the notes are the same ones (one origin)
    await expect(widget.locator(`[data-game-id="${ids[0]}"] [data-testid="note-slot"]`)).toHaveText('POST');
    // innerText: the note's line breaks are <br> in the editable box (CK-56)
    await expect.poll(() => widget.locator(`[data-game-id="${ids[0]}"] [data-testid="note-text"]`).innerText()).toBe(notes.post);
  });
}

test('nothing between the cards: no background on the widget, its grid or around it @size', async ({ page }) => {
  await openWidget(page, `date=${DAY}&width=1800`);
  const bg = await page.evaluate(() => {
    const w = document.querySelector('[data-testid="slate-widget"]')!;
    const grid = w.querySelector('.ck-slate-grid')!;
    const card = w.querySelector('.ck-slate-card')!;
    return { widget: getComputedStyle(w).backgroundColor, grid: getComputedStyle(grid).backgroundColor, card: getComputedStyle(card).backgroundColor, cols: grid.getAttribute('data-cols') };
  });
  expect(bg.widget).toBe('rgba(0, 0, 0, 0)');
  expect(bg.grid).toBe('rgba(0, 0, 0, 0)');
  expect(bg.card).not.toBe('rgba(0, 0, 0, 0)');
  expect(bg.cols).toBe('2');
  // one column below two note boxes of SLATE_NOTE_MIN, as in calendarkit (1233 px: 1 column)
  await openWidget(page, `date=${DAY}&width=1233`);
  expect(await page.locator('.ck-slate-grid').getAttribute('data-cols')).toBe('1');
});

test('requests: its own files, the snapshot once for 3 widgets, the logos — nothing else, nothing after; no timer at rest', async ({ page }) => {
  const urls: string[] = [];
  page.on('request', (r) => urls.push(r.url()));
  await countTimers(page);
  await openWidget(page, `date=${DAY}&width=1800&n=3`);
  await expect(page.getByTestId('slate-widget')).toHaveCount(3);
  await page.waitForLoadState('networkidle');
  const origin = new URL(page.url()).origin;
  expect(urls.filter((u) => !u.startsWith(origin + '/') && !u.startsWith('data:'))).toEqual([]);
  expect(urls.filter((u) => u.includes('/data/schedule.json'))).toHaveLength(1);
  const kinds = urls.map((u) => new URL(u).pathname.replace(APP, '/').replace(/^\/(assets|logos|fonts|data)\/.*$/, '/$1/…'));
  expect(new Set(kinds)).toEqual(new Set(['/slate.html', '/assets/…', '/fonts/…', '/data/…', '/logos/…']));
  // at rest: nothing asked for in 3 s, and no request
  const before = urls.length;
  await page.evaluate(() => (window as unknown as { __ckCount: { reset: () => void } }).__ckCount.reset());
  await page.waitForTimeout(3000);
  const c = await page.evaluate(() => (window as unknown as { __ckCount: { n: number; what: string[] } }).__ckCount);
  expect(c, 'timers / frames asked for at rest').toEqual({ n: 0, what: [] });
  expect(urls.length).toBe(before);
  // typing: only the save's debounce, then quiet again
  await page.locator('.ck-gnote-rich').first().fill('x');
  await page.waitForTimeout(1000);
  await page.evaluate(() => (window as unknown as { __ckCount: { reset: () => void } }).__ckCount.reset());
  await page.waitForTimeout(2000);
  expect(await page.evaluate(() => (window as unknown as { __ckCount: { n: number } }).__ckCount.n)).toBe(0);
});

test('a note typed in calendarkit shows in the widget at once, and back (one origin, the storage event)', async ({ page, context }) => {
  await openSlate(page, DAY);
  const id = await page.locator('[data-testid="slate"] .ck-slate-card').first().getAttribute('data-game-id');
  const widget = await context.newPage();
  await openWidget(widget, `date=${DAY}&width=1800`);
  await page.locator(`[data-game-id="${id}"] [data-testid="note-text"]`).fill('typed in calendarkit');
  await expect(widget.locator(`[data-game-id="${id}"] [data-testid="note-text"]`)).toHaveText('typed in calendarkit');
  await widget.locator(`[data-game-id="${id}"] [data-testid="note-switch"]`).click();
  await widget.locator(`[data-game-id="${id}"] [data-testid="note-text"]`).fill('typed in the widget');
  await expect(page.locator(`[data-game-id="${id}"] [data-testid="note-slot"]`)).toHaveText('LIVE');
  await expect(page.locator(`[data-game-id="${id}"] [data-testid="note-text"]`)).toHaveText('typed in the widget');
});
