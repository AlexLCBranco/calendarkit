// CK-164: a past Cup's full-page bracket is this season's: the same game card, lines and trophy, with each team's record,
// rest days and miles kept under it; the small brackets keep a compact shape of their own.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { APP } from './app';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'fixed window sizes: one desktop project'));

const years = (JSON.parse(readFileSync('src/data/cupHistory.json', 'utf8')) as { seasons: { year: number }[] }).seasons.map((s) => s.year);

const open = async (page: Page, q: string, w = 1900, h = 870) => {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`${APP}?view=cup&${q}`);
  await expect(page.getByTestId('lb-match')).toHaveCount(7);
  await page.evaluate(() => document.fonts.ready);
};
/** How the bracket's parts look: what a card, a finished game's rows, the trophy and the headings are drawn with. */
const look = (page: Page) =>
  page.evaluate(() => {
    const css = (sel: string, props: string[]) => {
      const c = getComputedStyle(document.querySelector(sel)!);
      return props.map((p) => c.getPropertyValue(p));
    };
    return {
      card: css('[data-testid="lb-match"]', ['border-radius', 'background-color', 'box-shadow', 'padding']),
      team: css('[data-testid="lb-team"]', ['border-radius', 'min-height']),
      tri: css('.ck-lb-tri', ['font-size', 'font-weight']),
      score: css('.ck-lb-score', ['font-size', 'font-weight']),
      lost: css('.ck-lb-lost', ['opacity', 'filter']),
      round: css('.ck-lb-round', ['font-size', 'color', 'text-transform']),
      trophy: css('.ck-lb-trophy', ['font-size']),
    };
  });

test('a past Cup’s bracket is drawn with this season’s card, rows and trophy', async ({ page }) => {
  await open(page, 'cup=bracket');
  test.skip((await page.locator('[data-testid="lb-match"][data-state="final"]').count()) < 7, 'this season’s Cup is not over in the snapshot');
  const now = await look(page);
  for (const y of years) {
    await open(page, `cup=history&hs=${y}&hv=bracket`);
    expect(await look(page), String(y)).toEqual(now);
    // the winner's row in its team colour, not the old yellow outline: two teams, two colours
    const won = await page.locator('.ck-lb-won').evaluateAll((els) => els.map((e) => [e.getAttribute('data-team'), getComputedStyle(e).getPropertyValue('--ck-team')]));
    expect(won).toHaveLength(7);
    expect(new Set(won.map((x) => x[1])).size).toBeGreaterThan(1);
    // a lit line from every game to the next
    await expect(page.locator('[data-testid="lb-line"].ck-lb-line-won')).toHaveCount(7);
  }
});

for (const [w, h] of [[1900, 870], [1600, 1000]] as const)
  test(`${w} × ${h}: record, rest days and miles stay under every team, whole; headings and prize lines by their games; all above the bottom line`, async ({ page }) => {
    for (const y of years) {
      await open(page, `cup=history&hs=${y}&hv=bracket`, w, h);
      const teams = page.getByTestId('lb-team');
      await expect(teams).toHaveCount(14);
      for (const t of await teams.all()) {
        await expect(t.getByTestId('hb-record')).toHaveText(/^\d+-\d+$/);
        await expect(t.getByTestId('ko-prep')).toHaveText(/^\d+d rest( · ✈ [\d,]+ mi(, [A-Z]+→[A-Z]+)?)?$/);
      }
      expect(await page.getByTestId('ko-prep').filter({ hasText: 'mi' }).count(), `${y}: trips`).toBeGreaterThan(3);
      const r = await page.evaluate(() => {
        const box = (e: Element) => e.getBoundingClientRect();
        const foot = box(document.querySelector('[data-testid="site-footer"]')!).top;
        return {
          cut: [...document.querySelectorAll<HTMLElement>('.ck-lb-line, .ck-hb-foot, .ck-lb-venue, .ck-lb-gwhen')].filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent),
          under: box(document.querySelector('[data-testid="hist-full-bracket"]')!).bottom > foot || box(document.querySelector('[data-testid="hist-notes"]')!).bottom > foot,
          far: [...document.querySelectorAll('.ck-lb-col')].filter((c) => {
            const games = [...c.querySelectorAll('[data-testid="lb-match"]')].map(box);
            const down = games[0]!.top - box(c.querySelector('.ck-lb-colhead')!).bottom;
            const prize = box(c.querySelector('[data-testid="cup-prize"]')!).top - games.at(-1)!.bottom;
            return down < 0 || down >= 16 || prize < 0 || prize >= 16;
          }).length,
        };
      });
      expect(r, String(y)).toEqual({ cut: [], under: false, far: 0 });
    }
  });

test('the small bracket on a year’s Groups page and the Simulator’s keep their own shape', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 });
  await page.goto(`${APP}?view=cup&cup=history&hs=${years[0]}`);
  await expect(page.getByTestId('hist-bracket').locator('.ck-hb-mgame')).toHaveCount(7);
  await expect(page.getByTestId('lb-match')).toHaveCount(0);
  await page.goto(`${APP}?view=cup&cup=simulator`);
  await expect(page.locator('.ck-kb-match')).toHaveCount(7);
  await expect(page.getByTestId('lb-match')).toHaveCount(0);
});
