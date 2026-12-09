// CK-52 against the built app: a copied Slate image draws no light disc behind a logo (the logos look as on screen),
// and a logo inside a game square (day strip, season-series popup) fills its 16 px slot. The on-screen slots of every
// page are checked in team-month.spec.ts (CK-41's test, now: the logo fills the slot).
import { expect, test } from './fixtures';
import { APP } from './app';
import { copySlate, readPng } from './slatecopy';

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-xl', 'once, at the whiteboard size');
  await page.clock.setFixedTime(new Date('2026-11-15T15:00:00Z'));
});

const DISC = [226, 231, 238];

test('a copied Slate image: no light disc behind any logo, the outline kept', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(`${APP}?view=league&layout=slate`);
  await expect(page.getByTestId('slate')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // the logos' slots in the copied node, measured while it is on screen (the last layout is the one copied)
  await page.evaluate(() => {
    const w = window as unknown as { __logos?: unknown; __logoObs?: MutationObserver };
    w.__logoObs = new MutationObserver(() => {
      const root = document.querySelector<HTMLElement>('.ck-capture .ck-slate-copy');
      if (!root) return;
      const r0 = root.getBoundingClientRect();
      w.__logos = [...root.querySelectorAll<HTMLElement>('.ck-logo-backing')]
        .filter((e) => e.querySelector('img'))
        .map((e) => {
          const r = e.getBoundingClientRect();
          return { x: r.left - r0.left, y: r.top - r0.top, w: r.width, bg: getComputedStyle(e).backgroundColor, filter: getComputedStyle(e.querySelector('img')!).filter };
        });
    });
    w.__logoObs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  });
  const r = await copySlate(page, 'copy-view', 'ck52-slate');
  const logos = (await page.evaluate(() => (window as unknown as { __logos: unknown }).__logos)) as { x: number; y: number; w: number; bg: string; filter: string }[];
  expect(logos.length).toBeGreaterThanOrEqual(4);
  for (const l of logos) {
    expect(l.bg).toBe('rgba(0, 0, 0, 0)');
    expect(l.filter).toContain('drop-shadow');
  }
  // pixels: a ring at 90 % of the slot's radius, where the disc showed around the logo, is not the disc's colour
  const points = logos.flatMap((l) => {
    const c = { x: l.x + l.w / 2, y: l.y + l.w / 2 };
    return Array.from({ length: 8 }, (_, i) => ({ x: (c.x + Math.cos((i * Math.PI) / 4) * l.w * 0.45) * r.ratio, y: (c.y + Math.sin((i * Math.PI) / 4) * l.w * 0.45) * r.ratio, w: 1, h: 1 }));
  });
  const px = await readPng(page, r.png, points);
  const disc = px.filter((p) => Math.hypot(p[0]! - DISC[0]!, p[1]! - DISC[1]!, p[2]! - DISC[2]!) < 30).length;
  expect(disc / px.length, `${disc} of ${px.length} ring pixels are the disc's colour`).toBeLessThan(0.1);
});

test('a logo in a game square fills its slot', async ({ page }) => {
  await page.goto(`${APP}?view=league&layout=slate`);
  await expect(page.getByTestId('slate')).toBeVisible();
  const sizes = await page.evaluate(() => {
    const host = document.createElement('span');
    host.className = 'ck-sq-logo';
    host.innerHTML = '<img alt="" width="16" height="16" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">';
    document.body.append(host);
    const out = { slot: host.getBoundingClientRect().width, img: host.querySelector('img')!.getBoundingClientRect().width };
    host.remove();
    return out;
  });
  expect(sizes.img).toBe(sizes.slot);
});
