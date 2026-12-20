// The private site's own name and mark (CK-120). The public build's stand-ins are in src/gate.public.tsx.

import type { ReactNode } from 'react';
import './private.css';

/** True in the private build only. */
export const PRIVATE_SITE: boolean = true;

/** The site's name on screen, in the tab and on the failed-handoff page. */
export const SITE_NAME: string = 'CalendarKit';

/** The small "PRIVATE" mark in the header's corner: always on screen on the owner's site, never on the public one. */
export function PrivateMark(): ReactNode {
  return (
    <span className="ck-private-mark" data-testid="private-mark" title="The owner's private site (the public one is Hoops Calendar)">
      PRIVATE
    </span>
  );
}
