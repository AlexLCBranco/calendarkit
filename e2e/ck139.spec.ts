// CK-139: on the site's Slate page each game is a separate rounded card: a time rail down its left side with the time and
// the season-series chip, two team rows with bigger names, records and chips, and with notes shown the note box beside the
// rail, under the teams. The gauntlet's widget keeps the tight grid (its pixels: slate-same.spec.ts).
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';
import { slateCardsColumns, slateCardsWidth } from '../src/slate/layout';

const NOW = new Date('2026-11-15T15:00:00Z');
const DAY = '2026-11-02'; // 15 games, all played: scores beside the names

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate');
  await page.clock.setFixedTime(NOW);
});

async function open(page: Page, date: string, notes: boolean) {
  await page.goto(`${APP}?view=league&layout=slate&date=${date}`);
  await expect(page.locator('[data-testid="slate"] .ck-slate-card').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await setNotes(page, notes);
}

const measure = (page: Page) =>
  page.locator('.ck-slate-card').evaluateAll((cs) =>
    cs.map((c) => {
      const box = (e: Element) => {
        const r = e.getBoundingClientRect();
        return { x: r.left, y: r.top, right: r.right, bottom: r.bottom };
      };
      const rail = c.querySelector('.ck-slate-strip')!;
      const font = (s: string) => parseFloat(getComputedStyle(c.querySelector(s)!).fontSize);
      const note = c.querySelector('.ck-gnote');
      return {
        card: box(c),
        rail: box(rail),
        teams: box(c.querySelector('.ck-slate-teams')!),
        note: note && box(note),
        radius: getComputedStyle(c).borderTopLeftRadius,
        inRail: { time: !!rail.querySelector('.ck-slate-status')?.textContent, series: !!rail.querySelector('.ck-series')?.textContent },
        fonts: [font('.ck-slate-name'), font('.ck-slate-rec'), font('.ck-slate-status'), font('.ck-series'), font('.ck-fx')],
        cut: [...c.querySelectorAll<HTMLElement>('.ck-slate-name, .ck-slate-rec, .ck-slate-streak')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
      };
    }),
  );

for (const notes of [false, true])
  test(`separate rounded cards, the time and the series chip on a full-height rail, bigger text (notes ${notes ? 'shown' : 'hidden'}) @size`, async ({ page }) => {
    await open(page, DAY, notes);
    const cards = await measure(page);
    expect(cards).toHaveLength(15);
    for (const c of cards) {
      expect(c.radius).toBe('10px');
      expect(c.inRail).toEqual({ time: true, series: true });
      // the rail: the card's whole left side, the teams right of it
      expect([c.rail.x - c.card.x, c.rail.y - c.card.y, c.card.bottom - c.rail.bottom].map(Math.round)).toEqual([1, 1, 1]);
      expect(c.teams.x).toBeGreaterThanOrEqual(c.rail.right - 0.5);
      expect(c.cut).toEqual([]);
      if (notes) {
        expect(c.note!.y).toBeGreaterThanOrEqual(c.teams.bottom - 0.5);
        expect(c.note!.x).toBeGreaterThan(c.rail.right);
      }
    }
    // no card touches another
    for (const [i, a] of cards.entries())
      for (const b of cards.slice(i + 1)) {
        const dx = Math.max(a.card.x, b.card.x) - Math.min(a.card.right, b.card.right);
        const dy = Math.max(a.card.y, b.card.y) - Math.min(a.card.bottom, b.card.bottom);
        expect(Math.max(dx, dy)).toBeGreaterThanOrEqual(7.5);
      }
    // every text bigger than the widget's card of the same night, whose cards are square and share their borders
    await page.goto(`${APP}slate.html?date=${DAY}&notes=${notes ? 1 : 0}`);
    await expect(page.locator('.ck-slate-card').first()).toBeVisible();
    const tight = await measure(page);
    expect(tight[0]!.radius).toBe('0px');
    expect(tight[1]!.card.x - tight[0]!.card.right === -1 || tight[1]!.card.y - tight[0]!.card.bottom === -1).toBe(true);
    cards[0]!.fonts.forEach((f, i) => expect(f).toBeGreaterThan(tight[0]!.fonts[i]!));
  });

test("the owner's screen (1900 × 870): two columns with notes, the busiest night without scrolling with them hidden", async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'size set here');
  await page.setViewportSize({ width: 1900, height: 870 });
  await open(page, DAY, true);
  const cols = async () => new Set((await measure(page)).map((c) => Math.round(c.card.x))).size;
  expect(await cols()).toBe(2);
  await setNotes(page, false);
  expect(await cols()).toBe(3);
  expect(await page.getByTestId('slate').evaluate((s) => [s.scrollHeight - s.clientHeight, s.scrollWidth - s.clientWidth])).toEqual([0, 0]);
});

test('the columns leave every card the width its parts need, with room for a scrollbar @size', () => {
  for (const cup of [0, 1, 2, 3] as const)
    for (const notes of [false, true])
      for (let w = 960; w <= 2600; w += 7) {
        const cols = slateCardsColumns(w, cup, notes);
        if (cols > 1) expect((w - 18 - 8 * (cols - 1)) / cols, `${w} px, cup ${cup}, notes ${notes}`).toBeGreaterThanOrEqual(slateCardsWidth(cup, !notes) - 11 - 0.5);
      }
});
