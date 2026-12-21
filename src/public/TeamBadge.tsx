// The public site's stand-in for the team logos (CK-121): the tricode on the team's color. Where a logo stood alone (the
// Slate's cards, the team box, Standings, a calendar cell's lines) it is this badge; where the tricode was written right
// beside the logo, the tricode itself becomes the badge (triBadge) and the logo's slot goes, so no team is named twice.
// Colors are the SVG's own attributes: the image copier draws an SVG's shapes without their stylesheet rules.

import type { CSSProperties } from 'react';
import { NO_TEAM_COLOR, TEAM_COLOR, textOn } from '../data/teamColors';
import { TEAM_BY_ID } from '../data/teams';
import './public.css';

/** `size`: the logo's height it stands for; the badge is wider than tall, and never too small to read. */
export function LogoImg({ teamId, size, beside = false }: { teamId: number; size: number; beside?: boolean }) {
  const tri = TEAM_BY_ID.get(teamId)?.tricode;
  if (!tri || beside) return null;
  const bg = TEAM_COLOR[tri] ?? NO_TEAM_COLOR;
  const w = Math.max(26, size);
  return (
    <svg className="ck-badge" data-testid="team-badge" data-badge={tri} viewBox="0 0 32 20" width={w} height={(w * 20) / 32} aria-hidden="true">
      <rect x="0.5" y="0.5" width="31" height="19" rx="4" fill={bg} stroke="#ffffff" strokeOpacity="0.28" />
      <text x="16" y="14.4" textAnchor="middle" fontSize="12.5" fontWeight="800" fontFamily="'Inter ck', system-ui, sans-serif" textLength="26" lengthAdjust="spacingAndGlyphs" fill={textOn(bg)}>
        {tri}
      </text>
    </svg>
  );
}

/** The props that turn a tricode's own element into the badge; none for an undecided team. */
export function triBadge(teamId: number): { 'data-tri-badge'?: string; style?: CSSProperties } {
  const tri = TEAM_BY_ID.get(teamId)?.tricode;
  if (!tri) return {};
  const bg = TEAM_COLOR[tri] ?? NO_TEAM_COLOR;
  return { 'data-tri-badge': tri, style: { '--ck-badge-bg': bg, '--ck-badge-fg': textOn(bg) } as CSSProperties };
}
