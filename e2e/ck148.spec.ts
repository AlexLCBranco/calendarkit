// CK-148: one team's list — a rail (date over time), then one block in fixed columns with each team's chips beside its own
// name and the run chip inside the row; days off in a row on one line; no scroll bar while the list fits.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { eachTeamMonth } from './teamMonths';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'desktop widths, set per test');
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.clock.setFixedTime(new Date('2026-12-23T15:00:00Z'));
});

const rows = (page: Page) => page.locator('.ck-team-rows > .ck-card');
const open = async (page: Page, team: string, on = '') => {
  await page.goto(`${APP}?view=team&layout=list&team=${team}${on && `&on=${on}`}`);
  await expect(rows(page).first()).toBeVisible();
};

for (const width of [1280, 1900])
  test(`a season of rows at ${width}: fixed columns, the opponent's chips beside the opponent, everything inside the row`, async ({ page }) => {
    await page.setViewportSize({ width, height: 870 });
    for (const team of ['SAS', 'BOS']) {
      await open(page, team);
      const months = await eachTeamMonth(page, team, () =>
        rows(page).evaluateAll((cards) =>
          cards.map((c) => {
            const r = c.getBoundingClientRect();
            const box = (e: Element) => e.getBoundingClientRect();
            const parts = ['.ck-rail', '.ck-gnum', '.ck-row-run', '.ck-fat', '.ck-matchup', '.ck-fat ~ .ck-fat', '.ck-row-links', '.ck-tags'].map((s) => c.querySelector(`:scope > ${s}`)!);
            const logos = c.querySelectorAll('.ck-matchup .ck-logo-backing');
            const spill = [...c.querySelectorAll('*')].filter((e) => !e.closest('.ck-copy-hover, .ck-watch-mark, .ck-note-mark, .ck-fat') && box(e).width > 0 && (box(e).left < r.left - 1 || box(e).right > r.right - 60 || box(e).top < r.top - 0.5 || box(e).bottom > r.bottom + 0.5));
            // a part's content never reaches the next column
            const over = parts.slice(0, -1).filter((p, i) => [...p.querySelectorAll('*')].some((e) => !p.matches('.ck-fat') && box(e).right > box(parts[i + 1]!).left + 0.5));
            const run = c.querySelector('[data-testid="run-label"]');
            return {
              text: c.textContent,
              cols: parts.map((p) => Math.round(box(p).left - r.left)).join(' '),
              closed: c.classList.contains('ck-card-closed'),
              h: Math.round(r.height),
              gaps: [box(logos[0]!).left - box(parts[3]!).right, box(parts[5]!).left - box(logos[1]!).right],
              bad: spill.length + over.length,
              run: run && { text: run.textContent, inside: !!run.closest('.ck-row-run') && box(run).top >= r.top && box(run).bottom <= r.bottom },
              inRun: (c as HTMLElement).dataset.run,
            };
          }),
        ),
      );
      const all = months.flat();
      expect(all.length).toBeGreaterThan(80);
      // the same columns on every row; a row without a score has its matchup and chips closed up around the "@" (CK-176)
      for (const m of months) {
        for (const closed of [true, false]) expect(new Set(m.filter((x) => x.closed === closed).map((x) => x.cols)).size, m.map((x) => x.cols).join('\n')).toBeLessThan(2);
        expect(new Set(m.map((x) => x.cols.split(' ').filter((_, i) => i < 3 || i > 5).join(' '))).size, m.map((x) => x.cols).join('\n')).toBe(1);
      }
      expect(new Set(all.map((x) => x.h)).size).toBe(1);
      expect(all.filter((x) => x.bad)).toEqual([]);
      for (const x of all) for (const g of x.gaps) expect(g, x.text!).toBeLessThan(12);
      for (const x of all) expect(x.run?.inside, x.text!).toBe(x.inRun ? true : undefined);
      for (const x of all.filter((y) => y.run)) expect(x.run!.text).toMatch(x.inRun === 'road' ? /^Road \d+\/\d+$/ : /^Home \d+\/\d+$/);
    }
  });

test('days off in a row are one line, with a holiday’s label; a picked day off goes to its line', async ({ page }) => {
  await open(page, 'SAS', '2027-01-15');
  const line = page.locator('.ck-rest-row[data-rest="2027-01-18"]');
  await expect(line).toHaveText('Mon 18 – Tue 19 · 2 days offMLK Day');
  await expect(line.getByTestId('big-day')).toHaveText('MLK Day');
  expect(await page.locator('.ck-rest-row + .ck-rest-row').count()).toBe(0);
  // the 19th has no row of its own: the picker outlines the line it is on
  await page.getByTestId('date-pick').click();
  await page.locator('[role="dialog"][aria-label="Pick a date"] [data-date="2027-01-19"]').click();
  await expect(line).toHaveAttribute('data-flash', '');
  await expect(line).toBeInViewport();
});

test('the list ends with its content: no scroll bar when it fits, never an empty half page', async ({ page }) => {
  const box = () =>
    page.getByTestId('team-list').evaluate((l) => ({ scrolls: l.scrollHeight > l.clientHeight, left: l.scrollHeight - l.scrollTop - l.clientHeight, room: window.innerHeight - l.getBoundingClientRect().bottom, under: l.getBoundingClientRect().bottom - l.querySelector('.ck-load-more:last-child, .ck-list-edge:last-child')!.getBoundingClientRect().bottom }));
  // October: a few games, all on screen
  await open(page, 'SAS', '2026-10-25');
  let b = await box();
  expect(b.scrolls).toBe(false);
  expect(b.under).toBeLessThan(12);
  expect(b.room).toBeGreaterThan(200);
  // December, opened near its end: the page is full (earlier games above the next one), not empty under "Load more games"
  await open(page, 'SAS');
  b = await box();
  expect(b.scrolls).toBe(true);
  expect(b.left).toBeLessThan(2);
  await expect(page.getByTestId('load-more')).toBeInViewport();
  await expect(page.locator('.ck-card[data-next]')).toBeInViewport({ ratio: 1 });
  // the page still goes by the next game: its month in the title, nothing for Today to do
  await expect(page.getByTestId('team-month')).toHaveText('December 2026');
  await expect(page.getByTestId('today')).toBeDisabled();
});
