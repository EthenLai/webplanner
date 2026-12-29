var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/pages-qZ6yoM/functionsWorker-0.589867165516734.mjs
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
var PBKDF2_ITERATIONS = 1e5;
var KEY_LENGTH_BITS = 256;
function bytesToHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(bytesToHex, "bytesToHex");
__name2(bytesToHex, "bytesToHex");
function hexToBytes(hex) {
  const bytes = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}
__name(hexToBytes, "hexToBytes");
__name2(hexToBytes, "hexToBytes");
function generateId() {
  return crypto.randomUUID();
}
__name(generateId, "generateId");
__name2(generateId, "generateId");
function generateToken(byteLength = 32) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}
__name(generateToken, "generateToken");
__name2(generateToken, "generateToken");
async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
}
__name(sha256Hex, "sha256Hex");
__name2(sha256Hex, "sha256Hex");
async function hashPassword(password, existingSaltHex) {
  const saltBytes = existingSaltHex ? hexToBytes(existingSaltHex) : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256"
    },
    keyMaterial,
    KEY_LENGTH_BITS
  );
  return {
    hash: bytesToHex(new Uint8Array(derived)),
    salt: bytesToHex(saltBytes)
  };
}
__name(hashPassword, "hashPassword");
__name2(hashPassword, "hashPassword");
function timingSafeEqualHex(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
__name(timingSafeEqualHex, "timingSafeEqualHex");
__name2(timingSafeEqualHex, "timingSafeEqualHex");
async function verifyPassword(password, storedHash, storedSalt) {
  const { hash } = await hashPassword(password, storedSalt);
  return timingSafeEqualHex(hash, storedHash);
}
__name(verifyPassword, "verifyPassword");
__name2(verifyPassword, "verifyPassword");
var SESSION_COOKIE_NAME = "cadence_session";
var SESSION_TTL_DAYS = 30;
function parseCookie(header, name) {
  if (!header) return null;
  const parts = header.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}
__name(parseCookie, "parseCookie");
__name2(parseCookie, "parseCookie");
function buildSessionCookie(token, requestUrl, maxAgeSeconds = SESSION_TTL_DAYS * 86400) {
  const isHttps = requestUrl.startsWith("https://");
  const flags2 = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`
  ];
  if (isHttps) flags2.push("Secure");
  return flags2.join("; ");
}
__name(buildSessionCookie, "buildSessionCookie");
__name2(buildSessionCookie, "buildSessionCookie");
function buildClearSessionCookie(requestUrl) {
  return buildSessionCookie("", requestUrl, 0);
}
__name(buildClearSessionCookie, "buildClearSessionCookie");
__name2(buildClearSessionCookie, "buildClearSessionCookie");
function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}
__name(jsonResponse, "jsonResponse");
__name2(jsonResponse, "jsonResponse");
function errorResponse(message, status = 400) {
  return jsonResponse({ error: message }, status);
}
__name(errorResponse, "errorResponse");
__name2(errorResponse, "errorResponse");
async function getSessionUser(request, env) {
  const token = parseCookie(request.headers.get("Cookie"), SESSION_COOKIE_NAME);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.display_name, u.created_at, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`
  ).bind(tokenHash).first();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
    return null;
  }
  return {
    id: row.id,
    email: row.email,
    display_name: row.display_name,
    created_at: row.created_at
  };
}
__name(getSessionUser, "getSessionUser");
__name2(getSessionUser, "getSessionUser");
async function requireUser(request, env) {
  const user = await getSessionUser(request, env);
  if (!user) return errorResponse("Unauthorized", 401);
  return user;
}
__name(requireUser, "requireUser");
__name2(requireUser, "requireUser");
var onRequestGet = /* @__PURE__ */ __name2(async ({ env, params }) => {
  const slug = String(params.slug ?? "").trim().toLowerCase();
  if (!slug) return errorResponse("Not found", 404);
  const hub = await env.DB.prepare(
    `SELECT slug, display_name, bio, avatar_emoji, theme, accent_color, links_json
     FROM link_hubs WHERE slug = ? AND is_active = 1`
  ).bind(slug).first();
  if (!hub) return errorResponse("Link page not found", 404);
  return jsonResponse({ hub });
}, "onRequestGet");
var onRequestGet2 = /* @__PURE__ */ __name2(async ({ env, params }) => {
  const slug = String(params.slug ?? "").trim().toLowerCase();
  if (!slug) return errorResponse("Not found", 404);
  const share = await env.DB.prepare(
    "SELECT * FROM share_links WHERE slug = ? AND is_active = 1"
  ).bind(slug).first();
  if (!share) return errorResponse("Share link not found", 404);
  const tagsRes = await env.DB.prepare("SELECT id, name, color, emoji FROM tags WHERE user_id = ?").bind(share.user_id).all();
  const owner = await env.DB.prepare("SELECT display_name FROM users WHERE id = ?").bind(share.user_id).first();
  if (share.type === "project" && share.project_id) {
    const project = await env.DB.prepare(
      `SELECT id, title, type, status, priority, due_date, tag_id, progress, description, subtasks_json
       FROM projects WHERE id = ? AND user_id = ?`
    ).bind(share.project_id, share.user_id).first();
    if (!project) return errorResponse("Shared project not found", 404);
    return jsonResponse({
      share: {
        slug: share.slug,
        type: "project",
        title: share.title,
        show_details: Boolean(share.show_details),
        owner_name: owner?.display_name ?? ""
      },
      project,
      tags: tagsRes.results ?? []
    });
  }
  let allowedTagIds = [];
  try {
    allowedTagIds = JSON.parse(share.tag_ids_json || "[]");
  } catch {
    allowedTagIds = [];
  }
  const eventsRes = await env.DB.prepare(
    `SELECT id, title, start_at, end_at, all_day, tag_id, location, notes, is_done
     FROM events
     WHERE user_id = ?
     ORDER BY start_at ASC`
  ).bind(share.user_id).all();
  const filteredEvents = (eventsRes.results ?? []).filter((ev) => {
    const evDate = ev.start_at.slice(0, 10);
    if (share.start_date && evDate < share.start_date) return false;
    if (share.end_date && evDate > share.end_date) return false;
    if (allowedTagIds.length > 0 && (!ev.tag_id || !allowedTagIds.includes(ev.tag_id))) {
      return false;
    }
    return true;
  }).map((ev) => ({
    ...ev,
    location: share.show_details ? ev.location : "",
    notes: share.show_details ? ev.notes : ""
  }));
  return jsonResponse({
    share: {
      slug: share.slug,
      type: "calendar",
      title: share.title,
      start_date: share.start_date,
      end_date: share.end_date,
      show_details: Boolean(share.show_details),
      owner_name: owner?.display_name ?? ""
    },
    events: filteredEvents,
    tags: tagsRes.results ?? []
  });
}, "onRequestGet");
var ALLOWED_TABLES = {
  tags: {
    columns: ["id", "name", "color", "emoji", "sort_order", "is_visible"]
  },
  events: {
    columns: [
      "id",
      "title",
      "start_at",
      "end_at",
      "all_day",
      "tag_id",
      "location",
      "notes",
      "is_done",
      "source_type",
      "source_id",
      "created_at",
      "updated_at"
    ]
  },
  todos: {
    columns: [
      "id",
      "title",
      "notes",
      "tag_id",
      "priority",
      "due_date",
      "duration_mins",
      "is_done",
      "sort_order",
      "scheduled_event_id",
      "created_at",
      "updated_at"
    ]
  },
  brain_dumps: {
    columns: ["id", "content", "tag_id", "is_pinned", "created_at", "updated_at"]
  },
  projects: {
    columns: [
      "id",
      "title",
      "type",
      "status",
      "priority",
      "due_date",
      "tag_id",
      "semester_id",
      "unit_id",
      "progress",
      "description",
      "subtasks_json",
      "sort_order",
      "created_at",
      "updated_at"
    ]
  },
  habits: {
    columns: ["id", "name", "emoji", "color", "target_per_week", "archived", "created_at"]
  },
  countdowns: {
    columns: [
      "id",
      "title",
      "target_date",
      "emoji",
      "color",
      "tag_id",
      "is_pinned",
      "repeat_yearly",
      "is_lunar",
      "notes",
      "created_at"
    ]
  },
  semesters: {
    columns: ["id", "name", "start_date", "end_date", "break_start", "break_end", "created_at"]
  },
  units: {
    columns: ["id", "semester_id", "code", "name", "credits", "color", "instructor", "created_at"]
  },
  class_sessions: {
    columns: [
      "id",
      "semester_id",
      "unit_id",
      "day_of_week",
      "start_time",
      "end_time",
      "location",
      "session_type",
      "created_at"
    ]
  },
  cancelled_classes: {
    columns: ["id", "class_session_id", "class_date", "reason", "cancelled_at"]
  },
  public_holidays: {
    columns: ["id", "holiday_date", "name", "region", "is_custom", "is_enabled"]
  },
  ics_subscriptions: {
    columns: ["id", "name", "url", "color", "tag_id", "is_enabled", "last_synced_at", "cached_events_json"]
  },
  share_links: {
    columns: [
      "id",
      "slug",
      "type",
      "title",
      "start_date",
      "end_date",
      "project_id",
      "show_details",
      "tag_ids_json",
      "is_active",
      "created_at"
    ]
  },
  link_hubs: {
    columns: [
      "id",
      "slug",
      "display_name",
      "bio",
      "avatar_emoji",
      "theme",
      "accent_color",
      "links_json",
      "is_active",
      "updated_at"
    ]
  }
};
function sanitizeSlug(raw) {
  return raw.toLowerCase().trim().replace(/[^a-z0-9-_]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 64);
}
__name(sanitizeSlug, "sanitizeSlug");
__name2(sanitizeSlug, "sanitizeSlug");
var onRequestPut = /* @__PURE__ */ __name2(async ({ request, env, params }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;
  const collection = String(params.collection ?? "");
  const config = ALLOWED_TABLES[collection];
  if (!config) return errorResponse("Unknown collection", 404);
  const idParam = Array.isArray(params.id) ? params.id[0] : params.id;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON", 400);
  }
  const recordId = String(idParam ?? body.id ?? "").trim();
  if (!recordId) return errorResponse("Record id required", 400);
  if (collection === "share_links" || collection === "link_hubs") {
    if (typeof body.slug === "string") {
      const clean = sanitizeSlug(body.slug);
      if (!clean || clean.length < 2) return errorResponse("Slug must be at least 2 characters", 400);
      body.slug = clean;
      const conflict = await env.DB.prepare(
        `SELECT id, user_id FROM ${collection} WHERE slug = ? AND id != ?`
      ).bind(clean, recordId).first();
      if (conflict) return errorResponse("Slug already taken", 409);
    }
  }
  const existing = await env.DB.prepare(`SELECT user_id FROM ${collection} WHERE id = ?`).bind(recordId).first();
  if (existing && existing.user_id !== userOrRes.id) {
    return errorResponse("Forbidden", 403);
  }
  const cols = ["id", "user_id"];
  const vals = [recordId, userOrRes.id];
  for (const col of config.columns) {
    if (col === "id") continue;
    if (Object.prototype.hasOwnProperty.call(body, col)) {
      cols.push(col);
      const v = body[col];
      vals.push(typeof v === "boolean" ? v ? 1 : 0 : v === void 0 ? null : v);
    }
  }
  const placeholders = cols.map(() => "?").join(", ");
  const updateAssignments = cols.filter((c) => c !== "id" && c !== "user_id").map((c) => `${c} = excluded.${c}`).join(", ");
  const sql = updateAssignments ? `INSERT INTO ${collection} (${cols.join(", ")}) VALUES (${placeholders})
       ON CONFLICT(id) DO UPDATE SET ${updateAssignments}` : `INSERT OR IGNORE INTO ${collection} (${cols.join(", ")}) VALUES (${placeholders})`;
  await env.DB.prepare(sql).bind(...vals).run();
  const saved = await env.DB.prepare(`SELECT * FROM ${collection} WHERE id = ? AND user_id = ?`).bind(recordId, userOrRes.id).first();
  return jsonResponse({ item: saved });
}, "onRequestPut");
var onRequestDelete = /* @__PURE__ */ __name2(async ({ request, env, params }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;
  const collection = String(params.collection ?? "");
  if (!ALLOWED_TABLES[collection]) return errorResponse("Unknown collection", 404);
  const idParam = Array.isArray(params.id) ? params.id[0] : params.id;
  if (!idParam) return errorResponse("Record id required", 400);
  await env.DB.prepare(`DELETE FROM ${collection} WHERE id = ? AND user_id = ?`).bind(idParam, userOrRes.id).run();
  return jsonResponse({ ok: true, id: idParam });
}, "onRequestDelete");
var onRequestPost = /* @__PURE__ */ __name2(async ({ request, env }) => {
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON", 400);
  }
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  if (!email || !password) {
    return errorResponse("Email and password required", 400);
  }
  const user = await env.DB.prepare(
    "SELECT id, email, display_name, password_hash, password_salt FROM users WHERE email = ?"
  ).bind(email).first();
  if (!user) {
    return errorResponse("Invalid credentials", 401);
  }
  const valid = await verifyPassword(password, user.password_hash, user.password_salt);
  if (!valid) {
    return errorResponse("Invalid credentials", 401);
  }
  const token = generateToken(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1e3).toISOString();
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(tokenHash, user.id, expiresAt).run();
  return jsonResponse(
    {
      user: {
        id: user.id,
        email: user.email,
        display_name: user.display_name
      }
    },
    200,
    { "Set-Cookie": buildSessionCookie(token, request.url) }
  );
}, "onRequestPost");
var onRequestPost2 = /* @__PURE__ */ __name2(async ({ request, env }) => {
  const token = parseCookie(request.headers.get("Cookie"), SESSION_COOKIE_NAME);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
  }
  return jsonResponse({ ok: true }, 200, {
    "Set-Cookie": buildClearSessionCookie(request.url)
  });
}, "onRequestPost");
var onRequestGet3 = /* @__PURE__ */ __name2(async ({ request, env }) => {
  const user = await getSessionUser(request, env);
  if (!user) return errorResponse("Unauthorized", 401);
  return jsonResponse({ user });
}, "onRequestGet");
var onRequestPatch = /* @__PURE__ */ __name2(async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON", 400);
  }
  if (typeof body.displayName === "string") {
    const trimmed = body.displayName.trim();
    if (!trimmed) return errorResponse("Display name required", 400);
    await env.DB.prepare("UPDATE users SET display_name = ? WHERE id = ?").bind(trimmed, userOrRes.id).run();
  }
  if (body.newPassword) {
    if (body.newPassword.length < 8) {
      return errorResponse("Password must be at least 8 characters", 400);
    }
    const row = await env.DB.prepare("SELECT password_hash, password_salt FROM users WHERE id = ?").bind(userOrRes.id).first();
    if (!row || !body.currentPassword) {
      return errorResponse("Current password required", 400);
    }
    const valid = await verifyPassword(body.currentPassword, row.password_hash, row.password_salt);
    if (!valid) {
      return errorResponse("Invalid current password", 401);
    }
    const { hash, salt } = await hashPassword(body.newPassword);
    await env.DB.prepare("UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?").bind(hash, salt, userOrRes.id).run();
  }
  const updated = await env.DB.prepare(
    "SELECT id, email, display_name, created_at FROM users WHERE id = ?"
  ).bind(userOrRes.id).first();
  return jsonResponse({ user: updated });
}, "onRequestPatch");
var DEFAULT_TAGS = [
  { name: "School", color: "#007AFF", emoji: "\u{1F393}", sort_order: 0 },
  { name: "Personal", color: "#34C759", emoji: "\u{1F33F}", sort_order: 1 },
  { name: "Work", color: "#FF9500", emoji: "\u{1F4BC}", sort_order: 2 },
  { name: "Others", color: "#8E8E93", emoji: "\u{1F4CC}", sort_order: 3 }
];
var DEFAULT_SETTINGS = {
  appearance: "auto",
  morningHour: 6,
  nightHour: 18,
  timezone: "Asia/Kuala_Lumpur",
  timeRangeStart: 6,
  timeRangeEnd: 23,
  dateFormat: "YYYY-MM-DD",
  timeFormat: "24h",
  weekStart: 1,
  showDetails: true,
  hideWeekend: false,
  multiWeekCount: 3,
  showAlternativeCalendar: true,
  showPublicHolidays: true,
  activeSemesterId: null
};
var MALAYSIA_PUBLIC_HOLIDAYS = [
  // 2025
  { date: "2025-01-01", name: "New Year's Day", region: "MY" },
  { date: "2025-01-29", name: "Chinese New Year", region: "MY" },
  { date: "2025-01-30", name: "Chinese New Year (Day 2)", region: "MY" },
  { date: "2025-02-01", name: "Federal Territory Day", region: "MY" },
  { date: "2025-02-11", name: "Thaipusam", region: "MY" },
  { date: "2025-03-18", name: "Nuzul Al-Quran", region: "MY" },
  { date: "2025-03-31", name: "Hari Raya Aidilfitri", region: "MY" },
  { date: "2025-04-01", name: "Hari Raya Aidilfitri (Day 2)", region: "MY" },
  { date: "2025-05-01", name: "Labour Day", region: "MY" },
  { date: "2025-05-12", name: "Wesak Day", region: "MY" },
  { date: "2025-06-02", name: "Yang di-Pertuan Agong's Birthday", region: "MY" },
  { date: "2025-06-07", name: "Hari Raya Haji", region: "MY" },
  { date: "2025-06-27", name: "Awal Muharram", region: "MY" },
  { date: "2025-08-31", name: "Merdeka Day", region: "MY" },
  { date: "2025-09-05", name: "Prophet Muhammad's Birthday", region: "MY" },
  { date: "2025-09-16", name: "Malaysia Day", region: "MY" },
  { date: "2025-10-20", name: "Deepavali", region: "MY" },
  { date: "2025-12-25", name: "Christmas Day", region: "MY" },
  // 2026
  { date: "2026-01-01", name: "New Year's Day", region: "MY" },
  { date: "2026-02-01", name: "Federal Territory Day / Thaipusam", region: "MY" },
  { date: "2026-02-17", name: "Chinese New Year", region: "MY" },
  { date: "2026-02-18", name: "Chinese New Year (Day 2)", region: "MY" },
  { date: "2026-03-07", name: "Nuzul Al-Quran", region: "MY" },
  { date: "2026-03-21", name: "Hari Raya Aidilfitri", region: "MY" },
  { date: "2026-03-22", name: "Hari Raya Aidilfitri (Day 2)", region: "MY" },
  { date: "2026-05-01", name: "Labour Day", region: "MY" },
  { date: "2026-05-27", name: "Hari Raya Haji", region: "MY" },
  { date: "2026-05-31", name: "Wesak Day", region: "MY" },
  { date: "2026-06-01", name: "Yang di-Pertuan Agong's Birthday", region: "MY" },
  { date: "2026-06-17", name: "Awal Muharram", region: "MY" },
  { date: "2026-08-25", name: "Prophet Muhammad's Birthday", region: "MY" },
  { date: "2026-08-31", name: "Merdeka Day", region: "MY" },
  { date: "2026-09-16", name: "Malaysia Day", region: "MY" },
  { date: "2026-11-08", name: "Deepavali", region: "MY" },
  { date: "2026-12-25", name: "Christmas Day", region: "MY" },
  // 2027
  { date: "2027-01-01", name: "New Year's Day", region: "MY" },
  { date: "2027-01-22", name: "Thaipusam", region: "MY" },
  { date: "2027-02-01", name: "Federal Territory Day", region: "MY" },
  { date: "2027-02-06", name: "Chinese New Year", region: "MY" },
  { date: "2027-02-07", name: "Chinese New Year (Day 2)", region: "MY" },
  { date: "2027-02-24", name: "Nuzul Al-Quran", region: "MY" },
  { date: "2027-03-10", name: "Hari Raya Aidilfitri", region: "MY" },
  { date: "2027-03-11", name: "Hari Raya Aidilfitri (Day 2)", region: "MY" },
  { date: "2027-05-01", name: "Labour Day", region: "MY" },
  { date: "2027-05-17", name: "Hari Raya Haji", region: "MY" },
  { date: "2027-05-20", name: "Wesak Day", region: "MY" },
  { date: "2027-06-06", name: "Awal Muharram", region: "MY" },
  { date: "2027-06-07", name: "Yang di-Pertuan Agong's Birthday", region: "MY" },
  { date: "2027-08-15", name: "Prophet Muhammad's Birthday", region: "MY" },
  { date: "2027-08-31", name: "Merdeka Day", region: "MY" },
  { date: "2027-09-16", name: "Malaysia Day", region: "MY" },
  { date: "2027-10-29", name: "Deepavali", region: "MY" },
  { date: "2027-12-25", name: "Christmas Day", region: "MY" }
];
var onRequestPost3 = /* @__PURE__ */ __name2(async ({ request, env }) => {
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON", 400);
  }
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const displayName = (body.displayName ?? "").trim() || email.split("@")[0] || "User";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return errorResponse("Invalid email", 400);
  }
  if (password.length < 8) {
    return errorResponse("Password must be at least 8 characters", 400);
  }
  const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (existing) {
    return errorResponse("Account already exists", 409);
  }
  const userId = generateId();
  const { hash, salt } = await hashPassword(password);
  const token = generateToken(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1e3).toISOString();
  const stmts = [
    env.DB.prepare(
      "INSERT INTO users (id, email, display_name, password_hash, password_salt) VALUES (?, ?, ?, ?, ?)"
    ).bind(userId, email, displayName, hash, salt),
    env.DB.prepare(
      "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
    ).bind(tokenHash, userId, expiresAt),
    env.DB.prepare(
      "INSERT INTO user_settings (user_id, data_json) VALUES (?, ?)"
    ).bind(userId, JSON.stringify(DEFAULT_SETTINGS))
  ];
  for (const tag of DEFAULT_TAGS) {
    stmts.push(
      env.DB.prepare(
        "INSERT INTO tags (id, user_id, name, color, emoji, sort_order, is_visible) VALUES (?, ?, ?, ?, ?, ?, 1)"
      ).bind(generateId(), userId, tag.name, tag.color, tag.emoji, tag.sort_order)
    );
  }
  for (const h of MALAYSIA_PUBLIC_HOLIDAYS) {
    stmts.push(
      env.DB.prepare(
        "INSERT INTO public_holidays (id, user_id, holiday_date, name, region, is_custom, is_enabled) VALUES (?, ?, ?, ?, ?, 0, 1)"
      ).bind(generateId(), userId, h.date, h.name, h.region)
    );
  }
  await env.DB.batch(stmts);
  return jsonResponse(
    {
      user: {
        id: userId,
        email,
        display_name: displayName
      }
    },
    201,
    { "Set-Cookie": buildSessionCookie(token, request.url) }
  );
}, "onRequestPost");
var onRequestPost4 = /* @__PURE__ */ __name2(async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;
  const stmts = [
    env.DB.prepare("DELETE FROM public_holidays WHERE user_id = ? AND is_custom = 0").bind(
      userOrRes.id
    )
  ];
  for (const h of MALAYSIA_PUBLIC_HOLIDAYS) {
    stmts.push(
      env.DB.prepare(
        "INSERT INTO public_holidays (id, user_id, holiday_date, name, region, is_custom, is_enabled) VALUES (?, ?, ?, ?, ?, 0, 1)"
      ).bind(generateId(), userOrRes.id, h.date, h.name, h.region)
    );
  }
  await env.DB.batch(stmts);
  const res = await env.DB.prepare(
    "SELECT * FROM public_holidays WHERE user_id = ? ORDER BY holiday_date ASC"
  ).bind(userOrRes.id).all();
  return jsonResponse({ public_holidays: res.results ?? [] });
}, "onRequestPost");
function isBlockedHost(hostname) {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h === "127.0.0.1" || h === "::1" || h.endsWith(".local")) return true;
  if (/^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  if (/^169\.254\./.test(h) || /^0\./.test(h)) return true;
  return false;
}
__name(isBlockedHost, "isBlockedHost");
__name2(isBlockedHost, "isBlockedHost");
function unfoldLines(ics) {
  const raw = ics.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const out = [];
  for (const line of raw) {
    if ((line.startsWith(" ") || line.startsWith("	")) && out.length > 0) {
      out[out.length - 1] += line.slice(1);
    } else {
      out.push(line);
    }
  }
  return out;
}
__name(unfoldLines, "unfoldLines");
__name2(unfoldLines, "unfoldLines");
function unescapeIcsText(val) {
  return val.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
}
__name(unescapeIcsText, "unescapeIcsText");
__name2(unescapeIcsText, "unescapeIcsText");
function parseIcsDate(raw) {
  const cleaned = raw.trim();
  if (/^\d{8}$/.test(cleaned)) {
    const y = cleaned.slice(0, 4);
    const m = cleaned.slice(4, 6);
    const d = cleaned.slice(6, 8);
    return { value: `${y}-${m}-${d}`, allDay: true };
  }
  const match2 = cleaned.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (match2) {
    const [, y, m, d, hh, mm] = match2;
    if (match2[7] === "Z") {
      const dt = /* @__PURE__ */ new Date(`${y}-${m}-${d}T${hh}:${mm}:00Z`);
      const pad = /* @__PURE__ */ __name2((n) => String(n).padStart(2, "0"), "pad");
      return {
        value: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
        allDay: false
      };
    }
    return { value: `${y}-${m}-${d}T${hh}:${mm}`, allDay: false };
  }
  return { value: cleaned.slice(0, 16), allDay: false };
}
__name(parseIcsDate, "parseIcsDate");
__name2(parseIcsDate, "parseIcsDate");
function parseIcs(icsText) {
  const lines = unfoldLines(icsText);
  const events = [];
  let inEvent = false;
  let current = {};
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      inEvent = true;
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      inEvent = false;
      if (current.title && current.start_at) {
        events.push({
          uid: current.uid || `${current.title}-${current.start_at}`,
          title: current.title,
          start_at: current.start_at,
          end_at: current.end_at || current.start_at,
          all_day: Boolean(current.all_day),
          location: current.location || "",
          notes: current.notes || ""
        });
      }
      continue;
    }
    if (!inEvent) continue;
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const keyPart = line.slice(0, colonIdx);
    const valPart = line.slice(colonIdx + 1);
    const key = keyPart.split(";")[0].toUpperCase();
    if (key === "UID") current.uid = valPart.trim();
    else if (key === "SUMMARY") current.title = unescapeIcsText(valPart);
    else if (key === "LOCATION") current.location = unescapeIcsText(valPart);
    else if (key === "DESCRIPTION") current.notes = unescapeIcsText(valPart);
    else if (key === "DTSTART") {
      const parsed = parseIcsDate(valPart);
      current.start_at = parsed.value;
      current.all_day = parsed.allDay || keyPart.toUpperCase().includes("VALUE=DATE");
    } else if (key === "DTEND") {
      const parsed = parseIcsDate(valPart);
      current.end_at = parsed.value;
    }
  }
  return events.slice(0, 1e3);
}
__name(parseIcs, "parseIcs");
__name2(parseIcs, "parseIcs");
var onRequestPost5 = /* @__PURE__ */ __name2(async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON", 400);
  }
  const rawUrl = (body.url ?? "").trim().replace(/^webcal:\/\//i, "https://");
  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return errorResponse("Invalid URL", 400);
  }
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    return errorResponse("Only HTTP/HTTPS URLs supported", 400);
  }
  if (isBlockedHost(parsedUrl.hostname)) {
    return errorResponse("Host not allowed", 400);
  }
  let text = "";
  try {
    const res = await fetch(parsedUrl.toString(), {
      headers: { Accept: "text/calendar, text/plain, */*" }
    });
    if (!res.ok) {
      return errorResponse(`Feed returned ${res.status}`, 502);
    }
    text = await res.text();
  } catch {
    return errorResponse("Unable to reach calendar URL", 502);
  }
  const events = parseIcs(text);
  const syncedAt = (/* @__PURE__ */ new Date()).toISOString();
  if (body.subscriptionId) {
    await env.DB.prepare(
      `UPDATE ics_subscriptions
       SET cached_events_json = ?, last_synced_at = ?
       WHERE id = ? AND user_id = ?`
    ).bind(JSON.stringify(events), syncedAt, body.subscriptionId, userOrRes.id).run();
  }
  return jsonResponse({ events, count: events.length, last_synced_at: syncedAt });
}, "onRequestPost");
var onRequestGet4 = /* @__PURE__ */ __name2(async ({ request, env }) => {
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
    linkHubsRes
  ] = await env.DB.batch([
    env.DB.prepare("SELECT data_json FROM user_settings WHERE user_id = ?").bind(uid),
    env.DB.prepare("SELECT * FROM tags WHERE user_id = ? ORDER BY sort_order ASC, name ASC").bind(uid),
    env.DB.prepare("SELECT * FROM events WHERE user_id = ? ORDER BY start_at ASC").bind(uid),
    env.DB.prepare("SELECT * FROM todos WHERE user_id = ? ORDER BY sort_order ASC, created_at DESC").bind(uid),
    env.DB.prepare("SELECT * FROM brain_dumps WHERE user_id = ? ORDER BY is_pinned DESC, updated_at DESC").bind(uid),
    env.DB.prepare("SELECT * FROM projects WHERE user_id = ? ORDER BY sort_order ASC, created_at DESC").bind(uid),
    env.DB.prepare("SELECT * FROM habits WHERE user_id = ? ORDER BY created_at ASC").bind(uid),
    env.DB.prepare("SELECT habit_id, log_date, count FROM habit_logs WHERE user_id = ?").bind(uid),
    env.DB.prepare("SELECT * FROM countdowns WHERE user_id = ? ORDER BY is_pinned DESC, target_date ASC").bind(uid),
    env.DB.prepare("SELECT * FROM semesters WHERE user_id = ? ORDER BY start_date DESC").bind(uid),
    env.DB.prepare("SELECT * FROM units WHERE user_id = ? ORDER BY code ASC").bind(uid),
    env.DB.prepare("SELECT * FROM class_sessions WHERE user_id = ? ORDER BY day_of_week ASC, start_time ASC").bind(uid),
    env.DB.prepare("SELECT * FROM cancelled_classes WHERE user_id = ? ORDER BY class_date DESC").bind(uid),
    env.DB.prepare("SELECT * FROM public_holidays WHERE user_id = ? ORDER BY holiday_date ASC").bind(uid),
    env.DB.prepare("SELECT * FROM ics_subscriptions WHERE user_id = ? ORDER BY name ASC").bind(uid),
    env.DB.prepare("SELECT * FROM share_links WHERE user_id = ? ORDER BY created_at DESC").bind(uid),
    env.DB.prepare("SELECT * FROM link_hubs WHERE user_id = ? ORDER BY updated_at DESC").bind(uid)
  ]);
  let parsedSettings = DEFAULT_SETTINGS;
  const rawSettings = settingsRes.results?.[0]?.data_json;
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
    link_hubs: linkHubsRes.results ?? []
  });
}, "onRequestGet");
var onRequestPut2 = /* @__PURE__ */ __name2(async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON", 400);
  }
  if (!body.habit_id || !body.log_date) {
    return errorResponse("habit_id and log_date required", 400);
  }
  const habit = await env.DB.prepare("SELECT id FROM habits WHERE id = ? AND user_id = ?").bind(body.habit_id, userOrRes.id).first();
  if (!habit) return errorResponse("Habit not found", 404);
  const count = Math.max(0, Math.round(Number(body.count ?? 1)));
  if (count === 0) {
    await env.DB.prepare(
      "DELETE FROM habit_logs WHERE habit_id = ? AND log_date = ? AND user_id = ?"
    ).bind(body.habit_id, body.log_date, userOrRes.id).run();
    return jsonResponse({ deleted: true, habit_id: body.habit_id, log_date: body.log_date });
  }
  await env.DB.prepare(
    `INSERT INTO habit_logs (habit_id, user_id, log_date, count)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(habit_id, log_date) DO UPDATE SET count = excluded.count`
  ).bind(body.habit_id, userOrRes.id, body.log_date, count).run();
  return jsonResponse({ habit_id: body.habit_id, log_date: body.log_date, count });
}, "onRequestPut");
var onRequestPut3 = /* @__PURE__ */ __name2(async ({ request, env }) => {
  const userOrRes = await requireUser(request, env);
  if (userOrRes instanceof Response) return userOrRes;
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON", 400);
  }
  const merged = { ...DEFAULT_SETTINGS, ...body };
  await env.DB.prepare(
    `INSERT INTO user_settings (user_id, data_json, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET data_json = excluded.data_json, updated_at = datetime('now')`
  ).bind(userOrRes.id, JSON.stringify(merged)).run();
  return jsonResponse({ settings: merged });
}, "onRequestPut");
var routes = [
  {
    routePath: "/api/public/hub/:slug",
    mountPath: "/api/public/hub",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet]
  },
  {
    routePath: "/api/public/share/:slug",
    mountPath: "/api/public/share",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet2]
  },
  {
    routePath: "/api/data/:collection/:id*",
    mountPath: "/api/data/:collection",
    method: "DELETE",
    middlewares: [],
    modules: [onRequestDelete]
  },
  {
    routePath: "/api/data/:collection/:id*",
    mountPath: "/api/data/:collection",
    method: "PUT",
    middlewares: [],
    modules: [onRequestPut]
  },
  {
    routePath: "/api/auth/login",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost]
  },
  {
    routePath: "/api/auth/logout",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost2]
  },
  {
    routePath: "/api/auth/me",
    mountPath: "/api/auth",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet3]
  },
  {
    routePath: "/api/auth/me",
    mountPath: "/api/auth",
    method: "PATCH",
    middlewares: [],
    modules: [onRequestPatch]
  },
  {
    routePath: "/api/auth/register",
    mountPath: "/api/auth",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost3]
  },
  {
    routePath: "/api/holidays/reset",
    mountPath: "/api/holidays",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost4]
  },
  {
    routePath: "/api/ics/fetch",
    mountPath: "/api/ics",
    method: "POST",
    middlewares: [],
    modules: [onRequestPost5]
  },
  {
    routePath: "/api/bootstrap",
    mountPath: "/api",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet4]
  },
  {
    routePath: "/api/habit-logs",
    mountPath: "/api",
    method: "PUT",
    middlewares: [],
    modules: [onRequestPut2]
  },
  {
    routePath: "/api/settings",
    mountPath: "/api",
    method: "PUT",
    middlewares: [],
    modules: [onRequestPut3]
  }
];
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
__name2(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name2(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name2(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name2(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name2(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name2(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
__name2(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
__name2(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name2(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
__name2(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
__name2(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
__name2(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
__name2(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
__name2(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
__name2(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
__name2(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");
__name2(pathToRegexp, "pathToRegexp");
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
__name2(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
__name2(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name2(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name2(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name2((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
var drainBody = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = pages_template_worker_default;
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  static {
    __name(this, "___Facade_ScheduledController__");
  }
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name2(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name2((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name2((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError2(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-fYYzPO/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = middleware_loader_entry_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-fYYzPO/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class ___Facade_ScheduledController__2 {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
//# sourceMappingURL=functionsWorker-0.589867165516734.js.map
