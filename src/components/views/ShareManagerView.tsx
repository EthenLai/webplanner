import React, { useState } from 'react';
import { Copy, ExternalLink, Plus, Trash2, X } from 'lucide-react';
import { uid, usePlanner } from '../../context/PlannerContext';
import type { HubLinkItem, LinkHub, ShareLink } from '../../types/models';
import { addDays, COLOR_PALETTE, toYmd } from '../../utils/date';

export const ShareManagerView: React.FC = () => {
  const { shareLinks, linkHubs, projects, tags, upsertItem, removeItem, showToast } = usePlanner();
  const [tab, setTab] = useState<'period' | 'hub'>('period');

  // Share link modal
  const [shareModal, setShareModal] = useState(false);
  const [editShare, setEditShare] = useState<ShareLink | null>(null);
  const [sSlug, setSSlug] = useState('');
  const [sTitle, setSTitle] = useState('');
  const [sType, setSType] = useState<'calendar' | 'project'>('calendar');
  const [sStart, setSStart] = useState(toYmd(new Date()));
  const [sEnd, setSEnd] = useState(toYmd(addDays(new Date(), 14)));
  const [sProjectId, setSProjectId] = useState('');
  const [sDetails, setSDetails] = useState(true);
  const [sTagIds, setSTagIds] = useState<string[]>([]);
  const [sError, setSError] = useState('');

  // Link Hub modal
  const [hubModal, setHubModal] = useState(false);
  const [editHub, setEditHub] = useState<LinkHub | null>(null);
  const [hSlug, setHSlug] = useState('');
  const [hName, setHName] = useState('');
  const [hBio, setHBio] = useState('');
  const [hEmoji, setHEmoji] = useState('✨');
  const [hTheme, setHTheme] = useState<'auto' | 'light' | 'dark'>('auto');
  const [hAccent, setHAccent] = useState('#007AFF');
  const [hLinks, setHLinks] = useState<HubLinkItem[]>([]);
  const [hError, setHError] = useState('');

  const origin = window.location.origin;

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Copied');
    } catch {
      showToast(url);
    }
  };

  const openShareModal = (item?: ShareLink) => {
    setSError('');
    if (item) {
      setEditShare(item);
      setSSlug(item.slug);
      setSTitle(item.title);
      setSType(item.type);
      setSStart(item.start_date || toYmd(new Date()));
      setSEnd(item.end_date || toYmd(addDays(new Date(), 14)));
      setSProjectId(item.project_id || '');
      setSDetails(Boolean(item.show_details));
      try {
        setSTagIds(JSON.parse(item.tag_ids_json || '[]'));
      } catch {
        setSTagIds([]);
      }
    } else {
      setEditShare(null);
      setSSlug(`share-${Math.random().toString(36).slice(2, 7)}`);
      setSTitle('');
      setSType('calendar');
      setSStart(toYmd(new Date()));
      setSEnd(toYmd(addDays(new Date(), 14)));
      setSProjectId(projects[0]?.id || '');
      setSDetails(true);
      setSTagIds([]);
    }
    setShareModal(true);
  };

  const saveShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setSError('');
    try {
      await upsertItem<ShareLink>('share_links', {
        id: editShare?.id || uid(),
        slug: sSlug.trim().toLowerCase(),
        type: sType,
        title: sTitle.trim() || sSlug.trim(),
        start_date: sType === 'calendar' ? sStart : null,
        end_date: sType === 'calendar' ? sEnd : null,
        project_id: sType === 'project' ? sProjectId || null : null,
        show_details: sDetails ? 1 : 0,
        tag_ids_json: JSON.stringify(sTagIds),
        is_active: 1,
      });
      setShareModal(false);
    } catch (err) {
      setSError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const openHubModal = (item?: LinkHub) => {
    setHError('');
    if (item) {
      setEditHub(item);
      setHSlug(item.slug);
      setHName(item.display_name);
      setHBio(item.bio);
      setHEmoji(item.avatar_emoji || '✨');
      setHTheme(item.theme || 'auto');
      setHAccent(item.accent_color || '#007AFF');
      try {
        setHLinks(JSON.parse(item.links_json || '[]'));
      } catch {
        setHLinks([]);
      }
    } else {
      setEditHub(null);
      setHSlug(`links-${Math.random().toString(36).slice(2, 6)}`);
      setHName('');
      setHBio('');
      setHEmoji('✨');
      setHTheme('auto');
      setHAccent('#007AFF');
      setHLinks([{ id: uid(), title: '', url: 'https://', emoji: '🔗', active: true }]);
    }
    setHubModal(true);
  };

  const saveHub = async (e: React.FormEvent) => {
    e.preventDefault();
    setHError('');
    try {
      await upsertItem<LinkHub>('link_hubs', {
        id: editHub?.id || uid(),
        slug: hSlug.trim().toLowerCase(),
        display_name: hName.trim() || hSlug.trim(),
        bio: hBio.trim(),
        avatar_emoji: hEmoji.trim() || '✨',
        theme: hTheme,
        accent_color: hAccent,
        links_json: JSON.stringify(hLinks.filter((l) => l.title.trim() && l.url.trim())),
        is_active: 1,
      });
      setHubModal(false);
    } catch (err) {
      setHError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="cal-toolbar">
        <div className="segmented">
          <button
            type="button"
            className={`segmented-btn ${tab === 'period' ? 'active' : ''}`}
            onClick={() => setTab('period')}
          >
            Schedule & Project
          </button>
          <button
            type="button"
            className={`segmented-btn ${tab === 'hub' ? 'active' : ''}`}
            onClick={() => setTab('hub')}
          >
            Link Page
          </button>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => (tab === 'period' ? openShareModal() : openHubModal())}
        >
          <Plus size={14} />
          New
        </button>
      </div>

      <div className="main-scroll">
        <div style={{ padding: '22px 24px', maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {tab === 'period' ? (
            <div className="surface-grouped">
              {shareLinks.map((s) => {
                const url = `${origin}/s/${s.slug}`;
                return (
                  <div key={s.id} className="setting-row">
                    <div style={{ cursor: 'pointer', flex: 1, minWidth: 0 }} onClick={() => openShareModal(s)}>
                      <div style={{ fontWeight: 600 }}>{s.title}</div>
                      <div className="tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                        /s/{s.slug} · {s.type === 'calendar' ? `${s.start_date} – ${s.end_date}` : 'Project'}
                      </div>
                    </div>
                    <div className="setting-value">
                      <button type="button" className="btn-icon" onClick={() => void copyUrl(url)} aria-label="Copy">
                        <Copy size={14} />
                      </button>
                      <a className="btn-icon" href={url} target="_blank" rel="noreferrer" aria-label="Open">
                        <ExternalLink size={14} />
                      </a>
                      <button type="button" className="btn-icon" onClick={() => void removeItem('share_links', s.id)} aria-label="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
              {shareLinks.length === 0 && (
                <div className="setting-row" style={{ color: 'var(--ink-tertiary)' }}>—</div>
              )}
            </div>
          ) : (
            <div className="surface-grouped">
              {linkHubs.map((h) => {
                const url = `${origin}/l/${h.slug}`;
                return (
                  <div key={h.id} className="setting-row">
                    <div style={{ cursor: 'pointer', flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10 }} onClick={() => openHubModal(h)}>
                      <span style={{ fontSize: 22 }}>{h.avatar_emoji}</span>
                      <div>
                        <div style={{ fontWeight: 600 }}>{h.display_name}</div>
                        <div className="tabular" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                          /l/{h.slug}
                        </div>
                      </div>
                    </div>
                    <div className="setting-value">
                      <button type="button" className="btn-icon" onClick={() => void copyUrl(url)} aria-label="Copy">
                        <Copy size={14} />
                      </button>
                      <a className="btn-icon" href={url} target="_blank" rel="noreferrer" aria-label="Open">
                        <ExternalLink size={14} />
                      </a>
                      <button type="button" className="btn-icon" onClick={() => void removeItem('link_hubs', h.id)} aria-label="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
              {linkHubs.length === 0 && (
                <div className="setting-row" style={{ color: 'var(--ink-tertiary)' }}>—</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Share Modal */}
      {shareModal && (
        <div className="modal-backdrop" onClick={() => setShareModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editShare ? 'Edit Share' : 'New Share'}</h2>
              <button type="button" className="btn-icon" onClick={() => setShareModal(false)}><X size={16} /></button>
            </div>
            {sError && <div className="error-banner">{sError}</div>}
            <form onSubmit={saveShare} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label className="field">
                <span className="field-label">Title</span>
                <input className="input" value={sTitle} onChange={(e) => setSTitle(e.target.value)} required />
              </label>
              <label className="field">
                <span className="field-label">Slug (/s/)</span>
                <input className="input" value={sSlug} onChange={(e) => setSSlug(e.target.value)} required />
              </label>
              <label className="field">
                <span className="field-label">Type</span>
                <select className="select" value={sType} onChange={(e) => setSType(e.target.value as 'calendar' | 'project')}>
                  <option value="calendar">Period</option>
                  <option value="project">Project</option>
                </select>
              </label>
              {sType === 'calendar' ? (
                <>
                  <div className="field-row">
                    <label className="field">
                      <span className="field-label">Start</span>
                      <input className="input tabular" type="date" value={sStart} onChange={(e) => setSStart(e.target.value)} />
                    </label>
                    <label className="field">
                      <span className="field-label">End</span>
                      <input className="input tabular" type="date" value={sEnd} onChange={(e) => setSEnd(e.target.value)} />
                    </label>
                  </div>
                  <div className="field">
                    <span className="field-label">Tags</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {tags.map((t) => {
                        const selected = sTagIds.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            className={`btn btn-sm ${selected ? 'btn-primary' : 'btn-secondary'}`}
                            style={selected ? { background: t.color } : undefined}
                            onClick={() =>
                              setSTagIds((prev) =>
                                prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id]
                              )
                            }
                          >
                            {t.emoji} {t.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <label className="field">
                  <span className="field-label">Project</span>
                  <select className="select" value={sProjectId} onChange={(e) => setSProjectId(e.target.value)}>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                </label>
              )}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="field-label">Details</span>
                <button type="button" className={`switch ${sDetails ? 'checked' : ''}`} onClick={() => setSDetails((v) => !v)} />
              </div>
              <div className="modal-footer" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShareModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Link Hub Modal */}
      {hubModal && (
        <div className="modal-backdrop" onClick={() => setHubModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h2 className="modal-title">{editHub ? 'Edit Link Page' : 'New Link Page'}</h2>
              <button type="button" className="btn-icon" onClick={() => setHubModal(false)}><X size={16} /></button>
            </div>
            {hError && <div className="error-banner">{hError}</div>}
            <form onSubmit={saveHub} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field-row" style={{ gridTemplateColumns: '72px 1fr' }}>
                <label className="field">
                  <span className="field-label">Avatar</span>
                  <input className="input" style={{ textAlign: 'center' }} value={hEmoji} onChange={(e) => setHEmoji(e.target.value)} />
                </label>
                <label className="field">
                  <span className="field-label">Name</span>
                  <input className="input" value={hName} onChange={(e) => setHName(e.target.value)} required />
                </label>
              </div>
              <div className="field-row">
                <label className="field">
                  <span className="field-label">Slug (/l/)</span>
                  <input className="input" value={hSlug} onChange={(e) => setHSlug(e.target.value)} required />
                </label>
                <label className="field">
                  <span className="field-label">Theme</span>
                  <select className="select" value={hTheme} onChange={(e) => setHTheme(e.target.value as 'auto' | 'light' | 'dark')}>
                    <option value="auto">Auto</option>
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </label>
              </div>
              <label className="field">
                <span className="field-label">Bio</span>
                <input className="input" value={hBio} onChange={(e) => setHBio(e.target.value)} />
              </label>
              <div className="field">
                <span className="field-label">Accent</span>
                <div className="swatch-row">
                  {COLOR_PALETTE.slice(0, 8).map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`swatch-btn ${hAccent === c ? 'selected' : ''}`}
                      style={{ background: c }}
                      onClick={() => setHAccent(c)}
                    />
                  ))}
                </div>
              </div>
              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="field-label">Links</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setHLinks((prev) => [...prev, { id: uid(), title: '', url: 'https://', emoji: '🔗', active: true }])
                    }
                  >
                    <Plus size={13} />
                    Add
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {hLinks.map((lnk) => (
                    <div key={lnk.id} style={{ display: 'grid', gridTemplateColumns: '48px 1fr 1.3fr auto', gap: 6, alignItems: 'center' }}>
                      <input
                        className="input"
                        style={{ textAlign: 'center', padding: '6px' }}
                        value={lnk.emoji}
                        onChange={(e) =>
                          setHLinks((prev) =>
                            prev.map((x) => (x.id === lnk.id ? { ...x, emoji: e.target.value } : x))
                          )
                        }
                      />
                      <input
                        className="input"
                        value={lnk.title}
                        onChange={(e) =>
                          setHLinks((prev) =>
                            prev.map((x) => (x.id === lnk.id ? { ...x, title: e.target.value } : x))
                          )
                        }
                      />
                      <input
                        className="input"
                        value={lnk.url}
                        onChange={(e) =>
                          setHLinks((prev) =>
                            prev.map((x) => (x.id === lnk.id ? { ...x, url: e.target.value } : x))
                          )
                        }
                      />
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => setHLinks((prev) => prev.filter((x) => x.id !== lnk.id))}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="modal-footer" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setHubModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
