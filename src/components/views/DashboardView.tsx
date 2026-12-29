import React, { useMemo } from 'react';
import { ArrowRight, Check, Flame, MapPin } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import {
  addDays,
  diffDaysFromToday,
  formatDate,
  formatTime,
  getSemesterWeekLabel,
  hexToSoftBg,
  toYmd,
} from '../../utils/date';
import { getLunarInfo, lunarToNextSolarYmd } from '../../utils/lunar';

export const DashboardView: React.FC = () => {
  const {
    theme,
    settings,
    setActiveView,
    todos,
    projects,
    habits,
    habitLogs,
    countdowns,
    semesters,
    getTag,
    getCalendarEventsForRange,
    toggleEventDone,
    toggleHabitLog,
    openEventModal,
  } = usePlanner();

  const isDark = theme === 'dark';
  const today = new Date();
  const todayYmd = toYmd(today);
  const weekAheadYmd = toYmd(addDays(today, 7));

  const todayEvents = useMemo(
    () => getCalendarEventsForRange(todayYmd, todayYmd),
    [getCalendarEventsForRange, todayYmd]
  );

  const upcomingEvents = useMemo(
    () =>
      getCalendarEventsForRange(toYmd(addDays(today, 1)), weekAheadYmd).slice(0, 6),
    [getCalendarEventsForRange, today, weekAheadYmd]
  );

  const pendingTodos = todos.filter((t) => !t.is_done).length;
  const activeProjects = projects.filter((p) => p.status !== 'done').slice(0, 4);
  const semWeek = getSemesterWeekLabel(today, semesters);
  const lunar = settings.showAlternativeCalendar ? getLunarInfo(today) : null;

  const pinnedCountdowns = useMemo(() => {
    const sorted = [...countdowns].sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned));
    return sorted.slice(0, 3).map((c) => {
      const target = c.is_lunar ? lunarToNextSolarYmd(c.target_date) : c.target_date;
      const diff = diffDaysFromToday(target, Boolean(c.repeat_yearly) && !c.is_lunar);
      return { ...c, diff };
    });
  }, [countdowns]);

  // Last 14 weeks mini combined heatmap
  const miniHeatmapCols = useMemo(() => {
    const logCounts = new Map<string, number>();
    for (const l of habitLogs) {
      logCounts.set(l.log_date, (logCounts.get(l.log_date) || 0) + (l.count || 0));
    }
    const cols: Array<Array<{ ymd: string; count: number }>> = [];
    const totalDays = 14 * 7;
    const start = addDays(today, -(totalDays - 1));
    let curCol: Array<{ ymd: string; count: number }> = [];
    for (let i = 0; i < totalDays; i++) {
      const d = addDays(start, i);
      const ymd = toYmd(d);
      curCol.push({ ymd, count: logCounts.get(ymd) || 0 });
      if (curCol.length === 7) {
        cols.push(curCol);
        curCol = [];
      }
    }
    return cols;
  }, [habitLogs, today]);

  const heatLevel = (count: number) => {
    if (count <= 0) return 'var(--heat-0)';
    if (count === 1) return 'var(--heat-1)';
    if (count === 2) return 'var(--heat-2)';
    if (count === 3) return 'var(--heat-3)';
    return 'var(--heat-4)';
  };

  const todayHabitsDone = habits.filter((h) =>
    habitLogs.some((l) => l.habit_id === h.id && l.log_date === todayYmd && l.count > 0)
  ).length;

  return (
    <div className="main-scroll">
      <div className="dashboard-grid">
        {/* Top Header */}
        <div className="col-span-12" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: '-0.03em' }}>
              {formatDate(todayYmd, settings.dateFormat)}
            </h1>
            {lunar && (
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>
                {lunar.fullLabel}
              </div>
            )}
          </div>
          {semWeek && <span className="badge badge-sem" style={{ fontSize: 12, padding: '4px 10px' }}>{semWeek}</span>}
        </div>

        {/* Stat Row */}
        <div className="surface stat-card col-span-3">
          <span className="stat-label">Today</span>
          <span className="stat-value">{todayEvents.length}</span>
        </div>
        <div className="surface stat-card col-span-3">
          <span className="stat-label">To Do</span>
          <span className="stat-value">{pendingTodos}</span>
        </div>
        <div className="surface stat-card col-span-3">
          <span className="stat-label">Habits</span>
          <span className="stat-value">
            {todayHabitsDone}/{habits.length}
          </span>
        </div>
        <div className="surface stat-card col-span-3">
          <span className="stat-label">Projects</span>
          <span className="stat-value">{projects.filter((p) => p.status !== 'done').length}</span>
        </div>

        {/* Today Agenda */}
        <div className="surface panel-card col-span-7">
          <div className="panel-header">
            <h2 className="panel-title">Today</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveView('day')}>
              <ArrowRight size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {todayEvents.map((ev) => {
              const color = ev._colorOverride || getTag(ev.tag_id)?.color || '#007AFF';
              const done = Boolean(ev.is_done);
              return (
                <div
                  key={ev.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: hexToSoftBg(color, isDark),
                    cursor: 'pointer',
                    opacity: done ? 0.52 : 1,
                  }}
                  onClick={() => openEventModal({ event: ev })}
                >
                  {!ev._readonly ? (
                    <button
                      type="button"
                      className={`check-square ${done ? 'checked' : ''}`}
                      style={{ color }}
                      onClick={(e) => {
                        e.stopPropagation();
                        void toggleEventDone(ev.id);
                      }}
                    >
                      {done && <Check size={9} strokeWidth={3.5} />}
                    </button>
                  ) : (
                    <span className="tag-dot" style={{ background: color }} />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5, textDecoration: done ? 'line-through' : 'none' }}>
                      {ev.title}
                    </div>
                    {ev.location && (
                      <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={11} />
                        {ev.location}
                      </div>
                    )}
                  </div>
                  <span className="tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                    {ev.all_day ? 'All Day' : formatTime(ev.start_at.slice(11, 16), settings.timeFormat)}
                  </span>
                </div>
              );
            })}
            {todayEvents.length === 0 && (
              <div style={{ color: 'var(--ink-tertiary)', fontSize: 13, padding: '8px 0' }}>—</div>
            )}
          </div>
        </div>

        {/* Countdowns */}
        <div className="surface panel-card col-span-5">
          <div className="panel-header">
            <h2 className="panel-title">Countdown</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveView('countdown')}>
              <ArrowRight size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pinnedCountdowns.map((c) => (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-grouped)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 20 }}>{c.emoji}</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{c.title}</div>
                    <div className="tabular" style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                      {formatDate(c.target_date, settings.dateFormat)}
                    </div>
                  </div>
                </div>
                <div className="tabular" style={{ fontSize: 20, fontWeight: 700, color: c.color }}>
                  {c.diff === 0 ? 'TODAY' : c.diff > 0 ? `D-${c.diff}` : `D+${Math.abs(c.diff)}`}
                </div>
              </div>
            ))}
            {pinnedCountdowns.length === 0 && (
              <div style={{ color: 'var(--ink-tertiary)', fontSize: 13, padding: '8px 0' }}>—</div>
            )}
          </div>
        </div>

        {/* Habits */}
        <div className="surface panel-card col-span-6">
          <div className="panel-header">
            <h2 className="panel-title">Habits</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveView('habits')}>
              <ArrowRight size={14} />
            </button>
          </div>
          <div className="heatmap-grid">
            {miniHeatmapCols.map((col, ci) => (
              <div key={ci} className="heatmap-col">
                {col.map((cell) => (
                  <div
                    key={cell.ymd}
                    className="heatmap-cell"
                    style={{ background: heatLevel(cell.count) }}
                    title={`${cell.ymd}: ${cell.count}`}
                  />
                ))}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {habits.slice(0, 6).map((h) => {
              const checked = habitLogs.some(
                (l) => l.habit_id === h.id && l.log_date === todayYmd && l.count > 0
              );
              return (
                <button
                  key={h.id}
                  type="button"
                  className={`btn btn-sm ${checked ? 'btn-primary' : 'btn-secondary'}`}
                  style={checked ? { background: h.color, color: '#fff' } : undefined}
                  onClick={() => void toggleHabitLog(h.id, todayYmd)}
                >
                  <span>{h.emoji}</span>
                  <span>{h.name}</span>
                  {checked && <Flame size={12} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Projects */}
        <div className="surface panel-card col-span-6">
          <div className="panel-header">
            <h2 className="panel-title">Tracker</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveView('tracker')}>
              <ArrowRight size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {activeProjects.map((p) => (
              <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ fontWeight: 500 }}>{p.title}</span>
                  <span className="tabular" style={{ color: 'var(--ink-secondary)' }}>{p.progress}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${p.progress}%` }} />
                </div>
              </div>
            ))}
            {activeProjects.length === 0 && (
              <div style={{ color: 'var(--ink-tertiary)', fontSize: 13, padding: '8px 0' }}>—</div>
            )}
          </div>
        </div>

        {/* Upcoming */}
        <div className="surface panel-card col-span-12">
          <div className="panel-header">
            <h2 className="panel-title">Upcoming</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActiveView('week')}>
              <ArrowRight size={14} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
            {upcomingEvents.map((ev) => {
              const color = ev._colorOverride || getTag(ev.tag_id)?.color || '#007AFF';
              return (
                <div
                  key={ev.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'var(--bg-grouped)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                  }}
                  onClick={() => openEventModal({ event: ev })}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span className="tag-dot" style={{ background: color }} />
                    <span style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {ev.title}
                    </span>
                  </div>
                  <span className="tabular" style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                    {formatDate(ev.start_at.slice(0, 10), settings.dateFormat)}
                    {!ev.all_day && ev.start_at.includes('T') && ` · ${formatTime(ev.start_at.slice(11, 16), settings.timeFormat)}`}
                  </span>
                </div>
              );
            })}
            {upcomingEvents.length === 0 && (
              <div style={{ color: 'var(--ink-tertiary)', fontSize: 13 }}>—</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
