// The Fatigue component in a real browser at 1920 × 911 (Alex's window) and 1280 × 900: Team List (team + opponent
// columns), week view (1 week, compact, under the line). The League List is in flux (PROJECT.md, Test tiers): here only
// its data (which tags a row has), never their positions.
// Every component — empty or not — has the same width, so badges, icons and chips sit at one x down a list and nothing
// moves the logos; the night icons are in time order (left = earlier) in every column; a known HA 2nd night shows a
// faded house left of a solid plane. Runs once (desktop-xl), sizing the window itself.

import { expect, test, type Page } from './fixtures';
import { scrollAway } from './app';
import { eachTeamMonth } from './teamMonths';

/** columns() over every month of the Team List (one month at a time): the values seen, merged. */
async function teamColumns(page: Page, tri: string, rowSel: string, parts: string[]) {
  const all = await eachTeamMonth(page, tri, () => columns(page, rowSel, parts));
  const out: Record<string, string[]> = {};
  for (const r of all) for (const [k, vs] of Object.entries(r.out)) for (const v of vs) if (!(out[k] ??= []).includes(v)) out[k]!.push(v);
  return { out, bad: all.flatMap((r) => r.bad), rows: all.reduce((n, r) => n + r.rows, 0) };
}

const NOW = new Date('2026-11-15T15:00:00Z');
const SIZES = [
  { width: 1920, height: 911 },
  { width: 1280, height: 900 },
];


test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'sizes the window itself'));

async function open(page: Page, size: { width: number; height: number }, search: string) {
  await page.setViewportSize(size);
  await page.clock.setFixedTime(NOW);
  await page.goto(`/calendar/${search}`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete) && !!document.querySelector('[data-game-id]'));
  await page.evaluate(() => document.fonts.ready);
}

/**
 * For every row in `rowSel`: the left x and width of each of its Fatigue components (in order), of each slot, and of
 * the given anchor parts; a row's height. Returns the distinct values per column so a test can ask for "one x".
 */
const columns = (page: Page, rowSel: string, parts: string[]) =>
  page.evaluate(
    ({ rowSel, parts }) => {
      const r2 = (n: number) => n.toFixed(1);
      const out: Record<string, string[]> = {};
      const add = (k: string, v: string) => (out[k] ??= []).includes(v) || out[k]!.push(v);
      const bad: string[] = [];
      let rows = 0;
      for (const row of document.querySelectorAll<HTMLElement>(rowSel)) {
        if (!row.querySelector('[data-testid="fatigue"]')) continue;
        rows++;
        const fx = [...row.querySelectorAll<HTMLElement>('[data-testid="fatigue"]')];
        fx.forEach((f, i) => {
          const b = f.getBoundingClientRect();
          add(`fx${i}.left`, r2(b.left));
          add(`fx${i}.width`, r2(b.width));
          // grid areas b, n1, n2, c: their left x — for the chip its inner edge (it hugs the icons; its width varies)
          for (const s of f.children) {
            const area = getComputedStyle(s).gridArea.split(' ')[0];
            const sb = s.getBoundingClientRect();
            add(`fx${i}.${area}`, r2(area === 'c' && f.classList.contains('ck-fx-mirror') ? sb.right : sb.left));
          }
          for (const c of f.children) if (c.getBoundingClientRect().right > b.right + 0.5 || c.getBoundingClientRect().left < b.left - 0.5) bad.push(`${row.dataset.gameId} fx${i} slot outside`);
          // the night icons in time order: DOM order = left to right
          const ic = [...f.querySelectorAll('.ck-fx-icon')].map((x) => x.getBoundingClientRect().left);
          if (ic.length === 2 && !(ic[0]! < ic[1]!)) bad.push(`${row.dataset.gameId} fx${i} icons not left to right`);
        });
        for (const p of parts) row.querySelectorAll(p).forEach((e, i) => add(`${p}#${i}`, r2(e.getBoundingClientRect().left)));
        add('height', r2(row.getBoundingClientRect().height));
      }
      return { out, bad, rows };
    },
    { rowSel, parts },
  );

// v1.188.1: the widest dates were a little wider than their column (6.2em), so those rows' marks moved. Every date a season
// can have fits the column, at the lists' two text sizes (14 px, and 12 px on compact cards): computers draw the font a
// little differently, Linux the widest.
test('the date column fits the widest date', async ({ page }) => {
  await open(page, SIZES[0]!, '?view=team&layout=list&team=LAL');
  const sizes = await page.locator('[data-testid="team-list"] .ck-card .ck-date').first().evaluate((el) => {
    const style = getComputedStyle(el);
    // CK-148: a Team List row's date is in its rail, at the rail's own text size; the other lists' has its min-width
    const rail = el.closest<HTMLElement>('.ck-rail')!;
    const pad = getComputedStyle(rail);
    const inRail = rail.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight);
    const list = document.createElement('span');
    list.className = 'ck-date';
    const card = Object.assign(document.createElement('div'), { className: 'ck-card' });
    card.append(list);
    document.querySelector('.ck-root')!.append(card);
    const em = parseFloat(getComputedStyle(list).minWidth) / parseFloat(getComputedStyle(list).fontSize);
    card.remove();
    const size = parseFloat(style.fontSize);
    const probe = el.cloneNode() as HTMLElement;
    el.parentElement!.append(probe);
    const out = [
      { px: size, column: inRail },
      { px: 14, column: em * 14 },
      { px: 12, column: em * 12 },
    ].map(({ px, column }) => {
      probe.style.cssText = `min-width:0;position:absolute;white-space:nowrap;font-size:${px}px`;
      let widest = 0;
      for (const d of ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
        for (const m of ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']) {
          probe.textContent = `${d}, ${m} 28`;
          widest = Math.max(widest, probe.getBoundingClientRect().width);
        }
      return { px, column, widest };
    });
    probe.remove();
    return out;
  });
  console.log(`[date column] ${JSON.stringify(sizes)}`);
  for (const s of sizes) {
    expect(s.widest).toBeGreaterThan(50);
    expect(s.widest, JSON.stringify(s)).toBeLessThanOrEqual(s.column);
  }
});

for (const size of SIZES) {
  test(`Team List ${size.width}×${size.height}: team + opponent components at one x on every row`, async ({ page }) => {
    for (const team of ['LAL', 'ORL']) {
      await open(page, size, `?view=team&layout=list&team=${team}`);
      // CK-148: the opponent's component is after the matchup, so its place is one per month (a month with scores has their slots)
      const months = await eachTeamMonth(page, team, () => columns(page, '[data-testid="team-list"] .ck-card', ['.ck-logo-backing']));
      for (const m of months) for (const [k, v] of Object.entries(m.out)) if (k !== 'height') expect(v, `${team} ${k}: one value in a month`).toHaveLength(1);
      const { out, bad, rows } = await teamColumns(page, team, '[data-testid="team-list"] .ck-card', ['.ck-logo-backing', '.ck-vsat']);
      expect(rows, team).toBeGreaterThan(60);
      expect(bad, team).toEqual([]);
      for (const k of ['fx0.left', 'fx0.width', 'fx1.width', 'fx0.b', 'fx0.n1', 'fx0.c', '.ck-logo-backing#0']) expect(out[k], `${team} ${k}: one value`).toHaveLength(1);
    }
  });

  test(`week view (1 week) ${size.width}×${size.height}: compact components under the line's sides, aligned, inside the cell, no page scroll`, async ({ page }) => {
    for (const date of ['2026-11-01', '2027-01-03']) {
      await open(page, size, `?view=league&layout=calendar&date=${date}`);
      const r = await page.evaluate(() => {
        const bad: string[] = [];
        const widths = new Set<string>();
        let n = 0;
        for (const l of document.querySelectorAll<HTMLElement>('.ck-month-game')) {
          const fx = [...l.querySelectorAll('.ck-mfx .ck-fx')];
          if (!fx.length) continue;
          n++;
          const logos = [...l.querySelectorAll('.ck-mline > .ck-logo-backing, .ck-mline > .ck-logo-empty')].map((e) => e.getBoundingClientRect());
          const [a, h] = fx.map((e) => e.getBoundingClientRect());
          fx.forEach((e) => widths.add(e.getBoundingClientRect().width.toFixed(2)));
          if (l.closest('.ck-week-view')!.getAttribute('data-line') === 'one') {
            // one line (CK-60, 1920): each team's components beside its tricode, on the line's row, the "@" between them
            const [ta, th] = [...l.querySelectorAll('.ck-mtri-text')].map((e) => e.getBoundingClientRect());
            const at = l.querySelector('.ck-at')!.getBoundingClientRect();
            const row = l.getBoundingClientRect();
            if (!(ta!.right <= a!.left + 0.5 && a!.right <= at.left + 0.5)) bad.push(`${l.dataset.gameId} away not beside its team`);
            if (!(at.right <= h!.left + 0.5 && h!.right <= th!.left + 0.5)) bad.push(`${l.dataset.gameId} home not beside its team`);
            if (a!.top < row.top - 0.5 || h!.bottom > row.bottom + 0.5) bad.push(`${l.dataset.gameId} not on the line`);
          } else {
            // two rows (1280): the away component starts under the away logo, the home one ends under the home logo
            if (Math.abs(a!.left - logos[0]!.left) > 0.5) bad.push(`${l.dataset.gameId} away not under its logo`);
            if (Math.abs(h!.right - logos[1]!.right) > 0.5) bad.push(`${l.dataset.gameId} home not under its logo`);
          }
          // they don't touch
          if (a!.right > h!.left - 4) bad.push(`${l.dataset.gameId} components too close`);
          const cell = l.closest('.ck-month-cell')!.getBoundingClientRect();
          if (h!.bottom > cell.bottom + 0.5 || h!.right > cell.right + 0.5) bad.push(`${l.dataset.gameId} outside its cell`);
          if (l.querySelector('.ck-fx-icon, .ck-fx-rest')) bad.push(`${l.dataset.gameId} a picture or rest chip (CK-117)`);
        }
        const se = document.scrollingElement!;
        return { bad, n, widths: [...widths], scroll: se.scrollHeight - se.clientHeight, scale: document.querySelector<HTMLElement>('.ck-week-view')!.dataset.scale };
      });
      console.log(`[${size.width}×${size.height}] week of ${date}: ${r.n} lines with components, width ${r.widths.join('/')}, scale ${r.scale}`);
      expect(r.n, date).toBeGreaterThan(10);
      expect(r.bad, date).toEqual([]);
      expect(r.widths, date).toHaveLength(1);
      expect(r.scroll, date).toBeLessThanOrEqual(await scrollAway(page));
    }
  });
}

// The League List is in flux: the data only (which night, which icons in which order, tonight solid), no positions or sizes
test('a known HA 2nd night (MIA @ CHA, Oct 24, 2026): B2B badge, house then plane with tonight solid; home column keeps time order', async ({ page }) => {
  await open(page, SIZES[0]!, '?view=league&layout=list&date=2026-10-24');
  const icons = (sel: string) => page.locator(sel).evaluateAll((els) => els.map((e) => [e.getAttribute('data-kind'), e.classList.contains('ck-fx-tonight')]));
  const away = page.locator('[data-game-id="0022600104"] [data-testid="fatigue"]').first();
  await expect(away.locator('.ck-fx-b2b')).toHaveText('B2B');
  expect(await away.locator('.ck-fx-b2b').evaluate((b) => getComputedStyle(b).backgroundColor)).toBe('rgb(245, 224, 66)');
  await expect(away).toHaveAttribute('data-code', 'HA');
  await expect(away).toHaveAttribute('data-night', '2');
  expect(await icons('[data-game-id="0022600104"] [data-testid="fatigue"] >> nth=0 >> .ck-fx-icon')).toEqual([
    ['home', false],
    ['away', true],
  ]);
  // home column: WAS @ CHI, CHI on an AH 2nd night — icons still earlier → later
  expect(await icons('[data-game-id="0022600108"] [data-testid="fatigue"] >> nth=1 >> .ck-fx-icon')).toEqual([
    ['away', false],
    ['home', true],
  ]);
});

// ---------------------------------------------------------------- tricode marks, leg dots, pop-up

/** Every B2B badge in the rows: its column (0 = away / the team's own, 1 = home / the opponent), the leg, the dot's side. */
const legs = (page: Page, rowSel: string) =>
  page.evaluate((rowSel) => {
    const out: { id: string; col: number; leg: string; side: string; inside: boolean; dotW: number; textOk: boolean }[] = [];
    for (const row of document.querySelectorAll<HTMLElement>(rowSel)) {
      [...row.querySelectorAll<HTMLElement>('[data-testid="fatigue"]')].forEach((fx, col) => {
        const b = fx.querySelector<HTMLElement>('.ck-fx-b2b');
        if (!b) return;
        const dot = b.querySelector('.ck-fx-leg')!.getBoundingClientRect();
        const text = [...b.childNodes].find((n) => n.nodeType === 3)!;
        const tr = document.createRange();
        tr.selectNodeContents(text);
        const t = tr.getBoundingClientRect();
        const box = b.getBoundingClientRect();
        out.push({
          id: row.dataset.gameId ?? '',
          col,
          leg: b.dataset.leg!,
          side: dot.right <= t.left + 0.5 ? 'left' : dot.left >= t.right - 0.5 ? 'right' : 'overlap',
          inside: dot.left >= box.left - 0.5 && dot.right <= box.right + 0.5 && t.left >= box.left - 0.5 && t.right <= box.right + 0.5,
          dotW: dot.width,
          textOk: text.textContent === 'B2B',
        });
      });
    }
    return out;
  }, rowSel);

for (const size of SIZES) {
  test(`leg dot ${size.width}×${size.height}: left of "B2B" on a 1st night, right of it on a 2nd, in both columns of every view; never flips`, async ({ page }) => {
    const seen = new Set<string>();
    const views: [string, string][] = [
      ['?view=league&layout=calendar&date=2026-11-01', '.ck-month-game'],
      ['?view=team&layout=list&team=LAL', '[data-testid="team-list"] .ck-card'],
    ];
    for (const [search, rowSel] of views) {
      await open(page, size, search);
      const all = await legs(page, rowSel);
      expect(all.length, search).toBeGreaterThan(5);
      for (const l of all) {
        expect(l.side, `${search} ${l.id} column ${l.col} leg ${l.leg}`).toBe(l.leg === '1' ? 'left' : 'right');
        expect(l.inside, `${search} ${l.id}: dot and text inside the badge`).toBe(true);
        expect(l.textOk).toBe(true);
        expect(l.dotW, 'a visible dot').toBeGreaterThanOrEqual(2);
        seen.add(`${search.includes('team=') ? 'team' : 'week'} col${l.col} leg${l.leg}`);
      }
    }
    // every combination occurred: both legs in both columns, in the week view and the Team List (the League List is in flux)
    for (const v of ['week', 'team']) for (const c of [0, 1]) for (const g of [1, 2]) expect([...seen], `${v} col${c} leg${g}`).toContain(`${v} col${c} leg${g}`);
  });

  test(`yellow tricode boxes ${size.width}×${size.height}: none where the component is shown, kept where it is not; legend per view`, async ({ page }) => {
    const yellow = (sel: string) =>
      page.locator(sel).evaluateAll((els) => els.filter((e) => getComputedStyle(e).backgroundColor === 'rgb(245, 224, 66)' || (getComputedStyle(e).outlineStyle !== 'none' && getComputedStyle(e).outlineColor === 'rgb(245, 224, 66)')).length);
    const legend = page.getByTestId('fatigue-legend');
    // the week view's legend: only what its lines draw (CK-117)
    const FX = /^B2B back-to-back, 1st night \(again tomorrow\) · B2B 2nd night \(played yesterday\) · 3in4 3 games in 4 days$/;
    // League List (a component for each team) and the 1-week view (the component row)
    for (const search of ['?view=league&layout=list&date=2026-10-24', '?view=league&layout=calendar&date=2026-11-01']) {
      await open(page, size, search);
      expect(await page.locator('.ck-fx-b2b').count(), search).toBeGreaterThan(3);
      expect(await page.locator('.ck-fm-n1, .ck-fm-n2').count(), search).toBe(0);
      expect(await yellow('.ck-fm'), `${search}: yellow on a tricode`).toBe(0);
      if (search.includes('layout=list')) continue; // the League List is in flux: its legend's place and look aren't pinned
      await expect(legend).toHaveText(FX);
      expect(await legend.evaluate((l) => l.scrollWidth <= l.clientWidth), 'legend not cut off').toBe(true);
    }
    // an old 2-weeks address (CK-58 took the 2-week view away) opens the 1-week view: the component, no boxes
    await open(page, size, '?view=league&layout=calendar&date=2026-11-01&weeks=2');
    await expect(page.locator('.ck-week-grid [role=gridcell]')).toHaveCount(7);
    expect(await page.locator('.ck-fx-b2b').count()).toBeGreaterThan(3);
    expect(await page.locator('.ck-fm-n1, .ck-fm-n2').count()).toBe(0);
    await expect(legend).toHaveText(FX);
    // the League List narrower than the component needs (tablets): boxes and their legend
    await page.setViewportSize({ width: 900, height: size.height });
    await page.goto('/calendar/?view=league&layout=list&date=2026-10-24');
    await page.waitForSelector('[data-game-id]');
    expect(await page.locator('.ck-fx').count()).toBe(0);
    expect(await page.locator('.ck-fm-n2, .ck-fm-n1').count()).toBeGreaterThan(3);
  });

  test(`merged 3-in-4 chip ${size.width}×${size.height}: the season's widest ("7in11 · 2nd", BOS Feb 4, 2027) fits its slot; rows one line; the week view has "3in4" only`, async ({ page }) => {
    const fit = (rowSel: string) =>
      page.evaluate((rowSel) => {
        const out: { chip: string; inside: boolean; fxW: number }[] = [];
        for (const fx of document.querySelectorAll<HTMLElement>(`${rowSel} [data-testid="fatigue"]`)) {
          const c = fx.querySelector<HTMLElement>('.ck-fx-chip');
          if (!c) continue;
          const b = fx.getBoundingClientRect();
          const r = c.getBoundingClientRect();
          // inside the component (its last track), and the text not wider than the chip
          out.push({ chip: c.textContent!, inside: r.left >= b.left - 0.5 && r.right <= b.right + 0.5 && c.scrollWidth <= Math.ceil(r.width) + 0.5, fxW: +b.width.toFixed(2) });
        }
        return out;
      }, rowSel);
    await open(page, size, '?view=league&layout=list&date=2027-02-04');
    // the League List (in flux): the chip is there; its fit isn't pinned
    await expect(page.locator('[data-testid="league-list"] .ck-lday[data-day="2027-02-04"] .ck-fx-chip', { hasText: '7in11 · 2nd' })).not.toHaveCount(0);
    let chips: Awaited<ReturnType<typeof fit>>;
    // the Team List: BOS's own column holds it
    await open(page, size, '?view=team&layout=list&team=BOS');
    chips = (await eachTeamMonth(page, 'BOS', () => fit('[data-testid="team-list"] .ck-card'))).flat();
    expect(chips.map((c) => c.chip)).toContain('7in11 · 2nd');
    for (const c of chips) expect(c.inside, c.chip).toBe(true);
    expect(new Set(chips.map((c) => c.fxW)).size).toBe(1);
    // the week view: "3in4" only (CK-117), both components on / under the line, apart
    await open(page, size, '?view=league&layout=calendar&date=2027-02-04');
    chips = await fit('.ck-month-game');
    expect([...new Set(chips.map((c) => c.chip))]).toEqual(['3in4']);
    for (const c of chips) expect(c.inside, c.chip).toBe(true);
    const row = await page.evaluate(() => {
      const bad: string[] = [];
      for (const l of document.querySelectorAll<HTMLElement>('.ck-month-game')) {
        const fx = [...l.querySelectorAll('.ck-mfx .ck-fx')].map((e) => e.getBoundingClientRect());
        if (fx.length !== 2) continue;
        const line = l.getBoundingClientRect();
        if (fx[0]!.right > fx[1]!.left - 4) bad.push(`${l.dataset.gameId} too close`);
        if (fx[0]!.left < line.left - 0.5 || fx[1]!.right > line.right + 0.5) bad.push(`${l.dataset.gameId} outside the line`);
      }
      return { bad, tri: getComputedStyle(document.querySelector('.ck-mtri-text')!).fontSize, scale: document.querySelector<HTMLElement>('.ck-week-view')!.dataset.scale };
    });
    expect(row.bad).toEqual([]);
    // game text: 1-week scale 1 at 1280 × 900; at 1920 × 911 1.05 with a two-row top bar leaves the week 42 px
    // less height); 1 — games with only a break now get the fatigue row too,
    // so the busiest day is taller; then 1.1 at 1920 × 911 again — the one-row bar gives the week 34 px back; 1.05 since
    // every game shows its rest (2-day marks too), so nearly every line has a fatigue row
    // 1 at both sizes since CK-25: the pinned header leaves the week view 36 px less than the old one-row bar did;
    // 1920 since CK-60: one line per game, the chips beside the teams (width-bound; 0.96 since CK-117, 0.82 before)
    const one = size.width >= 1920;
    expect(row.scale).toBe(one ? '0.96' : '1');
    expect(row.tri).toBe(one ? '10.56px' : '11px');
  });
}
