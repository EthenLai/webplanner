import { errorResponse, getSessionUser, jsonResponse, requireUser } from '../../_lib/auth';
import { hashPassword, verifyPassword } from '../../_lib/crypto';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const user = await getSessionUser(request, env);
  if (!user) return errorResponse('Unauthorized', 401);
  return jsonResponse({ user });
};

export const onRequestPatch: PagesFunction<Env> = async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;

  let body: { displayName?: string; currentPassword?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  if (typeof body.displayName === 'string') {
    const trimmed = body.displayName.trim();
    if (!trimmed) return errorResponse('Display name required', 400);
    await env.DB.prepare('UPDATE users SET display_name = ? WHERE id = ?')
      .bind(trimmed, userOrRes.id)
      .run();
  }

  if (body.newPassword) {
    if (body.newPassword.length < 8) {
      return errorResponse('Password must be at least 8 characters', 400);
    }
    const row = await env.DB.prepare('SELECT password_hash, password_salt FROM users WHERE id = ?')
      .bind(userOrRes.id)
      .first<{ password_hash: string; password_salt: string }>();
    if (!row || !body.currentPassword) {
      return errorResponse('Current password required', 400);
    }
    const valid = await verifyPassword(body.currentPassword, row.password_hash, row.password_salt);
    if (!valid) {
      return errorResponse('Invalid current password', 401);
    }
    const { hash, salt } = await hashPassword(body.newPassword);
    await env.DB.prepare('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?')
      .bind(hash, salt, userOrRes.id)
      .run();
  }

  const updated = await env.DB.prepare(
    'SELECT id, email, display_name, created_at FROM users WHERE id = ?'
  )
    .bind(userOrRes.id)
    .first();

  return jsonResponse({ user: updated });
};
