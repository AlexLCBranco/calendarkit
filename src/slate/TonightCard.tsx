// CK-184: the "Tonight" card, in the second free place of the Slate's last row: the night's games and national TV games
// on a rail like the game cards', beside it the teams on a back-to-back and the teams that don't play, each a link to its
// schedule. The whole night, whatever filter the cards are under. Its content never makes the row taller (slate-cards.css).

import { useMemo } from 'react';
import type { CalendarData } from '../data/model';
import { tonightOf, type TonightTeam } from '../data/tonight';
import { B2BBadge } from './Fatigue';
import { TeamLink } from './teamLink';

export function TonightCard({ data, date }: { data: CalendarData; date: string }) {
  const t = useMemo(() => tonightOf(data, date), [data, date]);
  return (
    <section className="ck-tonight" data-testid="tonight" aria-label="Tonight">
      <div className="ck-tonight-rail">
        <b className="ck-tonight-title">Tonight</b>
        <span data-testid="tonight-games">
          {t.games} game{t.games === 1 ? '' : 's'}
        </span>
        <span className="ck-tonight-tv" data-testid="tonight-tv" title={`${t.tv} on national TV`}>
          {t.tv} on TV
        </span>
      </div>
      <div className="ck-tonight-lines">
        <Line id="first" teams={t.first} label={<><B2BBadge leg={1} /> 1st night</>} />
        <Line id="second" teams={t.second} label={<><B2BBadge leg={2} /> 2nd night</>} />
        <Line id="off" teams={t.off} label="Not playing" />
      </div>
    </section>
  );
}

function Line({ id, teams, label }: { id: string; teams: TonightTeam[]; label: React.ReactNode }) {
  if (!teams.length) return null;
  return (
    <div className="ck-tonight-line" data-testid={`tonight-${id}`}>
      <span className="ck-tonight-label">{label}</span>
      <span className="ck-tonight-teams">
        {teams.map((t) => (
          <TeamLink key={t.teamId} teamId={t.teamId} className="ck-tonight-team">
            {t.tricode}
          </TeamLink>
        ))}
      </span>
    </div>
  );
}
