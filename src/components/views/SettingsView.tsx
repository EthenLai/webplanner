import React, { useState } from 'react';
import {
  Calendar,
  GraduationCap,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Rss,
  SlidersHorizontal,
  Tag as TagIcon,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { uid, usePlanner } from '../../context/PlannerContext';
import type {
  AppearanceMode,
  ClassSession,
  DateFormat,
  IcsSubscription,
  PublicHoliday,
  Semester,
  Tag,
  TimeFormat,
  Unit,
} from '../../types/models';
import { COLOR_PALETTE, DAY_NAMES_SHORT, formatDate, formatTime } from '../../utils/date';

type SettingsTab = 'general' | 'tags' | 'subscription' | 'education' | 'restore' | 'calendar' | 'account';

const TABS: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
  { id: 'general', label: 'General', icon: <SlidersHorizontal size={15} /> },
  { id: 'calendar', label: 'Calendar', icon: <Calendar size={15} /> },
  { id: 'tags', label: 'Tags', icon: <TagIcon size={15} /> },
  { id: 'subscription', label: 'Subscription', icon: <Rss size={15} /> },
  { id: 'education', label: 'Education', icon: <GraduationCap size={15} /> },
  { id: 'restore', label: 'Restore Classes', icon: <RotateCcw size={15} /> },
  { id: 'account', label: 'Account', icon: <UserIcon size={15} /> },
];

const TIMEZONES = [
  'Asia/Kuala_Lumpur',
  'Asia/Singapore',
  'Asia/Shanghai',
  'Asia/Hong_Kong',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Asia/Bangkok',
  'Australia/Sydney',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'UTC',
];

export const SettingsView: React.FC = () => {
  const {
    user,
    settings,
    updateSettings,
    tags,
    semesters,
    units,
    classSessions,
    cancelledClasses,
    publicHolidays,
    icsSubscriptions,
    upsertItem,
    removeItem,
    resetMalaysiaHolidays,
    syncIcsSubscription,
    restoreCancelledClass,
    restoreAllCancelledClasses,
    updateProfile,
    logout,
    showToast,
  } = usePlanner();

  const [tab, setTab] = useState<SettingsTab>('general');

  // Tag form
  const [tagName, setTagName] = useState('');
  const [tagEmoji, setTagEmoji] = useState('🏷️');
  const [tagColor, setTagColor] = useState('#007AFF');

  // ICS form
  const [icsName, setIcsName] = useState('');
  const [icsUrl, setIcsUrl] = useState('');
  const [icsColor, setIcsColor] = useState('#5856D6');
  const [icsSyncingId, setIcsSyncingId] = useState<string | null>(null);

  // Semester form
  const [semName, setSemName] = useState('');
  const [semStart, setSemStart] = useState('');
  const [semEnd, setSemEnd] = useState('');
  const [semBreakStart, setSemBreakStart] = useState('');
  const [semBreakEnd, setSemBreakEnd] = useState('');

  // Unit form
  const [unitSemId, setUnitSemId] = useState('');
  const [unitCode, setUnitCode] = useState('');
  const [unitName, setUnitName] = useState('');
  const [unitCredits, setUnitCredits] = useState(3);
  const [unitColor, setUnitColor] = useState('#007AFF');
  const [unitInstructor, setUnitInstructor] = useState('');

  // Class session form
  const [csUnitId, setCsUnitId] = useState('');
  const [csDay, setCsDay] = useState(1);
  const [csStart, setCsStart] = useState('09:00');
  const [csEnd, setCsEnd] = useState('11:00');
  const [csLocation, setCsLocation] = useState('');
  const [csType, setCsType] = useState<ClassSession['session_type']>('Lecture');

  // Holiday form
  const [holDate, setHolDate] = useState('');
  const [holName, setHolName] = useState('');
  const [holRegion, setHolRegion] = useState('MY');

  // Account form
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwError, setPwError] = useState('');

  const activeSemId = unitSemId || semesters[0]?.id || '';

  return (
    <div className="settings-layout">
      <nav className="settings-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`nav-item ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.icon}
            <span>{t.label}</span>
            {t.id === 'restore' && cancelledClasses.length > 0 && (
              <span className="nav-count">{cancelledClasses.length}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="settings-content">
        {/* GENERAL */}
        {tab === 'general' && (
          <>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>General</h2>
            <div className="surface-grouped">
              <div className="setting-row">
                <span className="setting-title">Appearance</span>
                <div className="segmented">
                  {(['auto', 'light', 'dark'] as AppearanceMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`segmented-btn ${settings.appearance === m ? 'active' : ''}`}
                      style={{ textTransform: 'capitalize' }}
                      onClick={() => void updateSettings({ appearance: m })}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              {settings.appearance === 'auto' && (
                <div className="setting-row">
                  <span className="setting-title">Day / Night Hours</span>
                  <div className="setting-value tabular">
                    <select
                      className="select"
                      style={{ width: 84 }}
                      value={settings.morningHour}
                      onChange={(e) => void updateSettings({ morningHour: Number(e.target.value) })}
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 4).map((h) => (
                        <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                    <span>–</span>
                    <select
                      className="select"
                      style={{ width: 84 }}
                      value={settings.nightHour}
                      onChange={(e) => void updateSettings({ nightHour: Number(e.target.value) })}
                    >
                      {Array.from({ length: 10 }, (_, i) => i + 15).map((h) => (
                        <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
              <div className="setting-row">
                <span className="setting-title">Time Zone</span>
                <select
                  className="select"
                  style={{ width: 220 }}
                  value={settings.timezone}
                  onChange={(e) => void updateSettings({ timezone: e.target.value })}
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>{tz}</option>
                  ))}
                </select>
              </div>
              <div className="setting-row">
                <span className="setting-title">Time Range</span>
                <div className="setting-value tabular">
                  <select
                    className="select"
                    style={{ width: 84 }}
                    value={settings.timeRangeStart}
                    onChange={(e) => void updateSettings({ timeRangeStart: Number(e.target.value) })}
                  >
                    {Array.from({ length: 18 }, (_, i) => i).map((h) => (
                      <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                    ))}
                  </select>
                  <span>–</span>
                  <select
                    className="select"
                    style={{ width: 84 }}
                    value={settings.timeRangeEnd}
                    onChange={(e) => void updateSettings({ timeRangeEnd: Number(e.target.value) })}
                  >
                    {Array.from({ length: 18 }, (_, i) => i + 7).map((h) => (
                      <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="setting-row">
                <span className="setting-title">Date Format</span>
                <select
                  className="select"
                  style={{ width: 160 }}
                  value={settings.dateFormat}
                  onChange={(e) => void updateSettings({ dateFormat: e.target.value as DateFormat })}
                >
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="DD MMM YYYY">DD MMM YYYY</option>
                </select>
              </div>
              <div className="setting-row">
                <span className="setting-title">Time Format</span>
                <div className="segmented">
                  {(['24h', '12h'] as TimeFormat[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={`segmented-btn ${settings.timeFormat === f ? 'active' : ''}`}
                      onClick={() => void updateSettings({ timeFormat: f })}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              <div className="setting-row">
                <span className="setting-title">Week Start</span>
                <select
                  className="select"
                  style={{ width: 140 }}
                  value={settings.weekStart}
                  onChange={(e) => void updateSettings({ weekStart: Number(e.target.value) })}
                >
                  <option value={1}>Monday</option>
                  <option value={0}>Sunday</option>
                  <option value={6}>Saturday</option>
                </select>
              </div>
              <div className="setting-row">
                <span className="setting-title">Details</span>
                <button
                  type="button"
                  className={`switch ${settings.showDetails ? 'checked' : ''}`}
                  onClick={() => void updateSettings({ showDetails: !settings.showDetails })}
                />
              </div>
              <div className="setting-row">
                <span className="setting-title">Hide Weekend</span>
                <button
                  type="button"
                  className={`switch ${settings.hideWeekend ? 'checked' : ''}`}
                  onClick={() => void updateSettings({ hideWeekend: !settings.hideWeekend })}
                />
              </div>
            </div>
          </>
        )}

        {/* CALENDAR */}
        {tab === 'calendar' && (
          <>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Calendar</h2>
            <div className="surface-grouped">
              <div className="setting-row">
                <span className="setting-title">Alternative Calendar (简体农历)</span>
                <button
                  type="button"
                  className={`switch ${settings.showAlternativeCalendar ? 'checked' : ''}`}
                  onClick={() =>
                    void updateSettings({
                      showAlternativeCalendar: !settings.showAlternativeCalendar,
                    })
                  }
                />
              </div>
              <div className="setting-row">
                <span className="setting-title">Public Holidays</span>
                <button
                  type="button"
                  className={`switch ${settings.showPublicHolidays ? 'checked' : ''}`}
                  onClick={() =>
                    void updateSettings({ showPublicHolidays: !settings.showPublicHolidays })
                  }
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Public Holidays</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => void resetMalaysiaHolidays()}>
                <RotateCcw size={13} />
                Reset Malaysia
              </button>
            </div>

            <form
              className="surface"
              style={{ padding: 14, display: 'grid', gridTemplateColumns: '150px 1fr 70px auto', gap: 8 }}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!holDate || !holName.trim()) return;
                await upsertItem<PublicHoliday>('public_holidays', {
                  id: uid(),
                  holiday_date: holDate,
                  name: holName.trim(),
                  region: holRegion.trim() || 'MY',
                  is_custom: 1,
                  is_enabled: 1,
                });
                setHolDate('');
                setHolName('');
              }}
            >
              <input className="input tabular" type="date" value={holDate} onChange={(e) => setHolDate(e.target.value)} required />
              <input className="input" value={holName} onChange={(e) => setHolName(e.target.value)} required />
              <input className="input" value={holRegion} onChange={(e) => setHolRegion(e.target.value)} />
              <button type="submit" className="btn btn-primary"><Plus size={14} /></button>
            </form>

            <div className="surface-grouped" style={{ maxHeight: 420, overflowY: 'auto' }}>
              {publicHolidays.map((h) => (
                <div key={h.id} className="setting-row">
                  <div>
                    <div style={{ fontWeight: 500, opacity: h.is_enabled ? 1 : 0.45 }}>{h.name}</div>
                    <div className="tabular" style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                      {formatDate(h.holiday_date, settings.dateFormat)} · {h.region}
                    </div>
                  </div>
                  <div className="setting-value">
                    <button
                      type="button"
                      className={`switch ${h.is_enabled ? 'checked' : ''}`}
                      onClick={() =>
                        void upsertItem<PublicHoliday>('public_holidays', {
                          ...h,
                          is_enabled: h.is_enabled ? 0 : 1,
                        })
                      }
                    />
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => void removeItem('public_holidays', h.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* TAGS */}
        {tab === 'tags' && (
          <>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Tags</h2>
            <form
              className="surface"
              style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!tagName.trim()) return;
                await upsertItem<Tag>('tags', {
                  id: uid(),
                  name: tagName.trim(),
                  emoji: tagEmoji.trim() || '●',
                  color: tagColor,
                  sort_order: tags.length,
                  is_visible: 1,
                });
                setTagName('');
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr auto', gap: 8 }}>
                <input className="input" style={{ textAlign: 'center' }} value={tagEmoji} onChange={(e) => setTagEmoji(e.target.value)} />
                <input className="input" value={tagName} onChange={(e) => setTagName(e.target.value)} required />
                <button type="submit" className="btn btn-primary"><Plus size={14} />Add</button>
              </div>
              <div className="swatch-row">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`swatch-btn ${tagColor === c ? 'selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => setTagColor(c)}
                  />
                ))}
              </div>
            </form>

            <div className="surface-grouped">
              {tags.map((t) => (
                <div key={t.id} className="setting-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="tag-dot" style={{ width: 12, height: 12, background: t.color }} />
                    <span>{t.emoji}</span>
                    <span style={{ fontWeight: 500 }}>{t.name}</span>
                  </div>
                  <div className="setting-value">
                    <button
                      type="button"
                      className={`switch ${t.is_visible ? 'checked' : ''}`}
                      onClick={() =>
                        void upsertItem<Tag>('tags', { ...t, is_visible: t.is_visible ? 0 : 1 })
                      }
                    />
                    <button type="button" className="btn-icon" onClick={() => void removeItem('tags', t.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* SUBSCRIPTION (ICS) */}
        {tab === 'subscription' && (
          <>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Subscription</h2>
            <form
              className="surface"
              style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!icsName.trim() || !icsUrl.trim()) return;
                const saved = await upsertItem<IcsSubscription>('ics_subscriptions', {
                  id: uid(),
                  name: icsName.trim(),
                  url: icsUrl.trim(),
                  color: icsColor,
                  tag_id: null,
                  is_enabled: 1,
                  last_synced_at: null,
                  cached_events_json: '[]',
                });
                setIcsName('');
                setIcsUrl('');
                try {
                  setIcsSyncingId(saved.id);
                  await syncIcsSubscription(saved);
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Sync failed');
                } finally {
                  setIcsSyncingId(null);
                }
              }}
            >
              <div className="field-row">
                <label className="field">
                  <span className="field-label">Name</span>
                  <input className="input" value={icsName} onChange={(e) => setIcsName(e.target.value)} required />
                </label>
                <label className="field">
                  <span className="field-label">URL (.ics)</span>
                  <input className="input" value={icsUrl} onChange={(e) => setIcsUrl(e.target.value)} required />
                </label>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="swatch-row">
                  {COLOR_PALETTE.slice(0, 8).map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`swatch-btn ${icsColor === c ? 'selected' : ''}`}
                      style={{ background: c }}
                      onClick={() => setIcsColor(c)}
                    />
                  ))}
                </div>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={14} />
                  Add
                </button>
              </div>
            </form>

            <div className="surface-grouped">
              {icsSubscriptions.map((sub) => (
                <div key={sub.id} className="setting-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                    <span className="tag-dot" style={{ width: 11, height: 11, background: sub.color }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 500 }}>{sub.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-tertiary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {sub.url}
                      </div>
                    </div>
                  </div>
                  <div className="setting-value">
                    <button
                      type="button"
                      className="btn-icon"
                      disabled={icsSyncingId === sub.id}
                      onClick={async () => {
                        setIcsSyncingId(sub.id);
                        try {
                          await syncIcsSubscription(sub);
                        } catch (err) {
                          showToast(err instanceof Error ? err.message : 'Sync failed');
                        } finally {
                          setIcsSyncingId(null);
                        }
                      }}
                    >
                      <RefreshCw size={14} />
                    </button>
                    <button
                      type="button"
                      className={`switch ${sub.is_enabled ? 'checked' : ''}`}
                      onClick={() =>
                        void upsertItem<IcsSubscription>('ics_subscriptions', {
                          ...sub,
                          is_enabled: sub.is_enabled ? 0 : 1,
                        })
                      }
                    />
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => void removeItem('ics_subscriptions', sub.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
              {icsSubscriptions.length === 0 && (
                <div className="setting-row" style={{ color: 'var(--ink-tertiary)' }}>—</div>
              )}
            </div>
          </>
        )}

        {/* EDUCATION */}
        {tab === 'education' && (
          <>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Education</h2>

            {/* Semesters */}
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--ink-secondary)' }}>Semesters</h3>
            <form
              className="surface"
              style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!semName.trim() || !semStart || !semEnd) return;
                await upsertItem<Semester>('semesters', {
                  id: uid(),
                  name: semName.trim(),
                  start_date: semStart,
                  end_date: semEnd,
                  break_start: semBreakStart || null,
                  break_end: semBreakEnd || null,
                });
                setSemName('');
                setSemStart('');
                setSemEnd('');
                setSemBreakStart('');
                setSemBreakEnd('');
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: 8 }}>
                <label className="field">
                  <span className="field-label">Name</span>
                  <input className="input" value={semName} onChange={(e) => setSemName(e.target.value)} required />
                </label>
                <label className="field">
                  <span className="field-label">Start</span>
                  <input className="input tabular" type="date" value={semStart} onChange={(e) => setSemStart(e.target.value)} required />
                </label>
                <label className="field">
                  <span className="field-label">End</span>
                  <input className="input tabular" type="date" value={semEnd} onChange={(e) => setSemEnd(e.target.value)} required />
                </label>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'end' }}>
                <label className="field">
                  <span className="field-label">Break Start</span>
                  <input className="input tabular" type="date" value={semBreakStart} onChange={(e) => setSemBreakStart(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-label">Break End</span>
                  <input className="input tabular" type="date" value={semBreakEnd} onChange={(e) => setSemBreakEnd(e.target.value)} />
                </label>
                <button type="submit" className="btn btn-primary"><Plus size={14} />Add</button>
              </div>
            </form>

            <div className="surface-grouped">
              {semesters.map((s) => (
                <div key={s.id} className="setting-row">
                  <div>
                    <div style={{ fontWeight: 600 }}>{s.name}</div>
                    <div className="tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      {formatDate(s.start_date, settings.dateFormat)} – {formatDate(s.end_date, settings.dateFormat)}
                      {s.break_start && s.break_end ? ` · Break ${s.break_start} – ${s.break_end}` : ''}
                    </div>
                  </div>
                  <button type="button" className="btn-icon" onClick={() => void removeItem('semesters', s.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {semesters.length === 0 && <div className="setting-row" style={{ color: 'var(--ink-tertiary)' }}>—</div>}
            </div>

            {/* Units */}
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--ink-secondary)' }}>Units</h3>
            <form
              className="surface"
              style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}
              onSubmit={async (e) => {
                e.preventDefault();
                if (!activeSemId || !unitCode.trim() || !unitName.trim()) return;
                await upsertItem<Unit>('units', {
                  id: uid(),
                  semester_id: activeSemId,
                  code: unitCode.trim().toUpperCase(),
                  name: unitName.trim(),
                  credits: unitCredits,
                  color: unitColor,
                  instructor: unitInstructor.trim(),
                });
                setUnitCode('');
                setUnitName('');
                setUnitInstructor('');
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 100px 1.3fr', gap: 8 }}>
                <label className="field">
                  <span className="field-label">Semester</span>
                  <select className="select" value={activeSemId} onChange={(e) => setUnitSemId(e.target.value)}>
                    {semesters.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Code</span>
                  <input className="input" value={unitCode} onChange={(e) => setUnitCode(e.target.value)} required />
                </label>
                <label className="field">
                  <span className="field-label">Name</span>
                  <input className="input" value={unitName} onChange={(e) => setUnitName(e.target.value)} required />
                </label>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr auto', gap: 8, alignItems: 'end' }}>
                <label className="field">
                  <span className="field-label">Credits</span>
                  <input className="input tabular" type="number" step="0.5" min={0} value={unitCredits} onChange={(e) => setUnitCredits(Number(e.target.value))} />
                </label>
                <label className="field">
                  <span className="field-label">Instructor</span>
                  <input className="input" value={unitInstructor} onChange={(e) => setUnitInstructor(e.target.value)} />
                </label>
                <button type="submit" className="btn btn-primary" disabled={!activeSemId}><Plus size={14} />Add</button>
              </div>
              <div className="swatch-row">
                {COLOR_PALETTE.slice(0, 8).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`swatch-btn ${unitColor === c ? 'selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => setUnitColor(c)}
                  />
                ))}
              </div>
            </form>

            <div className="surface-grouped">
              {units.map((u) => {
                const sem = semesters.find((s) => s.id === u.semester_id);
                return (
                  <div key={u.id} className="setting-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="tag-dot" style={{ width: 11, height: 11, background: u.color }} />
                      <div>
                        <div style={{ fontWeight: 600 }}>{u.code} · {u.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                          {sem?.name} · {u.credits} cr{u.instructor ? ` · ${u.instructor}` : ''}
                        </div>
                      </div>
                    </div>
                    <button type="button" className="btn-icon" onClick={() => void removeItem('units', u.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
              {units.length === 0 && <div className="setting-row" style={{ color: 'var(--ink-tertiary)' }}>—</div>}
            </div>

            {/* Timetable */}
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--ink-secondary)' }}>Timetable</h3>
            <form
              className="surface"
              style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}
              onSubmit={async (e) => {
                e.preventDefault();
                const targetUnitId = csUnitId || units[0]?.id;
                const unit = units.find((u) => u.id === targetUnitId);
                if (!unit) return;
                await upsertItem<ClassSession>('class_sessions', {
                  id: uid(),
                  semester_id: unit.semester_id,
                  unit_id: unit.id,
                  day_of_week: csDay,
                  start_time: csStart,
                  end_time: csEnd,
                  location: csLocation.trim(),
                  session_type: csType,
                });
                setCsLocation('');
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 110px 110px', gap: 8 }}>
                <label className="field">
                  <span className="field-label">Unit</span>
                  <select className="select" value={csUnitId || units[0]?.id || ''} onChange={(e) => setCsUnitId(e.target.value)}>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>{u.code} · {u.name}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Day</span>
                  <select className="select" value={csDay} onChange={(e) => setCsDay(Number(e.target.value))}>
                    {DAY_NAMES_SHORT.map((d, idx) => (
                      <option key={d} value={idx}>{d}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Type</span>
                  <select className="select" value={csType} onChange={(e) => setCsType(e.target.value as ClassSession['session_type'])}>
                    <option value="Lecture">Lecture</option>
                    <option value="Tutorial">Tutorial</option>
                    <option value="Lab">Lab</option>
                    <option value="Seminar">Seminar</option>
                  </select>
                </label>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.2fr auto', gap: 8, alignItems: 'end' }}>
                <label className="field">
                  <span className="field-label">Start</span>
                  <input className="input tabular" type="time" value={csStart} onChange={(e) => setCsStart(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-label">End</span>
                  <input className="input tabular" type="time" value={csEnd} onChange={(e) => setCsEnd(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-label">Room</span>
                  <input className="input" value={csLocation} onChange={(e) => setCsLocation(e.target.value)} />
                </label>
                <button type="submit" className="btn btn-primary" disabled={units.length === 0}><Plus size={14} />Add</button>
              </div>
            </form>

            <div className="surface-grouped">
              {classSessions.map((cs) => {
                const unit = units.find((u) => u.id === cs.unit_id);
                return (
                  <div key={cs.id} className="setting-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="tag-dot" style={{ background: unit?.color || '#5856D6' }} />
                      <div>
                        <div style={{ fontWeight: 600 }}>
                          {unit?.code} · {cs.session_type}
                        </div>
                        <div className="tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                          {DAY_NAMES_SHORT[cs.day_of_week]} · {formatTime(cs.start_time, settings.timeFormat)} – {formatTime(cs.end_time, settings.timeFormat)}
                          {cs.location ? ` · ${cs.location}` : ''}
                        </div>
                      </div>
                    </div>
                    <button type="button" className="btn-icon" onClick={() => void removeItem('class_sessions', cs.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
              {classSessions.length === 0 && <div className="setting-row" style={{ color: 'var(--ink-tertiary)' }}>—</div>}
            </div>
          </>
        )}

        {/* RESTORE CANCELLED CLASSES */}
        {tab === 'restore' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Restore Classes</h2>
              {cancelledClasses.length > 0 && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void restoreAllCancelledClasses()}
                >
                  <RotateCcw size={13} />
                  Restore All
                </button>
              )}
            </div>
            <div className="surface-grouped">
              {cancelledClasses.map((cc) => {
                const cs = classSessions.find((s) => s.id === cc.class_session_id);
                const unit = units.find((u) => u.id === cs?.unit_id);
                return (
                  <div key={cc.id} className="setting-row">
                    <div>
                      <div style={{ fontWeight: 600 }}>
                        {unit ? `${unit.code} · ${unit.name}` : 'Class'}
                      </div>
                      <div className="tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                        {formatDate(cc.class_date, settings.dateFormat)}
                        {cs ? ` · ${formatTime(cs.start_time, settings.timeFormat)} – ${formatTime(cs.end_time, settings.timeFormat)}` : ''}
                        {cc.reason ? ` · ${cc.reason}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => void restoreCancelledClass(cc.id)}
                    >
                      <RotateCcw size={13} />
                      Restore
                    </button>
                  </div>
                );
              })}
              {cancelledClasses.length === 0 && (
                <div className="setting-row" style={{ color: 'var(--ink-tertiary)' }}>—</div>
              )}
            </div>
          </>
        )}

        {/* ACCOUNT */}
        {tab === 'account' && (
          <>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Account</h2>
            <div className="surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>{user?.email}</div>
              <form
                style={{ display: 'flex', gap: 8, alignItems: 'end' }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!displayName.trim()) return;
                  await updateProfile({ displayName: displayName.trim() });
                }}
              >
                <label className="field" style={{ flex: 1 }}>
                  <span className="field-label">Name</span>
                  <input className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                </label>
                <button type="submit" className="btn btn-primary">Save</button>
              </form>
            </div>

            <div className="surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Password</div>
              {pwError && <div className="error-banner">{pwError}</div>}
              <form
                style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  setPwError('');
                  try {
                    await updateProfile({ currentPassword: curPw, newPassword: newPw });
                    setCurPw('');
                    setNewPw('');
                  } catch (err) {
                    setPwError(err instanceof Error ? err.message : 'Update failed');
                  }
                }}
              >
                <div className="field-row">
                  <label className="field">
                    <span className="field-label">Current</span>
                    <input className="input" type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} required />
                  </label>
                  <label className="field">
                    <span className="field-label">New</span>
                    <input className="input" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} required minLength={8} />
                  </label>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-secondary">Update Password</button>
                </div>
              </form>
            </div>

            <div>
              <button type="button" className="btn btn-danger" onClick={() => void logout()}>
                <LogOut size={14} />
                Sign Out
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
