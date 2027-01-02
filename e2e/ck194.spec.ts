// CK-194: on a card of the site's Slate page the two teams' lines sit on the same columns, the parts of the time rail on one
// vertical line in the card's middle, the game button and the eyes on the two lines, ending at one x; no card changes size.
import { expect, test, type Page } from './fixtures';
import { APP } from './app';
import { setNotes } from './nav';
import { asOf } from './snapshot';

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only: the Slate'));

const measure = (page: Page) =>
  page.locator('.ck-slate-card').evaluateAll((cs) =>
    cs.map((c) => {
      const box = (e: Element) => {
        const r = e.getBoundingClientRect();
        return { l: r.left, r: r.right, t: r.top, b: r.bottom, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
      };
      const text = (e: Element | null) => {
        if (!e?.textContent) return undefined;
        const r = document.createRange();
        r.selectNodeContents(e);
        return { l: r.getBoundingClientRect().left, r: r.getBoundingClientRect().right };
      };
      /** where a text stands: an empty inline block's bottom is on its line's baseline */
      const baseline = (e: Element | null) => {
        if (!e?.textContent) return undefined;
        const p = document.createElement('span');
        p.style.cssText = 'display:inline-block;width:0;height:0';
        e.append(p);
        const y = p.getBoundingClientRect().bottom;
        p.remove();
        return y;
      };
      const rail = c.querySelector('.ck-slate-strip')!;
      const chips = rail.querySelector('.ck-slate-chips')!;
      const inRail = [...rail.querySelectorAll('.ck-bigday-mark, .ck-slate-status, .ck-slate-chips > *')].map(box);
      return {
        id: c.getAttribute('data-game-id')!,
        size: [c.getBoundingClientRect().width, c.getBoundingClientRect().height],
        card: box(c),
        rows: [...c.querySelectorAll('.ck-slate-row')].map((r) => ({
          box: box(r),
          logo: box(r.querySelector('.ck-logo-backing')!).l,
          name: text(r.querySelector('.ck-slate-name'))!.l,
          score: text(r.querySelector('.ck-slate-score'))?.r,
          rec: text(r.querySelector('.ck-slate-rec'))?.l,
          streak: text(r.querySelector('.ck-slate-streak'))?.l,
          chip: (() => {
            const fx = [...r.querySelectorAll('.ck-fx > *')];
            const ls = fx.map((e) => e.getBoundingClientRect());
            // CK-204: with a count under it, a back-to-back's two icons stand 4 px higher, level with each other
            const up = fx.map((e) => (e.matches('.ck-fx-icon') && r.querySelector('.ck-fx > .ck-fx-icon[data-trip]') ? 4 : 0));
            return ls.length ? { l: Math.min(...ls.map((b) => b.left)), ys: ls.map((b, i) => (b.top + b.bottom) / 2 + up[i]!) } : undefined;
          })(),
          baselines: ['.ck-slate-name', '.ck-slate-score', '.ck-slate-rec', '.ck-slate-streak'].map((s) => baseline(r.querySelector(s))).filter((y) => y !== undefined),
        })),
        rail: box(rail),
        centred: ['.ck-bigday-mark', '.ck-slate-status', '.ck-series', chips.querySelectorAll('.ck-tag').length ? '' : '.ck-slate-tv-pill'].flatMap((s) => (s && rail.querySelector(s) ? [box(rail.querySelector(s)!).x] : [])),
        group: { t: Math.min(...inRail.map((b) => b.t)), b: Math.max(...inRail.map((b) => b.b)) },
        overlaps: inRail.some((a, i) => inRail.some((b, j) => j > i && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5)),
        menu: c.querySelector('.ck-markcol-top .ck-game-menu') && box(c.querySelector('.ck-markcol-top .ck-game-menu')!),
        eyes: c.querySelector('.ck-slate-markcol .ck-marks svg') && box(c.querySelector('.ck-slate-markcol .ck-marks svg')!),
      };
    }),
  );

const same = (a: number | undefined, b: number | undefined, what: string, within = 0.6) => {
  if (a !== undefined && b !== undefined) expect(Math.abs(a - b), what).toBeLessThanOrEqual(within);
};

// played and to come; Christmas has the star, "TV" and "G1/2" at once; Nov 20 is a Cup night
for (const [day, now] of [['2026-12-25', '2026-12-26'], ['2026-12-10', '2026-12-26'], ['2026-11-20', '2026-12-26'], ['2026-12-25', '2026-12-14']] as const)
  for (const notes of [false, true])
    test(`${day} seen on ${now}, notes ${notes ? 'shown' : 'hidden'}: both lines on the same columns, the rail on one line @size`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(`${now}T15:00:00Z`));
      if (now < day) await asOf(page, now);
      await page.goto(`${APP}?view=league&layout=slate&date=${day}`);
      await expect(page.locator('.ck-slate-card').first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await setNotes(page, notes);
      const cards = await measure(page);
      expect(cards.some((c) => c.rows.every((r) => r.chip)), 'a card with chips on both lines').toBe(true);
      for (const c of cards) {
        const [a, h] = c.rows as [(typeof c.rows)[0], (typeof c.rows)[0]];
        for (const k of ['logo', 'name', 'score', 'rec', 'streak'] as const) same(a[k], h[k], `${c.id} ${k}`);
        same(a.chip?.l, h.chip?.l, `${c.id} first chip`);
        for (const r of c.rows) {
          expect(r.box.b - r.box.t, `${c.id} the line is the logo's height`).toBeLessThanOrEqual(32.5);
          for (const y of r.baselines) same(y, r.baselines[0], `${c.id} baseline`);
          for (const y of r.chip?.ys ?? []) same(y, r.chip!.ys[0], `${c.id} chips on one line`, 1);
        }
        for (const x of c.centred) same(x, c.rail.x, `${c.id} rail centred`, 1);
        same((c.group.t + c.group.b) / 2, c.card.y, `${c.id} the rail's group on the card's middle`, 2);
        expect(c.group.t, `${c.id} inside the card`).toBeGreaterThanOrEqual(c.card.t);
        expect(c.overlaps, `${c.id} rail parts overlap`).toBe(false);
        if (!notes) {
          same(c.menu!.r, c.eyes!.r, `${c.id} the button and the eyes end at one x`, 1);
          same(c.menu!.y, a.box.y, `${c.id} the button on the top line`, 1);
          same(c.eyes!.y, h.box.y, `${c.id} the eyes on the bottom line`, 1);
        }
      }
      // the sizes of v1.228.0
      if (test.info().project.name === 'desktop-xl') expect(new Set(cards.map((c) => Math.round(c.size[1]!))), 'card heights').toEqual(new Set([notes ? 172 : day === '2026-11-20' ? 88 : 96]));
    });
