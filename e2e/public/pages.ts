// Every page of the public site, for the walks over them (ck202.spec.ts, scripts of the day): its address, what shows it
// is drawn, and what to press on it first. A new page or tab goes on this list (docs/NARROW.md).
import type { Page } from '@playwright/test';
import { asOf } from '../snapshot';

const DAY = '2026-12-29';
const GAME = '0022600426';

const NOTES = {
  '0022600102': { pre: '', live: 'Lakers run in the third', post: '', shown: 'live' },
  '0022600026': { pre: 'Watch the zebra press, and who guards the ball handler when the bench comes in', live: '', post: 'Won by 39', shown: 'pre' },
  '0022600240': { pre: '', live: '', post: 'Easy home win', shown: 'post' },
};

export const PAGES: Record<string, { at: string; ready: string; press?: string[] }> = {
  Slate: { at: `view=league&layout=slate&on=${DAY}`, ready: '.ck-slate-card' },
  'Slate, a night to come': { at: 'view=league&layout=slate&on=2026-12-31', ready: '.ck-slate-card' },
  'Slate, a Cup night': { at: 'view=league&layout=slate&on=2026-11-27', ready: '[data-testid="slate-cup"]' },
  Spots: { at: `view=league&layout=spots&on=${DAY}`, ready: '[data-testid="spot-row"]' },
  Notes: { at: 'view=league&layout=notes', ready: '[data-testid="notes-game"]' },
  'Schedule, list': { at: `view=league&layout=list&on=${DAY}`, ready: '.ck-llist .ck-card' },
  'Schedule, week': { at: `view=league&layout=calendar&on=${DAY}`, ready: '.ck-week-view .ck-month-game' },
  'Schedule, grid': { at: `view=league&layout=grid&on=${DAY}`, ready: '.ck-gcell' },
  'a team, list': { at: 'view=team&layout=list&team=BOS', ready: '.ck-team-rows .ck-card' },
  'a team, month': { at: 'view=team&layout=calendar&team=BOS', ready: '.ck-mcell, .ck-two-teams' },
  'a team, 1 week': { at: 'view=team&layout=calendar&team=BOS&span=1w', ready: '.ck-scard' },
  'a team, 2 weeks': { at: 'view=team&layout=calendar&team=BOS&span=2w', ready: '.ck-scard' },
  'a team, zoomed days': { at: 'view=team&layout=calendar&team=BOS&zoom=2026-12-20..2026-12-29&on=2026-12-20', ready: '.ck-scard' },
  'two schedules, list': { at: `view=matchup&layout=list&game=${GAME}`, ready: '.ck-mlist-game' },
  'two schedules, calendar': { at: `view=matchup&layout=calendar&game=${GAME}`, ready: '.ck-lane-card' },
  Standings: { at: 'view=standings', ready: '.ck-sq' },
  ...Object.fromEntries(['main', 'splits', 'extended', 'form', 'schedule'].map((set) => [`Standings, ${set}`, { at: `view=standings&set=${set}`, ready: `.ck-st-pair[data-set="${set}"]` }])),
  'Standings, if the season ended today': { at: 'view=standings', ready: '.ck-st-pair', press: ['po-toggle', 'sim-toggle'] },
  'Standings, playoff race': { at: 'view=standings', ready: '.ck-st-pair', press: ['race-toggle'] },
  'Cup, groups': { at: 'view=cup&cup=standings', ready: '.ck-cup-pill' },
  'Cup, bracket': { at: 'view=cup&cup=bracket', ready: '[data-testid="lb-match"]' },
  'Cup, schedule by group': { at: 'view=cup&cup=schedule&cl=league&by=group', ready: '.ck-cg' },
  'Cup, schedule by date': { at: 'view=cup&cup=schedule&cl=league&by=date', ready: '.ck-cg' },
  'Cup, a team': { at: 'view=cup&cup=schedule&cl=team&ct=BOS', ready: '.ck-cup-team .ck-card' },
  'Cup, simulator': { at: 'view=cup&cup=simulator', ready: '.ck-kb-match' },
};

/** The window, the clock and the schedule of Dec 30, and the Notes page with something on it. */
export async function start(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.route('https://api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await asOf(page, '2026-12-30');
  await page.clock.setFixedTime(new Date('2026-12-30T15:00:00Z'));
  await page.addInitScript(([k, v]) => localStorage.setItem(k!, v!), ['ck:notes:v1', JSON.stringify(NOTES)]);
}
