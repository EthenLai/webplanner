import { errorResponse, jsonResponse } from '../../_lib/auth';
import {
  buildSessionCookie,
  generateToken,
  SESSION_TTL_DAYS,
  sha256Hex,
  verifyPassword,
} from '../../_lib/crypto';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';

  if (!email || !password) {
    return errorResponse('Email and password required', 400);
  }

  const user = await env.DB.prepare(
    'SELECT id, email, display_name, password_hash, password_salt FROM users WHERE email = ?'
  )
    .bind(email)
    .first<{
      id: string;
      email: string;
      display_name: string;
      password_hash: string;
      password_salt: string;
    }>();

  if (!user) {
    return errorResponse('Invalid credentials', 401);
  }

  const valid = await verifyPassword(password, user.password_hash, user.password_salt);
  if (!valid) {
    return errorResponse('Invalid credentials', 401);
  }

  const token = generateToken(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1000).toISOString();

  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(tokenHash, user.id, expiresAt)
    .run();

  return jsonResponse(
    {
      user: {
        id: user.id,
        email: user.email,
        display_name: user.display_name,
      },
    },
    200,
    { 'Set-Cookie': buildSessionCookie(token, request.url) }
  );
};
