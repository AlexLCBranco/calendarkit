// A game menu's "Add to my calendar" line (CK-130): a press opens its two choices under it, Google Calendar and a
// calendar file (.ics) that a phone's or computer's calendar opens.

import { useState } from 'react';
import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { gameEvent, googleCalendarUrl, icsFile } from './calendarEvent';

export function AddToCalendar({ game, menuItem = false }: { game: ScheduleGame; /** inside a role="menu" */ menuItem?: boolean }) {
  const [open, setOpen] = useState(false);
  const event = gameEvent(game);
  if (!event) return null;
  const role = menuItem ? 'menuitem' : undefined;
  const save = () => {
    const url = URL.createObjectURL(new Blob([icsFile(event, game.gameId)], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${game.dateEt}.ics`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return (
    <div className="ck-addcal" role={menuItem ? 'none' : undefined}>
      <button type="button" role={role} className="ck-share-line" aria-expanded={open} data-testid="add-to-calendar" onClick={() => setOpen((o) => !o)}>
        Add to my calendar {open ? '▴' : '▾'}
      </button>
      {open && (
        <>
          <a role={role} className="ck-share-line ck-addcal-choice" href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" data-testid="add-google">
            Google Calendar ↗
          </a>
          <button type="button" role={role} className="ck-share-line ck-addcal-choice" onClick={save} data-testid="add-ics">
            Calendar file (.ics)
          </button>
        </>
      )}
    </div>
  );
}
