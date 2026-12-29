import React, { useMemo, useRef, useState } from 'react';
import { Check, MapPin } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import type { PlannerEvent, TodoItem } from '../../types/models';
import {
  addDays,
  DAY_NAMES_SHORT,
  formatHourLabel,
  formatMinutesAsTime,
  formatTime,
  hexToSoftBg,
  isSameDay,
  minutesSinceMidnight,
  pad,
  startOfWeek,
  toYmd,
} from '../../utils/date';
import { getLunarInfo } from '../../utils/lunar';

interface TimeGridViewProps {
  mode: 'day' | 'week';
}

const HOUR_HEIGHT = 60;
const SNAP_MINS = 15;

export const TimeGridView: React.FC<TimeGridViewProps> = ({ mode }) => {
  const {
    focusDate,
    settings,
    theme,
    getTag,
    getHolidaysOnDate,
    getCalendarEventsForRange,
    saveEvent,
    toggleEventDone,
    scheduleTodoAsEvent,
    openEventModal,
  } = usePlanner();

  const isDark = theme === 'dark';
  const today = new Date();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const startHour = Math.max(0, Math.min(22, settings.timeRangeStart ?? 6));
  const endHour = Math.max(startHour + 1, Math.min(24, settings.timeRangeEnd ?? 23));
  const totalHours = endHour - startHour;
  const gridHeight = totalHours * HOUR_HEIGHT;

  const days = useMemo(() => {
    if (mode === 'day') return [focusDate];
    const s = startOfWeek(focusDate, settings.weekStart);
    const all = Array.from({ length: 7 }, (_, i) => addDays(s, i));
    if (settings.hideWeekend) {
      return all.filter((d) => d.getDay() !== 0 && d.getDay() !== 6);
    }
    return all;
  }, [mode, focusDate, settings.weekStart, settings.hideWeekend]);

  const startYmd = toYmd(days[0]);
  const endYmd = toYmd(days[days.length - 1]);
  const rangeEvents = useMemo(
    () => getCalendarEventsForRange(startYmd, endYmd),
    [getCalendarEventsForRange, startYmd, endYmd]
  );

  // Local pointer drag/resize state
  const [dragPreview, setDragPreview] = useState<{
    eventId: string;
    dateYmd: string;
    startMins: number;
    endMins: number;
  } | null>(null);

  const snapMins = (mins: number) => Math.round(mins / SNAP_MINS) * SNAP_MINS;

  const minsToHHMM = (mins: number) => {
    const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(mins)));
    return `${pad(Math.floor(clamped / 60))}:${pad(clamped % 60)}`;
  };

  const getYOffsetMins = (clientY: number, colEl: HTMLElement): number => {
    const rect = colEl.getBoundingClientRect();
    const y = clientY - rect.top;
    const rawMins = startHour * 60 + (y / HOUR_HEIGHT) * 60;
    return Math.max(startHour * 60, Math.min(endHour * 60 - SNAP_MINS, snapMins(rawMins)));
  };

  const handleEventPointerDown = (
    e: React.PointerEvent,
    ev: PlannerEvent,
    dayYmd: string,
    action: 'move' | 'resize'
  ) => {
    if (ev._readonly || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();

    const startMins0 = minutesSinceMidnight(ev.start_at);
    const endMins0 = Math.max(startMins0 + SNAP_MINS, minutesSinceMidnight(ev.end_at || ev.start_at));
    const duration = endMins0 - startMins0;
    const startY = e.clientY;
    let moved = false;
    let latestPreview = { eventId: ev.id, dateYmd: dayYmd, startMins: startMins0, endMins: endMins0 };

    const handleMove = (me: PointerEvent) => {
      const dy = me.clientY - startY;
      if (Math.abs(dy) > 3) moved = true;
      if (!moved) return;

      const deltaMins = snapMins((dy / HOUR_HEIGHT) * 60);
      if (action === 'move') {
        const nextStart = Math.max(0, Math.min(24 * 60 - duration, startMins0 + deltaMins));
        // Detect column under cursor for cross-day drag in Week View
        const elUnder = document.elementFromPoint(me.clientX, me.clientY);
        const colEl = elUnder?.closest('[data-day-ymd]') as HTMLElement | null;
        const targetYmd = colEl?.dataset.dayYmd || latestPreview.dateYmd;
        latestPreview = {
          eventId: ev.id,
          dateYmd: targetYmd,
          startMins: nextStart,
          endMins: nextStart + duration,
        };
      } else {
        const nextEnd = Math.max(startMins0 + SNAP_MINS, Math.min(24 * 60, endMins0 + deltaMins));
        latestPreview = {
          eventId: ev.id,
          dateYmd: dayYmd,
          startMins: startMins0,
          endMins: nextEnd,
        };
      }
      setDragPreview({ ...latestPreview });
    };

    const handleUp = async () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      setDragPreview(null);
      if (!moved) return;
      const newStart = `${latestPreview.dateYmd}T${minsToHHMM(latestPreview.startMins)}`;
      const newEnd = `${latestPreview.dateYmd}T${minsToHHMM(Math.min(23 * 60 + 59, latestPreview.endMins))}`;
      if (newStart !== ev.start_at || newEnd !== ev.end_at) {
        await saveEvent({ ...ev, start_at: newStart, end_at: newEnd });
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleExternalDrop = async (e: React.DragEvent, dayYmd: string, colEl: HTMLElement) => {
    e.preventDefault();
    setDragOverCol(null);
    const todoRaw = e.dataTransfer.getData('application/x-cadence-todo');
    if (todoRaw) {
      const todo = JSON.parse(todoRaw) as TodoItem;
      const startMins = getYOffsetMins(e.clientY, colEl);
      const endMins = Math.min(23 * 60 + 59, startMins + (todo.duration_mins || 60));
      await scheduleTodoAsEvent(
        todo,
        `${dayYmd}T${minsToHHMM(startMins)}`,
        `${dayYmd}T${minsToHHMM(endMins)}`,
        false
      );
    }
  };

  const gridTemplateColumns = `56px repeat(${days.length}, minmax(0, 1fr))`;
  const nowMins = today.getHours() * 60 + today.getMinutes();
  const nowTop = ((nowMins - startHour * 60) / 60) * HOUR_HEIGHT;

  const dayViewEvents = useMemo(
    () =>
      rangeEvents.filter((ev) => {
        const ymd = toYmd(focusDate);
        return ymd >= ev.start_at.slice(0, 10) && ymd <= (ev.end_at || ev.start_at).slice(0, 10);
      }),
    [rangeEvents, focusDate]
  );

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      <div className="timegrid-container" style={{ flex: 1 }}>
        {/* Header */}
        <div className="timegrid-head" style={{ gridTemplateColumns }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: 'var(--ink-tertiary)', whiteSpace: 'nowrap', overflow: 'hidden', padding: '0 4px' }}>
            {(() => {
              try {
                const parts = new Intl.DateTimeFormat('en-US', {
                  timeZone: settings.timezone || undefined,
                  timeZoneName: 'shortOffset',
                }).formatToParts(new Date());
                return parts.find((p) => p.type === 'timeZoneName')?.value || '';
              } catch {
                return '';
              }
            })()}
          </div>
          {days.map((d) => {
            const ymd = toYmd(d);
            const isToday = isSameDay(d, today);
            const lunar = settings.showAlternativeCalendar ? getLunarInfo(d) : null;
            return (
              <div key={ymd} className="timegrid-head-cell">
                <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', color: isToday ? 'var(--accent)' : 'var(--ink-tertiary)' }}>
                  {DAY_NAMES_SHORT[d.getDay()]}
                </span>
                <span className={`day-num ${isToday ? 'today-num' : ''}`}>{d.getDate()}</span>
                {lunar && (
                  <span className={`lunar-label ${lunar.isSpecial ? 'special' : ''}`}>{lunar.label}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* All-day & Holidays */}
        <div className="timegrid-allday" style={{ gridTemplateColumns }}>
          <div style={{ fontSize: 10, color: 'var(--ink-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 8 }}>
            ALL DAY
          </div>
          {days.map((d) => {
            const ymd = toYmd(d);
            const holidays = getHolidaysOnDate(ymd);
            const allDayEvs = rangeEvents.filter(
              (ev) => ev.all_day && ymd >= ev.start_at.slice(0, 10) && ymd <= (ev.end_at || ev.start_at).slice(0, 10)
            );
            return (
              <div key={ymd} className="timegrid-allday-cell">
                {holidays.map((h) => (
                  <div key={h.id} className="badge badge-holiday">
                    {h.name}
                  </div>
                ))}
                {allDayEvs.map((ev) => {
                  const color = ev._colorOverride || getTag(ev.tag_id)?.color || '#007AFF';
                  return (
                    <div
                      key={ev.id}
                      className={`cal-event-pill ${ev.is_done ? 'done' : ''}`}
                      style={{ background: hexToSoftBg(color, isDark), color: isDark ? '#f5f5f7' : color }}
                      onClick={() => openEventModal({ event: ev })}
                    >
                      <span className="cal-event-pill-title">{ev.title}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Scrollable Hour Grid */}
        <div className="timegrid-scroll" ref={scrollRef}>
          <div className="timegrid-body" style={{ gridTemplateColumns, height: gridHeight }}>
            {/* Hour labels */}
            <div className="timegrid-hours-col">
              {Array.from({ length: totalHours + 1 }, (_, i) => {
                const h = startHour + i;
                if (i === 0) return null;
                return (
                  <div
                    key={h}
                    className="timegrid-hour-label"
                    style={{ top: i * HOUR_HEIGHT }}
                  >
                    {formatHourLabel(h, settings.timeFormat)}
                  </div>
                );
              })}
            </div>

            {/* Day columns */}
            {days.map((d) => {
              const ymd = toYmd(d);
              const isToday = isSameDay(d, today);
              const timedEvents = rangeEvents.filter((ev) => {
                if (ev.all_day) return false;
                if (dragPreview && dragPreview.eventId === ev.id) {
                  return dragPreview.dateYmd === ymd;
                }
                return ev.start_at.slice(0, 10) === ymd;
              });

              return (
                <div
                  key={ymd}
                  data-day-ymd={ymd}
                  className={`timegrid-day-col ${isToday ? 'today-col' : ''} ${
                    dragOverCol === ymd ? 'drag-over-col' : ''
                  }`}
                  onDragOver={(e) => {
                    if (e.dataTransfer.types.includes('application/x-cadence-todo')) {
                      e.preventDefault();
                      setDragOverCol(ymd);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverCol === ymd) setDragOverCol(null);
                  }}
                  onDrop={(e) => void handleExternalDrop(e, ymd, e.currentTarget)}
                  onDoubleClick={(e) => {
                    const m = getYOffsetMins(e.clientY, e.currentTarget);
                    openEventModal({
                      defaultStart: `${ymd}T${minsToHHMM(m)}`,
                      defaultEnd: `${ymd}T${minsToHHMM(Math.min(23 * 60 + 59, m + 60))}`,
                    });
                  }}
                >
                  {Array.from({ length: totalHours }, (_, i) => (
                    <React.Fragment key={i}>
                      <div className="timegrid-hour-line" style={{ top: i * HOUR_HEIGHT }} />
                      <div className="timegrid-half-line" style={{ top: i * HOUR_HEIGHT + HOUR_HEIGHT / 2 }} />
                    </React.Fragment>
                  ))}

                  {isToday && nowTop >= 0 && nowTop <= gridHeight && (
                    <div className="now-indicator" style={{ top: nowTop }} />
                  )}

                  {timedEvents.map((ev) => {
                    const isPreview = dragPreview?.eventId === ev.id;
                    const sMins = isPreview ? dragPreview!.startMins : minutesSinceMidnight(ev.start_at);
                    const eMins = isPreview
                      ? dragPreview!.endMins
                      : Math.max(sMins + 20, minutesSinceMidnight(ev.end_at || ev.start_at));
                    const top = ((sMins - startHour * 60) / 60) * HOUR_HEIGHT;
                    const height = Math.max(22, ((eMins - sMins) / 60) * HOUR_HEIGHT);
                    const tag = getTag(ev.tag_id);
                    const color = ev._colorOverride || tag?.color || '#007AFF';
                    const done = Boolean(ev.is_done);

                    return (
                      <div
                        key={ev.id}
                        className={`timegrid-event ${done ? 'done' : ''} ${isPreview ? 'dragging' : ''}`}
                        style={{
                          top,
                          height,
                          background: hexToSoftBg(color, isDark),
                          color: isDark ? '#f5f5f7' : color,
                          borderLeft: `3px solid ${color}`,
                        }}
                        onPointerDown={(e) => handleEventPointerDown(e, ev, ymd, 'move')}
                        onClick={() => openEventModal({ event: ev })}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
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
                          <span className="te-title" style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {ev.title}
                          </span>
                        </div>
                        {settings.showDetails && height >= 36 && (
                          <div className="tabular" style={{ fontSize: 10.5, opacity: 0.78 }}>
                            {formatMinutesAsTime(sMins, settings.timeFormat)} – {formatMinutesAsTime(eMins, settings.timeFormat)}
                          </div>
                        )}
                        {settings.showDetails && height >= 56 && ev.location && (
                          <div style={{ fontSize: 10.5, opacity: 0.74, display: 'flex', alignItems: 'center', gap: 3, overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            <MapPin size={10} />
                            <span>{ev.location}</span>
                          </div>
                        )}
                        {!ev._readonly && (
                          <div
                            className="te-resize-handle"
                            onPointerDown={(e) => handleEventPointerDown(e, ev, ymd, 'resize')}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Day View Event Details Panel */}
      {mode === 'day' && settings.showDetails && (
        <aside
          style={{
            width: 260,
            borderLeft: '1px solid var(--line)',
            background: 'var(--bg-grouped)',
            overflowY: 'auto',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Details
          </div>
          {dayViewEvents.map((ev) => {
            const tag = getTag(ev.tag_id);
            const color = ev._colorOverride || tag?.color || '#007AFF';
            return (
              <div
                key={ev.id}
                className="surface"
                style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 5, cursor: 'pointer', borderRadius: 12 }}
                onClick={() => openEventModal({ event: ev })}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <span className="tag-dot" style={{ background: color }} />
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{ev.title}</span>
                </div>
                <div className="tabular" style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                  {ev.all_day
                    ? 'All Day'
                    : `${formatTime(ev.start_at.slice(11, 16), settings.timeFormat)} – ${formatTime(ev.end_at.slice(11, 16), settings.timeFormat)}`}
                </div>
                {ev.location && (
                  <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={11} />
                    {ev.location}
                  </div>
                )}
                {ev.notes && (
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)', whiteSpace: 'pre-wrap' }}>
                    {ev.notes}
                  </div>
                )}
              </div>
            );
          })}
        </aside>
      )}
    </div>
  );
};
