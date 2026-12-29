import React from 'react';
import { Undo2 } from 'lucide-react';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { AuthView } from './components/AuthView';
import { AppShell } from './components/AppShell';
import { EventModal } from './components/EventModal';
import { PublicLinkHubPage, PublicSharePage } from './components/PublicPages';
import { DashboardView } from './components/views/DashboardView';
import { MonthGridView } from './components/views/MonthGridView';
import { TimeGridView } from './components/views/TimeGridView';
import { YearView } from './components/views/YearView';
import { TrackerView } from './components/views/TrackerView';
import { HabitTrackerView } from './components/views/HabitTrackerView';
import { CountdownView } from './components/views/CountdownView';
import { ShareManagerView } from './components/views/ShareManagerView';
import { SettingsView } from './components/views/SettingsView';

const Workspace: React.FC = () => {
  const { user, authLoading, activeView, toast, undo } = usePlanner();

  if (authLoading) {
    return (
      <div className="auth-page">
        <div className="auth-logo" style={{ opacity: 0.85 }}>C</div>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView />;
      case 'day':
        return <TimeGridView mode="day" />;
      case 'week':
        return <TimeGridView mode="week" />;
      case 'month':
        return <MonthGridView mode="month" />;
      case 'multiweek':
        return <MonthGridView mode="multiweek" />;
      case 'year':
        return <YearView />;
      case 'tracker':
        return <TrackerView />;
      case 'habits':
        return <HabitTrackerView />;
      case 'countdown':
        return <CountdownView />;
      case 'share':
        return <ShareManagerView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <MonthGridView mode="month" />;
    }
  };

  return (
    <>
      <AppShell>{renderView()}</AppShell>
      <EventModal />
      {toast && (
        <div className="toast-container">
          <div className="toast-item">
            <span>{toast.text}</span>
            {toast.canUndo && (
              <button
                type="button"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  color: 'var(--accent)',
                  fontWeight: 600,
                }}
                onClick={() => void undo()}
              >
                <Undo2 size={13} />
                Undo
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export function App() {
  const path = window.location.pathname;
  const shareMatch = path.match(/^\/s\/([^/]+)\/?$/);
  if (shareMatch) {
    return <PublicSharePage slug={decodeURIComponent(shareMatch[1])} />;
  }
  const hubMatch = path.match(/^\/l\/([^/]+)\/?$/);
  if (hubMatch) {
    return <PublicLinkHubPage slug={decodeURIComponent(hubMatch[1])} />;
  }

  return (
    <PlannerProvider>
      <Workspace />
    </PlannerProvider>
  );
}

export default App;
