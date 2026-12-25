// CK-167: a right-click anywhere opens the clicked thing's own short menu. One listener on the page finds the thing
// (rightClickThing.ts); the menu (RightClickMenu.tsx) is a code file of its own, loaded on the first right press. Shift +
// right-click, a finger's long press and a field being typed in keep the browser's menu. Never two menus: a press outside
// closes the open one first.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { RightClickProps } from '../slate/rightClickHost';
import { TEAMS, TEAM_BY_ID } from '../data/teams';
import { thingAt, type Known, type Thing } from './rightClickThing';

type Menu = typeof import('./RightClickMenu').default;
const TRICODES = new Set(TEAMS.map((t) => t.tricode));

export function RightClick({ host, moves, onLoadError }: RightClickProps): ReactNode {
  const [open, setOpen] = useState<{ n: number; x: number; y: number; thing: Exclude<Thing, { kind: 'text' }> }>();
  const [Menu, setMenu] = useState<Menu>();
  const failed = useRef(onLoadError);
  failed.current = onLoadError;
  const { data } = host();
  const known = useMemo<Known>(() => {
    const byId = new Map(data.games.map((g) => [g.gameId, g]));
    const [first = '', last = ''] = [data.dates[0], data.dates.at(-1)];
    return { game: (id) => byId.get(id), team: (t) => TEAM_BY_ID.has(Number(t)) || TRICODES.has(t), day: (d) => d >= first && d <= last };
  }, [data]);
  const knownRef = useRef(known);
  knownRef.current = known;
  useEffect(() => {
    let editing: Element | null = null; // the press itself moves the focus: what had it before
    let n = 0;
    const press = (e: MouseEvent) => {
      if (e.button !== 2) return;
      // the page reloads itself once for a new version; else no menu this time, and the next press tries again
      void import('./RightClickMenu').then((m) => setMenu(() => m.default)).catch((err: unknown) => failed.current(err).catch(() => {}));
      editing = document.activeElement;
      // a note not being edited keeps out of its field: its menu opens, not the caret
      if (!e.shiftKey && e.target instanceof Element && thingAt(e.target, knownRef.current, editing).kind === 'note') e.preventDefault();
    };
    const menu = (e: MouseEvent) => {
      if (e.shiftKey || (e as PointerEvent).pointerType === 'touch' || !(e.target instanceof Element)) return;
      if (e.target.closest('[data-testid="right-click-menu"]')) return e.preventDefault();
      const thing = thingAt(e.target, knownRef.current, editing);
      if (thing.kind === 'text') return setOpen(undefined);
      e.preventDefault();
      setOpen({ n: ++n, x: e.clientX, y: e.clientY, thing });
    };
    document.addEventListener('mousedown', press, true);
    document.addEventListener('contextmenu', menu, true);
    return () => (document.removeEventListener('mousedown', press, true), document.removeEventListener('contextmenu', menu, true));
  }, []);
  if (!open || !Menu) return null;
  return (
    <Menu key={open.n} thing={open.thing} x={open.x} y={open.y} host={host()} moves={moves} onClose={() => setOpen((o) => (o?.n === open.n ? undefined : o))} />
  );
}
