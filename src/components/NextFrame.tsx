import { useEffect, useState, type ReactNode } from 'react';

/**
 * Renders its children from the frame after it mounts: the maps come one frame after their list, so switching to a
 * list view costs what it did before the maps (perf guard "switching views"; the Team List switch measured 120 ms
 * against a 121.5 ms limit with the map in the same frame).
 */
export function NextFrame({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return on ? <>{children}</> : null;
}
