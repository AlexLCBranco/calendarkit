// The private site's own name and mark (CK-120). The public build's stand-ins are in src/gate.public.tsx.

import type { CSSProperties, ReactNode } from 'react';
import type { MarkTip } from '../data/fatigue';
import type { ScheduleGame } from '../shared/nba-schedule/parse';

/** True in the private build only. */
export const PRIVATE_SITE: boolean = true;

/** The site's name on screen, in the tab and on the failed-handoff page. */
export const SITE_NAME: string = 'CalendarKit';

// Read bottom-up in the header's left margin (its 16 px padding, empty on every page): quiet, always on screen with the
// pinned header, and it takes no room from the row. Inline, not a stylesheet: the gate is also read by the Slate kit and
// by the e2e specs that import src/slate/ (Playwright can't load a .css), CK-121.
const MARK: CSSProperties = {
  position: 'absolute',
  left: 3,
  top: 8,
  writingMode: 'vertical-rl',
  transform: 'rotate(180deg)',
  fontSize: 8,
  lineHeight: '9px',
  fontWeight: 600,
  letterSpacing: 1.5,
  color: 'var(--ck-muted, #8b93a3)',
  opacity: 0.8,
  pointerEvents: 'none',
  userSelect: 'none',
};

/** The bottom line (CK-132): the time zone and the data's time, the version at its right end. It is as tall as the page's own bottom margin. */
export const SiteFooter = ({ children, facts }: { /** the version */ children: ReactNode; facts?: ReactNode; feedbackUrl?: string }): ReactNode => (
  <footer className="app-foot" data-testid="site-footer">
    {facts}
    {children}
  </footer>
);
/** "Add to my calendar" in a game's menu is public only (CK-130). */
export const AddToCalendar = (_: { game: ScheduleGame; menuItem?: boolean }): ReactNode => null;
/** One team of a stacked calendar cell: its "@" slot, tricode, score, and its streak and chips (`text` and `tip`: what the "+1" says for a chip left out). */
export interface StackedLine {
  mark?: ReactNode;
  name: ReactNode;
  score?: ReactNode;
  chips: { text: string; tip?: string; node: ReactNode }[];
  team: string;
  testId: string;
  tip?: Partial<MarkTip>;
}
/** The team calendar's cell with the two teams stacked is public only (CK-169): none here, the cell keeps its own lines. */
export const StackedTeams: ((p: { lines: readonly StackedLine[]; /** the game's link around the teams and scores */ link: (children: ReactNode, className: string) => ReactNode }) => ReactNode) | undefined = undefined;
/** What the bottom line takes from the window's height (px) beyond the page's own bottom margin. */
export const PAGE_FOOT: number = 0;

/** The small "PRIVATE" mark in the header's corner: always on screen on the owner's site, never on the public one. */
export function PrivateMark(): ReactNode {
  return (
    <span className="ck-private-mark" style={MARK} data-testid="private-mark" title="The owner's private site (the public one is Hoops Calendar)">
      PRIVATE
    </span>
  );
}
