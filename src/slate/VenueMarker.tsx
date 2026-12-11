// The one knockout venue marker. A home-court game: a "HOST" tag on the host team (put it next
// to that team). A neutral-court game: a quiet one-line "Neutral · Hinkle Fieldhouse" chip (city in its tooltip where space is short), and no host
// tag on either team. Unknown venue: "venue TBD". The venue always comes from data (the feed's arena, a stored past
// season, or the rules' "higher seed hosts" for an undecided game in the simulator) — never assumed here.

export type Venue = { kind: 'host'; teamId: number } | { kind: 'neutral'; arena: string; city?: string } | { kind: 'tbd' };

/** The tag beside the host team. `compact`: "H" (the Cup Schedule's one-line rows, where "HOST" sticks out of the panel). */
export const HostTag = ({ compact = false }: { compact?: boolean }) => (
  <span className={`ck-venue-host${compact ? ' ck-venue-host-compact' : ''}`} title="Home court: this team hosts" data-testid="venue-host">
    {compact ? 'H' : 'HOST'}
  </span>
);

/** The game's venue badge: neutral (with the arena) or TBD; a hosted game shows nothing here (its HostTag is on the team). */
export function VenueBadge({ venue, compact = false }: { venue: Venue; /** the arena without its city (in the tooltip) */ compact?: boolean }) {
  if (venue.kind === 'neutral')
    return (
      <span className="ck-venue-neutral" data-testid="venue-neutral" title={`Neutral court: neither team is at home${venue.city ? ` (${venue.arena}, ${venue.city})` : ''}`}>
        Neutral · {venue.arena}
        {venue.city && !compact ? `, ${venue.city}` : ''}
      </span>
    );
  if (venue.kind === 'tbd')
    return (
      <span className="ck-venue-tbd" data-testid="venue-tbd">
        venue TBD
      </span>
    );
  return null;
}
