import { errorResponse, jsonResponse, requireUser } from '../_lib/auth';
import { DEFAULT_SETTINGS } from '../_lib/defaults';
import type { Env } from '../_lib/types';

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  const merged = { ...DEFAULT_SETTINGS, ...body };
  await env.DB.prepare(
    `INSERT INTO user_settings (user_id, data_json, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET data_json = excluded.data_json, updated_at = datetime('now')`
  )
    .bind(userOrRes.id, JSON.stringify(merged))
    .run();

  return jsonResponse({ settings: merged });
};
