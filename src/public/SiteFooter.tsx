// The public site's bottom line (CK-123), on every page: the time zone and the data's time (CK-132), where the data comes
// from, that the site is not the NBA's, the feedback form, and the version at its right end. The page gives up its height (PAGE_FOOT). "NBA.com" links to the home
// page only (NBA.com's terms: no inside pages, no logo).

import type { ReactNode } from 'react';
import { FEEDBACK_URL } from './settings';

/** What the line takes from the window's height (px) beyond the page's own bottom margin; public.css has the line. */
export const PAGE_FOOT = 14;

export function SiteFooter({ children, facts, feedbackUrl = FEEDBACK_URL }: { /** the version */ children: ReactNode; facts?: ReactNode; feedbackUrl?: string }) {
  return (
    <footer className="app-foot" data-testid="site-footer">
      {facts}
      <span className="app-foot-text">
        Data:{' '}
        <a href="https://www.nba.com/" target="_blank" rel="noopener noreferrer">
          NBA.com
        </a>{' '}
        · A fan site. Not affiliated with the NBA or its teams.
        {feedbackUrl && (
          <>
            {' '}
            ·{' '}
            <a href={feedbackUrl} target="_blank" rel="noopener noreferrer" data-testid="feedback">
              Send feedback
            </a>
          </>
        )}
      </span>
      {children}
    </footer>
  );
}
