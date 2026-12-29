import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, MapPin } from 'lucide-react';
import type { HubLinkItem, LinkHub, PlannerEvent, ProjectItem, Subtask, Tag } from '../types/models';
import { api } from '../utils/api';

export const PublicSharePage: React.FC<{ slug: string }> = ({ slug }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState<{
    share: {
      title: string;
      type: 'calendar' | 'project';
      start_date?: string;
      end_date?: string;
      owner_name?: string;
      show_details: boolean;
    };
    events?: PlannerEvent[];
    project?: ProjectItem;
    tags: Tag[];
  } | null>(null);

  useEffect(() => {
    api
      .get<typeof data>(`/api/public/share/${encodeURIComponent(slug)}`)
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof Error ? err.message : 'Not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="public-page"><div className="public-container">…</div></div>;
  if (error || !data) return <div className="public-page"><div className="public-container">{error || 'Not found'}</div></div>;

  const getTag = (id: string | null) => data.tags.find((t) => t.id === id);

  return (
    <div className="public-page">
      <div className="public-container">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em' }}>
            {data.share.title}
          </h1>
          <div style={{ color: 'var(--ink-secondary)', fontSize: 13.5 }} className="tabular">
            {data.share.owner_name}
            {data.share.type === 'calendar' && data.share.start_date && (
              <> · {data.share.start_date} – {data.share.end_date}</>
            )}
          </div>
        </div>

        {data.share.type === 'project' && data.project ? (
          <div className="surface panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-sem" style={{ textTransform: 'capitalize' }}>
                {data.project.status.replace('_', ' ')}
              </span>
              <span className="tabular" style={{ fontWeight: 600 }}>{data.project.progress}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${data.project.progress}%` }} />
            </div>
            {data.share.show_details && data.project.description && (
              <div style={{ fontSize: 14, color: 'var(--ink-secondary)', whiteSpace: 'pre-wrap' }}>
                {data.project.description}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(() => {
                let subs: Subtask[] = [];
                try {
                  subs = JSON.parse(data.project.subtasks_json || '[]');
                } catch {
                  subs = [];
                }
                return subs.map((s) => (
                  <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className={`check-circle ${s.done ? 'checked' : ''}`}>
                      {s.done && <Check size={10} strokeWidth={3} />}
                    </span>
                    <span style={{ textDecoration: s.done ? 'line-through' : 'none', opacity: s.done ? 0.6 : 1 }}>
                      {s.title}
                    </span>
                  </div>
                ));
              })()}
            </div>
          </div>
        ) : (
          <div className="surface-grouped">
            {(data.events || []).map((ev) => {
              const tag = getTag(ev.tag_id);
              return (
                <div key={ev.id} className="setting-row" style={{ alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: 10, minWidth: 0, flex: 1 }}>
                    <span className="tag-dot" style={{ marginTop: 6, background: tag?.color || 'var(--accent)' }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14.5 }}>{ev.title}</div>
                      <div className="tabular" style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                        {ev.start_at.slice(0, 10)}
                        {!ev.all_day && ev.start_at.includes('T') && ` · ${ev.start_at.slice(11, 16)} – ${ev.end_at.slice(11, 16)}`}
                      </div>
                      {ev.location && (
                        <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                          <MapPin size={12} /> {ev.location}
                        </div>
                      )}
                      {ev.notes && (
                        <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4, whiteSpace: 'pre-wrap' }}>
                          {ev.notes}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {(data.events || []).length === 0 && (
              <div className="setting-row" style={{ color: 'var(--ink-tertiary)' }}>—</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const PublicLinkHubPage: React.FC<{ slug: string }> = ({ slug }) => {
  const [loading, setLoading] = useState(true);
  const [hub, setHub] = useState<LinkHub | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<{ hub: LinkHub }>(`/api/public/hub/${encodeURIComponent(slug)}`)
      .then((res) => {
        setHub(res.hub);
        if (res.hub.theme === 'dark' || res.hub.theme === 'light') {
          document.documentElement.setAttribute('data-theme', res.hub.theme);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="public-page"><div className="hub-container">…</div></div>;
  if (error || !hub) return <div className="public-page"><div className="hub-container">{error || 'Not found'}</div></div>;

  let links: HubLinkItem[] = [];
  try {
    links = JSON.parse(hub.links_json || '[]');
  } catch {
    links = [];
  }

  return (
    <div className="public-page">
      <div className="hub-container">
        <div
          style={{
            width: 78,
            height: 78,
            borderRadius: '50%',
            background: hub.accent_color || 'var(--accent)',
            display: 'grid',
            placeItems: 'center',
            fontSize: 34,
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          {hub.avatar_emoji || '✨'}
        </div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: '-0.025em' }}>
          {hub.display_name}
        </h1>
        {hub.bio && (
          <div style={{ fontSize: 14, color: 'var(--ink-secondary)', textAlign: 'center', marginTop: -8 }}>
            {hub.bio}
          </div>
        )}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
          {links
            .filter((l) => l.active !== false)
            .map((l) => (
              <a
                key={l.id}
                href={l.url}
                target="_blank"
                rel="noreferrer"
                className="hub-link-card"
              >
                <span style={{ fontSize: 19 }}>{l.emoji || '🔗'}</span>
                <span style={{ flex: 1 }}>{l.title}</span>
                <ExternalLink size={14} style={{ color: 'var(--ink-tertiary)' }} />
              </a>
            ))}
        </div>
      </div>
    </div>
  );
};
