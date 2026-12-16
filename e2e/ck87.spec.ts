// CK-87: the rest box ("2d"), the B2B badge and the stretch pill ("4in6 · 1st") on one line share their vertical
// centre — box and text — in a League List row and on a Slate card; the W/L streak text beside them too.
// The badges are built like the pill (same line, same 1 px border), so their tops and bottoms match exactly: before,
// the badge was ~1 px taller and snapped a pixel above or below the pill.

import { expect, test, type Page } from './fixtures';

const NOW = new Date('2026-12-16T15:00:00Z');
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-xl', 'one desktop size'));

interface Pair { kind: string; top: number; bottom: number; text: number }

/** For every fatigue component holding a badge (rest box or B2B) and a stretch pill: edge and text-centre gaps. */
const measure = (page: Page) =>
  page.evaluate(() => {
    const textC = (e: Element) => {
      const r = document.createRange();
      r.selectNodeContents(e);
      const rs = [...r.getClientRects()];
      return (Math.min(...rs.map((x) => x.top)) + Math.max(...rs.map((x) => x.bottom))) / 2;
    };
    const out: Pair[] = [];
    const streaks: number[] = [];
    for (const fx of document.querySelectorAll('.ck-fx')) {
      const chip = fx.querySelector('.ck-fx-chip');
      if (!chip || !chip.getBoundingClientRect().height) continue;
      const c = chip.getBoundingClientRect();
      for (const badge of fx.querySelectorAll('.ck-fx-rest:not(.ck-fx-rest-tick), .ck-fx-b2b')) {
        const b = badge.getBoundingClientRect();
        if (!b.height) continue;
        out.push({ kind: badge.className.toString(), top: b.top - c.top, bottom: b.bottom - c.bottom, text: textC(badge) - textC(chip) });
      }
      const streak = fx.parentElement?.querySelector('[class*="streak"]');
      if (streak?.textContent) streaks.push(textC(streak) - (c.top + c.bottom) / 2);
    }
    return { pairs: out, streaks };
  });

for (const v of [
  { name: 'League List', url: '?view=league&layout=list&date=2026-12-16' },
  { name: 'Slate', url: '?view=league&layout=slate&date=2026-12-16' },
]) {
  test(`${v.name}: rest box, B2B badge and stretch pill line up by their centres`, async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    await page.goto(v.url);
    await expect(page.locator('.ck-fx-chip:visible').first()).toBeVisible();
    const { pairs, streaks } = await measure(page);
    expect(pairs.some((p) => p.kind.includes('ck-fx-rest')), 'a rest box beside a pill').toBe(true);
    expect(pairs.some((p) => p.kind.includes('ck-fx-b2b')), 'a B2B badge beside a pill').toBe(true);
    for (const p of pairs) {
      // centre within 1 px (the spec), and the same box: top and bottom on the pill's
      expect(Math.abs((p.top + p.bottom) / 2), `${p.kind} centre`).toBeLessThanOrEqual(1);
      expect(Math.abs(p.top), `${p.kind} top`).toBeLessThanOrEqual(0.25);
      expect(Math.abs(p.bottom), `${p.kind} bottom`).toBeLessThanOrEqual(0.25);
      expect(Math.abs(p.text), `${p.kind} text centre`).toBeLessThanOrEqual(0.25);
    }
    expect(streaks.length).toBeGreaterThan(0);
    for (const s of streaks) expect(Math.abs(s), 'streak text centre').toBeLessThanOrEqual(1);
  });
}
