// CK-191: a score never breaks after its dash. Every place it is written in is squeezed to no width at all, so the text
// breaks wherever it may: "GSW leads" / "2–0", never "2–" / "0".
import { expect, test, type Locator } from './fixtures';
import { APP } from './app';
import { asOf } from './snapshot';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

/** The lines each score in `el` is drawn on, once `el` is as narrow as it can be. */
const linesOf = (el: Locator) =>
  el.evaluate((e) => {
    (e as HTMLElement).style.cssText += ';width:0;min-width:0;max-width:0;padding:0;white-space:pre-line;display:block';
    const out: { score: string; lines: number }[] = [];
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode())
      for (const m of n.textContent!.matchAll(/\d+[–-]⁠?\d+/g)) {
        const r = document.createRange();
        r.setStart(n, m.index);
        r.setEnd(n, m.index + m[0].length);
        out.push({ score: m[0].replace('⁠', ''), lines: new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top))).size });
      }
    return { out, height: e.getBoundingClientRect().height, line: parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) };
  });

test('the series words and a tooltip’s record stay whole in the narrowest place @size', async ({ page }) => {
  await asOf(page, '2026-12-14');
  await page.clock.setFixedTime(new Date('2026-12-14T15:00:00Z'));
  await page.goto(`${APP}?view=team&layout=calendar&team=GSW&on=2026-12-01`);
  await page.locator('.ck-team-grid [data-date="2026-11-29"]').getByTestId('series-chip').hover();
  const status = page.getByTestId('series-status');
  await expect(status).toHaveText(/^GSW leads 2–⁠?0$/);
  const words = await linesOf(status);
  expect(words.out).toEqual([{ score: '2–0', lines: 1 }]);
  expect(words.height, 'it does break between the words').toBeGreaterThan(words.line * 2);

  await page.goto(`${APP}?view=league&layout=slate&date=2026-12-10`);
  await page.getByTestId('slate-rec').first().hover();
  const tip = page.getByTestId('tooltip');
  await expect(tip).toContainText(/record \d+-\d+/);
  const record = await linesOf(tip);
  expect(record.out).toHaveLength(1);
  expect(record.out[0]!.lines).toBe(1);
});
