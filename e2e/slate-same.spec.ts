// The gauntlet's Slate widget (slate.html: src/slate/ on its own, as a grid and as the live copy the whiteboard shows)
// and the site's copied images are pixel for pixel the reference Slate (REF below) — the site's own Slate page has its
// own card look since CK-139 (ck139.spec.ts) — measured in the same run against that build (scripts/perf-ref.ts, served with the
// same snapshot). At 1280 × 900 (desktop) and 1920 × 1080 (desktop-xl); days of 1, 5, 12 and 15 games; with notes, with
// no notes at all, and with notes but "Hide all notes". Move REF on purpose only when the Slate is meant to change.

import { readFileSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { setNotes } from './nav';
import { APP } from './app';
import { serveRef } from './refbuild';
import { copySlate } from './slatecopy';

const REF = { commit: '6bf3b80782a40bf4978e5ec184c73d3ae25113de', version: '1.237.0' }; // moved on purpose: CK-204 the plane and the house with their count (was 8fbd6d1, v1.234.0: CK-199 the number on a stretch chip's corner, no plain dot (was 662dfce, v1.233.0: CK-196 the night's facts in the header line and its note's line (was 654e0ae, v1.228.0: CK-192 a played card's start time (was d84c668, v1.226.0: CK-189 no "Final" on a played card (was ebac8f5, v1.187.0: CK-135 no "vs", CK-136 no "(+1)", CK-137 the header line's date (was 7c93a0d, v1.155.0: CK-91 the notes-hidden cards' marks column (the copies and the notes-shown screen were identical to v1.144.0) (was 7caa04d, v1.144.0: CK-85 the weekday in the header line, CK-87 the B2B / rest badges as tall as the stretch pill (was b74d3e6, v1.134.0: CK-80 the eyes' four states and the fainter unset spot (was a55c667, v1.125.0: CK-69 "N" on neutral courts, CK-72 24px eyes above the note box, CK-73 Underdog link in the header line; before that 77322d1, v1.110.0))))))
const NOW = new Date('2026-11-15T15:00:00Z');
const SIZES = [1, 5, 12, 15];

// The cause of the flaky screen comparisons (about 1 in 3 runs locally). Chromium re-rasterizes only the
// rect of an image that finishes loading after its tile was first rasterized ("partial raster"); the logo disc's
// antialiased edge pixels inside that rect then come out up to 38 levels apart from a full-tile raster. Which cards get it
// depends on load timing, so under CPU load the same build gave up to 10 distinct screenshots in 12 loads
// (test-output/loads.mjs). With partial raster off every tile is rasterized whole: 30 of 30 loads identical under the same
// load. No retries, nothing masked locally.
test.use({ launchOptions: { args: ['--disable-partial-raster'] } });
// one worker builds and serves the reference for all of this file's tests (playwright.config.ts runs tests fully parallel)
test.describe.configure({ mode: 'default' });

test.beforeEach(({}, info) => test.skip(!['desktop', 'desktop-xl'].includes(info.project.name), 'desktop only'));

let ref: { base: string; server: Server } | undefined;
test.beforeAll(async ({}, info) => {
  if (!['desktop', 'desktop-xl'].includes(info.project.name)) return;
  test.setTimeout(120_000); // the first run builds the reference
  ref = await serveRef(REF.commit, true);
});
test.afterAll(() => ref?.server.close());

// the snapshot's regular-season / Cup nights, read here (not through the app)
const raw = JSON.parse(readFileSync('public/data/schedule.json', 'utf8')) as { leagueSchedule: { gameDates: { games: { gameId: string; gameDateEst: string; gameSubtype?: string }[] }[] } };
const nights: Record<string, string[]> = {};
// Cup group nights are left out — their cards have the Cup track now, on purpose
const cupNights = new Set<string>();
for (const d of raw.leagueSchedule.gameDates)
  for (const g of d.games) {
    // (and knockout nights: their cards have the venue track)
    if (g.gameSubtype === 'in-season' || g.gameSubtype === 'in-season-knockout' || /^006/.test(g.gameId)) cupNights.add(g.gameDateEst.slice(0, 10));
    if (/^00[2456]/.test(g.gameId)) (nights[g.gameDateEst.slice(0, 10)] ??= []).push(g.gameId);
  }
for (const d of cupNights) delete nights[d];
// a night of n games, else the night with the closest count (the only 1-game night is the Cup final, left out)
const dayWith = (n: number) => Object.keys(nights).sort().find((d) => nights[d]!.length === n) ?? Object.keys(nights).sort().reduce((b, d) => (Math.abs(nights[d]!.length - n) < Math.abs(nights[b]!.length - n) ? d : b));

/** Notes on the first three games of each night: one per slot on show, the third long enough to grow its card. */
const NOTES: Record<string, { pre: string; live: string; post: string; shown: string }> = {};
for (const n of SIZES) {
  const [a, b, c] = nights[dayWith(n)]!;
  if (a) NOTES[a] = { pre: 'Watch the minutes of the starters', live: '', post: '', shown: 'pre' };
  if (b) NOTES[b] = { pre: 'pre text', live: 'Second unit run 12-2 in Q2', post: '', shown: 'live' };
  if (c) NOTES[c] = { pre: '', live: '', post: 'Closing lineup:\nPG, SG, SF, PF, C\n— switched everything\n— zone in the 4th\nlast line', shown: 'post' };
}

type Variant = 'notes' | 'empty' | 'hidden';

async function open(browser: Browser, base: string, date: string, variant: Variant, viewport: { width: number; height: number }): Promise<Page> {
  const ctx = await browser.newContext({ viewport, timezoneId: 'America/Sao_Paulo' });
  await ctx.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 404, body: '' })); // no real weather in pixels
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await ctx.newPage();
  await page.addInitScript(
    ({ date, notes }) => {
      (window as unknown as { __ckOpenDate?: string }).__ckOpenDate = date;
      if (notes) localStorage.setItem('ck:notes:v1', notes);
    },
    { date, notes: variant === 'empty' ? null : JSON.stringify(NOTES) },
  );
  await page.clock.setFixedTime(NOW);
  await page.goto(`${base}?view=league&layout=slate`);
  await expect(page.locator('[data-testid="slate"] .ck-slate-card')).toHaveCount(nights[date]!.length);
  await page.evaluate(() => document.fonts.ready);
  // every logo loaded and decoded (over the network, against a live site, they arrive after the cards)
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  // the bottom line (version, data time) differs between the builds by design; nothing else is hidden
  await page.addStyleTag({ content: '[data-testid="site-version"], [data-testid="site-footer"] { visibility: hidden !important; }' });
  await page.mouse.move(0, 0);
  // both builds set the same way (the reference opens with notes shown, this build hidden)
  await setNotes(page, variant !== 'hidden');
  await page.mouse.move(0, 0);
  return page;
}

/** The widget on slate.html in the same browser context (one origin: the same notes), as a grid or as the live copy. */
async function openWidget(page: Page, base: string, date: string, variant: Variant, viewport: { width: number }, copy: boolean): Promise<Page> {
  const w = await page.context().newPage();
  await w.clock.setFixedTime(NOW);
  await w.goto(`${base}slate.html?date=${date}&width=${viewport.width - 32}&notes=${variant === 'hidden' ? 0 : 1}${copy ? '&copy=1&menu=1' : ''}`);
  await expect(w.locator('.ck-slate-card')).toHaveCount(nights[date]!.length);
  await w.evaluate(() => document.fonts.ready);
  await w.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await w.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  await w.mouse.move(0, 0);
  await w.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return w;
}
const shoot = (page: Page) => page.getByTestId('slate-widget').screenshot({ animations: 'disabled', caret: 'hide' });
const logos = (page: Page) => page.locator('.ck-slate-card img').evaluateAll((is) => is.map((i) => [new URL((i as HTMLImageElement).src).pathname.split('/').pop(), i.getBoundingClientRect().width, i.getBoundingClientRect().height, (i as HTMLImageElement).naturalWidth > 0]));

/** How many pixels of two PNGs (base64) differ, or the size mismatch. */
const diff = (page: Page, a: string, b: string) =>
  page.evaluate(
    async ({ a, b }) => {
      const read = async (s: string) => {
        const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob());
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const x = c.getContext('2d')!;
        x.drawImage(bmp, 0, 0);
        return x.getImageData(0, 0, bmp.width, bmp.height);
      };
      const [p, q] = [await read(a), await read(b)];
      if (p.width !== q.width || p.height !== q.height) return `size ${p.width}×${p.height} vs ${q.width}×${q.height}`;
      let n = 0;
      for (let i = 0; i < p.data.length; i += 4) {
        if (p.data[i] !== q.data[i] || p.data[i + 1] !== q.data[i + 1] || p.data[i + 2] !== q.data[i + 2] || p.data[i + 3] !== q.data[i + 3]) n++;
      }
      return n;
    },
    { a, b },
  );

for (const variant of ['notes', 'empty', 'hidden'] as Variant[]) {
  test(`The Slate widget and the site's copies = v${REF.version}, pixel for pixel (${variant === 'notes' ? 'with notes' : variant === 'empty' ? 'no notes' : 'Hide all notes'}) @size`, async ({ browser }, info) => {
    test.setTimeout(300_000);
    const viewport = info.project.use.viewport!;
    for (const n of SIZES) {
      const date = dayWith(n);
      // contexts made here don't get the project's baseURL: the current build's address is spelled out
      const bases = [new URL(APP, ref!.base).href, new URL(APP, info.project.use.baseURL).href] as const;
      const old = await open(browser, bases[0], date, variant, viewport);
      const cur = await open(browser, bases[1], date, variant, viewport);
      for (const copy of [false, true]) {
        const where = copy ? 'live copy' : 'grid';
        const [was, now] = [await openWidget(old, bases[0], date, variant, viewport, copy), await openWidget(cur, bases[1], date, variant, viewport, copy)];
        const screens = [await shoot(was), await shoot(now)];
        const same = screens[0]!.equals(screens[1]!);
        if (!same) screens.forEach((b, k) => writeFileSync(`test-output/slate-same-${viewport.width}-${n}-${variant}-${copy ? 'copy' : 'grid'}-${k ? 'current' : 'ref'}.png`, b));
        expect(await logos(now)).toEqual(await logos(was));
        expect(same ? 0 : await diff(now, screens[0]!.toString('base64'), screens[1]!.toString('base64')), `widget (${where}), ${n} games, ${variant}: differing pixels`).toBe(0);
        await Promise.all([was.close(), now.close()]);
      }
      const copies: [Awaited<ReturnType<typeof copySlate>>, Awaited<ReturnType<typeof copySlate>>] = [await copySlate(old, 'copy-view', `same-ref-${n}-${variant}-${viewport.width}`), await copySlate(cur, 'copy-view', `same-cur-${n}-${variant}-${viewport.width}`)];
      const sameCopy = copies[0].png === copies[1].png;
      expect(sameCopy || (await diff(cur, copies[0].png, copies[1].png)), `copy, ${n} games, ${variant}: differing pixels`).toBe(true);
      expect(copies[1].stage.cards.length).toBe(nights[date]!.length);
      console.log(`[same] ${viewport.width} ${n} games ${variant}: widget identical, copy ${copies[1].px.width}×${copies[1].px.height} identical=${sameCopy}`);
      await Promise.all([old.context().close(), cur.context().close()]);
    }
  });
}
