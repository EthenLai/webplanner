# Cadence Planner

Minimalist planner built for **GitHub + Cloudflare Pages + D1 (SQLite)**.

## Local Development

```bash
npm install
npm run build
npm run db:init:local
npm run pages:dev
```

## Deploy to Cloudflare Pages

1. Push this repository to GitHub.
2. Create a D1 database in Cloudflare:
   ```bash
   npx wrangler d1 create planner-db
   ```
3. Paste the returned `database_id` into `wrangler.toml`.
4. Apply the schema:
   ```bash
   npm run db:init:remote
   ```
5. Connect the GitHub repository in **Cloudflare Pages**:
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Bindings → D1 Database: Variable name `DB`, Database `planner-db`

## Features

- Auto Day/Night Apple-minimalist theme (time-zone aware, customizable)
- Email & password authentication with PBKDF2-SHA256 + D1 session cookies
- Views: Dashboard, Day, Week (5-day toggle), Month (week & semester week + done checkboxes), Multi-Week, Year, Tracker (Project/Assignment Kanban & List), Habit Tracker (heatmap), Countdown (Days Matters + lunar support)
- Collapsible sidebar: To Do (drag onto calendar to schedule) & Brain Dump
- Drag-to-move/resize events + reversible Undo/Redo (`Cmd/Ctrl+Z`, `Cmd/Ctrl+Shift+Z`)
- Share pages (`/s/:slug` period/project share) & Linktree-style hub (`/l/:slug`)
- Settings: General, Calendar (Simplified Chinese lunar calendar & Malaysia public holidays), Tags, ICS URL Subscriptions (server proxy), Education (Semesters, Units, Timetable), Restore Cancelled Classes, Account
