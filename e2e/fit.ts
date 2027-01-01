// What does not fit in a page at the window's size (CK-201, docs/NARROW.md), read from the boxes on screen: a page wider
// than the window, text cut without "…" or pushed out of its box, text over other text, a box or a control past the
// window's side, a header taller than its two lines or with two of its controls on each other. Each problem is one line.
import type { Page } from '@playwright/test';

export const misfits = (page: Page, headMax = 93) =>
  page.evaluate((headMax) => {
    const out = new Set<string>();
    const W = document.documentElement.clientWidth;
    const SLACK = 2;
    const name = (el: Element) => `${el.tagName.toLowerCase()}.${(el.getAttribute('class') ?? '').split(' ').slice(0, 2).join('.')} "${(el.textContent ?? '').trim().slice(0, 40)}"`;
    const wide = document.scrollingElement!.scrollWidth - W;
    if (wide > 1) out.add(`the page scrolls sideways by ${wide}px`);

    const hidden = (el: Element) => !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || !!el.closest('.ck-sr, svg, .app-foot, [hidden], option, style, .ck-team-probe');
    // the part of an element its scrolling and clipping parents let through
    const clip = (el: Element) => {
      const c = { l: -1e9, t: -1e9, r: 1e9, b: 1e9 };
      for (let p: Element | null = el; p && p !== document.documentElement; p = p.parentElement) {
        const s = getComputedStyle(p);
        const r = p.getBoundingClientRect();
        if (s.overflowX !== 'visible') Object.assign(c, { l: Math.max(c.l, r.left), r: Math.min(c.r, r.right) });
        if (s.overflowY !== 'visible') Object.assign(c, { t: Math.max(c.t, r.top), b: Math.min(c.b, r.bottom) });
        if (s.position === 'fixed') break;
      }
      return c;
    };
    const texts: { el: Element; l: number; t: number; r: number; b: number; head: boolean }[] = [];
    const walk = document.createTreeWalker(document.querySelector('.app')!, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement!;
      if (!n.textContent!.trim() || hidden(el)) continue;
      const c = clip(el);
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) {
        if (r.width < 1) continue;
        const box = { el, l: Math.max(r.left, c.l), t: Math.max(r.top, c.t), r: Math.min(r.right, c.r), b: Math.min(r.bottom, c.b), head: !!el.closest('.ck-header') };
        if (box.r - box.l < 1 || box.b - box.t < 1) {
          if (r.right > c.r && box.r - box.l < 1 && r.top < c.b && r.bottom > c.t) out.add(`pushed out of sight: ${name(el)}`);
          continue;
        }
        if ((r.right > c.r + SLACK || r.left < c.l - SLACK) && getComputedStyle(el).textOverflow !== 'ellipsis') out.add(`cut: ${name(el)}`);
        if (box.r > W + 1) out.add(`past the window's side: ${name(el)}`);
        // the letters are lower than their line
        const lead = (box.b - box.t) * 0.2;
        texts.push({ ...box, t: box.t + lead, b: box.b - lead });
      }
    }
    texts.sort((a, b) => a.t - b.t);
    texts.forEach((a, i) => {
      for (let j = i + 1; j < texts.length && texts[j]!.t < a.b; j++) {
        const b = texts[j]!;
        // the pinned header lies over the page by design; the map's time-zone letters are its background
        if (a.head !== b.head || a.el === b.el || a.el.closest('.ck-map-zone') || b.el.closest('.ck-map-zone')) continue;
        if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > SLACK && Math.min(a.b, b.b) - Math.max(a.t, b.t) > SLACK) out.add(`text over text: ${name(a.el)} and ${name(b.el)}`);
      }
    });
    for (const el of document.querySelectorAll('.app *')) {
      if (el.clientWidth && el.scrollWidth > el.clientWidth + SLACK && /auto|scroll/.test(getComputedStyle(el).overflowX) && !hidden(el)) out.add(`scrolls sideways: ${name(el)}`);
    }
    for (const el of document.querySelectorAll('.app :is(button, a, input, select)')) {
      const r = el.getBoundingClientRect();
      if (r.width && !hidden(el) && (r.right > W + 1 || r.left < -1)) out.add(`control out of reach: ${name(el)}`);
    }
    const header = document.querySelector('.ck-header')!;
    const height = header.getBoundingClientRect().height;
    if (height > headMax) out.add(`the header is ${height}px high, more than two lines`);
    const controls = [...header.querySelectorAll('button, a')].filter((e) => !hidden(e) && !e.closest('.ck-pop')).map((e) => ({ e, r: e.getBoundingClientRect() }));
    controls.forEach((a, i) => {
      for (const b of controls.slice(i + 1)) {
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
        if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) out.add(`header controls on each other: ${name(a.e)} and ${name(b.e)}`);
      }
    });
    return [...out];
  }, headMax);

/** What is tapped and is under 40 px one way (CK-202): links, buttons, tabs, fields; a checkbox is its whole label. Each is one line. */
export const smallTargets = (page: Page) =>
  page.evaluate(() => {
    const out = new Map<string, number>();
    for (const el of document.querySelectorAll('.app :is(a[href], button, input, select, textarea, [role="button"], [role="tab"], [role="option"])')) {
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest('svg, [hidden], .ck-sr')) continue;
      if (getComputedStyle(el).pointerEvents === 'none' || (el as HTMLButtonElement).disabled) continue;
      const r = (el.matches('input[type="checkbox"], input[type="radio"]') ? el.closest('label') ?? el : el).getBoundingClientRect();
      // a small mark may reach past its own box (an "::after" with a negative inset)
      const more = getComputedStyle(el, '::after');
      const past = (a: string, b: string) => (more.content !== 'none' && more.position === 'absolute' ? Math.max(0, -parseFloat(a)) + Math.max(0, -parseFloat(b)) || 0 : 0);
      const [w, h] = [r.width + past(more.left, more.right), r.height + past(more.top, more.bottom)];
      // an empty link has nothing to tap
      if (!r.width || !r.height || (w >= 39.5 && h >= 39.5)) continue;
      const name = `${el.tagName.toLowerCase()}.${(el.getAttribute('class') ?? '').split(' ').slice(0, 2).join('.')} ${Math.round(r.width)} x ${Math.round(r.height)}`;
      out.set(name, (out.get(name) ?? 0) + 1);
    }
    return [...out].map(([name, n]) => `${name}${n > 1 ? ` (${n} of them)` : ''}`);
  });
