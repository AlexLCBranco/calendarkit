// The team logos (private only, CK-121: the NBA's artwork; the public site has tricode badges, src/public/TeamBadge.tsx).

import type { CSSProperties } from 'react';
import { teamLogo } from '../data/teams';

/** A team's logo; nothing for an undecided team. `beside`: its tricode is written right beside it (the public site then
    makes the tricode the badge). */
export function LogoImg({ teamId, size }: { teamId: number; size: number; beside?: boolean }) {
  const src = teamLogo(teamId);
  return src ? <img src={src} alt="" width={size} height={size} /> : null;
}

/** A tricode beside its logo: plain here. */
export const triBadge = (_teamId: number): { 'data-tri-badge'?: string; style?: CSSProperties } => ({});
