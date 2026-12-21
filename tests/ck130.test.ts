// CK-130 "Add to my calendar" (public site): the Google link and the .ics file of a game.

import { describe, expect, it } from 'vitest';
import { TEAMS } from '../src/data/teams';
import { gameEvent, googleCalendarUrl, icsFile } from '../src/public/calendarEvent';

const id = (tri: string) => TEAMS.find((t) => t.tricode === tri)!.id;
const game = { gameId: '0022600123', startTimeUtc: '2026-11-20T00:30:00Z', teamsTbd: false, awayTeam: { teamId: id('BOS') }, homeTeam: { teamId: id('LAL') }, arenaName: 'Crypto.com Arena', arenaCity: 'Los Angeles', arenaState: 'CA' };

describe('add to my calendar', () => {
  it('the Google link: teams, start and end in UTC (2 h 30 min), the arena', () => {
    const u = new URL(googleCalendarUrl(gameEvent(game)!));
    expect(u.origin + u.pathname).toBe('https://calendar.google.com/calendar/render');
    expect(Object.fromEntries(u.searchParams)).toEqual({ action: 'TEMPLATE', text: 'Boston Celtics @ Los Angeles Lakers', dates: '20261120T003000Z/20261120T030000Z', location: 'Crypto.com Arena, Los Angeles, CA' });
  });
  it('the calendar file: the same event, CRLF lines, commas escaped', () => {
    expect(icsFile(gameEvent(game)!, game.gameId, new Date('2026-11-15T12:00:00Z')).split('\r\n')).toEqual([
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hoops Calendar//EN', 'BEGIN:VEVENT', 'UID:0022600123@hoops-calendar', 'DTSTAMP:20261115T120000Z', 'DTSTART:20261120T003000Z', 'DTEND:20261120T030000Z',
      'SUMMARY:Boston Celtics @ Los Angeles Lakers', 'LOCATION:Crypto.com Arena\\, Los Angeles\\, CA', 'END:VEVENT', 'END:VCALENDAR', '',
    ]);
  });
  it('long lines are folded at 75 bytes and unfold to the same text', () => {
    const e = { ...gameEvent(game)!, place: 'Ä very long arena name, '.repeat(8) };
    const file = icsFile(e, game.gameId);
    for (const l of file.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(file.replaceAll('\r\n ', '')).toContain(`LOCATION:${e.place.replaceAll(',', '\\,')}`);
  });
  it('no entry while the time or a team is undecided', () => {
    expect(gameEvent({ ...game, startTimeUtc: null })).toBeUndefined();
    expect(gameEvent({ ...game, teamsTbd: true })).toBeUndefined();
  });
});
