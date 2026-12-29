import { errorResponse, jsonResponse } from '../../../_lib/auth';
import type { Env } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  const slug = String(params.slug ?? '').trim().toLowerCase();
  if (!slug) return errorResponse('Not found', 404);

  const share = await env.DB.prepare(
    'SELECT * FROM share_links WHERE slug = ? AND is_active = 1'
  )
    .bind(slug)
    .first<{
      id: string;
      user_id: string;
      slug: string;
      type: 'calendar' | 'project';
      title: string;
      start_date: string | null;
      end_date: string | null;
      project_id: string | null;
      show_details: number;
      tag_ids_json: string;
      created_at: string;
    }>();

  if (!share) return errorResponse('Share link not found', 404);

  const tagsRes = await env.DB.prepare('SELECT id, name, color, emoji FROM tags WHERE user_id = ?')
    .bind(share.user_id)
    .all<{ id: string; name: string; color: string; emoji: string }>();

  const owner = await env.DB.prepare('SELECT display_name FROM users WHERE id = ?')
    .bind(share.user_id)
    .first<{ display_name: string }>();

  if (share.type === 'project' && share.project_id) {
    const project = await env.DB.prepare(
      `SELECT id, title, type, status, priority, due_date, tag_id, progress, description, subtasks_json
       FROM projects WHERE id = ? AND user_id = ?`
    )
      .bind(share.project_id, share.user_id)
      .first();

    if (!project) return errorResponse('Shared project not found', 404);

    return jsonResponse({
      share: {
        slug: share.slug,
        type: 'project',
        title: share.title,
        show_details: Boolean(share.show_details),
        owner_name: owner?.display_name ?? '',
      },
      project,
      tags: tagsRes.results ?? [],
    });
  }

  let allowedTagIds: string[] = [];
  try {
    allowedTagIds = JSON.parse(share.tag_ids_json || '[]');
  } catch {
    allowedTagIds = [];
  }

  const eventsRes = await env.DB.prepare(
    `SELECT id, title, start_at, end_at, all_day, tag_id, location, notes, is_done
     FROM events
     WHERE user_id = ?
     ORDER BY start_at ASC`
  )
    .bind(share.user_id)
    .all<{
      id: string;
      title: string;
      start_at: string;
      end_at: string;
      all_day: number;
      tag_id: string | null;
      location: string;
      notes: string;
      is_done: number;
    }>();

  const filteredEvents = (eventsRes.results ?? [])
    .filter((ev) => {
      const evDate = ev.start_at.slice(0, 10);
      if (share.start_date && evDate < share.start_date) return false;
      if (share.end_date && evDate > share.end_date) return false;
      if (allowedTagIds.length > 0 && (!ev.tag_id || !allowedTagIds.includes(ev.tag_id))) {
        return false;
      }
      return true;
    })
    .map((ev) => ({
      ...ev,
      location: share.show_details ? ev.location : '',
      notes: share.show_details ? ev.notes : '',
    }));

  return jsonResponse({
    share: {
      slug: share.slug,
      type: 'calendar',
      title: share.title,
      start_date: share.start_date,
      end_date: share.end_date,
      show_details: Boolean(share.show_details),
      owner_name: owner?.display_name ?? '',
    },
    events: filteredEvents,
    tags: tagsRes.results ?? [],
  });
};
