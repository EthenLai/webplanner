import React, { useMemo, useState } from 'react';
import { Check, Flame, Plus, Trash2, X } from 'lucide-react';
import { uid, usePlanner } from '../../context/PlannerContext';
import type { Habit } from '../../types/models';
import { addDays, COLOR_PALETTE, toYmd } from '../../utils/date';

const HEAT_WEEKS = 30;

export const HabitTrackerView: React.FC = () => {
  const { habits, habitLogs, upsertItem, removeItem, toggleHabitLog } = usePlanner();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('✨');
  const [color, setColor] = useState('#34C759');
  const [target, setTarget] = useState(7);

  const today = new Date();
  const todayYmd = toYmd(today);

  const heatmapDates = useMemo(() => {
    const total = HEAT_WEEKS * 7;
    const start = addDays(today, -(total - 1));
    const cols: string[][] = [];
    let col: string[] = [];
    for (let i = 0; i < total; i++) {
      col.push(toYmd(addDays(start, i)));
      if (col.length === 7) {
        cols.push(col);
        col = [];
      }
    }
    return cols;
  }, [todayYmd]);

  const combinedMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of habitLogs) {
      m.set(l.log_date, (m.get(l.log_date) || 0) + l.count);
    }
    return m;
  }, [habitLogs]);

  const getStreak = (habitId: string) => {
    const set = new Set(
      habitLogs.filter((l) => l.habit_id === habitId && l.count > 0).map((l) => l.log_date)
    );
    let streak = 0;
    let cursor = today;
    if (!set.has(toYmd(cursor))) {
      cursor = addDays(cursor, -1);
    }
    while (set.has(toYmd(cursor))) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  };

  const openModal = (h?: Habit) => {
    if (h) {
      setEditing(h);
      setName(h.name);
      setEmoji(h.emoji);
      setColor(h.color);
      setTarget(h.target_per_week);
    } else {
      setEditing(null);
      setName('');
      setEmoji('🔥');
      setColor('#34C759');
      setTarget(7);
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await upsertItem<Habit>('habits', {
      id: editing?.id || uid(),
      name: name.trim(),
      emoji: emoji.trim() || '✨',
      color,
      target_per_week: target,
      archived: 0,
    });
    setModalOpen(false);
  };

  const combinedColor = (count: number) => {
    if (count <= 0) return 'var(--heat-0)';
    if (count === 1) return 'var(--heat-1)';
    if (count === 2) return 'var(--heat-2)';
    if (count === 3) return 'var(--heat-3)';
    return 'var(--heat-4)';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="cal-toolbar">
        <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink-secondary)' }}>
          {habits.length} Habits
        </span>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal()}>
          <Plus size={14} />
          New
        </button>
      </div>

      <div className="main-scroll">
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 1080, margin: '0 auto' }}>
          {/* Combined Heatmap */}
          <div className="surface panel-card">
            <div className="panel-header">
              <h2 className="panel-title">Activity</h2>
              <span className="tabular" style={{ fontSize: 12, color: 'var(--ink-tertiary)' }}>
                {habitLogs.length} logs
              </span>
            </div>
            <div className="heatmap-grid">
              {heatmapDates.map((col, ci) => (
                <div key={ci} className="heatmap-col">
                  {col.map((ymd) => {
                    const c = combinedMap.get(ymd) || 0;
                    return (
                      <div
                        key={ymd}
                        className="heatmap-cell"
                        style={{ background: combinedColor(c) }}
                        title={`${ymd}: ${c}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Individual Habit Cards */}
          {habits.map((h) => {
            const doneToday = habitLogs.some(
              (l) => l.habit_id === h.id && l.log_date === todayYmd && l.count > 0
            );
            const streak = getStreak(h.id);
            const total = habitLogs.filter((l) => l.habit_id === h.id && l.count > 0).length;
            const logSet = new Set(
              habitLogs.filter((l) => l.habit_id === h.id && l.count > 0).map((l) => l.log_date)
            );
            return (
              <div key={h.id} className="surface panel-card">
                <div className="panel-header">
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
                    onClick={() => openModal(h)}
                  >
                    <span style={{ fontSize: 20 }}>{h.emoji}</span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14.5 }}>{h.name}</div>
                      <div className="tabular" style={{ fontSize: 11.5, color: 'var(--ink-tertiary)', display: 'flex', gap: 10 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Flame size={11} style={{ color: h.color }} /> {streak}d
                        </span>
                        <span>{total} total</span>
                        <span>{h.target_per_week}/wk</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${doneToday ? 'btn-primary' : 'btn-secondary'}`}
                    style={doneToday ? { background: h.color, color: '#fff' } : undefined}
                    onClick={() => void toggleHabitLog(h.id, todayYmd)}
                  >
                    {doneToday && <Check size={13} strokeWidth={3} />}
                    {doneToday ? 'Done' : 'Check In'}
                  </button>
                </div>

                <div className="heatmap-grid">
                  {heatmapDates.map((col, ci) => (
                    <div key={ci} className="heatmap-col">
                      {col.map((ymd) => {
                        const active = logSet.has(ymd);
                        return (
                          <button
                            key={ymd}
                            type="button"
                            className="heatmap-cell"
                            style={{ background: active ? h.color : 'var(--heat-0)' }}
                            title={ymd}
                            onClick={() => void toggleHabitLog(h.id, ymd)}
                            aria-label={ymd}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Habit' : 'New Habit'}</h2>
              <button type="button" className="btn-icon" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field-row" style={{ gridTemplateColumns: '72px 1fr' }}>
                <label className="field">
                  <span className="field-label">Icon</span>
                  <input className="input" style={{ textAlign: 'center' }} value={emoji} onChange={(e) => setEmoji(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-label">Name</span>
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
                </label>
              </div>
              <label className="field">
                <span className="field-label">Target / Week</span>
                <input className="input tabular" type="number" min={1} max={7} value={target} onChange={(e) => setTarget(Number(e.target.value))} />
              </label>
              <div className="field">
                <span className="field-label">Color</span>
                <div className="swatch-row">
                  {COLOR_PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`swatch-btn ${color === c ? 'selected' : ''}`}
                      style={{ background: c }}
                      onClick={() => setColor(c)}
                    />
                  ))}
                </div>
              </div>
              <div className="modal-footer">
                <div>
                  {editing && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={async () => {
                        await removeItem('habits', editing.id);
                        setModalOpen(false);
                      }}
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">Save</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
