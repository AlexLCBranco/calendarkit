// Team → Calendar in 1 and 2 weeks (desktop 1280 × 900 and 1920 × 1080): walks every week of the season for BOS, LAL
// (most national TV games) and ORL — no cell clipped (height or width), no page scroll, games per window = the
// served snapshot, B2B bars on the cells' bottom edge. Prints the scale per mode.

import { expect, test, type Page } from './fixtures';
import { scrollAway } from './app';

const NOW = new Date('2026-11-15T15:00:00Z');

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop' && info.project.name !== 'desktop-xl', 'desktop widths only'));

async function open(page: Page, search: string) {
  await page.clock.setFixedTime(NOW);
  await page.goto(`/calendar/${search}`);
  await expect(page.locator('.ck-team-grid')).toBeVisible();
}

/** The team's game dates from the served snapshot alone. */
const feedDates = (page: Page, tri: string) =>
  page.evaluate(async (tri) => {
    type G = { gameId: string; gameDateEst: string; homeTeam: { teamTricode: string }; awayTeam: { teamTricode: string } };
    const raw = await (await fetch('/calendar/data/schedule.json')).json();
    return (raw.leagueSchedule.gameDates as { games: G[] }[])
      .flatMap((d) => d.games)
      .filter((g) => /^00[2456]/.test(g.gameId) && (g.homeTeam.teamTricode === tri || g.awayTeam.teamTricode === tri))
      .map((g) => g.gameDateEst.slice(0, 10));
  }, tri);

for (const span of [1, 2] as const) {
  test(`team calendar ${span} week(s): every week of the season for BOS, LAL, ORL — nothing clipped, no page scroll @size`, async ({ page }, info) => {
    test.setTimeout(240_000);
    const scales = new Set<number>();
    for (const tri of ['BOS', 'LAL', 'ORL']) {
      await open(page, `?view=team&layout=calendar&team=${tri}&span=${span}w`);
      const dates = new Set(await feedDates(page, tri));
      const prev = page.getByRole('button', { name: span === 1 ? 'Previous week' : 'Previous 2 weeks' });
      const next = page.getByRole('button', { name: span === 1 ? 'Next week' : 'Next 2 weeks' });
      while (await prev.isEnabled()) await prev.click();
      let games = 0;
      for (let guard = 0; guard < 40; guard++) {
        await page.waitForFunction(() => [...document.images].every((i) => i.complete));
        const r = await page.locator('.ck-team-grid').evaluate((g) => {
          const cells = [...g.querySelectorAll<HTMLElement>('.ck-day-cell')];
          return {
            title: document.querySelector('[data-testid="period-title"]')!.textContent!,
            span: g.closest('.ck-team-month')!.getAttribute('data-span'),
            cut: [...g.querySelectorAll('.ck-srow:not(.ck-srow-probe) :is(.ck-scard, .ck-srail, .ck-sbody, .ck-bigday)')].filter((e) => e.scrollWidth > e.clientWidth + 1).length,
            scale: Number((g as HTMLElement).dataset.scale),
            dates: cells.flatMap((c) => c.dataset.dates?.split(' ') ?? [c.dataset.date!]),
            withGame: cells.filter((c) => c.querySelector('.ck-card')).map((c) => c.dataset.date!),
            clipped: cells.filter((c) => c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1).map((c) => c.dataset.date),
            outside: cells.filter((c) => {
              const k = c.querySelector('.ck-card');
              if (!k) return false;
              const a = k.getBoundingClientRect();
              const b = c.getBoundingClientRect();
              return a.right > b.right + 0.5 || a.bottom > b.bottom + 0.5;
            }).length,
            // no lines between the cells (B2B bars, road-trip bands): the labels on the cells say it
            connectors: g.querySelectorAll('[data-b2b-bar], .ck-b2b-bar, .ck-run-band').length,
            scroll: document.documentElement.scrollHeight - document.documentElement.clientHeight,
            // a window too narrow for the map and the trip's words has those under it (CK-195): the page scrolls down to them alone
            words: document.querySelector('.ck-trip[data-place="under"]') ? Math.ceil(document.querySelector('.ck-trip-words')!.getBoundingClientRect().height) + 12 : 0,
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        const name = `${tri} ${r.title}`;
        expect(r.span).toBe(`${span}w`);
        expect(r.dates, name).toHaveLength(7 * span);
        expect(r.withGame, name).toEqual(r.dates.filter((d) => dates.has(d)));
        expect(r.clipped, name).toEqual([]);
        expect(r.outside, name).toBe(0);
        expect(r.cut, `${name}: text cut short`).toBe(0);
        expect(r.scroll - r.words, `${name}: page scroll beyond the page rows`).toBeLessThanOrEqual(await scrollAway(page));
        expect(r.sideways, name).toBeLessThanOrEqual(0);
        expect(r.connectors, name).toBe(0);
        scales.add(r.scale);
        games += r.withGame.length;
        if (await next.isDisabled()) break;
        await next.click();
        await expect(page.getByTestId('period-title')).not.toHaveText(r.title);
      }
      expect(games, `${tri}: every game seen once`).toBe(dates.size);
    }
    console.log(`[teamweeks] ${info.project.name} ${span} week(s): scale ${[...scales]}`);
    expect(scales.size).toBe(1);
    // the text is sized by a row of the fullest cards (CK-150), so it is one size all season
    expect([...scales][0]!).toBeGreaterThanOrEqual(info.project.name === 'desktop' ? 0.8 : 1);
  });
}
