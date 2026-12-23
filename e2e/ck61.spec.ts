// CK-61: in the League Calendar, national TV and Cup games are marked on the whole line; a holiday or big date on
// screen tints its column and says how far it is ("MLK Day · in 4 days"), its name opens that day's Slate; the next one
// off screen, 14 days or fewer away, is a note in the header row that opens the week starting on it.
// (Watch marks on these lines: not built, the owner keeps them on the Slate for now, 2026-12-11.)

import { expect, test, type Page } from './fixtures';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'the week view is shown at desktop widths only'));

async function openAt(page: Page, now: string, search = '') {
  await page.clock.setFixedTime(new Date(now));
  await page.goto(`/calendar/?view=league&layout=calendar${search}`);
  await expect(page.getByRole('region', { name: 'League week' })).toBeVisible();
  await expect(page.locator('.ck-month-game').first()).toBeVisible();
}

test('CK-61: national TV and Cup lines carry a bar and a brighter line; a Cup game on TV carries both, on one line @size', async ({ page }) => {
  await openAt(page, '2026-12-11T15:00:00Z'); // the Cup final (SAS @ BOS, Prime Video) is on Dec 11
  const r = await page.evaluate(() => {
    const look = (l: Element) => {
      const bar = getComputedStyle(l, '::before');
      return { bar: bar.width, color: bar.backgroundColor, image: bar.backgroundImage, bg: getComputedStyle(l).backgroundColor, h: l.getBoundingClientRect().height, logo: l.querySelector('.ck-logo-backing, .ck-logo-empty')!.getBoundingClientRect().height };
    };
    const plain = document.querySelector('.ck-month-game:not(.ck-month-tv):not(.ck-month-cup)')!;
    const tv = document.querySelector('.ck-month-game.ck-month-tv:not(.ck-month-cup)')!;
    const cupTv = document.querySelector('[data-date="2026-12-11"] .ck-month-game.ck-month-cup.ck-month-tv')!;
    return { plain: look(plain), tv: look(tv), cupTv: look(cupTv), pill: !!tv.querySelector('.ck-tv-pill') || tv.classList.contains('ck-month-final') };
  });
  expect(r.plain.bar).toBe('auto'); // no ::before box on an ordinary line
  expect(r.plain.bg).toBe('rgba(0, 0, 0, 0)');
  expect(parseFloat(r.tv.bar)).toBeGreaterThan(1);
  expect(r.tv.color).toBe('rgb(63, 182, 139)'); // --ck-tv
  expect(r.tv.bg).not.toBe('rgba(0, 0, 0, 0)');
  expect(r.pill).toBe(true); // the TV pill stays
  expect(r.cupTv.image).toContain('linear-gradient'); // both colours
  // still one line where games are one line (1920; 1280 keeps the two-row line)
  if (test.info().project.name === 'desktop-xl') expect(r.cupTv.h).toBeCloseTo(r.cupTv.logo, 0);
  // the day's "Cup final" label stays, with its count
  await expect(page.locator('[data-date="2026-12-11"] [data-testid="big-day"]')).toHaveText('Cup final · today');
});

test('CK-61: a holiday on screen tints its column and counts down; past ones show the name only; the name opens the Slate', async ({ page }) => {
  await openAt(page, '2027-01-14T15:00:00Z'); // the week Jan 14–20, MLK Day on Monday Jan 18
  const mlk = page.locator('[data-date="2027-01-18"]');
  await expect(mlk).toHaveClass(/ck-cell-bigday/);
  await expect(page.locator('.ck-cell-bigday')).toHaveCount(1);
  await expect(mlk.getByTestId('big-day')).toHaveText('MLK Day · in 4 days');
  const tint = await page.evaluate(() => [document.querySelector('[data-date="2027-01-18"]')!, document.querySelector('[data-date="2027-01-19"]')!].map((c) => getComputedStyle(c).backgroundColor));
  expect(tint[0]).not.toBe(tint[1]);
  // tomorrow and today
  await openAt(page, '2027-01-17T15:00:00Z');
  await expect(page.locator('[data-date="2027-01-18"] [data-testid="big-day"]')).toHaveText('MLK Day · tomorrow');
  await openAt(page, '2027-01-18T15:00:00Z');
  await expect(page.locator('[data-date="2027-01-18"] [data-testid="big-day"]')).toHaveText('MLK Day · today');
  // a past one: the name only
  await openAt(page, '2027-01-20T15:00:00Z', '&date=2027-01-15');
  await expect(page.locator('[data-date="2027-01-18"] [data-testid="big-day"]')).toHaveText('MLK Day');
  // the name opens that day's Slate
  await page.locator('[data-date="2027-01-18"] [data-testid="big-day"]').click();
  await expect(page).toHaveURL(/layout=slate/);
  await expect(page).toHaveURL(/2027-01-18/);
});

test('CK-61: the next big day off screen within 14 days is a note in the header row; a click opens its week; the row keeps its height @size', async ({ page }) => {
  await openAt(page, '2027-01-06T15:00:00Z'); // MLK Day in 12 days
  const note = page.getByTestId('next-bigday');
  await expect(note).toHaveText('MLK Day in 12 days');
  await expect(note).toHaveCount(1);
  const r = await page.evaluate(() => {
    const header = document.querySelector('header')!.getBoundingClientRect();
    const n = document.querySelector('[data-testid="next-bigday"]')!.getBoundingClientRect();
    return { header: header.height, inside: n.top >= header.top && n.bottom <= header.bottom };
  });
  expect(r.inside).toBe(true);
  await note.click();
  await expect(page.locator('.ck-week-grid [role=gridcell]').first()).toHaveAttribute('data-date', '2027-01-18');
  await expect(note).toHaveCount(0); // MLK Day is on screen now and the next one is far away
  expect(await page.evaluate(() => document.querySelector('header')!.getBoundingClientRect().height)).toBe(r.header);
  // 15 days or more: no note
  await openAt(page, '2027-01-03T15:00:00Z');
  await expect(page.locator('.ck-week-grid [role=gridcell]').first()).toHaveAttribute('data-date', '2027-01-03');
  await expect(note).toHaveCount(0);
});
