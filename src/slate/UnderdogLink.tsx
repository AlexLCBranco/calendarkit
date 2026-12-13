// Underdog NBA's page on X (lineups, injury news; CK-54): once per Slate, in the Slate's header line beside "⏱ Countdown"
// (CK-73), so every place that shows a Slate live has it — the Slate page and a host's widget. A control, so never in a
// copied image. A host with its own header (the gauntlet's combined Slate) places `<UnderdogLink />` on its NBA part.

import { UNDERDOG_URL } from './links';

export const UNDERDOG_TIP = 'Underdog NBA on X: who is in, who is out, starting fives';

export function UnderdogLink() {
  return (
    <a className="ck-slate-underdog" href={UNDERDOG_URL} target="_blank" rel="noopener noreferrer" draggable={false} title={UNDERDOG_TIP} data-testid="underdog-link" data-capture-exclude="true" onClick={(e) => e.stopPropagation()}>
      Underdog ↗
    </a>
  );
}
