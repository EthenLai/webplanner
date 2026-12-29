import { errorResponse, jsonResponse, requireUser } from '../../_lib/auth';
import type { Env } from '../../_lib/types';

interface ParsedIcsEvent {
  uid: string;
  title: string;
  start_at: string;
  end_at: string;
  all_day: boolean;
  location: string;
  notes: string;
}

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h.endsWith('.local')) return true;
  if (/^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  if (/^169\.254\./.test(h) || /^0\./.test(h)) return true;
  return false;
}

function unfoldLines(ics: string): string[] {
  const raw = ics.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const out: string[] = [];
  for (const line of raw) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && out.length > 0) {
      out[out.length - 1] += line.slice(1);
    } else {
      out.push(line);
    }
  }
  return out;
}

function unescapeIcsText(val: string): string {
  return val
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\');
}

function parseIcsDate(raw: string): { value: string; allDay: boolean } {
  const cleaned = raw.trim();
  if (/^\d{8}$/.test(cleaned)) {
    const y = cleaned.slice(0, 4);
    const m = cleaned.slice(4, 6);
    const d = cleaned.slice(6, 8);
    return { value: `${y}-${m}-${d}`, allDay: true };
  }
  const match = cleaned.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (match) {
    const [, y, m, d, hh, mm] = match;
    if (match[7] === 'Z') {
      const dt = new Date(`${y}-${m}-${d}T${hh}:${mm}:00Z`);
      const pad = (n: number) => String(n).padStart(2, '0');
      return {
        value: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
        allDay: false,
      };
    }
    return { value: `${y}-${m}-${d}T${hh}:${mm}`, allDay: false };
  }
  return { value: cleaned.slice(0, 16), allDay: false };
}

function parseIcs(icsText: string): ParsedIcsEvent[] {
  const lines = unfoldLines(icsText);
  const events: ParsedIcsEvent[] = [];
  let inEvent = false;
  let current: Partial<ParsedIcsEvent> & { uid?: string } = {};

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      current = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      inEvent = false;
      if (current.title && current.start_at) {
        events.push({
          uid: current.uid || `${current.title}-${current.start_at}`,
          title: current.title,
          start_at: current.start_at,
          end_at: current.end_at || current.start_at,
          all_day: Boolean(current.all_day),
          location: current.location || '',
          notes: current.notes || '',
        });
      }
      continue;
    }
    if (!inEvent) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const keyPart = line.slice(0, colonIdx);
    const valPart = line.slice(colonIdx + 1);
    const key = keyPart.split(';')[0].toUpperCase();

    if (key === 'UID') current.uid = valPart.trim();
    else if (key === 'SUMMARY') current.title = unescapeIcsText(valPart);
    else if (key === 'LOCATION') current.location = unescapeIcsText(valPart);
    else if (key === 'DESCRIPTION') current.notes = unescapeIcsText(valPart);
    else if (key === 'DTSTART') {
      const parsed = parseIcsDate(valPart);
      current.start_at = parsed.value;
      current.all_day = parsed.allDay || keyPart.toUpperCase().includes('VALUE=DATE');
    } else if (key === 'DTEND') {
      const parsed = parseIcsDate(valPart);
      current.end_at = parsed.value;
    }
  }

  return events.slice(0, 1000);
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;

  let body: { url?: string; subscriptionId?: string };
  try {
    body = await request.json();
  } catch {
    return errorResponse('Invalid JSON', 400);
  }

  const rawUrl = (body.url ?? '').trim().replace(/^webcal:\/\//i, 'https://');
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return errorResponse('Invalid URL', 400);
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return errorResponse('Only HTTP/HTTPS URLs supported', 400);
  }
  if (isBlockedHost(parsedUrl.hostname)) {
    return errorResponse('Host not allowed', 400);
  }

  let text = '';
  try {
    const res = await fetch(parsedUrl.toString(), {
      headers: { Accept: 'text/calendar, text/plain, */*' },
    });
    if (!res.ok) {
      return errorResponse(`Feed returned ${res.status}`, 502);
    }
    text = await res.text();
  } catch {
    return errorResponse('Unable to reach calendar URL', 502);
  }

  const events = parseIcs(text);
  const syncedAt = new Date().toISOString();

  if (body.subscriptionId) {
    await env.DB.prepare(
      `UPDATE ics_subscriptions
       SET cached_events_json = ?, last_synced_at = ?
       WHERE id = ? AND user_id = ?`
    )
      .bind(JSON.stringify(events), syncedAt, body.subscriptionId, userOrRes.id)
      .run();
  }

  return jsonResponse({ events, count: events.length, last_synced_at: syncedAt });
};
