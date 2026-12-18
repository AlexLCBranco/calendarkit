// What the Slate's "⏱ Countdown" button (CK-22) called a game. The button is gone (CK-114, kept as IDEAS.md I-18); this
// name stays only because the gauntlet's own Countdown button still names NBA games with it (gauntlet GT-70 removes
// that button). Remove this file once GT-70 has shipped.

import type { ScheduleGame } from '../shared/nba-schedule/parse';
import { teamLabel, tipoff } from '../data/model';

export interface CountdownTarget {
  game: ScheduleGame;
  /** The game's tip-off (ms). */
  start: number;
  /** The night's first game (false: that one has started, this is the next that hasn't). */
  first: boolean;
}

/** "First game · BOS @ DET 20:00" ("Next game · …" once the first has started); the time as the cards show it. */
export const countdownName = (t: CountdownTarget, timeZone?: string) => `${t.first ? 'First' : 'Next'} game · ${teamLabel(t.game.awayTeam)} @ ${teamLabel(t.game.homeTeam)} ${tipoff(t.game, timeZone).time}`;
