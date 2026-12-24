// The Standings' key: the line under the tables, and what the header's Key holds on that page.

import { MOVE_DAYS } from '../data/standings';
import { PRIVATE_SITE } from '../gate';

export function StandingsLegend({ games, ratings, past }: { games: boolean; ratings: boolean; past: boolean }) {
  return (
    <p className="ck-st-legend" data-testid="standings-legend">
      <span className="ck-st-key ck-st-key-playoffs" /> Playoffs (1–6) <span className="ck-st-key ck-st-key-playin" /> Play-in (7–10) ·{' '}
      x playoffs · pi play-in · o eliminated · w / e conference · a c se nw p sw division · Underlined seed: tied, hover for the tiebreakers (NBA
      rules, L.2) · ▲ ▼ places moved in {MOVE_DAYS} days · Cup games count, the Cup Championship doesn’t
      {games && (
        <span data-testid="legend-squares">
          {' '}
          · <span className="ck-sq-key ck-sq-w" /> won <span className="ck-sq-key ck-sq-l" /> lost <span className="ck-sq-key ck-sq-next" /> to come (@: away)
        </span>
      )}
      {PRIVATE_SITE && ratings && ' · Ratings: points per 100 possessions, possessions from ESPN’s team statistics (updated daily); small text: league rank'}
      {PRIVATE_SITE && ratings && past && ' · Ratings are today’s, on every date'}
    </p>
  );
}
