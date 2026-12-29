import { errorResponse, jsonResponse, requireUser } from '../../../_lib/auth';
import type { Env } from '../../../_lib/types';

type TableConfig = {
  columns: string[];
};

const ALLOWED_TABLES: Record<string, TableConfig> = {
  tags: {
    columns: ['id', 'name', 'color', 'emoji', 'sort_order', 'is_visible'],
  },
  events: {
    columns: [
      'id',
      'title',
      'start_at',
      'end_at',
      'all_day',
      'tag_id',
      'location',
      'notes',
      'is_done',
      'source_type',
      'source_id',
      'created_at',
      'updated_at',
    ],
  },
  todos: {
    columns: [
      'id',
      'title',
      'notes',
      'tag_id',
      'priority',
      'due_date',
      'duration_mins',
      'is_done',
      'sort_order',
      'scheduled_event_id',
      'created_at',
      'updated_at',
    ],
  },
  brain_dumps: {
    columns: ['id', 'content', 'tag_id', 'is_pinned', 'created_at', 'updated_at'],
  },
  projects: {
    columns: [
      'id',
      'title',
      'type',
      'status',
      'priority',
      'due_date',
      'tag_id',
      'semester_id',
      'unit_id',
      'progress',
      'description',
      'subtasks_json',
      'sort_order',
      'created_at',
      'updated_at',
    ],
  },
  habits: {
    columns: ['id', 'name', 'emoji', 'color', 'target_per_week', 'archived', 'created_at'],
  },
  countdowns: {
    columns: [
      'id',
      'title',
      'target_date',
      'emoji',
      'color',
      'tag_id',
      'is_pinned',
      'repeat_yearly',
      'is_lunar',
      'notes',
      'created_at',
    ],
  },
  semesters: {
    columns: ['id', 'name', 'start_date', 'end_date', 'break_start', 'break_end', 'created_at'],
  },
  units: {
    columns: ['id', 'semester_id', 'code', 'name', 'credits', 'color', 'instructor', 'created_at'],
  },
  class_sessions: {
    columns: [
      'id',
      'semester_id',
      'unit_id',
      'day_of_week',
      'start_time',
      'end_time',
      'location',
      'session_type',
      'created_at',
    ],
  },
  cancelled_classes: {
    columns: ['id', 'class_session_id', 'class_date', 'reason', 'cancelled_at'],
  },
  public_holidays: {
    columns: ['id', 'holiday_date', 'name', 'region', 'is_custom', 'is_enabled'],
  },
  ics_subscriptions: {
    columns: ['id', 'name', 'url', 'color', 'tag_id', 'is_enabled', 'last_synced_at', 'cached_events_json'],
  },
  share_links: {
    columns: [
      'id',
      'slug',
      'type',
      'title',
      'start_date',
      'end_date',
      'project_id',
      'show_details',
      'tag_ids_json',
      'is_active',
      'created_at',
    ],
  },
  link_hubs: {
    columns: [
      'id',
      'slug',
      'display_name',
      'bio',
      'avatar_emoji',
      'theme',
      'accent_color',
      'links_json',
      'is_active',
      'updated_at',
    ],
  },
};

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}

export const onRequestPut: PagesFunction<Env> = async ({ request, env, params }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;

  const collection = String(params.collection ?? '');
  const config = ALLOWED_TABLES[collection];
  if (!config) return errorResponse('Unknown collection', 404);

  const idParam = Array.isArray(params.id) ? params.id[0] : params.id;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  const recordId = String(idParam ?? body.id ?? '').trim();
  if (!recordId) return errorResponse('Record id required', 400);

  if (collection === 'share_links' || collection === 'link_hubs') {
    if (typeof body.slug === 'string') {
      const clean = sanitizeSlug(body.slug);
      if (!clean || clean.length < 2) return errorResponse('Slug must be at least 2 characters', 400);
      body.slug = clean;
      const conflict = await env.DB.prepare(
        `SELECT id, user_id FROM ${collection} WHERE slug = ? AND id != ?`
      )
        .bind(clean, recordId)
        .first<{ id: string; user_id: string }>();
      if (conflict) return errorResponse('Slug already taken', 409);
    }
  }

  // Prevent overwriting another user's record with a forged ID
  const existing = await env.DB.prepare(`SELECT user_id FROM ${collection} WHERE id = ?`)
    .bind(recordId)
    .first<{ user_id: string }>();
  if (existing && existing.user_id !== userOrRes.id) {
    return errorResponse('Forbidden', 403);
  }

  const cols = ['id', 'user_id'];
  const vals: unknown[] = [recordId, userOrRes.id];

  for (const col of config.columns) {
    if (col === 'id') continue;
    if (Object.prototype.hasOwnProperty.call(body, col)) {
      cols.push(col);
      const v = body[col];
      vals.push(typeof v === 'boolean' ? (v ? 1 : 0) : v === undefined ? null : v);
    }
  }

  const placeholders = cols.map(() => '?').join(', ');
  const updateAssignments = cols
    .filter((c) => c !== 'id' && c !== 'user_id')
    .map((c) => `${c} = excluded.${c}`)
    .join(', ');

  const sql = updateAssignments
    ? `INSERT INTO ${collection} (${cols.join(', ')}) VALUES (${placeholders})
       ON CONFLICT(id) DO UPDATE SET ${updateAssignments}`
    : `INSERT OR IGNORE INTO ${collection} (${cols.join(', ')}) VALUES (${placeholders})`;

  await env.DB.prepare(sql).bind(...vals).run();

  const saved = await env.DB.prepare(`SELECT * FROM ${collection} WHERE id = ? AND user_id = ?`)
    .bind(recordId, userOrRes.id)
    .first();

  return jsonResponse({ item: saved });
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env, params }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;

  const collection = String(params.collection ?? '');
  if (!ALLOWED_TABLES[collection]) return errorResponse('Unknown collection', 404);

  const idParam = Array.isArray(params.id) ? params.id[0] : params.id;
  if (!idParam) return errorResponse('Record id required', 400);

  await env.DB.prepare(`DELETE FROM ${collection} WHERE id = ? AND user_id = ?`)
    .bind(idParam, userOrRes.id)
    .run();

  return jsonResponse({ ok: true, id: idParam });
};
