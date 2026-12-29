import { errorResponse, jsonResponse } from '../../_lib/auth';
import {
  buildSessionCookie,
  generateId,
  generateToken,
  hashPassword,
  SESSION_TTL_DAYS,
  sha256Hex,
} from '../../_lib/crypto';
import { DEFAULT_SETTINGS, DEFAULT_TAGS, MALAYSIA_PUBLIC_HOLIDAYS } from '../../_lib/defaults';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let body: { email?: string; password?: string; displayName?: string };
  try {
    body = await request.json();
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  const email = (body.email ?? '').trim().toLowerCase();
  const password = body.password ?? '';
  const displayName = (body.displayName ?? '').trim() || email.split('@')[0] || 'User';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return errorResponse('Invalid email', 400);
  }
  if (password.length < 8) {
    return errorResponse('Password must be at least 8 characters', 400);
  }

  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existing) {
    return errorResponse('Account already exists', 409);
  }

  const userId = generateId();
  const { hash, salt } = await hashPassword(password);
  const token = generateToken(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1000).toISOString();

  const stmts: D1PreparedStatement[] = [
    env.DB.prepare(
      'INSERT INTO users (id, email, display_name, password_hash, password_salt) VALUES (?, ?, ?, ?, ?)'
    ).bind(userId, email, displayName, hash, salt),
    env.DB.prepare(
      'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'
    ).bind(tokenHash, userId, expiresAt),
    env.DB.prepare(
      'INSERT INTO user_settings (user_id, data_json) VALUES (?, ?)'
    ).bind(userId, JSON.stringify(DEFAULT_SETTINGS)),
  ];

  for (const tag of DEFAULT_TAGS) {
    stmts.push(
      env.DB.prepare(
        'INSERT INTO tags (id, user_id, name, color, emoji, sort_order, is_visible) VALUES (?, ?, ?, ?, ?, ?, 1)'
      ).bind(generateId(), userId, tag.name, tag.color, tag.emoji, tag.sort_order)
    );
  }

  for (const h of MALAYSIA_PUBLIC_HOLIDAYS) {
    stmts.push(
      env.DB.prepare(
        'INSERT INTO public_holidays (id, user_id, holiday_date, name, region, is_custom, is_enabled) VALUES (?, ?, ?, ?, ?, 0, 1)'
      ).bind(generateId(), userId, h.date, h.name, h.region)
    );
  }

  await env.DB.batch(stmts);

  return jsonResponse(
    {
      user: {
        id: userId,
        email,
        display_name: displayName,
      },
    },
    201,
    { 'Set-Cookie': buildSessionCookie(token, request.url) }
  );
};
