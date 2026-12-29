import React, { useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckSquare,
  Pin,
  Plus,
  Trash2,
} from 'lucide-react';
import { uid, usePlanner } from '../context/PlannerContext';
import type { BrainDump, TodoItem } from '../types/models';
import { formatDate, toYmd } from '../utils/date';

export const RightSidebar: React.FC = () => {
  const {
    todos,
    brainDumps,
    tags,
    settings,
    focusDate,
    getTag,
    saveTodo,
    deleteTodo,
    toggleTodoDone,
    saveBrainDump,
    deleteBrainDump,
    openEventModal,
  } = usePlanner();

  const [tab, setTab] = useState<'todo' | 'dump'>('todo');

  // To-Do form
  const [todoTitle, setTodoTitle] = useState('');
  const [todoTagId, setTodoTagId] = useState<string>('');
  const [todoDuration, setTodoDuration] = useState(60);
  const [todoPriority, setTodoPriority] = useState(1);
  const [todoDue, setTodoDue] = useState('');
  const [showTodoOptions, setShowTodoOptions] = useState(false);

  // Brain Dump form
  const [dumpText, setDumpText] = useState('');
  const [dumpTagId, setDumpTagId] = useState('');
  const [editingDumpId, setEditingDumpId] = useState<string | null>(null);
  const [editingDumpText, setEditingDumpText] = useState('');

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!todoTitle.trim()) return;
    const item: TodoItem = {
      id: uid(),
      title: todoTitle.trim(),
      notes: '',
      tag_id: todoTagId || tags[0]?.id || null,
      priority: todoPriority,
      due_date: todoDue || null,
      duration_mins: todoDuration || 60,
      is_done: 0,
      sort_order: todos.length,
      scheduled_event_id: null,
    };
    await saveTodo(item);
    setTodoTitle('');
    setTodoDue('');
    setShowTodoOptions(false);
  };

  const handleAddDump = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dumpText.trim()) return;
    const item: BrainDump = {
      id: uid(),
      content: dumpText.trim(),
      tag_id: dumpTagId || null,
      is_pinned: 0,
    };
    await saveBrainDump(item);
    setDumpText('');
  };

  const sortedTodos = [...todos].sort((a, b) => {
    if (Boolean(a.is_done) !== Boolean(b.is_done)) return a.is_done ? 1 : -1;
    if ((b.priority || 0) !== (a.priority || 0)) return (b.priority || 0) - (a.priority || 0);
    return 0;
  });

  const sortedDumps = [...brainDumps].sort((a, b) => {
    if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) return b.is_pinned ? 1 : -1;
    return (b.updated_at || '').localeCompare(a.updated_at || '');
  });

  const priorityColors = ['transparent', '#8E8E93', '#FF9500', '#FF3B30'];

  return (
    <aside className="right-panel">
      <div className="right-panel-tabs">
        <div className="segmented" style={{ width: '100%' }}>
          <button
            type="button"
            className={`segmented-btn ${tab === 'todo' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setTab('todo')}
          >
            To Do
          </button>
          <button
            type="button"
            className={`segmented-btn ${tab === 'dump' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setTab('dump')}
          >
            Brain Dump
          </button>
        </div>
      </div>

      {tab === 'todo' ? (
        <>
          <form
            onSubmit={handleAddTodo}
            style={{
              padding: '10px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                id="sidebar-todo-input"
                className="input"
                value={todoTitle}
                onChange={(e) => setTodoTitle(e.target.value)}
                onFocus={() => setShowTodoOptions(true)}
                aria-label="New task"
              />
              <button type="submit" className="btn btn-primary" style={{ padding: '0 10px' }} aria-label="Add task">
                <Plus size={15} />
              </button>
            </div>
            {showTodoOptions && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <select
                  className="select"
                  value={todoTagId || tags[0]?.id || ''}
                  onChange={(e) => setTodoTagId(e.target.value)}
                >
                  {tags.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.emoji} {t.name}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  value={todoPriority}
                  onChange={(e) => setTodoPriority(Number(e.target.value))}
                >
                  <option value={0}>None</option>
                  <option value={1}>Low</option>
                  <option value={2}>Medium</option>
                  <option value={3}>High</option>
                </select>
                <input
                  className="input tabular"
                  type="date"
                  value={todoDue}
                  onChange={(e) => setTodoDue(e.target.value)}
                />
                <select
                  className="select tabular"
                  value={todoDuration}
                  onChange={(e) => setTodoDuration(Number(e.target.value))}
                >
                  <option value={15}>15m</option>
                  <option value={30}>30m</option>
                  <option value={45}>45m</option>
                  <option value={60}>60m</option>
                  <option value={90}>90m</option>
                  <option value={120}>120m</option>
                </select>
              </div>
            )}
          </form>

          <div className="sidebar-body">
            {sortedTodos.map((todo) => {
              const tag = getTag(todo.tag_id);
              return (
                <div
                  key={todo.id}
                  className={`todo-item ${todo.is_done ? 'done' : ''}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-cadence-todo', JSON.stringify(todo));
                    e.dataTransfer.effectAllowed = 'copyMove';
                  }}
                >
                  <button
                    type="button"
                    className={`check-circle ${todo.is_done ? 'checked' : ''}`}
                    style={{
                      marginTop: 2,
                      borderColor: !todo.is_done && todo.priority >= 2 ? priorityColors[todo.priority] : undefined,
                    }}
                    onClick={() => void toggleTodoDone(todo.id)}
                    aria-label="Done"
                  >
                    {Boolean(todo.is_done) && <Check size={10} strokeWidth={3} />}
                  </button>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="todo-title" style={{ fontSize: 13, fontWeight: 500, wordBreak: 'break-word' }}>
                      {todo.title}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 6,
                        marginTop: 4,
                        fontSize: 11,
                        color: 'var(--ink-tertiary)',
                      }}
                    >
                      {tag && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <span className="tag-dot" style={{ width: 6, height: 6, background: tag.color }} />
                          {tag.name}
                        </span>
                      )}
                      <span className="tabular">{todo.duration_mins || 60}m</span>
                      {todo.due_date && (
                        <span className="tabular">{formatDate(todo.due_date, settings.dateFormat)}</span>
                      )}
                      {todo.scheduled_event_id && (
                        <span style={{ color: 'var(--accent)' }}>Scheduled</span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 24, height: 24 }}
                      onClick={() =>
                        openEventModal({
                          defaultStart: `${todo.due_date || toYmd(focusDate)}T09:00`,
                          defaultEnd: `${todo.due_date || toYmd(focusDate)}T10:00`,
                          event: {
                            id: uid(),
                            title: todo.title,
                            start_at: `${todo.due_date || toYmd(focusDate)}T09:00`,
                            end_at: `${todo.due_date || toYmd(focusDate)}T10:00`,
                            all_day: 0,
                            tag_id: todo.tag_id,
                            location: '',
                            notes: todo.notes || '',
                            is_done: 0,
                            source_type: 'todo',
                            source_id: todo.id,
                          },
                        })
                      }
                      aria-label="Schedule"
                    >
                      <CalendarPlus size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 24, height: 24 }}
                      onClick={() => void deleteTodo(todo.id)}
                      aria-label="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <form
            onSubmit={handleAddDump}
            style={{
              padding: '10px',
              borderBottom: '1px solid var(--line)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <textarea
              id="sidebar-dump-input"
              className="textarea"
              style={{ minHeight: 72 }}
              value={dumpText}
              onChange={(e) => setDumpText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  void handleAddDump(e);
                }
              }}
              aria-label="Brain dump"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
              <select
                className="select"
                style={{ width: 'auto', flex: 1 }}
                value={dumpTagId}
                onChange={(e) => setDumpTagId(e.target.value)}
              >
                <option value="">No Tag</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.emoji} {t.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-primary btn-sm" style={{ height: 32 }}>
                <Plus size={14} />
                Add
              </button>
            </div>
          </form>

          <div className="sidebar-body">
            {sortedDumps.map((dump) => {
              const tag = getTag(dump.tag_id);
              const isEditing = editingDumpId === dump.id;
              return (
                <div key={dump.id} className="dump-card">
                  {isEditing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <textarea
                        className="textarea"
                        value={editingDumpText}
                        onChange={(e) => setEditingDumpText(e.target.value)}
                        autoFocus
                      />
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingDumpId(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={async () => {
                            if (editingDumpText.trim()) {
                              await saveBrainDump({ ...dump, content: editingDumpText.trim() });
                            }
                            setEditingDumpId(null);
                          }}
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{ fontSize: 13, whiteSpace: 'pre-wrap', wordBreak: 'break-word', cursor: 'text' }}
                      onClick={() => {
                        setEditingDumpId(dump.id);
                        setEditingDumpText(dump.content);
                      }}
                    >
                      {dump.content}
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <div>
                      {tag && (
                        <span
                          className="badge"
                          style={{ background: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }}
                        >
                          <span className="tag-dot" style={{ width: 6, height: 6, background: tag.color }} />
                          {tag.name}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 2 }}>
                      <button
                        type="button"
                        className={`btn-icon ${dump.is_pinned ? 'active' : ''}`}
                        style={{ width: 24, height: 24 }}
                        onClick={() =>
                          void saveBrainDump({ ...dump, is_pinned: dump.is_pinned ? 0 : 1 })
                        }
                        aria-label="Pin"
                      >
                        <Pin size={12} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ width: 24, height: 24 }}
                        onClick={async () => {
                          await saveTodo({
                            id: uid(),
                            title: dump.content.split('\n')[0].slice(0, 120),
                            notes: dump.content,
                            tag_id: dump.tag_id || tags[0]?.id || null,
                            priority: 1,
                            due_date: null,
                            duration_mins: 60,
                            is_done: 0,
                            sort_order: todos.length,
                            scheduled_event_id: null,
                          });
                          await deleteBrainDump(dump.id);
                          setTab('todo');
                        }}
                        aria-label="Convert to task"
                      >
                        <CheckSquare size={12} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ width: 24, height: 24 }}
                        onClick={() => void deleteBrainDump(dump.id)}
                        aria-label="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </aside>
  );
};
