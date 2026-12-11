// CK-57: the site writes its name "CalendarKit" — the static tab titles of both pages, every page title, the header.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE_NAME } from '../src/pageTitle';

describe('the name is "CalendarKit"', () => {
  it('the site name', () => expect(SITE_NAME).toBe('CalendarKit'));
  it('the pages\' tab titles before the app sets its own', () => {
    expect(readFileSync('index.html', 'utf8')).toContain('<title>CalendarKit — NBA schedule</title>');
    expect(readFileSync('slate.html', 'utf8')).toContain('<title>CalendarKit — Slate part</title>');
  });
  it('no shown text writes it in small letters (addresses, files and keys keep "calendarkit")', () => {
    for (const f of ['src/components/CalendarView.tsx', 'src/components/LivePopout.tsx', 'src/HandoffFailed.tsx']) {
      const shown = readFileSync(f, 'utf8')
        .split('\n')
        .filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l) && !/import |calendarkit-notes|\/calendar/.test(l));
      expect(shown.filter((l) => l.includes('calendarkit')), f).toEqual([]);
    }
  });
});
