// The Slate's header line, "SLATE · Wed, Nov 18 · NBA": the night's date as everywhere else (CK-137) and the sports
// on it. The same pattern is shared with footykit's Slate (its FK-35), so a combined Slate in
// the gauntlet reads "SLATE · Wed, Nov 18 · NBA + Football" — pass every sport shown, in the order shown.

import { dateFormat } from '../data/model';

/** "SLATE · Wed, Nov 18 · NBA" for the night `date` (YYYY-MM-DD, the NBA / ET game date); several sports joined by " + ". */
export function slateHeaderLabel(date: string, sports: readonly string[] = ['NBA']): string {
  // The night's own calendar day, read in UTC so the viewer's time zone never shifts it.
  const day = dateFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(Date.parse(`${date}T12:00:00Z`));
  return `SLATE · ${day} · ${sports.join(' + ')}`;
}
