// CK-196: the Slate has its header line with the night's facts, the note's line, then only game cards: the last row's free
// places stay empty. The gauntlet's Slate (slate.html?copy=1) has both lines too.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';
import { asOf, nightGames, rawGames } from './snapshot';

test.use({ viewport: { width: 1900, height: 870 } });

const dates = [...new Set(rawGames.map((g) => g.gameDateEst.slice(0, 10)))].sort();
/** A night of `n` games without the Cup (its wider cards have fewer columns). */
const night = (n: number) => dates.find((d) => d > '2026-10-24' && nightGames(d).length === n && !nightGames(d).some((g) => g.gameSubtype || g.gameSubLabel))!;
const extra = (page: Page) => page.locator('[data-testid="slate"] .ck-slate-grid > :not(.ck-slate-card)').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid));

for (const n of [4, 9])
  test(`${n} games: no extra cell, the facts in the header line, the note on the Notes page @size`, async ({ page }) => {
    const date = night(n);
    await asOf(page, date);
    await page.clock.setFixedTime(new Date(`${date}T15:00:00Z`));
    await page.goto(`${APP}?view=league&layout=slate&date=${date}`);
    const cards = page.locator('[data-testid="slate"] .ck-slate-card');
    await expect(cards).toHaveCount(n);
    const facts = page.getByTestId('slate-facts');
    for (const shown of [false, true]) {
      await setNotes(page, shown);
      expect(await extra(page)).toEqual(['slate-header', 'day-note']);
      await expect(facts).toContainText(`${n} games`);
      // the numbers of the cards' own badges
      const tv = await cards.getByTestId('tv-badge').count();
      if (tv) await expect(facts).toContainText(`${tv} on TV`);
      else await expect(facts).not.toContainText('on TV');
      const second = await cards.locator('.ck-fx-b2b[data-leg="2"]').count();
      const named = (await facts.textContent())!.match(/2nd night: ([A-Z ]+)/)?.[1]?.split(' ').length ?? 0;
      expect(named).toBe(second);
      // one line, inside its box
      const box = (await page.getByTestId('slate-header').boundingBox())!;
      expect(box.height).toBeLessThanOrEqual(30);
      const f = (await facts.boundingBox())!;
      expect(f.x + f.width).toBeLessThanOrEqual(box.x + box.width);
    }
    await page.getByTestId('slate-facts-games').hover();
    const off = (await page.getByTestId('tooltip').textContent())!.replace('Not playing: ', '').split(' ');
    expect(off).toHaveLength(30 - 2 * n);
    await page.getByTestId('day-note-text').click();
    await page.keyboard.type('Dead space is better');
    await page.getByTestId('day-note-text').blur();
    await page.goto(`${APP}?view=league&layout=notes`);
    await expect(page.getByTestId('notes-text')).toHaveText('Dead space is better');
  });

test('the gauntlet’s Slate: the facts and the note’s line, opened by a click, one line again when left @size', async ({ page }) => {
  const date = night(4);
  await page.goto(`${APP}slate.html?date=${date}&copy=1`);
  await expect(page.getByTestId('slate-facts')).toContainText('4 games');
  const line = page.getByTestId('day-note');
  const box = (await line.boundingBox())!;
  const header = (await page.getByTestId('slate-header').boundingBox())!;
  expect(Math.abs(box.width - header.width)).toBeLessThan(1);
  await line.getByTestId('note').click();
  await page.keyboard.type('one');
  await page.keyboard.press('Enter');
  await page.keyboard.type('two');
  expect((await line.boundingBox())!.height).toBeGreaterThan(box.height + 10);
  await page.keyboard.press('Escape');
  expect((await line.boundingBox())!.height).toBe(box.height);
  await line.getByTestId('note').hover();
  await expect(page.getByTestId('tooltip')).toHaveText('one\ntwo');
  await page.reload();
  await expect(line.getByTestId('note-text')).toHaveText('one\ntwo');
});
