// Off-screen render of the whole view for "Copy view as image".

import { useContext, useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { TeamLinkContext } from '../slate/teamLink';
import { CupLinkContext } from '../slate/cupLink';
import { BigDayLinkContext } from '../slate/bigDay';
import { DayListContext } from './dayLink';
import { SizeClassContext } from './widget';

/** Padding around the view in a whole-view image (.ck-capture); the stage is this much wider so the view keeps its width. */
export const CAPTURE_PAD = 12;

/**
 * Off-screen copy of the current view for "Copy view as image": the whole view, not only the part a list has
 * scrolled to (team list: every game; league list: the week of the day at the top), under a caption with the
 * title, period, filter and time zone instead of the controls. Rendered only while copying; `onReady` gets the
 * node once fonts and logos are decoded.
 */
export function CaptureStage({ onReady, width, minHeight, className, children }: { onReady: (node: HTMLElement) => void; width: number; minHeight?: number; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const sizes = useContext(SizeClassContext);
  useEffect(() => {
    if (started.current) return; // StrictMode runs effects twice in development
    started.current = true;
    const node = ref.current!;
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    (async () => {
      await frame();
      await frame(); // layout effects (Team Calendar scale) have settled
      await document.fonts?.ready;
      await Promise.all([...node.querySelectorAll('img')].map((img) => img.decode().catch(() => undefined)));
      onReady(node);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one capture per mount: the stage is mounted for a single copy
  }, []);
  return createPortal(
    <div className="ck-capture-stage" aria-hidden="true">
      <div ref={ref} className={`ck-root ck-capture${sizes}${className}`} style={{ width, minHeight }}>
        {/* An image has no links — the team names render as the plain text they were */}
        <TeamLinkContext.Provider value={undefined}>
          <CupLinkContext.Provider value={undefined}>
            <BigDayLinkContext.Provider value={undefined}>
              <DayListContext.Provider value={undefined}>{children}</DayListContext.Provider>
            </BigDayLinkContext.Provider>
          </CupLinkContext.Provider>
        </TeamLinkContext.Provider>
      </div>
    </div>,
    document.body,
  );
}
