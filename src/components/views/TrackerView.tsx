import React, { useMemo, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { uid, usePlanner } from '../../context/PlannerContext';
import type { ProjectItem, Subtask } from '../../types/models';
import { formatDate } from '../../utils/date';

const STATUS_COLS: Array<{ id: ProjectItem['status']; label: string }> = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Done' },
];

export const TrackerView: React.FC = () => {
  const { projects, tags, semesters, units, settings, getTag, upsertItem, removeItem } = usePlanner();

  const [layout, setLayout] = useState<'board' | 'list'>('board');
  const [typeFilter, setTypeFilter] = useState<'all' | 'project' | 'assignment'>('all');
  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<'project' | 'assignment'>('assignment');
  const [status, setStatus] = useState<ProjectItem['status']>('backlog');
  const [priority, setPriority] = useState(2);
  const [dueDate, setDueDate] = useState('');
  const [tagId, setTagId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [progress, setProgress] = useState(0);
  const [description, setDescription] = useState('');
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtask, setNewSubtask] = useState('');

  const filtered = useMemo(() => {
    return projects.filter((p) => (typeFilter === 'all' ? true : p.type === typeFilter));
  }, [projects, typeFilter]);

  const parseSubtasks = (raw: string): Subtask[] => {
    try {
      return JSON.parse(raw || '[]');
    } catch {
      return [];
    }
  };

  const openModal = (item?: ProjectItem, presetStatus?: ProjectItem['status']) => {
    if (item) {
      setEditing(item);
      setTitle(item.title);
      setType(item.type);
      setStatus(item.status);
      setPriority(item.priority);
      setDueDate(item.due_date || '');
      setTagId(item.tag_id || '');
      setSemesterId(item.semester_id || '');
      setUnitId(item.unit_id || '');
      setProgress(item.progress || 0);
      setDescription(item.description || '');
      setSubtasks(parseSubtasks(item.subtasks_json));
    } else {
      setEditing(null);
      setTitle('');
      setType('assignment');
      setStatus(presetStatus || 'backlog');
      setPriority(2);
      setDueDate('');
      setTagId(tags[0]?.id || '');
      setSemesterId(semesters[0]?.id || '');
      setUnitId('');
      setProgress(0);
      setDescription('');
      setSubtasks([]);
    }
    setNewSubtask('');
    setModalOpen(true);
  };

  const saveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const computedProgress =
      subtasks.length > 0
        ? Math.round((subtasks.filter((s) => s.done).length / subtasks.length) * 100)
        : status === 'done'
        ? 100
        : progress;

    await upsertItem<ProjectItem>('projects', {
      id: editing?.id || uid(),
      title: title.trim(),
      type,
      status,
      priority,
      due_date: dueDate || null,
      tag_id: tagId || null,
      semester_id: semesterId || null,
      unit_id: unitId || null,
      progress: computedProgress,
      description: description.trim(),
      subtasks_json: JSON.stringify(subtasks),
      sort_order: editing?.sort_order ?? projects.length,
    });
    setModalOpen(false);
  };

  const handleDropCard = async (e: React.DragEvent, targetStatus: ProjectItem['status']) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    const item = projects.find((p) => p.id === id);
    if (!item || item.status === targetStatus) return;
    await upsertItem<ProjectItem>('projects', {
      ...item,
      status: targetStatus,
      progress: targetStatus === 'done' ? 100 : item.progress,
    });
  };

  const priorityLabel = ['', 'Low', 'Med', 'High'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="cal-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="segmented">
            {(['all', 'project', 'assignment'] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`segmented-btn ${typeFilter === t ? 'active' : ''}`}
                onClick={() => setTypeFilter(t)}
              >
                {t === 'all' ? 'All' : t === 'project' ? 'Projects' : 'Assignments'}
              </button>
            ))}
          </div>
          <div className="segmented">
            <button
              type="button"
              className={`segmented-btn ${layout === 'board' ? 'active' : ''}`}
              onClick={() => setLayout('board')}
            >
              Board
            </button>
            <button
              type="button"
              className={`segmented-btn ${layout === 'list' ? 'active' : ''}`}
              onClick={() => setLayout('list')}
            >
              List
            </button>
          </div>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal()}>
          <Plus size={14} />
          New
        </button>
      </div>

      <div className="main-scroll">
        {layout === 'board' ? (
          <div className="kanban-board">
            {STATUS_COLS.map((col) => {
              const items = filtered.filter((p) => p.status === col.id);
              return (
                <div
                  key={col.id}
                  className="kanban-col"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => void handleDropCard(e, col.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 4px' }}>
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-secondary)' }}>
                      {col.label}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span className="badge badge-week">{items.length}</span>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ width: 22, height: 22 }}
                        onClick={() => openModal(undefined, col.id)}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                  {items.map((p) => {
                    const tag = getTag(p.tag_id);
                    const unit = units.find((u) => u.id === p.unit_id);
                    const subs = parseSubtasks(p.subtasks_json);
                    return (
                      <div
                        key={p.id}
                        className="kanban-card"
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', p.id)}
                        onClick={() => openModal(p)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                          <span className="badge badge-week" style={{ textTransform: 'capitalize' }}>
                            {unit ? unit.code : p.type}
                          </span>
                          {p.priority >= 2 && (
                            <span
                              className="badge"
                              style={{
                                background: p.priority === 3 ? 'var(--danger-soft)' : 'var(--warning-soft)',
                                color: p.priority === 3 ? 'var(--danger)' : 'var(--warning)',
                              }}
                            >
                              {priorityLabel[p.priority]}
                            </span>
                          )}
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 13.5 }}>{p.title}</div>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{ width: `${p.progress}%`, background: tag?.color || 'var(--accent)' }}
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                          <span className="tabular">
                            {p.due_date ? formatDate(p.due_date, settings.dateFormat) : '—'}
                          </span>
                          <span className="tabular">
                            {subs.length > 0
                              ? `${subs.filter((s) => s.done).length}/${subs.length}`
                              : `${p.progress}%`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ padding: '18px 24px', maxWidth: 1000, margin: '0 auto' }}>
            <div className="surface-grouped">
              {filtered.map((p) => {
                const tag = getTag(p.tag_id);
                const unit = units.find((u) => u.id === p.unit_id);
                return (
                  <div
                    key={p.id}
                    className="setting-row"
                    style={{ cursor: 'pointer' }}
                    onClick={() => openModal(p)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                      <span className="tag-dot" style={{ background: tag?.color || 'var(--accent)' }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600 }}>{p.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                          {unit ? `${unit.code} · ` : ''}
                          {p.type} · {STATUS_COLS.find((c) => c.id === p.status)?.label}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ width: 90 }}>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${p.progress}%` }} />
                        </div>
                      </div>
                      <span className="tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)', width: 34, textAlign: 'right' }}>
                        {p.progress}%
                      </span>
                      <span className="tabular" style={{ fontSize: 12, color: 'var(--ink-tertiary)', width: 90, textAlign: 'right' }}>
                        {p.due_date ? formatDate(p.due_date, settings.dateFormat) : '—'}
                      </span>
                    </div>
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <div className="setting-row" style={{ color: 'var(--ink-tertiary)' }}>—</div>
              )}
            </div>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Item' : 'New Item'}</h2>
              <button type="button" className="btn-icon" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={saveModal} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label className="field">
                <span className="field-label">Title</span>
                <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
              </label>

              <div className="field-row">
                <label className="field">
                  <span className="field-label">Type</span>
                  <select className="select" value={type} onChange={(e) => setType(e.target.value as 'project' | 'assignment')}>
                    <option value="project">Project</option>
                    <option value="assignment">Assignment</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Status</span>
                  <select className="select" value={status} onChange={(e) => setStatus(e.target.value as ProjectItem['status'])}>
                    {STATUS_COLS.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span className="field-label">Due</span>
                  <input className="input tabular" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-label">Priority</span>
                  <select className="select" value={priority} onChange={(e) => setPriority(Number(e.target.value))}>
                    <option value={1}>Low</option>
                    <option value={2}>Medium</option>
                    <option value={3}>High</option>
                  </select>
                </label>
              </div>

              <div className="field-row">
                <label className="field">
                  <span className="field-label">Tag</span>
                  <select className="select" value={tagId} onChange={(e) => setTagId(e.target.value)}>
                    <option value="">None</option>
                    {tags.map((t) => (
                      <option key={t.id} value={t.id}>{t.emoji} {t.name}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Unit</span>
                  <select className="select" value={unitId} onChange={(e) => setUnitId(e.target.value)}>
                    <option value="">None</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>{u.code} · {u.name}</option>
                    ))}
                  </select>
                </label>
              </div>

              {subtasks.length === 0 && (
                <label className="field">
                  <span className="field-label">Progress ({progress}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={progress}
                    onChange={(e) => setProgress(Number(e.target.value))}
                  />
                </label>
              )}

              <div className="field">
                <span className="field-label">Subtasks</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {subtasks.map((st) => (
                    <div key={st.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        className={`check-circle ${st.done ? 'checked' : ''}`}
                        onClick={() =>
                          setSubtasks((prev) =>
                            prev.map((x) => (x.id === st.id ? { ...x, done: !x.done } : x))
                          )
                        }
                      >
                        {st.done && <Check size={10} strokeWidth={3} />}
                      </button>
                      <span style={{ flex: 1, fontSize: 13, textDecoration: st.done ? 'line-through' : 'none' }}>
                        {st.title}
                      </span>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ width: 22, height: 22 }}
                        onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== st.id))}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="input"
                      value={newSubtask}
                      onChange={(e) => setNewSubtask(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newSubtask.trim()) {
                          e.preventDefault();
                          setSubtasks((prev) => [...prev, { id: uid(), title: newSubtask.trim(), done: false }]);
                          setNewSubtask('');
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ height: 32 }}
                      onClick={() => {
                        if (!newSubtask.trim()) return;
                        setSubtasks((prev) => [...prev, { id: uid(), title: newSubtask.trim(), done: false }]);
                        setNewSubtask('');
                      }}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              </div>

              <label className="field">
                <span className="field-label">Notes</span>
                <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
              </label>

              <div className="modal-footer">
                <div>
                  {editing && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={async () => {
                        await removeItem('projects', editing.id);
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
