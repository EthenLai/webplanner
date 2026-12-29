export type ViewId =
  | 'dashboard'
  | 'day'
  | 'week'
  | 'month'
  | 'multiweek'
  | 'year'
  | 'tracker'
  | 'habits'
  | 'countdown'
  | 'share'
  | 'settings';

export type AppearanceMode = 'auto' | 'light' | 'dark';
export type DateFormat = 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'DD MMM YYYY';
export type TimeFormat = '24h' | '12h';

export interface User {
  id: string;
  email: string;
  display_name: string;
  created_at?: string;
}

export interface UserSettings {
  appearance: AppearanceMode;
  morningHour: number;
  nightHour: number;
  timezone: string;
  timeRangeStart: number;
  timeRangeEnd: number;
  dateFormat: DateFormat;
  timeFormat: TimeFormat;
  weekStart: number; // 0=Sun, 1=Mon, 6=Sat
  showDetails: boolean;
  hideWeekend: boolean;
  multiWeekCount: number;
  showAlternativeCalendar: boolean;
  showPublicHolidays: boolean;
  activeSemesterId: string | null;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  emoji: string;
  sort_order: number;
  is_visible: number | boolean;
}

export interface PlannerEvent {
  id: string;
  title: string;
  start_at: string; // YYYY-MM-DD or YYYY-MM-DDTHH:mm
  end_at: string;
  all_day: number | boolean;
  tag_id: string | null;
  location: string;
  notes: string;
  is_done: number | boolean;
  source_type: 'manual' | 'todo' | 'class' | 'ics';
  source_id: string | null;
  created_at?: string;
  updated_at?: string;
  // Runtime computed display fields for class / ICS instances
  _colorOverride?: string;
  _readonly?: boolean;
  _classSessionId?: string;
  _classDate?: string;
  _subtitle?: string;
}

export interface TodoItem {
  id: string;
  title: string;
  notes: string;
  tag_id: string | null;
  priority: number; // 0=none, 1=low, 2=medium, 3=high
  due_date: string | null;
  duration_mins: number;
  is_done: number | boolean;
  sort_order: number;
  scheduled_event_id: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface BrainDump {
  id: string;
  content: string;
  tag_id: string | null;
  is_pinned: number | boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  type: 'project' | 'assignment';
  status: 'backlog' | 'in_progress' | 'review' | 'done';
  priority: number;
  due_date: string | null;
  tag_id: string | null;
  semester_id: string | null;
  unit_id: string | null;
  progress: number;
  description: string;
  subtasks_json: string;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  target_per_week: number;
  archived: number | boolean;
  created_at?: string;
}

export interface HabitLog {
  habit_id: string;
  log_date: string;
  count: number;
}

export interface CountdownItem {
  id: string;
  title: string;
  target_date: string;
  emoji: string;
  color: string;
  tag_id: string | null;
  is_pinned: number | boolean;
  repeat_yearly: number | boolean;
  is_lunar: number | boolean;
  notes: string;
  created_at?: string;
}

export interface Semester {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  break_start: string | null;
  break_end: string | null;
  created_at?: string;
}

export interface Unit {
  id: string;
  semester_id: string;
  code: string;
  name: string;
  credits: number;
  color: string;
  instructor: string;
  created_at?: string;
}

export interface ClassSession {
  id: string;
  semester_id: string;
  unit_id: string;
  day_of_week: number; // 0=Sun..6=Sat
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  location: string;
  session_type: 'Lecture' | 'Tutorial' | 'Lab' | 'Seminar';
  created_at?: string;
}

export interface CancelledClass {
  id: string;
  class_session_id: string;
  class_date: string; // YYYY-MM-DD
  reason: string;
  cancelled_at?: string;
}

export interface PublicHoliday {
  id: string;
  holiday_date: string; // YYYY-MM-DD
  name: string;
  region: string;
  is_custom: number | boolean;
  is_enabled: number | boolean;
}

export interface IcsSubscription {
  id: string;
  name: string;
  url: string;
  color: string;
  tag_id: string | null;
  is_enabled: number | boolean;
  last_synced_at: string | null;
  cached_events_json: string;
}

export interface ShareLink {
  id: string;
  slug: string;
  type: 'calendar' | 'project';
  title: string;
  start_date: string | null;
  end_date: string | null;
  project_id: string | null;
  show_details: number | boolean;
  tag_ids_json: string;
  is_active: number | boolean;
  created_at?: string;
}

export interface HubLinkItem {
  id: string;
  title: string;
  url: string;
  emoji: string;
  active: boolean;
}

export interface LinkHub {
  id: string;
  slug: string;
  display_name: string;
  bio: string;
  avatar_emoji: string;
  theme: 'auto' | 'light' | 'dark';
  accent_color: string;
  links_json: string;
  is_active: number | boolean;
  updated_at?: string;
}

export interface BootstrapData {
  user: User;
  settings: UserSettings;
  tags: Tag[];
  events: PlannerEvent[];
  todos: TodoItem[];
  brain_dumps: BrainDump[];
  projects: ProjectItem[];
  habits: Habit[];
  habit_logs: HabitLog[];
  countdowns: CountdownItem[];
  semesters: Semester[];
  units: Unit[];
  class_sessions: ClassSession[];
  cancelled_classes: CancelledClass[];
  public_holidays: PublicHoliday[];
  ics_subscriptions: IcsSubscription[];
  share_links: ShareLink[];
  link_hubs: LinkHub[];
}
