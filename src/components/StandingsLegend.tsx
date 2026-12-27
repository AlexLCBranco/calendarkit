// The Standings' key: the two lines under the tables (the lines and marks; the notes), and what the header's Key holds
// on that page.

import { MOVE_DAYS } from '../data/standings';
import { PRIVATE_SITE } from '../gate';

export function StandingsLegend({ games, ratings, past }: { games: boolean; ratings: boolean; past: boolean }) {
  return (
    <div className="ck-st-legend" data-testid="standings-legend">
      <p>
        <span className="ck-st-key ck-st-key-playoffs" /> Playoffs (1–6) <span className="ck-st-key ck-st-key-playin" /> Play-in (7–10) ·{' '}
        {games && (
          <span data-testid="legend-squares">
            <span className="ck-sq-key ck-sq-w" /> won <span className="ck-sq-key ck-sq-l" /> lost <span className="ck-sq-key ck-sq-next" /> to come (@: away) ·{' '}
          </span>
        )}
        ▲ ▼ places moved in {MOVE_DAYS} days · x playoffs · pi play-in · o eliminated · w / e conference · a c se nw p sw division
      </p>
      <p>
        Underlined seed: tied, hover for the tiebreakers (NBA rules, L.2) · Cup games count, the Cup Championship doesn’t
        {PRIVATE_SITE /* @site standings-ratings */ && ratings && ' · Ratings: points per 100 possessions, possessions from ESPN’s team statistics (updated daily); small text: league rank'}
        {PRIVATE_SITE /* @site standings-ratings */ && ratings && past && ' · Ratings are today’s, on every date'}
      </p>
    </div>
  );
}
