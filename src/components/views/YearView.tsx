import React, { useMemo } from 'react';
import { usePlanner } from '../../context/PlannerContext';
import {
  DAY_NAMES_SHORT,
  getMonthMatrix,
  getSemesterWeekLabel,
  isSameDay,
  MONTH_NAMES,
  toYmd,
} from '../../utils/date';

export const YearView: React.FC = () => {
  const {
    focusDate,
    setFocusDate,
    setActiveView,
    settings,
    semesters,
    getCalendarEventsForRange,
    getHolidaysOnDate,
  } = usePlanner();

  const year = focusDate.getFullYear();
  const today = new Date();

  const yearEvents = useMemo(
    () => getCalendarEventsForRange(`${year}-01-01`, `${year}-12-31`),
    [getCalendarEventsForRange, year]
  );

  const eventDaySet = useMemo(() => {
    const s = new Set<string>();
    for (const ev of yearEvents) {
      s.add(ev.start_at.slice(0, 10));
    }
    return s;
  }, [yearEvents]);

  const dayHeaders = useMemo(
    () => Array.from({ length: 7 }, (_, i) => DAY_NAMES_SHORT[(settings.weekStart + i) % 7][0]),
    [settings.weekStart]
  );

  return (
    <div className="main-scroll">
      <div className="year-grid">
        {Array.from({ length: 12 }, (_, m) => {
          const weeks = getMonthMatrix(year, m, settings.weekStart);
          return (
            <div key={m} className="surface year-month-card">
              <button
                type="button"
                style={{ fontSize: 14, fontWeight: 600, textAlign: 'left', padding: '0 4px' }}
                onClick={() => {
                  setFocusDate(new Date(year, m, 1));
                  setActiveView('month');
                }}
              >
                {MONTH_NAMES[m]}
              </button>
              <div className="year-days-grid">
                {dayHeaders.map((dh, idx) => (
                  <div key={idx} style={{ fontSize: 10, color: 'var(--ink-tertiary)', fontWeight: 600, paddingBottom: 3 }}>
                    {dh}
                  </div>
                ))}
                {weeks.flat().map((d) => {
                  const ymd = toYmd(d);
                  const inMonth = d.getMonth() === m;
                  if (!inMonth) return <div key={ymd} />;
                  const isToday = isSameDay(d, today);
                  const hasEv = eventDaySet.has(ymd);
                  const isHol = getHolidaysOnDate(ymd).length > 0;
                  const sem = getSemesterWeekLabel(d, semesters);
                  return (
                    <button
                      key={ymd}
                      type="button"
                      className={`year-day-btn ${isToday ? 'today' : ''} ${
                        !isToday && isHol ? 'holiday' : ''
                      } ${!isToday && sem && sem !== 'Break' ? 'in-sem' : ''}`}
                      onClick={() => {
                        setFocusDate(d);
                        setActiveView('day');
                      }}
                    >
                      <span>{d.getDate()}</span>
                      {hasEv && !isToday && <span className="year-dot" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
