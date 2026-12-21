import { useLayoutEffect, useRef } from 'react';
import { PAGE_FOOT } from '../gate';

/** A full-window page's height: the window below its top (less the page's bottom padding), kept on resize — no scroll bar. */
export function useFillWindow(on: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    const fit = () => {
      el.style.height = '';
      el.style.height = `${Math.max(320, Math.floor(innerHeight - el.getBoundingClientRect().top - window.scrollY - 12 - PAGE_FOOT))}px`;
    };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [on]);
  return ref;
}
