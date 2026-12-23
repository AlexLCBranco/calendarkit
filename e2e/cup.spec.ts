// Cup view: the NBA Cup group standings from the served snapshot — opened from the View switch (desktop
// only), a 3 × 2 grid of group cards (West over East), every team's W / L / DIFF equal to sums worked out here from the
// snapshot's finished group games, one ★ per group and one WC per conference, the panels, the copy (the grid, not the
// panels), and the Cup's code loaded only when the view is opened.

import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import { APP, scrollAway } from './app';
import { clearScope, destination, pickScope } from './nav';
import { copyViewButton } from './shareMenu';

const OUT = 'test-output/copy-images';
const desktop = (name: string) => ['desktop', 'desktop-xl'].includes(name);

type RawTeam = { teamId: number; teamTricode: string; score: number };
type RawGame = { gameDateEst: string; gameStatus: number; gameStatusText: string; gameSubtype: string; gameSubLabel: string; awayTeam: RawTeam; homeTeam: RawTeam };

/** Per tricode: W, L, DIFF from the snapshot's finished group games (Oct 30 – Nov 27), and the last such date. */
const snapshotTable = (page: Page) =>
  page.evaluate(async (app) => {
    const raw = await (await fetch(`${app}data/schedule.json`)).json();
    const t: Record<string, { w: number; l: number; diff: number; group: string }> = {};
    let through = '';
    let open = 0;
    for (const d of raw.leagueSchedule.gameDates as { games: RawGame[] }[])
      for (const g of d.games) {
        if (g.gameSubtype !== 'in-season') continue;
        if (g.gameStatus !== 3) open++;
        for (const s of [g.homeTeam, g.awayTeam]) t[s.teamTricode] ??= { w: 0, l: 0, diff: 0, group: g.gameSubLabel };
        const date = g.gameDateEst.slice(0, 10);
        if (g.gameStatus !== 3 || date < '2026-10-30' || date > '2026-11-27') continue;
        through = date > through ? date : through;
        const h = t[g.homeTeam.teamTricode]!;
        const a = t[g.awayTeam.teamTricode]!;
        const m = g.homeTeam.score - g.awayTeam.score;
        // NBA.com Cup rules: an OT game counts 0 in the differential
        const d = /^Final\/\d*OT$/i.test(g.gameStatusText.trim()) ? 0 : m;
        h.diff += d;
        a.diff -= d;
        if (m > 0) {
          h.w++;
          a.l++;
        } else {
          a.w++;
          h.l++;
        }
      }
    // every group game played: the tables are final
    return { teams: t, through, done: open === 0 };
  }, APP);

/** Every Cup group game final: varied margins, every 5th game in OT. */
async function allPlayed(page: Page) {
  await page.route('**/data/schedule.json', async (route) => {
    const raw = await (await route.fetch()).json();
    let k = 0;
    for (const d of raw.leagueSchedule.gameDates as { games: (RawGame & { gameStatusText: string })[] }[])
      for (const g of d.games) {
        if (g.gameSubtype !== 'in-season') continue;
        k++;
        g.gameStatus = 3;
        g.gameStatusText = k % 5 ? 'Final' : 'Final/OT';
        g.homeTeam.score = 95 + ((k * 7) % 31);
        g.awayTeam.score = 95 + ((k * 13) % 29);
        if (g.homeTeam.score === g.awayTeam.score) g.homeTeam.score++;
        // the longest name: every game won or lost by 10+ points (2-digit differentials)
        if (g.homeTeam.teamTricode === 'MIN' || g.awayTeam.teamTricode === 'MIN') [g.homeTeam.score, g.awayTeam.score] = k % 2 ? [121, 104] : [99, 112];
      }
    await route.fulfill({ json: raw });
  });
}

async function openCup(page: Page) {
  await page.goto(`${APP}?view=league&layout=list`);
  await destination(page, 'Cup').click();
  // after group play the Cup opens on the Bracket (cupbracket.spec.ts): these tests are about Groups
  await page.getByRole('tablist', { name: 'Cup view' }).getByRole('tab', { name: 'Groups' }).click();
  await expect(page.getByTestId('cup-group')).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  // the logos load over the network on the live site: wait for them (a broken one fails here by timeout)
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('[data-testid="cup"] img')].every((i) => i.complete && i.naturalWidth > 0));
}

test.describe('Cup view', () => {
  test.beforeEach(({}, info) => test.skip(!desktop(info.project.name), 'desktop only'));

  test('3 × 2 group cards with every team’s W, L and DIFF from the snapshot; markers; panels @size', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await openCup(page);
    await expect(page).toHaveURL(/view=cup/);

    const cards = await page.getByTestId('cup-group').evaluateAll((els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { group: e.getAttribute('data-group')!, x: Math.round(r.left), y: Math.round(r.top), header: e.querySelector('.ck-cup-cols')!.textContent };
      }),
    );
    // top row West A/B/C left to right, bottom row East A/B/C under them
    expect(cards.map((c) => c.group)).toEqual(['West Group A', 'West Group B', 'West Group C', 'East Group A', 'East Group B', 'East Group C']);
    expect(new Set(cards.slice(0, 3).map((c) => c.y)).size).toBe(1);
    expect(new Set(cards.slice(3).map((c) => c.y)).size).toBe(1);
    expect(cards[3]!.y).toBeGreaterThan(cards[0]!.y);
    expect(cards[0]!.x).toBeLessThan(cards[1]!.x);
    expect(cards[1]!.x).toBeLessThan(cards[2]!.x);
    for (let i = 0; i < 3; i++) expect(cards[i + 3]!.x).toBe(cards[i]!.x);
    expect(cards.map((c) => c.header)).toEqual(['WEST AWLDIFF', 'WEST BWLDIFF', 'WEST CWLDIFF', 'EAST AWLDIFF', 'EAST BWLDIFF', 'EAST CWLDIFF']);

    const pills = await page.locator('.ck-cup-pill').evaluateAll((els) =>
      els.map((e) => {
        const nums = [...e.querySelectorAll('.ck-cup-num')].map((n) => n.textContent);
        return {
          tri: e.getAttribute('data-team')!,
          group: e.closest('[data-group]')!.getAttribute('data-group')!,
          status: e.getAttribute('data-status'),
          mark: e.querySelector('.ck-cup-mark')!.textContent,
          w: Number(nums[0]),
          l: Number(nums[1]),
          diff: e.querySelector('.ck-cup-chip')!.textContent!.replace('−', '-').replace('+', ''),
          chip: e.querySelector('.ck-cup-chip')!.className,
          logo: (e.querySelector('img') as HTMLImageElement | null)?.naturalWidth ?? 0,
          name: e.querySelector('.ck-cup-name')!.scrollWidth <= e.querySelector('.ck-cup-name')!.clientWidth,
          bg: getComputedStyle(e).backgroundImage,
        };
      }),
    );
    const snap = await snapshotTable(page);
    expect(pills).toHaveLength(30);
    for (const p of pills) {
      const s = snap.teams[p.tri]!;
      expect({ tri: p.tri, group: p.group, w: p.w, l: p.l, diff: Number(p.diff) }).toEqual({ tri: p.tri, group: s.group, w: s.w, l: s.l, diff: s.diff });
      expect(p.chip).toContain(s.diff > 0 ? 'ck-cup-pos' : s.diff < 0 ? 'ck-cup-neg' : 'ck-cup-zero');
      expect(p.logo, `${p.tri} logo loaded`).toBeGreaterThan(0);
      expect(p.name, `${p.tri} name not cut off`).toBe(true);
      expect(p.bg).toContain('gradient');
    }
    // one ★ per group (its first pill), one WC per conference on a 2nd-place pill, a rank number on every other pill
    for (const c of cards) {
      const g = pills.filter((p) => p.group === c.group);
      expect(g[0]!.status).toBe('leader');
      expect(g[0]!.mark).toBe('★');
      g.slice(1).forEach((p, i) => expect(p.mark).toBe(p.status === 'wild-card' ? 'WC' : String(i + 2)));
    }
    const wc = pills.filter((p) => p.status === 'wild-card');
    expect(wc.map((p) => p.group.split(' ')[0])).toEqual(['West', 'East']);
    for (const p of wc) expect(pills.filter((q) => q.group === p.group).indexOf(p)).toBe(1);
    // records go down the group: no team below one with a better record (games over .500)
    for (const c of cards) {
      const net = pills.filter((p) => p.group === c.group).map((p) => p.w - p.l);
      expect(net).toEqual([...net].sort((a, b) => b - a));
    }

    // "Through <last finished group game>"
    const through = new Date(`${snap.through}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
    await expect(page.getByTestId('cup-through')).toHaveText(`Through ${through}`);
    await expect(page.getByTestId('cup-ifended')).toHaveText(snap.done ? 'Final group tables' : 'If group play ended today');

    // panels: the rules with the OT note; the wild-card race, its holders = the WC pills
    await expect(page.getByTestId('cup-rules')).toContainText('Head-to-head record among the tied teams');
    await expect(page.getByTestId('cup-ot-note')).toContainText('counts 0 in rule 2');
    const holders = await page.locator('.ck-cup-holder').evaluateAll((els) => els.map((e) => e.getAttribute('data-team')));
    expect(holders).toEqual(wc.map((p) => p.tri));
    await expect(page.locator('.ck-cup-race-row')).toHaveCount(10); // per conference: the three 2nd-place teams + 2 more
    await expect(page.locator('.ck-cup-chaser')).toHaveCount(4);

    // nothing below the panels is cut off and the page doesn't scroll sideways
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    // the destinations: back to Schedule
    await destination(page, 'Schedule').click();
    await expect(page.getByTestId('cup')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('copy as image: the group grid (not the panels) on the clipboard, game slots included @size', async ({ page }) => {
    mkdirSync(OUT, { recursive: true });
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await allPlayed(page); // every slot played: 120 W / L slots to find in the image
    await openCup(page);
    // "Tonight in the Cup" (in the header's row on a Cup night) is left out of the copy: measured as copied
    await page.addStyleTag({ content: '[data-testid="cup-tonight"] { display: none !important; }' });
    const grid = await page.getByTestId('cup-grid').boundingBox();
    // each slot: its top-centre (1 px inside, above its text) relative to the grid, and its colour on screen
    const slots = await page.locator('.ck-cup-slot').evaluateAll((els, g) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2 - g.x, y: r.top + 1.5 - g.y, w: e.classList.contains('ck-cup-slot-w') }; }), grid!);
    expect(slots).toHaveLength(120);
    const button = await copyViewButton(page);
    await page.evaluate(() => navigator.clipboard.writeText(''));
    await button.click();
    await expect(button).toHaveAttribute('data-state', 'copied', { timeout: 60_000 });
    const ratio = Number((await button.getAttribute('data-captured'))!.split('@')[1]);
    const png = await page.evaluate(async () => {
      const item = (await navigator.clipboard.read()).find((i) => i.types.includes('image/png'))!;
      const bytes = new Uint8Array(await (await item.getType('image/png')).arrayBuffer());
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(s);
    });
    writeFileSync(`${OUT}/${test.info().project.name}-cup.png`, Buffer.from(png, 'base64'));
    const img = await page.evaluate(async ({ png, slots, ratio }) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      const { data } = ctx.getImageData(0, 0, bmp.width, bmp.height);
      const colors = new Set<number>();
      for (let i = 0; i < data.length; i += 4 * 97) colors.add((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!);
      const at = (x: number, y: number) => { const i = (Math.round(y * ratio) * bmp.width + Math.round(x * ratio)) * 4; return [data[i]!, data[i + 1]!, data[i + 2]!]; };
      return { width: bmp.width, height: bmp.height, corner: [...data.subarray(0, 4)], colors: colors.size, slots: slots.map((s) => ({ w: s.w, rgb: at(s.x, s.y) })) };
    }, { png, slots, ratio });
    // the grid's size × the ratio (± 2 px rounding): the panels below it are not in the image
    expect(Math.abs(img.width - grid!.width * ratio)).toBeLessThanOrEqual(2 * ratio);
    expect(Math.abs(img.height - grid!.height * ratio)).toBeLessThanOrEqual(2 * ratio);
    expect(img.corner).toEqual([15, 17, 21, 255]); // the dark page background, opaque
    expect(img.colors).toBeGreaterThan(50); // pills, logos and text drawn, not a blank image
    // every game slot is in the image in its colour: W green #1f8f5f, L red #c2413b
    const near = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]!) <= 12);
    const bad = img.slots.filter((s) => !near(s.rgb, s.w ? [31, 143, 95] : [194, 65, 59]));
    expect(bad, 'slots missing from the image').toEqual([]);
  });

  test('the Cup’s code loads only when the view is opened', async ({ page }) => {
    const chunks: string[] = [];
    page.on('request', (r) => /CupView/.test(r.url()) && chunks.push(r.url()));
    await page.goto(`${APP}?view=league&layout=list`);
    await expect(destination(page, 'Cup')).toBeVisible();
    await pickScope(page, 'Boston Celtics');
    await clearScope(page);
    expect(chunks).toEqual([]);
    await destination(page, 'Cup').click();
    // its first page: Groups during group play, the Bracket after
    await expect(page.locator('[data-testid="cup-grid"], [data-testid="cup-bracket"]').first()).toBeVisible();
    expect(chunks.length).toBeGreaterThan(0);
  });
});

// Each team row's 4 group games, worked out here from the served snapshot's raw feed — real data and every game
// played.
test.describe('Cup standings: game slots', () => {
  test.beforeEach(({}, info) => test.skip(!desktop(info.project.name), 'desktop only'));

  /** Per tricode, its group games in date then tip-off order, as the slots should show them. */
  const expected = (page: Page) =>
    page.evaluate(async (app) => {
      const raw = await (await fetch(`${app}data/schedule.json`)).json();
      const games = (raw.leagueSchedule.gameDates as { games: (RawGame & { gameDateTimeUTC: string; gameStatusText: string })[] }[])
        .flatMap((d) => d.games)
        .filter((g) => g.gameSubtype === 'in-season')
        .sort((a, b) => a.gameDateEst.localeCompare(b.gameDateEst) || a.gameDateTimeUTC.localeCompare(b.gameDateTimeUTC));
      const out: Record<string, { opp: string; res: string | null; tip: string | null }[]> = {};
      for (const g of games) {
        const date = g.gameDateEst.slice(0, 10);
        const played = g.gameStatus === 3 && date >= '2026-10-30' && date <= '2026-11-27';
        const tip = played ? `${g.awayTeam.teamTricode} ${g.awayTeam.score} @ ${g.homeTeam.teamTricode} ${g.homeTeam.score} · ${g.gameStatusText.trim()}` : null;
        for (const [me, opp] of [[g.homeTeam, g.awayTeam], [g.awayTeam, g.homeTeam]] as const)
          // the opponent alone at home, "@" before it away (CK-135)
          (out[me.teamTricode] ??= []).push({ opp: `${me === g.homeTeam ? '' : '@'}${opp.teamTricode}`, res: played ? (me.score > opp.score ? 'W' : 'L') : null, tip });
      }
      return out;
    }, APP);

  const shown = (page: Page) =>
    page.locator('.ck-cup-pill').evaluateAll((els) =>
      Object.fromEntries(
        els.map((p) => [
          p.getAttribute('data-team')!,
          [...p.querySelectorAll<HTMLElement>('.ck-cup-slot')].map((e) => ({
            opp: e.querySelector('.ck-cup-slot-opp')!.textContent!,
            res: e.querySelector('.ck-cup-slot-res')?.textContent ?? null,
            tip: e.dataset.tip ?? null,
            cls: e.className,
            color: getComputedStyle(e).color,
          })),
        ]),
      ),
    );

  for (const data of ['real', 'all played'] as const)
    test(`${data} data: opponents in date order, W / L, final score as tooltip; upcoming muted, no result`, async ({ page }) => {
      if (data === 'all played') await allPlayed(page);
      await openCup(page);
      const want = await expected(page);
      const got = await shown(page);
      expect(Object.keys(got)).toHaveLength(30);
      let played = 0;
      let next = 0;
      for (const [tri, slots] of Object.entries(got)) {
        expect(slots.map(({ opp, res, tip }) => ({ opp, res, tip })), tri).toEqual(want[tri]);
        expect(slots).toHaveLength(4);
        for (const s of slots) {
          if (s.res) {
            played++;
            expect(s.cls).toContain(s.res === 'W' ? 'ck-cup-slot-w' : 'ck-cup-slot-l');
            expect(s.color, 'played: white text').toBe('rgb(255, 255, 255)');
          } else {
            next++;
            expect(s.cls).toContain('ck-cup-slot-next');
            expect(s.color, 'upcoming: muted text').toBe('rgba(255, 255, 255, 0.55)');
          }
        }
      }
      if (data === 'all played') expect([played, next]).toEqual([120, 0]);
      console.log(`[cup slots] ${data}: ${played} played, ${next} upcoming`);
      if (data === 'real') return; // the hover is checked on the all-played data
      // hover a played slot: the floating tooltip shows the full final score
      const slot = page.locator('.ck-cup-pill[data-team="MIN"] .ck-cup-slot').first();
      await slot.hover();
      await expect(page.getByTestId('tooltip')).toHaveText((await slot.getAttribute('data-tip'))!);
      expect(await slot.getAttribute('data-tip')).toMatch(/^[A-Z]{3} \d+ @ [A-Z]{3} \d+ · Final(\/OT)?$/);
    });
});

// The whole view fits the window — no page scroll, nothing clipped — with the real snapshot and with a
// worst case where all 60 group games are final (some in OT), so it can't pass only while most teams are 0-0.
test.describe('Cup view fits the window', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'fixed window sizes: one desktop project is enough'));

  // 1920 × 900: the owner's real window (its page area is about 1918 × 914)
  for (const size of [{ width: 1920, height: 900 }, { width: 1920, height: 950 }, { width: 1600, height: 1000 }])
    for (const data of ['real', 'all played'] as const)
      test(`${size.width}×${size.height}, ${data} data: no page scroll, nothing clipped, rows compact`, async ({ page }) => {
        await page.setViewportSize(size);
        if (data === 'all played') await allPlayed(page);
        await page.goto(`${APP}?view=cup&cup=standings`);
        await expect(page.getByTestId('cup-group')).toHaveCount(6);
        await page.evaluate(() => document.fonts.ready);
        if (data === 'all played') {
          // 4 games each: every team has played them all
          const played = await page.locator('.ck-cup-pill').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('.ck-cup-num')].reduce((n, x) => n + Number(x.textContent), 0)));
          expect(played).toEqual(Array(30).fill(4));
        }
        const away = await scrollAway(page);
        const r = await page.evaluate(() => {
          window.scrollTo(0, document.documentElement.scrollHeight); // the page rows scrolled away (NAV_PATTERN.md)
          const view = document.querySelector<HTMLElement>('[data-testid="cup"]')!;
          const out: string[] = [];
          const box = (e: Element) => e.getBoundingClientRect();
          // nothing below the window; no box spills out of its card / panel; no text cut off sideways or downwards
          for (const e of view.querySelectorAll<HTMLElement>('*')) {
            const b = box(e);
            if (!b.width && !b.height) continue;
            if (b.bottom > innerHeight + 0.5) out.push(`below the window: ${e.className || e.tagName} (${b.bottom.toFixed(0)})`);
            const frame = e.parentElement?.closest('.ck-cup-card, .ck-cup-panel');
            if (frame) {
              const f = box(frame);
              if (b.left < f.left - 0.5 || b.right > f.right + 0.5 || b.top < f.top - 0.5 || b.bottom > f.bottom + 0.5) out.push(`outside its frame: ${e.className || e.tagName}`);
            }
            if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') out.push(`cut off: ${e.className} "${e.textContent}"`);
            if (e.scrollHeight > e.clientHeight + 1 && getComputedStyle(e).overflowY !== 'visible') out.push(`cut off (height): ${e.className}`);
          }
          // the wild-card rows: one compact unit — the record starts within 16 px of the group label; West left of East
          const gaps = [...document.querySelectorAll('.ck-cup-race-row')].map((row) => box(row.querySelector('.ck-cup-rec')!).left - box(row.querySelector('.ck-cup-sub')!).right);
          // every wild-card row on screen, whole
          const hiddenRows = [...document.querySelectorAll('.ck-cup-race-row')].filter((row) => box(row).top < 0 || box(row).bottom > innerHeight + 0.5).length;
          const races = [...document.querySelectorAll('.ck-cup-race')].map((e) => ({ c: e.getAttribute('data-conference'), x: box(e).left, y: box(e).top }));
          // the game slots: after the name with no overlap, inside the row's name column (before W), every
          // slot's text inside its box, the name at its full text width
          const slotGaps: number[] = [];
          for (const p of document.querySelectorAll('.ck-cup-pill')) {
            const tri = p.getAttribute('data-team');
            const name = box(p.querySelector('.ck-cup-name')!);
            const slots = box(p.querySelector('.ck-cup-slots')!);
            const w = box(p.querySelector('.ck-cup-num')!);
            const range = document.createRange();
            range.selectNodeContents(p.querySelector('.ck-cup-name')!);
            if (name.width + 0.5 < range.getBoundingClientRect().width) out.push(`${tri}: name narrower than its text`);
            slotGaps.push(slots.left - name.right);
            if (slots.left < name.right) out.push(`${tri}: slots overlap the name by ${(name.right - slots.left).toFixed(1)} px`);
            if (slots.right > w.left) out.push(`${tri}: slots overlap W`);
            for (const sl of p.querySelectorAll('.ck-cup-slot')) {
              const b = box(sl);
              for (const t of sl.children) {
                const r = box(t);
                if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) out.push(`${tri}: "${t.textContent}" outside its slot`);
              }
            }
          }
          const min = document.querySelector('.ck-cup-pill[data-team="MIN"]')!;
          const minTips = [...min.querySelectorAll<HTMLElement>('.ck-cup-slot')].map((e) => e.dataset.tip ?? '');
          return { hiddenRows, minSpare: Math.min(...slotGaps), minTips, slotFont: getComputedStyle(document.querySelector('.ck-cup-slots')!).fontSize, bottom: Math.round(box(view).bottom), pill: box(document.querySelector('.ck-cup-pill')!).height, scroll: document.documentElement.scrollHeight, win: innerHeight, out, gaps, races, fontSizes: [...new Set([...view.querySelectorAll('.ck-cup-name, .ck-cup-panel p, .ck-cup-panel li')].map((e) => getComputedStyle(e).fontSize))] };
        });
        await page.screenshot({ path: `test-output/cup-${size.width}x${size.height}-${data.replace(' ', '-')}.png` });
        console.log(`[cup fit] ${size.width}×${size.height} ${data}: scroll height ${r.scroll} / window ${r.win}, view bottom ${r.bottom}, pill ${r.pill} px, tightest name → slots ${r.minSpare.toFixed(1)} px`);
        if (data === 'all played') {
          // the worst case: the longest name (Minnesota Timberwolves) with 4 played games, each a 2-digit differential
          expect(r.minTips).toHaveLength(4);
          for (const t of r.minTips) {
            const [, a, b] = /(\d+) @ [A-Z]{3} (\d+)/.exec(t)!;
            expect(Math.abs(Number(a) - Number(b))).toBeGreaterThanOrEqual(10);
          }
        }
        expect(r.slotFont, 'slot text at the DIFF chips’ size, not smaller').toBe('12px');
        expect(r.pill, 'group rows keep their v1.29.0 height').toBe(38);
        expect(r.scroll, 'page scrolls by more than the page rows').toBeLessThanOrEqual(r.win + away);
        expect(r.out).toEqual([]);
        expect(r.hiddenRows, 'wild card rows cut off by the window').toBe(0);
        expect(r.gaps).toHaveLength(10);
        for (const g of r.gaps) expect(g).toBeLessThanOrEqual(16);
        expect(r.races.map((x) => x.c)).toEqual(['West', 'East']);
        expect(r.races[0]!.y).toBe(r.races[1]!.y);
        expect(r.races[0]!.x).toBeLessThan(r.races[1]!.x);
        // text kept its size (the height came from layout, not smaller text)
        expect(r.fontSizes.sort()).toEqual(['12px', '13px', '14px']);
      });
});

test('no Cup view on tablets and phones; a Cup link shows the League view there', async ({ page }, info) => {
  test.skip(desktop(info.project.name), 'tablet and phone only');
  await page.goto(`${APP}?view=cup&cup=standings`);
  await expect(destination(page, 'Schedule')).toHaveAttribute('aria-current', 'page');
  await expect(destination(page, 'Cup')).toHaveCount(0);
  await expect(page.getByTestId('cup')).toHaveCount(0);
});
