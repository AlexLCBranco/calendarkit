// CK-149: every game in a team's calendar has the "↗" to its page, right after the series chip, on the cell's first line
// (the month) or in the card's rail (1 week, 2 weeks and a zoomed stretch: CK-150). The cell's other clicks stay: names to their teams, the matchup and
// its score to the game's page.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));
test.use({ launchOptions: { args: ['--host-resolver-rules=MAP hoopsjunkie.io 127.0.0.1:9'] } });

const VIEWS = {
  month: '&on=2026-12-01',
  '1 week': '&span=1w&on=2026-12-14',
  '2 weeks': '&span=2w&on=2026-12-07',
  zoom: '&zoom=2026-12-07..2026-12-16',
} as const;

async function open(page: Page, search: string) {
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&team=GSW${search}`);
  await expect(page.locator('.ck-mcell[data-game-id]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

for (const [name, search] of Object.entries(VIEWS))
  test(`${name}: every game cell has one "↗", right after the series chip, inside the cell @size`, async ({ page }) => {
    await open(page, search);
    const cells = await page.locator('.ck-mcell[data-game-id]').evaluateAll((els) =>
      els.map((c) => {
        const icons = [...c.querySelectorAll<HTMLAnchorElement>('a.ck-slate-link')];
        const a = icons[0];
        const box = c.closest('.ck-cell')!.getBoundingClientRect();
        const r = a?.getBoundingClientRect();
        const prev = a?.previousElementSibling?.getBoundingClientRect();
        return {
          id: (c as HTMLElement).dataset.gameId,
          icons: icons.length,
          last: !!a?.matches(':is(.ck-mc-top, .ck-srail-line) > :last-child'),
          afterChip: !!a?.previousElementSibling?.matches('[data-testid="series-chip"]'),
          samePage: a?.href === c.querySelector<HTMLAnchorElement>('a.ck-mlink')?.href && /^https:\/\/hoopsjunkie\.io\/games\/\d{4}-\d\d-\d\d\/[a-z]{3}-vs-[a-z]{3}$/.test(a?.href ?? ''),
          inside: !!r && r.width > 0 && r.right <= box.right && r.left >= box.left,
          clear: !!r && !!prev && r.left >= prev.right,
          // nothing lies over it: the click lands on the link
          hit: !!r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === a,
        };
      }),
    );
    expect(cells.length).toBeGreaterThan(2);
    for (const c of cells) expect(c).toEqual({ id: c.id, icons: 1, last: true, afterChip: true, samePage: true, inside: true, clear: true, hit: true });
  });

test('month: a click on the "↗" opens the game’s page, played or not; the names still open their teams', async ({ page, context }) => {
  await context.route('https://hoopsjunkie.io/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
  await open(page, VIEWS.month);
  for (const sel of ['.ck-cell-past .ck-mcell', '.ck-day-cell:not(.ck-cell-past) .ck-mcell']) {
    const link = page.locator(sel).first().locator('a.ck-slate-link');
    const want = (await link.getAttribute('href'))!;
    const [tab] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await expect.poll(() => tab.url()).toBe(want);
    await tab.close();
    expect(page.url()).not.toContain('hoopsjunkie');
  }
  const opp = page.locator('.ck-mcell a[data-team-link].ck-opp').first();
  const tri = (await opp.textContent())!.trim();
  await opp.click();
  await expect(page).toHaveURL(new RegExp(`team=${tri}`));
});

test('month: a press on the "↗" that moves starts no box @size', async ({ page }) => {
  await open(page, VIEWS.month);
  const a = (await page.locator('.ck-mcell a.ck-slate-link').first().boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + 300, a.y + 200, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId('selection-count')).toHaveCount(0);
});
