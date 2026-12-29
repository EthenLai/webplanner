import React, { useState } from 'react';
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  FolderKanban,
  Grid3X3,
  LayoutDashboard,
  Link2,
  Moon,
  PanelLeft,
  PanelRight,
  Plus,
  Redo2,
  Settings,
  Sun,
  Undo2,
  Activity,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import type { ViewId } from '../types/models';
import {
  addDays,
  addMonths,
  getSemesterWeekLabel,
  MONTH_NAMES,
  toYmd,
} from '../utils/date';
import { RightSidebar } from './RightSidebar';

interface AppShellProps {
  children: React.ReactNode;
}

const CALENDAR_VIEWS: Array<{ id: ViewId; label: string; icon: React.ReactNode }> = [
  { id: 'day', label: 'Day', icon: <Calendar size={15} /> },
  { id: 'week', label: 'Week', icon: <CalendarRange size={15} /> },
  { id: 'month', label: 'Month', icon: <CalendarDays size={15} /> },
  { id: 'multiweek', label: 'Multi-Week', icon: <CalendarRange size={15} /> },
  { id: 'year', label: 'Year', icon: <Grid3X3 size={15} /> },
];

const PLANNER_VIEWS: Array<{ id: ViewId; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={15} /> },
  { id: 'tracker', label: 'Tracker', icon: <FolderKanban size={15} /> },
  { id: 'habits', label: 'Habits', icon: <Activity size={15} /> },
  { id: 'countdown', label: 'Countdown', icon: <Clock size={15} /> },
];

const SYSTEM_VIEWS: Array<{ id: ViewId; label: string; icon: React.ReactNode }> = [
  { id: 'share', label: 'Share', icon: <Link2 size={15} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={15} /> },
];

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    activeView,
    setActiveView,
    focusDate,
    setFocusDate,
    settings,
    updateSettings,
    theme,
    tags,
    upsertItem,
    semesters,
    todos,
    canUndo,
    canRedo,
    undo,
    redo,
    openEventModal,
  } = usePlanner();

  const [leftOpen, setLeftOpen] = useState(() => window.innerWidth > 860);
  const [rightOpen, setRightOpen] = useState(() => window.innerWidth > 1080);

  const isCalendarView = ['day', 'week', 'month', 'multiweek', 'year'].includes(activeView);
  const activeTodoCount = todos.filter((t) => !t.is_done).length;
  const semLabel = getSemesterWeekLabel(focusDate, semesters);

  const navigatePeriod = (dir: -1 | 1) => {
    if (activeView === 'day') setFocusDate(addDays(focusDate, dir));
    else if (activeView === 'week') setFocusDate(addDays(focusDate, dir * 7));
    else if (activeView === 'multiweek')
      setFocusDate(addDays(focusDate, dir * 7 * Math.max(2, settings.multiWeekCount || 3)));
    else if (activeView === 'year')
      setFocusDate(new Date(focusDate.getFullYear() + dir, focusDate.getMonth(), 1));
    else setFocusDate(addMonths(focusDate, dir));
  };

  const getHeaderTitle = () => {
    if (activeView === 'year') return String(focusDate.getFullYear());
    if (activeView === 'day') {
      return `${MONTH_NAMES[focusDate.getMonth()]} ${focusDate.getDate()}, ${focusDate.getFullYear()}`;
    }
    if (isCalendarView) {
      return `${MONTH_NAMES[focusDate.getMonth()]} ${focusDate.getFullYear()}`;
    }
    const all = [...PLANNER_VIEWS, ...SYSTEM_VIEWS];
    return all.find((v) => v.id === activeView)?.label || '';
  };

  const cycleAppearance = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    void updateSettings({ appearance: next });
  };

  return (
    <div
      className={`app-shell ${!leftOpen ? 'no-left-nav' : ''} ${!rightOpen ? 'no-right-panel' : ''}`}
    >
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn-icon"
            onClick={() => setLeftOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            <PanelLeft size={17} />
          </button>
          <div className="brand-mark">
            <div className="brand-dot">C</div>
            <span>Cadence</span>
          </div>
          {isCalendarView && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 8 }}>
              <button type="button" className="btn-icon" onClick={() => navigatePeriod(-1)} aria-label="Previous">
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setFocusDate(new Date())}
              >
                Today
              </button>
              <button type="button" className="btn-icon" onClick={() => navigatePeriod(1)} aria-label="Next">
                <ChevronRight size={16} />
              </button>
            </div>
          )}
          <span className="nav-title" style={{ marginLeft: 6 }}>
            {getHeaderTitle()}
          </span>
          {isCalendarView && semLabel && <span className="badge badge-sem">{semLabel}</span>}
        </div>

        <div className="topbar-center">
          {isCalendarView && (
            <div className="segmented">
              {CALENDAR_VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={`segmented-btn ${activeView === v.id ? 'active' : ''}`}
                  onClick={() => setActiveView(v.id)}
                >
                  {v.id === 'multiweek' ? `${settings.multiWeekCount || 3}W` : v.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="topbar-right">
          {activeView === 'week' && (
            <button
              type="button"
              className={`btn btn-sm ${settings.hideWeekend ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => void updateSettings({ hideWeekend: !settings.hideWeekend })}
            >
              5-Day
            </button>
          )}
          <button
            type="button"
            className="btn-icon"
            disabled={!canUndo}
            onClick={() => void undo()}
            aria-label="Undo"
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            className="btn-icon"
            disabled={!canRedo}
            onClick={() => void redo()}
            aria-label="Redo"
          >
            <Redo2 size={15} />
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              openEventModal({
                defaultStart: `${toYmd(focusDate)}T09:00`,
                defaultEnd: `${toYmd(focusDate)}T10:00`,
              })
            }
            aria-label="New event"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={cycleAppearance}
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          </button>
          <button
            type="button"
            className={`btn-icon ${rightOpen ? 'active' : ''}`}
            onClick={() => setRightOpen((v) => !v)}
            aria-label="Toggle sidebar"
          >
            <PanelRight size={17} />
          </button>
        </div>
      </header>

      {leftOpen && (
        <nav className="left-nav">
          <div className="nav-group">
            <button
              type="button"
              className={`nav-item ${activeView === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveView('dashboard')}
            >
              <LayoutDashboard size={15} />
              <span>Dashboard</span>
            </button>
          </div>

          <div className="nav-group">
            <div className="nav-group-label">Calendar</div>
            {CALENDAR_VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`nav-item ${activeView === v.id ? 'active' : ''}`}
                onClick={() => setActiveView(v.id)}
              >
                {v.icon}
                <span>{v.label}</span>
              </button>
            ))}
          </div>

          <div className="nav-group">
            <div className="nav-group-label">Plan</div>
            {PLANNER_VIEWS.slice(1).map((v) => (
              <button
                key={v.id}
                type="button"
                className={`nav-item ${activeView === v.id ? 'active' : ''}`}
                onClick={() => setActiveView(v.id)}
              >
                {v.icon}
                <span>{v.label}</span>
                {v.id === 'tracker' && activeTodoCount > 0 ? null : null}
              </button>
            ))}
          </div>

          <div className="nav-group">
            <div className="nav-group-label">Tags</div>
            {tags.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tag-row ${!t.is_visible ? 'hidden-tag' : ''}`}
                onClick={() =>
                  void upsertItem('tags', { ...t, is_visible: t.is_visible ? 0 : 1 })
                }
              >
                <span className="tag-dot" style={{ background: t.color }} />
                <span>{t.emoji}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {t.name}
                </span>
              </button>
            ))}
          </div>

          <div className="nav-group" style={{ marginTop: 'auto' }}>
            {SYSTEM_VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`nav-item ${activeView === v.id ? 'active' : ''}`}
                onClick={() => setActiveView(v.id)}
              >
                {v.icon}
                <span>{v.label}</span>
              </button>
            ))}
          </div>
        </nav>
      )}

      <main className="main-stage">{children}</main>

      {rightOpen && <RightSidebar />}
    </div>
  );
};
