// CK-34: the Slate kit draws one game's card on its own (slate.html?game=), 509 × 78, with the same content as that
// game's card in the site's Slate, and gives the night as a list in start order with exact instants.

import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { nightGames } from './snapshot';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

const nightOf = (date: string) => nightGames(date).map((g) => ({ id: g.gameId, start: Date.parse(g.gameDateTimeUTC), matchup: `${g.awayTeam.teamTricode} @ ${g.homeTeam.teamTricode}` }));

const DAY = '2026-11-02'; // 15 games, played: final scores, records, streaks, B2Bs
const NOW = new Date('2026-11-15T15:00:00Z');

test('CK-34: each card drawn alone is 509 × 78 with the same content as its card in the site’s Slate; the night’s list is in start order with exact instants', async ({ page, browser }) => {
  const played = nightOf(DAY);
  const noOdds = (p: Page) => p.route('**/api/odds**', (r) => r.fulfill({ json: { date: DAY, games: {} } }));

  // the site's Slate, notes hidden (how it opens): the cards' text by game
  await noOdds(page);
  await page.clock.setFixedTime(NOW);
  await page.goto(`${APP}?view=league&layout=slate&date=${DAY}`);
  const cards = page.locator('[data-testid="slate"] .ck-slate-card');
  await expect(cards).toHaveCount(played.length);
  // CK-91: the site's notes-hidden card has the marks column (the game button and the eyes), the kit's never: compared without it
  const text = (els: Element[]) => els.map((e) => [e.getAttribute('data-game-id'), [...e.querySelectorAll('[data-testid="game-menu"]')].reduce((t, b) => t.replace((b as HTMLElement).innerText, ''), (e as HTMLElement).innerText).replace(/\s+/g, ' ').trim(), e.getAttribute('aria-label')] as const);
  const site = new Map((await cards.evaluateAll(text)).map(([id, t, label]) => [id, { t, label }]));
  const siteBox = (await cards.first().boundingBox())!;

  // the same night, every card on its own (the kit's slateNight + SlateGame)
  const ctx = await browser.newContext({ viewport: page.viewportSize()! });
  const alone = await ctx.newPage();
  await alone.clock.setFixedTime(NOW);
  await alone.goto(`${APP}slate.html?date=${DAY}&notes=0&game=all`);
  const items = alone.getByTestId('slate-alone');
  await expect(items).toHaveCount(played.length);
  await alone.evaluate(() => document.fonts.ready);

  // the list: every game of the night once, in start order, each start the feed's instant
  const list = await items.evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-id')!, start: Date.parse(e.getAttribute('data-start')!) })));
  expect(list.map((g) => g.id).sort()).toEqual(played.map((g) => g.id).sort());
  expect(list.map((g) => g.start)).toEqual(played.map((g) => g.start));
  for (const g of list) expect(g.start).toBe(played.find((p) => p.id === g.id)!.start);

  for (let i = 0; i < list.length; i++) {
    const one = items.nth(i).getByTestId('slate-one');
    const box = (await one.boundingBox())!;
    expect([box.width, box.height], list[i]!.id).toEqual([509, 78]);
    const card = one.locator('.ck-slate-card');
    await expect(card).toHaveCount(1);
    expect((await card.boundingBox())!.width).toBe(509);
    const [id, t, label] = (await card.evaluateAll(text))[0]!;
    expect(id).toBe(list[i]!.id);
    expect({ t, label }, id!).toEqual(site.get(id!));
  }
  // and the size is the site's own card's (its grid shares the 1 px borders, so its box is the same), but for the
  // site's CK-91 marks column (52 px: its gap and its width)
  expect([siteBox.width, siteBox.height]).toEqual([509 + 52, 78]);

  // one game asked for by id: that card only
  await alone.goto(`${APP}slate.html?date=${DAY}&notes=0&game=${played[3]!.id}`);
  await expect(alone.getByTestId('slate-alone')).toHaveCount(1);
  await expect(alone.locator('.ck-slate-card')).toHaveAttribute('data-game-id', played[3]!.id);
  await ctx.close();
});
