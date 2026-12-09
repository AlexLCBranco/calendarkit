// What the Cup label's popup says for a game (CK-51): "NBA Cup · West A" or "NBA Cup · Quarterfinal", one line; the
// group table it showed before (CK-27) is gone. Pure, from the schedule loaded.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { cupRound, type CalendarData } from './model';

/** Where a Cup label leads on the Cup page: a group's card (Groups) or the knockout bracket (Simulator). */
export type CupFocus = { kind: 'group'; group: string } | { kind: 'bracket' };

/** The Cup page target of a game, or undefined for a game that isn't a Cup game. */
export function cupFocusOf(g: ScheduleGame): CupFocus | undefined {
  const r = cupRound(g);
  if (!r) return undefined;
  if (r !== 'group') return { kind: 'bracket' };
  return g.gameSubLabel ? { kind: 'group', group: g.gameSubLabel } : undefined;
}

/** The address value of a focus (`cg=`): "West Group A" or "bracket". */
export const cupFocusParam = (f: CupFocus) => (f.kind === 'group' ? f.group : 'bracket');

/** What the Cup label's popup says (CK-51: one line, no table): the group, or the knockout round. */
export type CupPopupData = { kind: 'group'; group: string } | { kind: 'knockout'; round: string };

const ROUND = { qf: 'Quarterfinal', sf: 'Semifinal', final: 'Final' } as const;

/** The popup's content for a game (by id), or undefined for a game that isn't a Cup game. */
export function cupPopupData(data: CalendarData, gameId: string): CupPopupData | undefined {
  const g = data.games.find((x) => x.gameId === gameId);
  const r = g && cupRound(g);
  if (!g || !r) return undefined;
  if (r === 'group') return { kind: 'group', group: g.gameSubLabel ? g.gameSubLabel.replace(' Group ', ' ') : 'Group play' };
  return { kind: 'knockout', round: ROUND[r] };
}
