import { jsonResponse, requireUser } from '../../_lib/auth';
import { generateId } from '../../_lib/crypto';
import { MALAYSIA_PUBLIC_HOLIDAYS } from '../../_lib/defaults';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;

  const stmts: D1PreparedStatement[] = [
    env.DB.prepare('DELETE FROM public_holidays WHERE user_id = ? AND is_custom = 0').bind(
      userOrRes.id
    ),
  ];

  for (const h of MALAYSIA_PUBLIC_HOLIDAYS) {
    stmts.push(
      env.DB.prepare(
        'INSERT INTO public_holidays (id, user_id, holiday_date, name, region, is_custom, is_enabled) VALUES (?, ?, ?, ?, ?, 0, 1)'
      ).bind(generateId(), userOrRes.id, h.date, h.name, h.region)
    );
  }

  await env.DB.batch(stmts);
  const res = await env.DB.prepare(
    'SELECT * FROM public_holidays WHERE user_id = ? ORDER BY holiday_date ASC'
  )
    .bind(userOrRes.id)
    .all();

  return jsonResponse({ public_holidays: res.results ?? [] });
};
