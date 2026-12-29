import { errorResponse, jsonResponse } from '../../../_lib/auth';
import type { Env } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  const slug = String(params.slug ?? '').trim().toLowerCase();
  if (!slug) return errorResponse('Not found', 404);

  const hub = await env.DB.prepare(
    `SELECT slug, display_name, bio, avatar_emoji, theme, accent_color, links_json
     FROM link_hubs WHERE slug = ? AND is_active = 1`
  )
    .bind(slug)
    .first();

  if (!hub) return errorResponse('Link page not found', 404);

  return jsonResponse({ hub });
};
