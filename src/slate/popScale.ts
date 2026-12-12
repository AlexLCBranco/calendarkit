// CK-66: a host can draw the kit's popups smaller or bigger (the whiteboard, for a Slate drawn small or big) by setting
// the CSS custom property `--slate-pop-scale` on the hovered element or any parent; none = 1. The same name as
// footykit FK-116, so the whiteboard sets one thing for both kits. The popup is drawn at that scale (a transform from
// its top-left corner), and where it goes is worked out from its drawn size.

export const POP_SCALE_VAR = '--slate-pop-scale';

/** The scale for a popup opened from `el`: `--slate-pop-scale` as it reaches `el` (it inherits), 1 when unset or not a positive number. */
export function popScale(el: Element): number {
  const v = parseFloat(getComputedStyle(el).getPropertyValue(POP_SCALE_VAR));
  return Number.isFinite(v) && v > 0 ? v : 1;
}

/** Draws `el` at scale `s` (from its top-left corner) and returns its drawn size; at 1 the style is left as it was. */
export function drawScaled(el: HTMLElement, s: number): { w: number; h: number } {
  el.style.transform = s === 1 ? '' : `scale(${s})`;
  el.style.transformOrigin = s === 1 ? '' : '0 0';
  return { w: el.offsetWidth * s, h: el.offsetHeight * s };
}
