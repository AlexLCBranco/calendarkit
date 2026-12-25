// CK-177: today's Slate has a link to NBA Nightly, the site the owner follows the night's games on. Private only (CK-120).
// The site has one address, tonight's page: none for another day or for one game, so other days have no link.

import type { ReactNode } from 'react';

const NIGHTLY_URL = 'https://nba-nightly.vercel.app/';

/** Beside the date, after "Today" (the header's own part: never in a copied image nor in the gauntlet's Slate widget). */
export const NightlyLink = (): ReactNode => (
  <span className="ck-date-after">
    <a className="ck-date-link" href={NIGHTLY_URL} target="_blank" rel="noopener noreferrer" data-testid="nightly-link" data-capture-exclude="true" title="Follow tonight's games on NBA Nightly">
      NBA Nightly ↗
    </a>
  </span>
);
