// "Add to my calendar" (CK-130, public site): a game as a Google Calendar link and as a calendar file (.ics). Times are
// written in UTC, so the event lands in the visitor's own time zone. Nothing is stored or sent.

import { TEAM_BY_ID } from '../data/teams';
import type { ScheduleGame } from '../shared/nba-schedule/parse';

/** How long the event runs (min): a game takes about two and a half hours; the feed has no end time. */
export const EVENT_MINUTES = 150;

export interface GameEvent {
  title: string;
  start: Date;
  end: Date;
  place: string;
}

type EventGame = Pick<ScheduleGame, 'gameId' | 'startTimeUtc' | 'teamsTbd'> & { homeTeam: { teamId: number }; awayTeam: { teamId: number }; arenaName?: string; arenaCity?: string; arenaState?: string };

/** The game as an event; undefined while its time or a team is undecided. */
export function gameEvent(g: EventGame): GameEvent | undefined {
  const name = (id: number) => {
    const t = TEAM_BY_ID.get(id);
    return t && `${t.city} ${t.name}`;
  };
  const away = name(g.awayTeam.teamId);
  const home = name(g.homeTeam.teamId);
  if (g.teamsTbd || !g.startTimeUtc || !away || !home) return undefined;
  const start = new Date(g.startTimeUtc);
  return { title: `${away} @ ${home}`, start, end: new Date(start.getTime() + EVENT_MINUTES * 60_000), place: [g.arenaName, g.arenaCity, g.arenaState].filter(Boolean).join(', ') };
}

/** "20261120T003000Z" */
const utc = (d: Date) => d.toISOString().replace(/[-:]|\.\d+/g, '');

export const googleCalendarUrl = (e: GameEvent) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${utc(e.start)}/${utc(e.end)}`, ...(e.place ? { location: e.place } : {}) })}`;

/** The .ics text (RFC 5545): one event, CRLF line ends, commas and semicolons escaped, lines folded at 75 bytes. */
export function icsFile(e: GameEvent, gameId: string, now = new Date()): string {
  const text = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`);
  const fold = (line: string) => {
    const out: string[] = [];
    let part = '';
    for (const c of line) {
      if (new TextEncoder().encode(part + c).length > 74) {
        out.push(part);
        part = '';
      }
      part += c;
    }
    return [...out, part].join('\r\n ');
  };
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hoops Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${gameId}@hoops-calendar`,
    `DTSTAMP:${utc(now)}`,
    `DTSTART:${utc(e.start)}`,
    `DTEND:${utc(e.end)}`,
    `SUMMARY:${text(e.title)}`,
    ...(e.place ? [`LOCATION:${text(e.place)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
}
