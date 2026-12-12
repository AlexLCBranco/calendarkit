// Period navigation (prev · title · next), shared by every view that pages through days, weeks or months.

import { addMonths } from '../data/model';
import { DatePickButton } from './DatePicker';
import { fmtMonth } from './widget';

export interface PeriodNavProps {
  title: string;
  unit: string;
  onPrev: () => void;
  onNext: () => void;
  prevDisabled: boolean;
  nextDisabled: boolean;
  testId?: string;
  /** Title is a button (e.g. opens the week picker). */
  onTitleClick?: () => void;
  titleExpanded?: boolean;
  /** "Today" button after the next arrow (back to today's games); disabled when already there. */
  onToday?: () => void;
  todayDisabled?: boolean;
  /** A calendar icon after the next arrow that opens a date picker (every view with a date). */
  pick?: { open: boolean; onToggle: () => void };
  /** Extra class on the title (the Team List's: its own paint layer, week-strip.css). */
  titleClass?: string;
}

export function PeriodNav({ title, unit, onPrev, onNext, prevDisabled, nextDisabled, testId = 'period-title', onTitleClick, titleExpanded, onToday, todayDisabled, pick, titleClass = '' }: PeriodNavProps) {
  return (
    <div className="ck-nav ck-period">
      {/* the arrows, the date and the calendar button: one group (the second row centres it, CK-64) */}
      <span className="ck-date-box" data-testid="date-box">
        <button type="button" className="ck-arrow" aria-label={`Previous ${unit}`} title={`Previous ${unit}`} disabled={prevDisabled} onClick={onPrev}>
          ‹
        </button>
        {onTitleClick ? (
          <button type="button" className="ck-nav-title ck-title-button" data-testid={testId} aria-haspopup="dialog" aria-expanded={titleExpanded} onClick={onTitleClick}>
            {title}
            <span className="ck-caret" aria-hidden="true">
              ▾
            </span>
          </button>
        ) : (
          <h2 className={`ck-nav-title${titleClass}`} data-testid={testId}>
            {title}
          </h2>
        )}
        <button type="button" className="ck-arrow" aria-label={`Next ${unit}`} title={`Next ${unit}`} disabled={nextDisabled} onClick={onNext}>
          ›
        </button>
        {/* The date block is always ‹ date › · calendar · Today */}
        {pick && <DatePickButton open={pick.open} onClick={pick.onToggle} />}
      </span>
      {onToday && <TodayButton onClick={onToday} disabled={!!todayDisabled} />}
    </div>
  );
}

/** Back to today's games (each view decides where that is). */
export function TodayButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <button type="button" className="ck-today" data-testid="today" disabled={disabled} onClick={onClick} title={disabled ? "Showing today's games" : "Back to today's games"}>
      Today
    </button>
  );
}

export function monthNav(month: string, months: string[], onMonthChange: (m: string) => void): PeriodNavProps {
  const i = months.indexOf(month);
  return {
    title: fmtMonth(month),
    unit: 'month',
    onPrev: () => onMonthChange(addMonths(month, -1)),
    onNext: () => onMonthChange(addMonths(month, 1)),
    prevDisabled: i <= 0,
    nextDisabled: i < 0 || i >= months.length - 1,
  };
}
