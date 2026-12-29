import { onRequestGet as __api_public_hub__slug__ts_onRequestGet } from "/home/antigravity/planner-app/functions/api/public/hub/[slug].ts"
import { onRequestGet as __api_public_share__slug__ts_onRequestGet } from "/home/antigravity/planner-app/functions/api/public/share/[slug].ts"
import { onRequestDelete as __api_data__collection____id___ts_onRequestDelete } from "/home/antigravity/planner-app/functions/api/data/[collection]/[[id]].ts"
import { onRequestPut as __api_data__collection____id___ts_onRequestPut } from "/home/antigravity/planner-app/functions/api/data/[collection]/[[id]].ts"
import { onRequestPost as __api_auth_login_ts_onRequestPost } from "/home/antigravity/planner-app/functions/api/auth/login.ts"
import { onRequestPost as __api_auth_logout_ts_onRequestPost } from "/home/antigravity/planner-app/functions/api/auth/logout.ts"
import { onRequestGet as __api_auth_me_ts_onRequestGet } from "/home/antigravity/planner-app/functions/api/auth/me.ts"
import { onRequestPatch as __api_auth_me_ts_onRequestPatch } from "/home/antigravity/planner-app/functions/api/auth/me.ts"
import { onRequestPost as __api_auth_register_ts_onRequestPost } from "/home/antigravity/planner-app/functions/api/auth/register.ts"
import { onRequestPost as __api_holidays_reset_ts_onRequestPost } from "/home/antigravity/planner-app/functions/api/holidays/reset.ts"
import { onRequestPost as __api_ics_fetch_ts_onRequestPost } from "/home/antigravity/planner-app/functions/api/ics/fetch.ts"
import { onRequestGet as __api_bootstrap_ts_onRequestGet } from "/home/antigravity/planner-app/functions/api/bootstrap.ts"
import { onRequestPut as __api_habit_logs_ts_onRequestPut } from "/home/antigravity/planner-app/functions/api/habit-logs.ts"
import { onRequestPut as __api_settings_ts_onRequestPut } from "/home/antigravity/planner-app/functions/api/settings.ts"

export const routes = [
    {
      routePath: "/api/public/hub/:slug",
      mountPath: "/api/public/hub",
      method: "GET",
      middlewares: [],
      modules: [__api_public_hub__slug__ts_onRequestGet],
    },
  {
      routePath: "/api/public/share/:slug",
      mountPath: "/api/public/share",
      method: "GET",
      middlewares: [],
      modules: [__api_public_share__slug__ts_onRequestGet],
    },
  {
      routePath: "/api/data/:collection/:id*",
      mountPath: "/api/data/:collection",
      method: "DELETE",
      middlewares: [],
      modules: [__api_data__collection____id___ts_onRequestDelete],
    },
  {
      routePath: "/api/data/:collection/:id*",
      mountPath: "/api/data/:collection",
      method: "PUT",
      middlewares: [],
      modules: [__api_data__collection____id___ts_onRequestPut],
    },
  {
      routePath: "/api/auth/login",
      mountPath: "/api/auth",
      method: "POST",
      middlewares: [],
      modules: [__api_auth_login_ts_onRequestPost],
    },
  {
      routePath: "/api/auth/logout",
      mountPath: "/api/auth",
      method: "POST",
      middlewares: [],
      modules: [__api_auth_logout_ts_onRequestPost],
    },
  {
      routePath: "/api/auth/me",
      mountPath: "/api/auth",
      method: "GET",
      middlewares: [],
      modules: [__api_auth_me_ts_onRequestGet],
    },
  {
      routePath: "/api/auth/me",
      mountPath: "/api/auth",
      method: "PATCH",
      middlewares: [],
      modules: [__api_auth_me_ts_onRequestPatch],
    },
  {
      routePath: "/api/auth/register",
      mountPath: "/api/auth",
      method: "POST",
      middlewares: [],
      modules: [__api_auth_register_ts_onRequestPost],
    },
  {
      routePath: "/api/holidays/reset",
      mountPath: "/api/holidays",
      method: "POST",
      middlewares: [],
      modules: [__api_holidays_reset_ts_onRequestPost],
    },
  {
      routePath: "/api/ics/fetch",
      mountPath: "/api/ics",
      method: "POST",
      middlewares: [],
      modules: [__api_ics_fetch_ts_onRequestPost],
    },
  {
      routePath: "/api/bootstrap",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_bootstrap_ts_onRequestGet],
    },
  {
      routePath: "/api/habit-logs",
      mountPath: "/api",
      method: "PUT",
      middlewares: [],
      modules: [__api_habit_logs_ts_onRequestPut],
    },
  {
      routePath: "/api/settings",
      mountPath: "/api",
      method: "PUT",
      middlewares: [],
      modules: [__api_settings_ts_onRequestPut],
    },
  ]