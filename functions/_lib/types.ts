export interface Env {
  DB: D1Database;
}

export interface SessionUser {
  id: string;
  email: string;
  display_name: string;
  created_at: string;
}
