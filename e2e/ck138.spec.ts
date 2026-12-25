// CK-138: the date picker reads as a calendar wherever it opens: in each cell the date is the largest text with the
// games small under it, cells are about square, nothing is cut, the selected day is filled, a holiday has its orange
// dot (the name on hover), and the popup is about 40% shorter than the 557 px a five-week month took before.

import { expect, test } from './fixtures';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop widths'));

for (const [name, search] of [
  ['Slate', '?view=league&layout=slate&date=2026-12-25'],
  ['Spots', '?view=league&layout=spots&date=2026-12-25'],
  ['league list', '?view=league&layout=list&date=2026-12-25'],
  ['league calendar', '?view=league&layout=calendar&date=2026-12-25'],
  ['team list', '?view=team&layout=list&team=BOS'],
  ['team calendar', '?view=team&layout=calendar&team=BOS'],
  ['Standings', '?view=standings'],
] as const)
  test(`${name}: the picker's cells @size`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-22T15:00:00Z'));
    await page.goto(`/calendar/${search}`);
    await page.getByTestId('date-pick').click();
    const popup = page.getByRole('dialog');
    await expect(popup.getByText('December 2026')).toBeVisible();
    const r = await popup.evaluate((el) => {
      const px = (e: Element) => parseFloat(getComputedStyle(e).fontSize);
      const days = [...el.querySelectorAll<HTMLElement>('[data-date]')];
      const plain = days.find((d) => !d.classList.contains('ck-cell-selected'))!;
      const filled = days.find((d) => d.classList.contains('ck-cell-selected'))!;
      const xmas = days.find((d) => d.dataset.date === '2026-12-25')!;
      const dot = xmas.querySelector('[data-testid="pick-dot"]');
      return {
        height: (el as HTMLElement).offsetHeight,
        days: days.length,
        wrongNumber: days.filter((d) => d.children[0]!.textContent !== String(Number(d.dataset.date!.slice(8))) || px(d.children[0]!) < 1.5 * px(d.children[1]!)).map((d) => d.textContent),
        notUnder: days.filter((d) => d.children[1]!.getBoundingClientRect().top < d.children[0]!.getBoundingClientRect().bottom - 1).length,
        under: [...new Set(days.map((d) => d.children[1]!.textContent!))].filter((t) => !/^(\d+ gms?|–|(@|N|vs) [A-Z]{3})$/.test(t)),
        anyGames: days.some((d) => d.children[1]!.textContent !== '–'),
        square: days.every((d) => Math.abs(d.offsetWidth / d.offsetHeight - 1) < 0.15),
        cut: [...el.querySelectorAll<HTMLElement>('[data-date], [data-date] *, .ck-pick-key')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent),
        filled: getComputedStyle(filled).backgroundColor !== getComputedStyle(plain).backgroundColor,
        xmas: xmas.title,
        dot: dot && getComputedStyle(dot).backgroundColor,
        key: el.querySelectorAll('.ck-pick-key').length,
      };
    });
    expect(r).toMatchObject({ days: 31, wrongNumber: [], notUnder: 0, under: [], anyGames: true, square: true, cut: [], filled: true, xmas: 'Christmas', dot: 'rgb(224, 164, 88)', key: 1 });
    expect(r.height).toBeLessThanOrEqual(0.62 * 557);
    const box = (await popup.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  });
