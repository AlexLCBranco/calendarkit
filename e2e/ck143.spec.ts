// CK-143: the league list's row — the Slate's time rail (time, "↗", series chip, tags) at its left end, records that line
// up at the hyphen, "OT" beside the score, one width with and without scores, and a note mark no hover button covers.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { rawGames } from './snapshot';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'desktop widths, set per test');
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.clock.setFixedTime(new Date('2026-12-15T15:00:00Z'));
});

const rows = (page: Page) => page.locator('[data-testid="league-list"] .ck-card');
const open = async (page: Page, day: string) => {
  await page.goto(`${APP}?view=league&layout=list&date=${day}`);
  await expect(rows(page).first()).toBeVisible();
};
const FINALS = '2026-12-10'; // played
const TO_COME = '2027-02-17'; // 13 games still to play
/** Every row's width and the x of its fixed parts, in CSS px. */
const boxes = (page: Page) =>
  rows(page).evaluateAll((cards) =>
    cards.map((c) => {
      const r = c.getBoundingClientRect();
      const x = (sel: string, i = 0, side: 'left' | 'right' = 'left') => Math.round(c.querySelectorAll(sel)[i]!.getBoundingClientRect()[side] - r.left);
      // a record is empty until the team's games before this one are played
      const rec = (sel: string, i: number, side: 'left' | 'right') => (c.querySelectorAll('.ck-rec')[i]!.textContent ? Math.round(c.querySelectorAll('.ck-rec')[i]!.querySelector(sel)!.getBoundingClientRect()[side] - r.left) : undefined);
      return { w: Math.round(r.width), h: Math.round(r.height), rail: x('.ck-rail', 0, 'right'), at: x('.ck-vsat'), wins: [0, 1].map((i) => rec('.ck-rec-w', i, 'right')), losses: [0, 1].map((i) => rec('.ck-rec-l', i, 'left')), pos: [x('.ck-pos', 0, 'right'), x('.ck-pos', 1, 'right')] };
    }),
  );

test('the rail holds the time, the series chip and the "↗"; nothing is left at the row’s right end', async ({ page }) => {
  for (const day of [FINALS, TO_COME]) {
    await open(page, day);
    for (const row of await rows(page).all()) {
      const rail = row.getByTestId('row-rail');
      await expect(rail.getByTestId('tipoff')).toHaveText(/^\d\d:\d\d$/);
      await expect(rail.getByTestId('series-chip')).toHaveCount(1);
      await expect(rail.getByTestId('game-link')).toHaveCount(1);
      await expect(row.getByTestId('series-chip')).toHaveCount(1);
      await expect(row.getByTestId('game-link')).toHaveCount(1);
      expect(await row.evaluate((c) => [...c.children].filter((e) => getComputedStyle(e).position !== 'absolute').map((e) => e.className.split(' ')[0]))).toEqual(['ck-rail', 'ck-matchup']);
    }
  }
});

test('one row size with and without scores; names, records and places in columns', async ({ page }) => {
  const seen = new Set<string>();
  for (const day of [FINALS, TO_COME]) {
    await open(page, day);
    const all = await boxes(page);
    expect(all.length).toBeGreaterThan(3);
    // every row of the day has the same columns: the "@", the hyphens' both sides, the places' right edges
    same(all, day);
    seen.add(`${all[0]!.w} ${all[0]!.h} ${all[0]!.rail}`);
  }
  expect([...seen]).toHaveLength(1);
  // the record is brighter than the place
  const color = (sel: string) => rows(page).first().locator(sel).first().evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e).opacity]);
  expect(await color('.ck-rec')).toEqual(['rgb(230, 232, 236)', '1']);
  expect(await color('.ck-pos')).not.toEqual(await color('.ck-rec'));
});

test('"OT" stands between the home score and the home team', async ({ page }) => {
  const g = rawGames.find((x) => /^002/.test(x.gameId) && (x as unknown as { gameStatusText?: string }).gameStatusText?.match(/OT/) && x.gameDateEst < '2026-12-15')!;
  await open(page, g.gameDateEst.slice(0, 10));
  const row = page.locator(`[data-testid="league-list"] .ck-card[data-game-id="${g.gameId}"]`);
  const [score, ot, team] = await Promise.all([row.locator('.ck-score').nth(1), row.locator('.ck-ot'), row.locator('.ck-team').nth(1)].map(async (l) => (await l.boundingBox())!));
  expect(ot!.x).toBeGreaterThanOrEqual(score!.x + score!.width);
  expect(ot!.x - score!.x - score!.width).toBeLessThan(10);
  expect(ot!.x + ot!.width).toBeLessThanOrEqual(team!.x + 1);
  const all = await boxes(page);
  same(all, 'overtime');
});

for (const width of [1024, 1900])
  test(`every row of a played night shows both logos at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 870 });
    await open(page, FINALS);
    const imgs = rows(page).locator('.ck-logo-backing img');
    await expect(imgs).toHaveCount((await rows(page).count()) * 2);
    await expect.poll(() => imgs.evaluateAll((is) => (is as HTMLImageElement[]).filter((i) => !i.complete || !i.naturalWidth || i.getBoundingClientRect().width < 12).length)).toBe(0);
  });

test('a full season of rows: the rail and the matchup fit their room, one line each', async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, '2026-10-20');
  const bad: string[] = [];
  let days = 0;
  for (let prev = ''; ; ) {
    const day = new URL(page.url()).searchParams.get('date') ?? 'today'; // today is not named (CK-186)
    if (day === prev) break;
    days++;
    bad.push(
      ...(await rows(page).evaluateAll((cards, d) => cards.flatMap((c) => {
        const inside = (box: Element, parts: Element[]) => parts.every((p) => p.getBoundingClientRect().left >= box.getBoundingClientRect().left - 0.5 && p.getBoundingClientRect().right <= box.getBoundingClientRect().right + 0.5);
        const rail = c.querySelector('.ck-rail')!;
        const m = c.querySelector('.ck-matchup')!;
        return c.getBoundingClientRect().height > 53 || !inside(rail, [...rail.querySelectorAll('*')]) || !inside(m, [...m.children]) ? [`${d} ${c.textContent}`] : [];
      }), day)),
    );
    prev = day;
    await page.keyboard.press('ArrowRight');
    await page.waitForURL((u) => (u.searchParams.get('date') ?? 'today') !== prev, { timeout: 2000 }).catch(() => {});
  }
  expect(days).toBeGreaterThan(100);
  expect(bad).toEqual([]);
});

/** The rows' columns are the same (a missing record aside). */
function same(all: Awaited<ReturnType<typeof boxes>>, day: string) {
  const fixed = ({ w, h, rail, at, pos }: (typeof all)[number]) => ({ w, h, rail, at, pos });
  for (const b of all) expect(fixed(b), day).toEqual(fixed(all[0]!));
  for (const k of ['wins', 'losses'] as const) for (const i of [0, 1]) expect(new Set(all.map((b) => b[k][i]).filter((v) => v !== undefined)).size, `${day} ${k}`).toBeLessThanOrEqual(1);
}

/** Notes and the watch eyes on every game of the season. */
const noteAll = (page: Page) =>
  page.addInitScript(
    (ids) => localStorage.setItem('ck:notes:v1', JSON.stringify(Object.fromEntries(ids.map((id) => [id, { pre: 'x', live: '', post: '', shown: 'pre', marks: ['will-live'] }])))),
    rawGames.filter((g) => /^00[26]/.test(g.gameId)).map((g) => g.gameId),
  );

test('a note mark is never under a hover button: league list, team list, calendars, zoom, two schedules, Cup', async ({ page }) => {
  test.setTimeout(120_000);
  await noteAll(page);
  const game = rawGames.find((g) => g.gameDateEst.startsWith(TO_COME) && /^002/.test(g.gameId))!.gameId;
  for (const q of [
    `view=league&layout=list&date=${FINALS}`,
    `view=league&layout=list&date=${TO_COME}`,
    'view=team&layout=list&team=BOS&on=2026-12-05',
    'view=team&layout=calendar&team=BOS&on=2026-12-05',
    'view=team&layout=calendar&team=BOS&span=2w&on=2026-12-05',
    'view=team&layout=calendar&team=BOS&span=1w&on=2026-12-05',
    'view=team&layout=calendar&team=BOS&zoom=2026-11-04..2026-11-08',
    `view=matchup&layout=list&game=${game}`,
    `view=matchup&layout=calendar&game=${game}`,
    'view=cup&cup=schedule',
  ]) {
    await page.goto(`${APP}?${q}`);
    const marks = page.locator('[data-testid="note-mark"]:visible');
    await expect(marks.first(), q).toBeVisible();
    const n = Math.min(8, await marks.count());
    for (let i = 0; i < n; i++) {
      const m = marks.nth(i);
      await m.scrollIntoViewIfNeeded();
      const b = (await m.boundingBox())!;
      const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
      await page.mouse.move(x, y);
      // the row's hover button is out now: at no point of the mark is it on top
      const over = await m.evaluate((e) => {
        const r = e.getBoundingClientRect();
        const buttons = [...document.querySelectorAll('.ck-copy-hover')].filter((c) => getComputedStyle(c).pointerEvents !== 'none').map((c) => c.getBoundingClientRect());
        return buttons.some((c) => c.left < r.right && c.right > r.left && c.top < r.bottom && c.bottom > r.top);
      });
      expect(over, `${q} mark ${i}`).toBe(false);
    }
    await page.mouse.move(2, 2);
  }
  // and it opens: the row hovered first, then the mark clicked
  await open(page, TO_COME);
  const row = rows(page).nth(1);
  await row.locator('.ck-time').hover();
  await expect(row.getByTestId('share-game')).toHaveCSS('opacity', '1');
  await row.getByTestId('note-mark').click();
  await expect(page.getByTestId('note-pop')).toHaveAttribute('data-pinned', 'true');
});
