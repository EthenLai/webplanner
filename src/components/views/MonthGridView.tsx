import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import type { PlannerEvent, TodoItem } from '../../types/models';
import {
  addDays,
  DAY_NAMES_SHORT,
  formatTime,
  getIsoWeekNumber,
  getMonthMatrix,
  getMultiWeekMatrix,
  getSemesterWeekLabel,
  hexToSoftBg,
  isSameDay,
  parseDateTime,
  toLocalDateTime,
  toYmd,
} from '../../utils/date';
import { getLunarInfo } from '../../utils/lunar';

interface MonthGridViewProps {
  mode: 'month' | 'multiweek';
}

export const MonthGridView: React.FC<MonthGridViewProps> = ({ mode }) => {
  const {
    focusDate,
    setFocusDate,
    setActiveView,
    settings,
    updateSettings,
    theme,
    semesters,
    getTag,
    getHolidaysOnDate,
    getCalendarEventsForRange,
    saveEvent,
    toggleEventDone,
    scheduleTodoAsEvent,
    openEventModal,
  } = usePlanner();

  const [dragOverYmd, setDragOverYmd] = useState<string | null>(null);
  const today = new Date();
  const isDark = theme === 'dark';

  const weeks = useMemo(() => {
    if (mode === 'multiweek') {
      return getMultiWeekMatrix(focusDate, Math.max(2, settings.multiWeekCount || 3), settings.weekStart);
    }
    return getMonthMatrix(focusDate.getFullYear(), focusDate.getMonth(), settings.weekStart);
  }, [mode, focusDate, settings.multiWeekCount, settings.weekStart]);

  const startYmd = toYmd(weeks[0][0]);
  const endYmd = toYmd(weeks[weeks.length - 1][6]);
  const rangeEvents = useMemo(
    () => getCalendarEventsForRange(startYmd, endYmd),
    [getCalendarEventsForRange, startYmd, endYmd]
  );

  const dayHeaders = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => DAY_NAMES_SHORT[(settings.weekStart + i) % 7]);
  }, [settings.weekStart]);

  const handleDropOnDay = async (e: React.DragEvent, targetYmd: string) => {
    e.preventDefault();
    setDragOverYmd(null);

    const todoRaw = e.dataTransfer.getData('application/x-cadence-todo');
    if (todoRaw) {
      const todo = JSON.parse(todoRaw) as TodoItem;
      const start = `${targetYmd}T09:00`;
      const endDate = new Date(parseDateTime(start).getTime() + (todo.duration_mins || 60) * 60000);
      await scheduleTodoAsEvent(todo, start, toLocalDateTime(endDate), false);
      return;
    }

    const evRaw = e.dataTransfer.getData('application/x-cadence-event');
    if (evRaw) {
      const ev = JSON.parse(evRaw) as PlannerEvent;
      if (ev._readonly) return;
      if (ev.all_day) {
        const spanDays = Math.max(
          0,
          Math.round(
            (parseDateTime(ev.end_at || ev.start_at).getTime() - parseDateTime(ev.start_at).getTime()) /
              86400000
          )
        );
        const newEnd = toYmd(addDays(parseDateTime(targetYmd), spanDays));
        await saveEvent({ ...ev, start_at: targetYmd, end_at: newEnd });
      } else {
        const oldStart = parseDateTime(ev.start_at);
        const oldEnd = parseDateTime(ev.end_at || ev.start_at);
        const durMs = Math.max(15 * 60000, oldEnd.getTime() - oldStart.getTime());
        const targetDate = parseDateTime(`${targetYmd}T${ev.start_at.slice(11, 16) || '09:00'}`);
        const newEnd = new Date(targetDate.getTime() + durMs);
        await saveEvent({
          ...ev,
          start_at: toLocalDateTime(targetDate),
          end_at: toLocalDateTime(newEnd),
        });
      }
    }
  };

  const getEventsOnDay = (ymd: string) => {
    return rangeEvents.filter((ev) => {
      const s = ev.start_at.slice(0, 10);
      const end = (ev.end_at || ev.start_at).slice(0, 10);
      return ymd >= s && ymd <= end;
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {mode === 'multiweek' && (
        <div className="cal-toolbar">
          <div className="segmented">
            {[2, 3, 4, 6].map((n) => (
              <button
                key={n}
                type="button"
                className={`segmented-btn ${(settings.multiWeekCount || 3) === n ? 'active' : ''}`}
                onClick={() => void updateSettings({ multiWeekCount: n })}
              >
                {n} Weeks
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="main-scroll" style={{ display: 'flex', flexDirection: 'column' }}>
        <div className="month-header-row">
          <div className="month-header-cell" style={{ borderLeft: 'none' }}>W</div>
          {dayHeaders.map((label) => (
            <div key={label} className="month-header-cell">
              {label}
            </div>
          ))}
        </div>

        <div className="month-grid-body">
          {weeks.map((week, wIdx) => {
            const isoWeek = getIsoWeekNumber(week[0]);
            const semLabel =
              getSemesterWeekLabel(week[0], semesters) || getSemesterWeekLabel(week[3], semesters);
            return (
              <div key={wIdx} className="month-week-row">
                <div className="month-week-gutter tabular">
                  <span className="badge badge-week">W{isoWeek}</span>
                  {semLabel && <span className="badge badge-sem">{semLabel}</span>}
                </div>
                {week.map((date) => {
                  const ymd = toYmd(date);
                  const isToday = isSameDay(date, today);
                  const isOtherMonth = mode === 'month' && date.getMonth() !== focusDate.getMonth();
                  const holidays = getHolidaysOnDate(ymd);
                  const lunar = settings.showAlternativeCalendar ? getLunarInfo(date) : null;
                  const dayEvents = getEventsOnDay(ymd);

                  return (
                    <div
                      key={ymd}
                      className={`month-day-cell ${isOtherMonth ? 'other-month' : ''} ${
                        isToday ? 'today' : ''
                      } ${holidays.length > 0 ? 'holiday-cell' : ''} ${
                        dragOverYmd === ymd ? 'drag-over' : ''
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverYmd(ymd);
                      }}
                      onDragLeave={() => {
                        if (dragOverYmd === ymd) setDragOverYmd(null);
                      }}
                      onDrop={(e) => void handleDropOnDay(e, ymd)}
                      onDoubleClick={() =>
                        openEventModal({
                          defaultStart: `${ymd}T09:00`,
                          defaultEnd: `${ymd}T10:00`,
                        })
                      }
                    >
                      <div className="day-cell-top">
                        <button
                          type="button"
                          className={`day-num ${isToday ? 'today-num' : ''}`}
                          onClick={() => {
                            setFocusDate(date);
                            setActiveView('day');
                          }}
                        >
                          {date.getDate()}
                        </button>
                        {lunar && (
                          <span className={`lunar-label ${lunar.isSpecial ? 'special' : ''}`}>
                            {lunar.label}
                          </span>
                        )}
                      </div>

                      {holidays.map((h) => (
                        <div key={h.id} className="badge badge-holiday" style={{ width: '100%', overflow: 'hidden' }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {h.name}
                          </span>
                        </div>
                      ))}

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 1 }}>
                        {dayEvents.map((ev) => {
                          const tag = getTag(ev.tag_id);
                          const color = ev._colorOverride || tag?.color || '#007AFF';
                          const done = Boolean(ev.is_done);
                          return (
                            <div
                              key={ev.id}
                              className={`cal-event-pill ${done ? 'done' : ''}`}
                              style={{
                                background: hexToSoftBg(color, isDark),
                                color: isDark ? '#f5f5f7' : color,
                                flexDirection: 'column',
                                alignItems: 'stretch',
                                gap: 1,
                                padding: '3px 5px',
                              }}
                              draggable={!ev._readonly}
                              onDragStart={(e) => {
                                e.dataTransfer.setData('application/x-cadence-event', JSON.stringify(ev));
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                openEventModal({ event: ev });
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
                                {!ev._readonly && (
                                  <button
                                    type="button"
                                    className={`check-square ${done ? 'checked' : ''}`}
                                    style={{ color }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      void toggleEventDone(ev.id);
                                    }}
                                    aria-label="Done"
                                  >
                                    {done && <Check size={9} strokeWidth={3.5} />}
                                  </button>
                                )}
                                <span className="cal-event-pill-title">{ev.title}</span>
                              </div>
                              {!ev.all_day && ev.start_at.includes('T') && settings.showDetails && (
                                <span className="cal-event-pill-time" style={{ paddingLeft: ev._readonly ? 0 : 18 }}>
                                  {formatTime(ev.start_at.slice(11, 16), settings.timeFormat)}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
