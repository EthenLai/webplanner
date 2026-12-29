import { jsonResponse } from '../../_lib/auth';
import {
  buildClearSessionCookie,
  parseCookie,
  SESSION_COOKIE_NAME,
  sha256Hex,
} from '../../_lib/crypto';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const token = parseCookie(request.headers.get('Cookie'), SESSION_COOKIE_NAME);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  return jsonResponse({ ok: true }, 200, {
    'Set-Cookie': buildClearSessionCookie(request.url),
  });
};
