import { jsonResponse, requireUser } from '../_lib/auth';
import { DEFAULT_SETTINGS } from '../_lib/defaults';
import type { Env } from '../_lib/types';

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;
  const uid = userOrRes.id;

  const [
    settingsRes,
    tagsRes,
    eventsRes,
    todosRes,
    brainDumpsRes,
    projectsRes,
    habitsRes,
    habitLogsRes,
    countdownsRes,
    semestersRes,
    unitsRes,
    classSessionsRes,
    cancelledClassesRes,
    publicHolidaysRes,
    icsSubscriptionsRes,
    shareLinksRes,
    linkHubsRes,
  ] = await env.DB.batch([
    env.DB.prepare('SELECT data_json FROM user_settings WHERE user_id = ?').bind(uid),
    env.DB.prepare('SELECT * FROM tags WHERE user_id = ? ORDER BY sort_order ASC, name ASC').bind(uid),
    env.DB.prepare('SELECT * FROM events WHERE user_id = ? ORDER BY start_at ASC').bind(uid),
    env.DB.prepare('SELECT * FROM todos WHERE user_id = ? ORDER BY sort_order ASC, created_at DESC').bind(uid),
    env.DB.prepare('SELECT * FROM brain_dumps WHERE user_id = ? ORDER BY is_pinned DESC, updated_at DESC').bind(uid),
    env.DB.prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY sort_order ASC, created_at DESC').bind(uid),
    env.DB.prepare('SELECT * FROM habits WHERE user_id = ? ORDER BY created_at ASC').bind(uid),
    env.DB.prepare('SELECT habit_id, log_date, count FROM habit_logs WHERE user_id = ?').bind(uid),
    env.DB.prepare('SELECT * FROM countdowns WHERE user_id = ? ORDER BY is_pinned DESC, target_date ASC').bind(uid),
    env.DB.prepare('SELECT * FROM semesters WHERE user_id = ? ORDER BY start_date DESC').bind(uid),
    env.DB.prepare('SELECT * FROM units WHERE user_id = ? ORDER BY code ASC').bind(uid),
    env.DB.prepare('SELECT * FROM class_sessions WHERE user_id = ? ORDER BY day_of_week ASC, start_time ASC').bind(uid),
    env.DB.prepare('SELECT * FROM cancelled_classes WHERE user_id = ? ORDER BY class_date DESC').bind(uid),
    env.DB.prepare('SELECT * FROM public_holidays WHERE user_id = ? ORDER BY holiday_date ASC').bind(uid),
    env.DB.prepare('SELECT * FROM ics_subscriptions WHERE user_id = ? ORDER BY name ASC').bind(uid),
    env.DB.prepare('SELECT * FROM share_links WHERE user_id = ? ORDER BY created_at DESC').bind(uid),
    env.DB.prepare('SELECT * FROM link_hubs WHERE user_id = ? ORDER BY updated_at DESC').bind(uid),
  ]);

  let parsedSettings = DEFAULT_SETTINGS;
  const rawSettings = (settingsRes.results?.[0] as { data_json?: string } | undefined)?.data_json;
  if (rawSettings) {
    try {
      parsedSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(rawSettings) };
    } catch {
      parsedSettings = DEFAULT_SETTINGS;
    }
  }

  return jsonResponse({
    user: userOrRes,
    settings: parsedSettings,
    tags: tagsRes.results ?? [],
    events: eventsRes.results ?? [],
    todos: todosRes.results ?? [],
    brain_dumps: brainDumpsRes.results ?? [],
    projects: projectsRes.results ?? [],
    habits: habitsRes.results ?? [],
    habit_logs: habitLogsRes.results ?? [],
    countdowns: countdownsRes.results ?? [],
    semesters: semestersRes.results ?? [],
    units: unitsRes.results ?? [],
    class_sessions: classSessionsRes.results ?? [],
    cancelled_classes: cancelledClassesRes.results ?? [],
    public_holidays: publicHolidaysRes.results ?? [],
    ics_subscriptions: icsSubscriptionsRes.results ?? [],
    share_links: shareLinksRes.results ?? [],
    link_hubs: linkHubsRes.results ?? [],
  });
};
