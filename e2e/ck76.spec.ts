// CK-76 (gauntlet GT-56): "Copy as image" of the Cup's group tables puts the table's day beside the PNG, in a web
// custom format only the gauntlet reads: the "Through" day, or the day shown before any group game is played. A
// browser that refuses the extra format still gets the picture alone.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { destination } from './nav';
import { copyViewButton } from './shareMenu';

const DAY_TYPE = 'web application/x-gauntlet-day';

test.beforeEach(async ({ page }, info) => {
  test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
});

type RawGame = { gameDateEst: string; gameStatus: number; gameStatusText: string; gameSubtype: string };

/** The served schedule with every Cup game played (`played`) or none (`!played`); the last group night, as YYYY-MM-DD. */
async function cupGames(page: Page, played: boolean): Promise<{ last: () => string }> {
  let last = '';
  await page.route('**/data/schedule.json', async (route) => {
    const raw = await (await route.fetch()).json();
    for (const d of raw.leagueSchedule.gameDates as { games: (RawGame & { homeTeam: { score: number }; awayTeam: { score: number } })[] }[])
      for (const g of d.games) {
        if (g.gameSubtype !== 'in-season') continue;
        const date = g.gameDateEst.slice(0, 10);
        if (date <= '2026-11-27' && date > last) last = date;
        g.gameStatus = played ? 3 : 1;
        g.gameStatusText = played ? 'Final' : '7:00 pm ET';
        [g.homeTeam.score, g.awayTeam.score] = played ? [110, 100] : [0, 0];
      }
    await route.fulfill({ json: raw });
  });
  return { last: () => last };
}

async function copyCup(page: Page): Promise<{ types: string[]; png: number; day?: string }> {
  await page.goto(`${APP}?view=league&layout=list`);
  await destination(page, 'Cup').click();
  await page.getByRole('tablist', { name: 'Cup view' }).getByRole('tab', { name: 'Groups' }).click();
  await expect(page.getByTestId('cup-group')).toHaveCount(6);
  await page.evaluate(() => navigator.clipboard.writeText('')); // nothing left from an earlier copy
  const button = await copyViewButton(page);
  await button.click();
  await expect(button).toHaveAttribute('data-state', 'copied', { timeout: 60_000 });
  return page.evaluate(async (dayType) => {
    const items = await navigator.clipboard.read();
    const item = items.find((i) => i.types.includes('image/png'))!;
    const png = (await item.getType('image/png')).size;
    const day = item.types.includes(dayType) ? await (await item.getType(dayType)).text() : undefined;
    return { types: items.flatMap((i) => [...i.types]).sort(), png, day };
  }, DAY_TYPE);
}

test('the Cup table copies with its "Through" day beside the picture', async ({ page }) => {
  const schedule = await cupGames(page, true);
  const got = await copyCup(page);
  expect(got.types).toEqual(['image/png', DAY_TYPE]); // nothing else (no text a document or chat would paste)
  expect(got.png).toBeGreaterThan(10_000);
  expect(JSON.parse(got.day!)).toEqual({ gauntlet: 'day', v: 1, day: schedule.last(), what: 'cup' });
  // the same day the table says
  const through = new Date(`${schedule.last()}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  await expect(page.getByTestId('cup-through')).toHaveText(`Through ${through}`);
});

test('no group game played yet: the day shown', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T18:00:00Z')); // 15:00 in São Paulo, the 20th
  await cupGames(page, false);
  const got = await copyCup(page);
  await expect(page.getByTestId('cup-through')).toHaveText('No group games played yet');
  expect(JSON.parse(got.day!)).toMatchObject({ day: '2026-11-20', what: 'cup' });
});

test('a browser that refuses the extra format still copies the picture', async ({ page }) => {
  await page.addInitScript((dayType) => {
    const write = navigator.clipboard.write.bind(navigator.clipboard);
    navigator.clipboard.write = (items: ClipboardItem[]) => (items.some((i) => i.types.includes(dayType)) ? Promise.reject(new DOMException('Type not supported', 'NotAllowedError')) : write(items));
  }, DAY_TYPE);
  await cupGames(page, true);
  const got = await copyCup(page);
  expect(got.types).toEqual(['image/png']);
  expect(got.png).toBeGreaterThan(10_000);
});

test('other copies carry no day (the Cup schedule)', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=list`);
  await destination(page, 'Cup').click();
  await page.getByRole('tablist', { name: 'Cup view' }).getByRole('tab', { name: 'Schedule' }).click();
  await expect(page.getByTestId('cup-league').getByTestId('cup-copy')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => navigator.clipboard.writeText(''));
  const button = await copyViewButton(page);
  await button.click();
  await expect(button).toHaveAttribute('data-state', 'copied', { timeout: 60_000 });
  expect(await page.evaluate(async () => (await navigator.clipboard.read()).flatMap((i) => [...i.types]))).toEqual(['image/png']);
});
