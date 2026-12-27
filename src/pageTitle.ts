// The browser tab's title for a page: the most specific part first, so it still reads in a narrow tab
// ("BOS schedule · Nov 2026 — CalendarKit", "Slate · Nov 13 — CalendarKit", "Cup standings — CalendarKit"). On today it says "Today", so a bookmark's name stays
// true (CK-186): "League · Today — CalendarKit".

import { showsToday, type ViewSnapshot } from './components/calendarState';
import { addDays } from './data/model';
import { TEAM_BY_ID } from './data/teams';

/** The site's name (CK-120: CalendarKit on the private site, Hoops Calendar on the public one). */
import { SITE_NAME } from './gate';
export { SITE_NAME };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mon = (d: string) => MONTHS[Number(d.slice(5, 7)) - 1]!;
/** "Nov 13" */
const md = (d: string) => `${mon(d)} ${Number(d.slice(8, 10))}`;
/** "Nov 2026" */
const my = (month: string) => `${mon(`${month}-01`)} ${month.slice(0, 4)}`;
/** "Nov 8 – 14", "Nov 29 – Dec 5" */
const range = (from: string, to: string) => (from.slice(0, 7) === to.slice(0, 7) ? `${md(from)} – ${Number(to.slice(8, 10))}` : `${md(from)} – ${md(to)}`);
/** "Nov 2026", "Oct – Nov 2026", "Dec 2026 – Jan 2027" */
const months = (from: string, to: string) => (from === to ? my(from) : from.slice(0, 4) === to.slice(0, 4) ? `${mon(`${from}-01`)} – ${my(to)}` : `${my(from)} – ${my(to)}`);

const CUP_TAB = { standings: 'Cup standings', bracket: 'Cup bracket', schedule: 'Cup schedule', simulator: 'Cup simulator', history: 'Cup history' } as const;

/** The page's own part of the title (without the site name). */
export function pagePart(snap: ViewSnapshot): string {
  const s = snap.state;
  if (s.mode === 'standings') return 'Standings';
  if (s.mode === 'matchup') return snap.label.split(' · ')[0] ?? 'Matchup';
  if (s.mode === 'cup') return snap.cup.tab === 'history' && snap.cup.hs ? `Cup history · ${snap.cup.hs}${snap.cup.hv === 'bracket' ? ' bracket' : ''}` : CUP_TAB[snap.cup.tab] ?? 'Cup';
  const today = showsToday(snap) ? 'Today' : undefined;
  if (s.mode === 'team') {
    const tri = TEAM_BY_ID.get(s.teamId)?.tricode ?? 'Team';
    if (s.layout !== 'calendar') return `${tri} schedule · ${today ?? months(snap.teamListMonth, snap.teamListTo ?? snap.teamListMonth)}`;
    if (snap.zm) return `${tri} schedule · ${range(snap.zm.from, snap.zm.to)}`;
    if (s.teamSpan === 'month') return `${tri} schedule · ${today ?? my(snap.teamMonth)}`;
    return `${tri} schedule · ${today ?? range(snap.teamWeek, addDays(snap.teamWeek, 7 * s.teamSpan - 1))}`;
  }
  if (s.layout === 'slate') return `Slate · ${today ?? md(snap.at)}`;
  if (s.layout === 'spots') return `Spots · ${today ?? md(snap.at)}`;
  if (s.layout === 'notes') return 'Notes';
  if (s.layout === 'calendar' || s.layout === 'grid') {
    return `${s.layout === 'grid' ? 'Grid' : 'League'} · ${today ?? range(s.date, addDays(s.date, 6))}`;
  }
  return `League · ${today ?? md(snap.at)}`;
}

/** "BOS schedule · Nov 2026 — calendarkit" */
export const pageTitle = (snap: ViewSnapshot) => (snap.state.mode === 'matchup' && snap.mu ? matchupTitle(snap.label) : `${pagePart(snap)} — ${SITE_NAME}`);

/** The matchup page's own title, as its spec gives it: "SAS @ BOS — schedules" (its label starts with the matchup). */
const matchupTitle = (label: string) => `${label.split(' · ')[0]} — schedules`;
