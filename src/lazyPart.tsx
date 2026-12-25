// CK-126: never a blank page after a new version. A part of the app in its own code file (Standings, a past season,
// the Cup's bracket and history, the maps) is loaded on first use; after a deploy the old file names are gone, so that
// load fails. The page then reloads itself once (the new page has the new names); a second failure within a minute
// (no network, a broken deploy) shows one line with a Reload button where the part would be. Never a blank page.

import { Component, lazy, useState, type ComponentProps, type ComponentType, type ReactNode } from 'react';

/** sessionStorage key: when this tab last reloaded itself for a failed load (ms). */
export const RELOAD_KEY = 'ck:part-reload';
/** A second failed load this soon after the reload is not a new version: show the line, don't reload again. */
export const RELOAD_WINDOW_MS = 60_000;

/** True when the page may reload itself now (and notes the time); false when it already did within the window. */
export function claimReload(store: Pick<Storage, 'getItem' | 'setItem'> | undefined, now: number): boolean {
  try {
    const last = Number(store?.getItem(RELOAD_KEY) ?? 0);
    if (last && now - last < RELOAD_WINDOW_MS) return false;
    store?.setItem(RELOAD_KEY, String(now));
    return !!store;
  } catch {
    // no storage: a reload could repeat forever, so show the line instead
    return false;
  }
}

const session = () => {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
};

/** A failed load of a part's code: reload the page once (resolves never, the page goes away), else let it fail. */
export function onPartLoadError(err: unknown, reload: () => void = () => window.location.reload()): Promise<never> {
  if (claimReload(session(), Date.now())) {
    reload();
    return new Promise<never>(() => {});
  }
  throw err;
}

/** `React.lazy` for a part in its own code file, with the reload-once of a failed load. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyPart<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(() => load().catch((err: unknown) => onPartLoadError(err)));
}

/**
 * A part that can be asked for before it is drawn (`preload`). Once its code is here it is drawn at once: `React.lazy`
 * always waits first, and React then holds the finished part back up to 300 ms.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function earlyPart<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  let here: T | undefined;
  const get = () => load().then((m) => ((here = m.default), m));
  const Later = lazyPart(get);
  function Part(props: ComponentProps<T>) {
    // chosen once per place it is drawn in: changing the component later would start it anew
    const [Now] = useState<ComponentType<ComponentProps<T>>>(() => here ?? (Later as unknown as T));
    return <Now {...props} />;
  }
  // a failed early load is left to the drawing one, which knows what to do (onPartLoadError)
  Part.preload = () => void get().catch(() => {});
  return Part;
}

/** The one line shown instead of a part that could not load (or broke): never a blank page. */
export function PartFailed() {
  return (
    <p className="ck-empty ck-part-failed" role="alert" data-testid="part-failed">
      This part of the page didn't load.{' '}
      <button type="button" className="ck-chip-btn" onClick={() => window.location.reload()}>
        Reload
      </button>
    </p>
  );
}

/** Catches a part that failed to load (or to draw) and shows PartFailed in its place; the rest of the page stays. */
export class PartBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.error('A part of the page failed:', err);
  }
  render() {
    return this.state.failed ? <PartFailed /> : this.props.children;
  }
}
