import React, { useMemo, useState } from 'react';
import { Pin, Plus, Trash2, X } from 'lucide-react';
import { uid, usePlanner } from '../../context/PlannerContext';
import type { CountdownItem } from '../../types/models';
import { COLOR_PALETTE, diffDaysFromToday, formatDate, toYmd } from '../../utils/date';
import { lunarToNextSolarYmd } from '../../utils/lunar';

export const CountdownView: React.FC = () => {
  const { countdowns, tags, settings, upsertItem, removeItem } = usePlanner();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CountdownItem | null>(null);

  const [title, setTitle] = useState('');
  const [targetDate, setTargetDate] = useState(toYmd(new Date()));
  const [emoji, setEmoji] = useState('🎯');
  const [color, setColor] = useState('#007AFF');
  const [tagId, setTagId] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [repeatYearly, setRepeatYearly] = useState(false);
  const [isLunar, setIsLunar] = useState(false);
  const [notes, setNotes] = useState('');

  const items = useMemo(() => {
    return countdowns
      .map((c) => {
        const effectiveDate = c.is_lunar ? lunarToNextSolarYmd(c.target_date) : c.target_date;
        const diff = diffDaysFromToday(effectiveDate, Boolean(c.repeat_yearly) && !c.is_lunar);
        return { ...c, effectiveDate, diff };
      })
      .sort((a, b) => {
        if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) return b.is_pinned ? 1 : -1;
        return Math.abs(a.diff) - Math.abs(b.diff);
      });
  }, [countdowns]);

  const openModal = (item?: CountdownItem) => {
    if (item) {
      setEditing(item);
      setTitle(item.title);
      setTargetDate(item.target_date);
      setEmoji(item.emoji);
      setColor(item.color);
      setTagId(item.tag_id || '');
      setIsPinned(Boolean(item.is_pinned));
      setRepeatYearly(Boolean(item.repeat_yearly));
      setIsLunar(Boolean(item.is_lunar));
      setNotes(item.notes || '');
    } else {
      setEditing(null);
      setTitle('');
      setTargetDate(toYmd(new Date()));
      setEmoji('🎯');
      setColor('#007AFF');
      setTagId(tags[0]?.id || '');
      setIsPinned(false);
      setRepeatYearly(false);
      setIsLunar(false);
      setNotes('');
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await upsertItem<CountdownItem>('countdowns', {
      id: editing?.id || uid(),
      title: title.trim(),
      target_date: targetDate,
      emoji: emoji.trim() || '📅',
      color,
      tag_id: tagId || null,
      is_pinned: isPinned ? 1 : 0,
      repeat_yearly: repeatYearly ? 1 : 0,
      is_lunar: isLunar ? 1 : 0,
      notes: notes.trim(),
    });
    setModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="cal-toolbar">
        <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink-secondary)' }}>
          {countdowns.length} Days
        </span>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal()}>
          <Plus size={14} />
          New
        </button>
      </div>

      <div className="main-scroll">
        <div className="countdown-grid">
          {items.map((c) => (
            <div
              key={c.id}
              className="surface countdown-card"
              style={{ cursor: 'pointer' }}
              onClick={() => openModal(c)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 26 }}>{c.emoji}</span>
                <button
                  type="button"
                  className={`btn-icon ${c.is_pinned ? 'active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    void upsertItem<CountdownItem>('countdowns', {
                      ...c,
                      is_pinned: c.is_pinned ? 0 : 1,
                    });
                  }}
                  aria-label="Pin"
                >
                  <Pin size={14} />
                </button>
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{c.title}</div>
                <div className="tabular" style={{ fontSize: 12, color: 'var(--ink-tertiary)', marginTop: 2 }}>
                  {formatDate(c.effectiveDate, settings.dateFormat)}
                  {c.is_lunar ? ' · 农历' : ''}
                  {c.repeat_yearly ? ' · Yearly' : ''}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span className="countdown-number" style={{ color: c.color }}>
                  {c.diff === 0 ? '0' : Math.abs(c.diff)}
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-secondary)' }}>
                  {c.diff === 0 ? 'TODAY' : c.diff > 0 ? 'DAYS LEFT' : 'DAYS AGO'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Countdown' : 'New Countdown'}</h2>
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
                  <span className="field-label">Title</span>
                  <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
                </label>
              </div>
              <div className="field-row">
                <label className="field">
                  <span className="field-label">Date</span>
                  <input className="input tabular" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} required />
                </label>
                <label className="field">
                  <span className="field-label">Tag</span>
                  <select className="select" value={tagId} onChange={(e) => setTagId(e.target.value)}>
                    <option value="">None</option>
                    {tags.map((t) => (
                      <option key={t.id} value={t.id}>{t.emoji} {t.name}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="field-label">Repeat Yearly</span>
                <button type="button" className={`switch ${repeatYearly ? 'checked' : ''}`} onClick={() => setRepeatYearly((v) => !v)} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="field-label">Lunar Calendar</span>
                <button type="button" className={`switch ${isLunar ? 'checked' : ''}`} onClick={() => setIsLunar((v) => !v)} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="field-label">Pin to Dashboard</span>
                <button type="button" className={`switch ${isPinned ? 'checked' : ''}`} onClick={() => setIsPinned((v) => !v)} />
              </div>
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
              <label className="field">
                <span className="field-label">Notes</span>
                <textarea className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </label>
              <div className="modal-footer">
                <div>
                  {editing && (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={async () => {
                        await removeItem('countdowns', editing.id);
                        setModalOpen(false);
                      }}
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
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
