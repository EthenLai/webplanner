import { errorResponse, jsonResponse, requireUser } from '../_lib/auth';
import type { Env } from '../_lib/types';

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;

  let body: { habit_id?: string; log_date?: string; count?: number };
  try {
    body = await request.json();
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  if (!body.habit_id || !body.log_date) {
    return errorResponse('habit_id and log_date required', 400);
  }

  const habit = await env.DB.prepare('SELECT id FROM habits WHERE id = ? AND user_id = ?')
    .bind(body.habit_id, userOrRes.id)
    .first();
  if (!habit) return errorResponse('Habit not found', 404);

  const count = Math.max(0, Math.round(Number(body.count ?? 1)));
  if (count === 0) {
    await env.DB.prepare(
      'DELETE FROM habit_logs WHERE habit_id = ? AND log_date = ? AND user_id = ?'
    )
      .bind(body.habit_id, body.log_date, userOrRes.id)
      .run();
    return jsonResponse({ deleted: true, habit_id: body.habit_id, log_date: body.log_date });
  }

  await env.DB.prepare(
    `INSERT INTO habit_logs (habit_id, user_id, log_date, count)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(habit_id, log_date) DO UPDATE SET count = excluded.count`
  )
    .bind(body.habit_id, userOrRes.id, body.log_date, count)
    .run();

  return jsonResponse({ habit_id: body.habit_id, log_date: body.log_date, count });
};
