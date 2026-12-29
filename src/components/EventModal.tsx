import React, { useEffect, useState } from 'react';
import { CalendarOff, Check, MapPin, Trash2, X } from 'lucide-react';
import { uid, usePlanner } from '../context/PlannerContext';
import type { PlannerEvent } from '../types/models';
import { formatDate, formatTime, toYmd } from '../utils/date';

export const EventModal: React.FC = () => {
  const {
    eventModal,
    closeEventModal,
    tags,
    saveEvent,
    deleteEvent,
    cancelClassOccurrence,
    classSessions,
    settings,
    focusDate,
  } = usePlanner();

  const ev = eventModal.event;
  const isReadonly = Boolean(ev?._readonly);
  const isClass = ev?.source_type === 'class';

  const [title, setTitle] = useState('');
  const [allDay, setAllDay] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('10:00');
  const [tagId, setTagId] = useState<string>('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [isDone, setIsDone] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    if (!eventModal.open) return;
    if (ev) {
      setTitle(ev.title);
      const ad = Boolean(ev.all_day);
      setAllDay(ad);
      setStartDate(ev.start_at.slice(0, 10));
      setStartTime(ev.start_at.includes('T') ? ev.start_at.slice(11, 16) : '09:00');
      setEndDate((ev.end_at || ev.start_at).slice(0, 10));
      setEndTime(ev.end_at?.includes('T') ? ev.end_at.slice(11, 16) : '10:00');
      setTagId(ev.tag_id || tags[0]?.id || '');
      setLocation(ev.location || '');
      setNotes(ev.notes || '');
      setIsDone(Boolean(ev.is_done));
      setCancelReason('');
    } else {
      const defStart = eventModal.defaultStart || `${toYmd(focusDate)}T09:00`;
      const defEnd = eventModal.defaultEnd || `${toYmd(focusDate)}T10:00`;
      const ad = Boolean(eventModal.defaultAllDay);
      setTitle('');
      setAllDay(ad);
      setStartDate(defStart.slice(0, 10));
      setStartTime(defStart.includes('T') ? defStart.slice(11, 16) : '09:00');
      setEndDate(defEnd.slice(0, 10));
      setEndTime(defEnd.includes('T') ? defEnd.slice(11, 16) : '10:00');
      setTagId(tags[0]?.id || '');
      setLocation('');
      setNotes('');
      setIsDone(false);
      setCancelReason('');
    }
  }, [eventModal, ev, tags, focusDate]);

  if (!eventModal.open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isReadonly) return;
    const sAt = allDay ? startDate : `${startDate}T${startTime}`;
    let eAt = allDay ? endDate || startDate : `${endDate || startDate}T${endTime}`;
    if (!allDay && eAt <= sAt) {
      eAt = `${startDate}T${startTime}`;
    }
    const payload: PlannerEvent = {
      id: ev?.id || uid(),
      title: title.trim(),
      start_at: sAt,
      end_at: eAt,
      all_day: allDay ? 1 : 0,
      tag_id: tagId || null,
      location: location.trim(),
      notes: notes.trim(),
      is_done: isDone ? 1 : 0,
      source_type: ev?.source_type || 'manual',
      source_id: ev?.source_id ?? null,
    };
    await saveEvent(payload);
    closeEventModal();
  };

  const handleCancelClass = async () => {
    if (!ev?._classSessionId || !ev._classDate) return;
    const session = classSessions.find((s) => s.id === ev._classSessionId);
    if (!session) return;
    await cancelClassOccurrence(session, ev._classDate, cancelReason.trim());
    closeEventModal();
  };

  return (
    <div className="modal-backdrop" onClick={closeEventModal}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {isClass ? 'Class' : isReadonly ? ev?._subtitle || 'Event' : ev ? 'Edit Event' : 'New Event'}
          </h2>
          <button type="button" className="btn-icon" onClick={closeEventModal} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {isReadonly && ev ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                className="tag-dot"
                style={{ width: 12, height: 12, background: ev._colorOverride || '#5856D6' }}
              />
              <span style={{ fontSize: 16, fontWeight: 600 }}>{ev.title}</span>
            </div>
            <div style={{ color: 'var(--ink-secondary)', fontSize: 13.5, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="tabular">
                {formatDate(ev.start_at.slice(0, 10), settings.dateFormat)}
                {!ev.all_day && ev.start_at.includes('T') && (
                  <>
                    {' · '}
                    {formatTime(ev.start_at.slice(11, 16), settings.timeFormat)} –{' '}
                    {formatTime(ev.end_at.slice(11, 16), settings.timeFormat)}
                  </>
                )}
              </div>
              {ev.location && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={14} />
                  <span>{ev.location}</span>
                </div>
              )}
              {ev.notes && <div style={{ whiteSpace: 'pre-wrap' }}>{ev.notes}</div>}
            </div>

            {isClass && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 6, borderTop: '1px solid var(--line)' }}>
                <label className="field">
                  <span className="field-label">Reason</span>
                  <input
                    className="input"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                  />
                </label>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={closeEventModal}>
                    Close
                  </button>
                  <button type="button" className="btn btn-danger" onClick={handleCancelClass}>
                    <CalendarOff size={14} />
                    Cancel Class
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label className="field">
              <span className="field-label">Title</span>
              <input
                id="event-title-input"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
                required
              />
            </label>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="field-label">All Day</span>
              <button
                type="button"
                className={`switch ${allDay ? 'checked' : ''}`}
                onClick={() => setAllDay((v) => !v)}
                aria-label="All Day"
              />
            </div>

            <div className="field-row">
              <label className="field">
                <span className="field-label">Start</span>
                <input
                  className="input tabular"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </label>
              {!allDay && (
                <label className="field">
                  <span className="field-label">Time</span>
                  <input
                    className="input tabular"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </label>
              )}
            </div>

            <div className="field-row">
              <label className="field">
                <span className="field-label">End</span>
                <input
                  className="input tabular"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </label>
              {!allDay && (
                <label className="field">
                  <span className="field-label">Time</span>
                  <input
                    className="input tabular"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </label>
              )}
            </div>

            <div className="field">
              <span className="field-label">Tag</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {tags.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`btn btn-sm ${tagId === t.id ? 'btn-primary' : 'btn-secondary'}`}
                    style={
                      tagId === t.id
                        ? { background: t.color, color: '#fff' }
                        : undefined
                    }
                    onClick={() => setTagId(t.id)}
                  >
                    <span>{t.emoji}</span>
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="field">
              <span className="field-label">Location</span>
              <input
                className="input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Notes</span>
              <textarea
                className="textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>

            {ev && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="field-label">Done</span>
                <button
                  type="button"
                  className={`check-circle ${isDone ? 'checked' : ''}`}
                  onClick={() => setIsDone((v) => !v)}
                  aria-label="Done"
                >
                  {isDone && <Check size={11} strokeWidth={3} />}
                </button>
              </div>
            )}

            <div className="modal-footer">
              <div>
                {ev && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={async () => {
                      await deleteEvent(ev.id);
                      closeEventModal();
                    }}
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={closeEventModal}>
                  Cancel
                </button>
                <button id="event-save-btn" type="submit" className="btn btn-primary">
                  Save
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
