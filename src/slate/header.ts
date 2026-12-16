// The Slate's header line, "SLATE · Wed 18-11 · NBA": the night's weekday, the night as day-month and the sports on
// it (CK-85 added the weekday). The same pattern is shared with footykit's Slate (its FK-35), so a combined Slate in
// the gauntlet reads "SLATE · Wed 18-11 · NBA + Football" — pass every sport shown, in the order shown.

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** "SLATE · Wed 18-11 · NBA" for the night `date` (YYYY-MM-DD, the NBA / ET game date); several sports joined by " + ". */
export function slateHeaderLabel(date: string, sports: readonly string[] = ['NBA']): string {
  const [y = '', m = '', d = ''] = date.split('-');
  // The night's own calendar day, read in UTC so the viewer's time zone never shifts it.
  const wd = WEEKDAYS[new Date(Date.UTC(+y, +m - 1, +d)).getUTCDay()];
  return `SLATE · ${wd} ${d}-${m} · ${sports.join(' + ')}`;
}
