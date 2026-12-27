// CK-168: the map under the day squares of a Road trip's pop-up (tooltip.tsx TipUnder). Private site only: in the public
// build PRIVATE_SITE folds to false, so neither this nor the map's code (RunMap.tsx, a file of its own, loaded with the
// first such pop-up) is in its files.

import { Suspense } from 'react';
import type { CalendarData } from '../data/model';
import { PRIVATE_SITE } from '../gate';
import { earlyPart, PartBoundary } from '../lazyPart';
import type { TipUnder } from '../slate/tooltip';

// @site map-trip private: The map of the trip in a road trip's pop-up
const RunMap = PRIVATE_SITE /* @site map-trip */ ? earlyPart(() => import('./RunMap')) : undefined;

/** The map for a tipped element that names a road trip (`data-run`, `data-tip-games`); a homestand or anything else: none. */
export const tripMap: ((data: CalendarData) => TipUnder) | undefined =
  RunMap &&
  ((data) => (el) => {
    if (el.getAttribute('data-run') !== 'road') return undefined;
    const games = (el.getAttribute('data-tip-games') ?? '').split(' ').flatMap((id) => data.games.find((g) => g.gameId === id) ?? []);
    const [first, last] = [games[0], games.at(-1)];
    if (!first || !last) return undefined;
    // the strip's highlighted day ("YYYY-MM-DD:t") is the game the pop-up was opened from
    const at = /(\S{10}):t/.exec(el.getAttribute('data-tip-days') ?? '')?.[1] ?? '';
    return (
      <PartBoundary>
        <Suspense fallback={null}>
          <RunMap data={data} teamId={first.awayTeam.teamId} span={{ from: first.dateEt, to: last.dateEt }} at={at} />
        </Suspense>
      </PartBoundary>
    );
  });
