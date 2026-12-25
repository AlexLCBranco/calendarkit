// The public site's team calendar cell (CK-169): the two teams stacked, away over home, in fixed columns: the "@" alone in
// the first one, then the tricode badge, the score, and the team's streak and chips. Chips that do not fit their line are
// left out, last one first; a small "+1" at its end shows them on hover.

import { Fragment, useLayoutEffect, useRef } from 'react';
import { markTipProps } from '../data/fatigue';
import type * as Gate from '../gate';
import './public.css';

type Props = Parameters<NonNullable<typeof Gate.StackedTeams>>[0];
type Line = Props['lines'][number];

/** How many of a line's chips to show: all, or the most that leave room for the "+1" (widths in px, gaps included). */
export function chipsThatFit(widths: readonly number[], more: number, room: number): number {
  let used = widths.reduce((a, w) => a + w, 0);
  if (used <= room) return widths.length;
  let n = widths.length;
  while (n > 0 && used + more > room) used -= widths[--n]!;
  return n;
}

/** Marks the chips left out (data-out: still measurable, not shown) and writes the "+n" with their text. */
function fit(line: HTMLElement, chips: Line['chips']) {
  const els = [...line.children] as HTMLElement[];
  const more = els.pop()!;
  const width = (e: HTMLElement) => e.getBoundingClientRect().width;
  const n = chipsThatFit(els.map(width), width(more), width(line));
  els.forEach((e, i) => e.toggleAttribute('data-out', i >= n));
  const out = chips.slice(n);
  more.toggleAttribute('data-out', !out.length);
  const mark = more.firstElementChild as HTMLElement;
  mark.textContent = `+${out.length || 1}`;
  const tip = out.map((c) => (c.tip ? (c.tip.startsWith(c.text) ? c.tip : `${c.text}: ${c.tip}`) : c.text)).join('\n');
  mark.dataset.tip = tip;
  mark.setAttribute('aria-label', tip);
}

function Chips({ line }: { line: Line }) {
  const el = useRef<HTMLSpanElement>(null);
  const { chips } = line;
  // the texts tell when the chips changed; the nodes are new on every render
  const key = chips.map((c) => `${c.text}|${c.tip ?? ''}`).join('\n');
  const latest = useRef(chips);
  useLayoutEffect(() => {
    latest.current = chips;
  });
  useLayoutEffect(() => {
    const box = el.current;
    if (!box) return;
    const run = () => fit(box, latest.current);
    run();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(run);
    ro.observe(box);
    return () => ro.disconnect();
  }, [key]);
  if (!chips.length) return <span className="ck-two-chips" />;
  return (
    <span ref={el} className="ck-two-chips" data-testid={line.testId} data-team={line.team} {...markTipProps(line.tip)}>
      {chips.map((c) => (
        <span key={c.text} className="ck-two-chip">
          {c.node}
        </span>
      ))}
      <span className="ck-two-chip" data-out="">
        <span className="ck-two-more" data-testid="more-chips" role="img" tabIndex={0}>
          +1
        </span>
      </span>
    </span>
  );
}

export function StackedTeams({ lines, link }: Props) {
  const scores = lines.some((l) => l.score);
  return (
    <span className="ck-two" data-testid="two-teams">
      <span className="ck-matchup">
        {link(
          lines.map((l, i) => (
            <Fragment key={i}>
              <span className="ck-two-at">{l.mark}</span> {l.name} {scores && <span className="ck-two-score">{l.score}</span>}{' '}
            </Fragment>
          )),
          `ck-two-teams${scores ? ' ck-two-scores' : ''}`,
        )}
      </span>
      <span className="ck-two-side">
        {lines.map((l, i) => (
          <Chips key={i} line={l} />
        ))}
      </span>
    </span>
  );
}
