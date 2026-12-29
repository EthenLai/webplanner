import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BootstrapData,
  BrainDump,
  CancelledClass,
  ClassSession,
  CountdownItem,
  Habit,
  HabitLog,
  IcsSubscription,
  LinkHub,
  PlannerEvent,
  ProjectItem,
  PublicHoliday,
  Semester,
  ShareLink,
  Tag,
  TodoItem,
  Unit,
  User,
  UserSettings,
  ViewId,
} from '../types/models';
import { api, ApiError } from '../utils/api';
import { addDays, parseYmd, resolveTheme, toYmd } from '../utils/date';

const DEFAULT_SETTINGS: UserSettings = {
  appearance: 'auto',
  morningHour: 6,
  nightHour: 18,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kuala_Lumpur',
  timeRangeStart: 6,
  timeRangeEnd: 23,
  dateFormat: 'YYYY-MM-DD',
  timeFormat: '24h',
  weekStart: 1,
  showDetails: true,
  hideWeekend: false,
  multiWeekCount: 3,
  showAlternativeCalendar: true,
  showPublicHolidays: true,
  activeSemesterId: null,
};

interface UndoAction {
  label: string;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
}

interface ToastMessage {
  id: string;
  text: string;
  canUndo?: boolean;
}

export interface EventModalState {
  open: boolean;
  event?: PlannerEvent | null;
  defaultStart?: string;
  defaultEnd?: string;
  defaultAllDay?: boolean;
}

interface PlannerContextValue {
  user: User | null;
  authLoading: boolean;
  theme: 'light' | 'dark';
  activeView: ViewId;
  setActiveView: (view: ViewId) => void;
  focusDate: Date;
  setFocusDate: (date: Date) => void;
  settings: UserSettings;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;

  tags: Tag[];
  events: PlannerEvent[];
  todos: TodoItem[];
  brainDumps: BrainDump[];
  projects: ProjectItem[];
  habits: Habit[];
  habitLogs: HabitLog[];
  countdowns: CountdownItem[];
  semesters: Semester[];
  units: Unit[];
  classSessions: ClassSession[];
  cancelledClasses: CancelledClass[];
  publicHolidays: PublicHoliday[];
  icsSubscriptions: IcsSubscription[];
  shareLinks: ShareLink[];
  linkHubs: LinkHub[];

  // Auth
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: { displayName?: string; currentPassword?: string; newPassword?: string }) => Promise<void>;

  // Helpers
  getTag: (id: string | null | undefined) => Tag | undefined;
  getHolidaysOnDate: (ymd: string) => PublicHoliday[];
  getCalendarEventsForRange: (startYmd: string, endYmd: string, includeHiddenTags?: boolean) => PlannerEvent[];
  refreshWorkspace: () => Promise<void>;

  // Reversible mutations
  saveEvent: (event: PlannerEvent) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;
  toggleEventDone: (eventId: string) => Promise<void>;
  saveTodo: (todo: TodoItem) => Promise<void>;
  deleteTodo: (todoId: string) => Promise<void>;
  toggleTodoDone: (todoId: string) => Promise<void>;
  scheduleTodoAsEvent: (todo: TodoItem, startAt: string, endAt: string, allDay?: boolean) => Promise<void>;
  saveBrainDump: (dump: BrainDump) => Promise<void>;
  deleteBrainDump: (id: string) => Promise<void>;
  cancelClassOccurrence: (session: ClassSession, classDate: string, reason?: string) => Promise<void>;
  restoreCancelledClass: (cancelledId: string) => Promise<void>;
  restoreAllCancelledClasses: () => Promise<void>;

  // Generic CRUD
  upsertItem: <T extends { id: string }>(
    collection:
      | 'tags'
      | 'projects'
      | 'habits'
      | 'countdowns'
      | 'semesters'
      | 'units'
      | 'class_sessions'
      | 'public_holidays'
      | 'ics_subscriptions'
      | 'share_links'
      | 'link_hubs',
    item: T
  ) => Promise<T>;
  removeItem: (
    collection:
      | 'tags'
      | 'projects'
      | 'habits'
      | 'countdowns'
      | 'semesters'
      | 'units'
      | 'class_sessions'
      | 'public_holidays'
      | 'ics_subscriptions'
      | 'share_links'
      | 'link_hubs',
    id: string
  ) => Promise<void>;
  toggleHabitLog: (habitId: string, logDate: string, forceCount?: number) => Promise<void>;
  resetMalaysiaHolidays: () => Promise<void>;
  syncIcsSubscription: (sub: IcsSubscription) => Promise<number>;

  // Undo / Redo
  canUndo: boolean;
  canRedo: boolean;
  undo: () => Promise<void>;
  redo: () => Promise<void>;

  // UI state
  eventModal: EventModalState;
  openEventModal: (state: Omit<EventModalState, 'open'>) => void;
  closeEventModal: () => void;
  toast: ToastMessage | null;
  showToast: (text: string, canUndo?: boolean) => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

export const uid = () => crypto.randomUUID();

export const PlannerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeView, setActiveView] = useState<ViewId>('month');
  const [focusDate, setFocusDate] = useState<Date>(() => new Date());
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [themeNow, setThemeNow] = useState(() => new Date());

  const [tags, setTags] = useState<Tag[]>([]);
  const [events, setEvents] = useState<PlannerEvent[]>([]);
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [brainDumps, setBrainDumps] = useState<BrainDump[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [countdowns, setCountdowns] = useState<CountdownItem[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [classSessions, setClassSessions] = useState<ClassSession[]>([]);
  const [cancelledClasses, setCancelledClasses] = useState<CancelledClass[]>([]);
  const [publicHolidays, setPublicHolidays] = useState<PublicHoliday[]>([]);
  const [icsSubscriptions, setIcsSubscriptions] = useState<IcsSubscription[]>([]);
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([]);
  const [linkHubs, setLinkHubs] = useState<LinkHub[]>([]);

  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [redoStack, setRedoStack] = useState<UndoAction[]>([]);
  const [eventModal, setEventModal] = useState<EventModalState>({ open: false });
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((text: string, canUndo = false) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: uid(), text, canUndo });
    toastTimer.current = window.setTimeout(() => setToast(null), canUndo ? 4200 : 2400);
  }, []);

  const pushUndo = useCallback((action: UndoAction) => {
    setUndoStack((prev) => [...prev.slice(-49), action]);
    setRedoStack([]);
  }, []);

  const theme = useMemo(() => resolveTheme(settings, themeNow), [settings, themeNow]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const interval = window.setInterval(() => setThemeNow(new Date()), 60000);
    return () => window.clearInterval(interval);
  }, []);

  const hydrate = useCallback((data: BootstrapData) => {
    setUser(data.user);
    setSettings({ ...DEFAULT_SETTINGS, ...(data.settings || {}) });
    setTags(data.tags || []);
    setEvents(data.events || []);
    setTodos(data.todos || []);
    setBrainDumps(data.brain_dumps || []);
    setProjects(data.projects || []);
    setHabits(data.habits || []);
    setHabitLogs(data.habit_logs || []);
    setCountdowns(data.countdowns || []);
    setSemesters(data.semesters || []);
    setUnits(data.units || []);
    setClassSessions(data.class_sessions || []);
    setCancelledClasses(data.cancelled_classes || []);
    setPublicHolidays(data.public_holidays || []);
    setIcsSubscriptions(data.ics_subscriptions || []);
    setShareLinks(data.share_links || []);
    setLinkHubs(data.link_hubs || []);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    try {
      const data = await api.get<BootstrapData>('/api/bootstrap');
      hydrate(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
      }
    } finally {
      setAuthLoading(false);
    }
  }, [hydrate]);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const login = useCallback(
    async (email: string, password: string) => {
      await api.post('/api/auth/login', { email, password });
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const register = useCallback(
    async (email: string, password: string, displayName: string) => {
      await api.post('/api/auth/register', { email, password, displayName });
      await refreshWorkspace();
    },
    [refreshWorkspace]
  );

  const logout = useCallback(async () => {
    await api.post('/api/auth/logout');
    setUser(null);
    setUndoStack([]);
    setRedoStack([]);
  }, []);

  const updateProfile = useCallback(
    async (patch: { displayName?: string; currentPassword?: string; newPassword?: string }) => {
      const res = await api.patch<{ user: User }>('/api/auth/me', patch);
      setUser(res.user);
      showToast('Saved');
    },
    [showToast]
  );

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        void api.put('/api/settings', next).catch(() => showToast('Sync failed'));
        return next;
      });
    },
    [showToast]
  );

  // Reversible Event CRUD
  const applyEventUpsert = useCallback(async (ev: PlannerEvent) => {
    const clean: PlannerEvent = {
      id: ev.id,
      title: ev.title,
      start_at: ev.start_at,
      end_at: ev.end_at,
      all_day: ev.all_day ? 1 : 0,
      tag_id: ev.tag_id,
      location: ev.location || '',
      notes: ev.notes || '',
      is_done: ev.is_done ? 1 : 0,
      source_type: ev.source_type || 'manual',
      source_id: ev.source_id ?? null,
      updated_at: new Date().toISOString(),
    };
    setEvents((prev) => {
      const idx = prev.findIndex((e) => e.id === clean.id);
      if (idx === -1) return [...prev, clean];
      const next = [...prev];
      next[idx] = clean;
      return next;
    });
    await api.put(`/api/data/events/${clean.id}`, clean);
  }, []);

  const applyEventDelete = useCallback(async (eventId: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    await api.del(`/api/data/events/${eventId}`);
  }, []);

  const saveEvent = useCallback(
    async (ev: PlannerEvent) => {
      const prev = events.find((e) => e.id === ev.id);
      await applyEventUpsert(ev);
      if (prev) {
        const prevSnap = { ...prev };
        const nextSnap = { ...ev };
        pushUndo({
          label: 'Edit event',
          undo: async () => { await applyEventUpsert(prevSnap); },
          redo: async () => { await applyEventUpsert(nextSnap); },
        });
      } else {
        const snap = { ...ev };
        pushUndo({
          label: 'Create event',
          undo: async () => { await applyEventDelete(snap.id); },
          redo: async () => { await applyEventUpsert(snap); },
        });
      }
    },
    [events, applyEventUpsert, applyEventDelete, pushUndo]
  );

  const deleteEvent = useCallback(
    async (eventId: string) => {
      const prev = events.find((e) => e.id === eventId);
      if (!prev) return;
      const snap = { ...prev };
      await applyEventDelete(eventId);
      pushUndo({
        label: 'Delete event',
        undo: async () => { await applyEventUpsert(snap); },
        redo: async () => { await applyEventDelete(snap.id); },
      });
      showToast('Event deleted', true);
    },
    [events, applyEventDelete, applyEventUpsert, pushUndo, showToast]
  );

  const toggleEventDone = useCallback(
    async (eventId: string) => {
      const prev = events.find((e) => e.id === eventId);
      if (!prev) return;
      const next: PlannerEvent = { ...prev, is_done: prev.is_done ? 0 : 1 };
      await saveEvent(next);
    },
    [events, saveEvent]
  );

  // Reversible Todo CRUD
  const applyTodoUpsert = useCallback(async (item: TodoItem) => {
    const clean: TodoItem = {
      id: item.id,
      title: item.title,
      notes: item.notes || '',
      tag_id: item.tag_id,
      priority: item.priority ?? 1,
      due_date: item.due_date ?? null,
      duration_mins: item.duration_mins || 60,
      is_done: item.is_done ? 1 : 0,
      sort_order: item.sort_order ?? 0,
      scheduled_event_id: item.scheduled_event_id ?? null,
      updated_at: new Date().toISOString(),
    };
    setTodos((prev) => {
      const idx = prev.findIndex((t) => t.id === clean.id);
      if (idx === -1) return [clean, ...prev];
      const next = [...prev];
      next[idx] = clean;
      return next;
    });
    await api.put(`/api/data/todos/${clean.id}`, clean);
  }, []);

  const applyTodoDelete = useCallback(async (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
    await api.del(`/api/data/todos/${id}`);
  }, []);

  const saveTodo = useCallback(
    async (item: TodoItem) => {
      const prev = todos.find((t) => t.id === item.id);
      await applyTodoUpsert(item);
      if (prev) {
        const prevSnap = { ...prev };
        const nextSnap = { ...item };
        pushUndo({
          label: 'Edit task',
          undo: async () => { await applyTodoUpsert(prevSnap); },
          redo: async () => { await applyTodoUpsert(nextSnap); },
        });
      } else {
        const snap = { ...item };
        pushUndo({
          label: 'Create task',
          undo: async () => { await applyTodoDelete(snap.id); },
          redo: async () => { await applyTodoUpsert(snap); },
        });
      }
    },
    [todos, applyTodoUpsert, applyTodoDelete, pushUndo]
  );

  const deleteTodo = useCallback(
    async (todoId: string) => {
      const prev = todos.find((t) => t.id === todoId);
      if (!prev) return;
      const snap = { ...prev };
      await applyTodoDelete(todoId);
      pushUndo({
        label: 'Delete task',
        undo: async () => { await applyTodoUpsert(snap); },
        redo: async () => { await applyTodoDelete(snap.id); },
      });
      showToast('Task deleted', true);
    },
    [todos, applyTodoDelete, applyTodoUpsert, pushUndo, showToast]
  );

  const toggleTodoDone = useCallback(
    async (todoId: string) => {
      const prev = todos.find((t) => t.id === todoId);
      if (!prev) return;
      await saveTodo({ ...prev, is_done: prev.is_done ? 0 : 1 });
    },
    [todos, saveTodo]
  );

  const scheduleTodoAsEvent = useCallback(
    async (todo: TodoItem, startAt: string, endAt: string, allDay = false) => {
      const eventId = uid();
      const newEvent: PlannerEvent = {
        id: eventId,
        title: todo.title,
        start_at: startAt,
        end_at: endAt,
        all_day: allDay ? 1 : 0,
        tag_id: todo.tag_id,
        location: '',
        notes: todo.notes || '',
        is_done: todo.is_done ? 1 : 0,
        source_type: 'todo',
        source_id: todo.id,
      };
      const prevTodoSnap = { ...todo };
      const updatedTodo: TodoItem = { ...todo, scheduled_event_id: eventId };

      await Promise.all([applyEventUpsert(newEvent), applyTodoUpsert(updatedTodo)]);

      pushUndo({
        label: 'Schedule task',
        undo: async () => {
          await Promise.all([applyEventDelete(eventId), applyTodoUpsert(prevTodoSnap)]);
        },
        redo: async () => {
          await Promise.all([applyEventUpsert(newEvent), applyTodoUpsert(updatedTodo)]);
        },
      });
      showToast('Scheduled', true);
    },
    [applyEventUpsert, applyEventDelete, applyTodoUpsert, pushUndo, showToast]
  );

  // Brain Dump reversible
  const applyDumpUpsert = useCallback(async (d: BrainDump) => {
    const clean: BrainDump = {
      id: d.id,
      content: d.content,
      tag_id: d.tag_id ?? null,
      is_pinned: d.is_pinned ? 1 : 0,
      updated_at: new Date().toISOString(),
    };
    setBrainDumps((prev) => {
      const idx = prev.findIndex((b) => b.id === clean.id);
      if (idx === -1) return [clean, ...prev];
      const next = [...prev];
      next[idx] = clean;
      return next;
    });
    await api.put(`/api/data/brain_dumps/${clean.id}`, clean);
  }, []);

  const applyDumpDelete = useCallback(async (id: string) => {
    setBrainDumps((prev) => prev.filter((b) => b.id !== id));
    await api.del(`/api/data/brain_dumps/${id}`);
  }, []);

  const saveBrainDump = useCallback(
    async (dump: BrainDump) => {
      await applyDumpUpsert(dump);
    },
    [applyDumpUpsert]
  );

  const deleteBrainDump = useCallback(
    async (id: string) => {
      const prev = brainDumps.find((b) => b.id === id);
      if (!prev) return;
      const snap = { ...prev };
      await applyDumpDelete(id);
      pushUndo({
        label: 'Delete note',
        undo: async () => { await applyDumpUpsert(snap); },
        redo: async () => { await applyDumpDelete(snap.id); },
      });
      showToast('Note deleted', true);
    },
    [brainDumps, applyDumpDelete, applyDumpUpsert, pushUndo, showToast]
  );

  // Cancel / Restore Class (reversible)
  const applyCancelInsert = useCallback(async (record: CancelledClass) => {
    setCancelledClasses((prev) => [...prev.filter((c) => c.id !== record.id), record]);
    await api.put(`/api/data/cancelled_classes/${record.id}`, record);
  }, []);

  const applyCancelDelete = useCallback(async (id: string) => {
    setCancelledClasses((prev) => prev.filter((c) => c.id !== id));
    await api.del(`/api/data/cancelled_classes/${id}`);
  }, []);

  const cancelClassOccurrence = useCallback(
    async (session: ClassSession, classDate: string, reason = '') => {
      const existing = cancelledClasses.find(
        (c) => c.class_session_id === session.id && c.class_date === classDate
      );
      if (existing) return;
      const record: CancelledClass = {
        id: uid(),
        class_session_id: session.id,
        class_date: classDate,
        reason,
        cancelled_at: new Date().toISOString(),
      };
      await applyCancelInsert(record);
      pushUndo({
        label: 'Cancel class',
        undo: async () => { await applyCancelDelete(record.id); },
        redo: async () => { await applyCancelInsert(record); },
      });
      showToast('Class cancelled', true);
    },
    [cancelledClasses, applyCancelInsert, applyCancelDelete, pushUndo, showToast]
  );

  const restoreCancelledClass = useCallback(
    async (cancelledId: string) => {
      const prev = cancelledClasses.find((c) => c.id === cancelledId);
      if (!prev) return;
      const snap = { ...prev };
      await applyCancelDelete(cancelledId);
      pushUndo({
        label: 'Restore class',
        undo: async () => { await applyCancelInsert(snap); },
        redo: async () => { await applyCancelDelete(snap.id); },
      });
      showToast('Class restored', true);
    },
    [cancelledClasses, applyCancelDelete, applyCancelInsert, pushUndo, showToast]
  );

  const restoreAllCancelledClasses = useCallback(async () => {
    const snapshots = [...cancelledClasses];
    if (snapshots.length === 0) return;
    await Promise.all(snapshots.map((c) => applyCancelDelete(c.id)));
    pushUndo({
      label: 'Restore all classes',
      undo: async () => {
        await Promise.all(snapshots.map((c) => applyCancelInsert(c)));
      },
      redo: async () => {
        await Promise.all(snapshots.map((c) => applyCancelDelete(c.id)));
      },
    });
    showToast('All classes restored', true);
  }, [cancelledClasses, applyCancelDelete, applyCancelInsert, pushUndo, showToast]);

  // Generic state setters map
  const upsertItem = useCallback(
    async <T extends { id: string }>(
      collection:
        | 'tags'
        | 'projects'
        | 'habits'
        | 'countdowns'
        | 'semesters'
        | 'units'
        | 'class_sessions'
        | 'public_holidays'
        | 'ics_subscriptions'
        | 'share_links'
        | 'link_hubs',
      item: T
    ): Promise<T> => {
      const res = await api.put<{ item: T }>(`/api/data/${collection}/${item.id}`, item);
      const saved = res.item || item;
      const updateList = <X extends { id: string }>(prev: X[]) => {
        const idx = prev.findIndex((p) => p.id === saved.id);
        if (idx === -1) return [...prev, saved as unknown as X];
        const next = [...prev];
        next[idx] = saved as unknown as X;
        return next;
      };
      switch (collection) {
        case 'tags': setTags((prev) => updateList(prev)); break;
        case 'projects': setProjects((prev) => updateList(prev)); break;
        case 'habits': setHabits((prev) => updateList(prev)); break;
        case 'countdowns': setCountdowns((prev) => updateList(prev)); break;
        case 'semesters': setSemesters((prev) => updateList(prev)); break;
        case 'units': setUnits((prev) => updateList(prev)); break;
        case 'class_sessions': setClassSessions((prev) => updateList(prev)); break;
        case 'public_holidays': setPublicHolidays((prev) => updateList(prev)); break;
        case 'ics_subscriptions': setIcsSubscriptions((prev) => updateList(prev)); break;
        case 'share_links': setShareLinks((prev) => updateList(prev)); break;
        case 'link_hubs': setLinkHubs((prev) => updateList(prev)); break;
      }
      return saved;
    },
    []
  );

  const removeItem = useCallback(
    async (
      collection:
        | 'tags'
        | 'projects'
        | 'habits'
        | 'countdowns'
        | 'semesters'
        | 'units'
        | 'class_sessions'
        | 'public_holidays'
        | 'ics_subscriptions'
        | 'share_links'
        | 'link_hubs',
      id: string
    ) => {
      await api.del(`/api/data/${collection}/${id}`);
      const filterList = <X extends { id: string }>(prev: X[]) => prev.filter((p) => p.id !== id);
      switch (collection) {
        case 'tags': setTags(filterList); break;
        case 'projects': setProjects(filterList); break;
        case 'habits':
          setHabits(filterList);
          setHabitLogs((prev) => prev.filter((l) => l.habit_id !== id));
          break;
        case 'countdowns': setCountdowns(filterList); break;
        case 'semesters':
          setSemesters(filterList);
          setUnits((prev) => prev.filter((u) => u.semester_id !== id));
          setClassSessions((prev) => prev.filter((s) => s.semester_id !== id));
          break;
        case 'units':
          setUnits(filterList);
          setClassSessions((prev) => prev.filter((s) => s.unit_id !== id));
          break;
        case 'class_sessions':
          setClassSessions(filterList);
          setCancelledClasses((prev) => prev.filter((c) => c.class_session_id !== id));
          break;
        case 'public_holidays': setPublicHolidays(filterList); break;
        case 'ics_subscriptions': setIcsSubscriptions(filterList); break;
        case 'share_links': setShareLinks(filterList); break;
        case 'link_hubs': setLinkHubs(filterList); break;
      }
    },
    []
  );

  const toggleHabitLog = useCallback(
    async (habitId: string, logDate: string, forceCount?: number) => {
      const existing = habitLogs.find((l) => l.habit_id === habitId && l.log_date === logDate);
      const nextCount = forceCount !== undefined ? forceCount : existing && existing.count > 0 ? 0 : 1;
      setHabitLogs((prev) => {
        const without = prev.filter((l) => !(l.habit_id === habitId && l.log_date === logDate));
        if (nextCount <= 0) return without;
        return [...without, { habit_id: habitId, log_date: logDate, count: nextCount }];
      });
      await api.put('/api/habit-logs', { habit_id: habitId, log_date: logDate, count: nextCount });
    },
    [habitLogs]
  );

  const resetMalaysiaHolidays = useCallback(async () => {
    const res = await api.post<{ public_holidays: PublicHoliday[] }>('/api/holidays/reset');
    setPublicHolidays(res.public_holidays || []);
    showToast('Malaysia holidays restored');
  }, [showToast]);

  const syncIcsSubscription = useCallback(
    async (sub: IcsSubscription): Promise<number> => {
      const res = await api.post<{
        events: Array<{
          uid: string;
          title: string;
          start_at: string;
          end_at: string;
          all_day: boolean;
          location: string;
          notes: string;
        }>;
        count: number;
        last_synced_at: string;
      }>('/api/ics/fetch', { url: sub.url, subscriptionId: sub.id });

      setIcsSubscriptions((prev) =>
        prev.map((s) =>
          s.id === sub.id
            ? {
                ...s,
                last_synced_at: res.last_synced_at,
                cached_events_json: JSON.stringify(res.events || []),
              }
            : s
        )
      );
      showToast(`Synced ${res.count}`);
      return res.count;
    },
    [showToast]
  );

  // Undo / Redo execution
  const undo = useCallback(async () => {
    if (undoStack.length === 0) return;
    const action = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    await action.undo();
    setRedoStack((prev) => [...prev, action]);
    showToast(`Undid ${action.label.toLowerCase()}`);
  }, [undoStack, showToast]);

  const redo = useCallback(async () => {
    if (redoStack.length === 0) return;
    const action = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    await action.redo();
    setUndoStack((prev) => [...prev, action]);
    showToast(`Redid ${action.label.toLowerCase()}`);
  }, [redoStack, showToast]);

  // Global keyboard shortcuts Cmd/Ctrl+Z & Cmd/Ctrl+Shift+Z
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) void redo();
        else void undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        void redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  const getTag = useCallback((id: string | null | undefined) => tags.find((t) => t.id === id), [tags]);

  const getHolidaysOnDate = useCallback(
    (ymd: string) => {
      if (!settings.showPublicHolidays) return [];
      return publicHolidays.filter((h) => h.is_enabled && h.holiday_date === ymd);
    },
    [publicHolidays, settings.showPublicHolidays]
  );

  const getCalendarEventsForRange = useCallback(
    (startYmd: string, endYmd: string, includeHiddenTags = false): PlannerEvent[] => {
      const visibleTagIds = new Set(tags.filter((t) => t.is_visible).map((t) => t.id));
      const out: PlannerEvent[] = [];

      // 1. Saved events
      for (const ev of events) {
        const sDay = ev.start_at.slice(0, 10);
        const eDay = (ev.end_at || ev.start_at).slice(0, 10);
        if (eDay < startYmd || sDay > endYmd) continue;
        if (!includeHiddenTags && ev.tag_id && !visibleTagIds.has(ev.tag_id)) continue;
        out.push(ev);
      }

      // 2. Expanded recurring semester class sessions
      const cancelledSet = new Set(cancelledClasses.map((c) => `${c.class_session_id}|${c.class_date}`));
      if (classSessions.length > 0 && semesters.length > 0) {
        let cursor = parseYmd(startYmd);
        const endDate = parseYmd(endYmd);
        let safety = 0;
        while (cursor <= endDate && safety < 420) {
          safety++;
          const ymd = toYmd(cursor);
          const dow = cursor.getDay();
          for (const cs of classSessions) {
            if (cs.day_of_week !== dow) continue;
            const sem = semesters.find((s) => s.id === cs.semester_id);
            if (!sem) continue;
            if (ymd < sem.start_date || ymd > sem.end_date) continue;
            if (sem.break_start && sem.break_end && ymd >= sem.break_start && ymd <= sem.break_end) {
              continue;
            }
            if (cancelledSet.has(`${cs.id}|${ymd}`)) continue;
            const unit = units.find((u) => u.id === cs.unit_id);
            out.push({
              id: `class:${cs.id}:${ymd}`,
              title: unit ? `${unit.code} · ${unit.name}` : cs.session_type,
              start_at: `${ymd}T${cs.start_time}`,
              end_at: `${ymd}T${cs.end_time}`,
              all_day: 0,
              tag_id: null,
              location: cs.location || '',
              notes: `${cs.session_type}${unit?.instructor ? ` · ${unit.instructor}` : ''}`,
              is_done: 0,
              source_type: 'class',
              source_id: cs.id,
              _colorOverride: unit?.color || '#5856D6',
              _readonly: true,
              _classSessionId: cs.id,
              _classDate: ymd,
              _subtitle: cs.session_type,
            });
          }
          cursor = addDays(cursor, 1);
        }
      }

      // 3. Cached ICS subscription events
      for (const sub of icsSubscriptions) {
        if (!sub.is_enabled) continue;
        if (!includeHiddenTags && sub.tag_id && !visibleTagIds.has(sub.tag_id)) continue;
        let parsed: Array<{
          uid: string;
          title: string;
          start_at: string;
          end_at: string;
          all_day: boolean;
          location: string;
          notes: string;
        }> = [];
        try {
          parsed = JSON.parse(sub.cached_events_json || '[]');
        } catch {
          parsed = [];
        }
        for (const item of parsed) {
          const sDay = item.start_at.slice(0, 10);
          const eDay = (item.end_at || item.start_at).slice(0, 10);
          if (eDay < startYmd || sDay > endYmd) continue;
          out.push({
            id: `ics:${sub.id}:${item.uid}`,
            title: item.title,
            start_at: item.start_at,
            end_at: item.end_at || item.start_at,
            all_day: item.all_day ? 1 : 0,
            tag_id: sub.tag_id,
            location: item.location || '',
            notes: item.notes || '',
            is_done: 0,
            source_type: 'ics',
            source_id: sub.id,
            _colorOverride: sub.color,
            _readonly: true,
            _subtitle: sub.name,
          });
        }
      }

      return out.sort((a, b) => a.start_at.localeCompare(b.start_at));
    },
    [events, tags, classSessions, semesters, units, cancelledClasses, icsSubscriptions]
  );

  const openEventModal = useCallback((state: Omit<EventModalState, 'open'>) => {
    setEventModal({ open: true, ...state });
  }, []);

  const closeEventModal = useCallback(() => {
    setEventModal({ open: false });
  }, []);

  const value: PlannerContextValue = {
    user,
    authLoading,
    theme,
    activeView,
    setActiveView,
    focusDate,
    setFocusDate,
    settings,
    updateSettings,
    tags,
    events,
    todos,
    brainDumps,
    projects,
    habits,
    habitLogs,
    countdowns,
    semesters,
    units,
    classSessions,
    cancelledClasses,
    publicHolidays,
    icsSubscriptions,
    shareLinks,
    linkHubs,
    login,
    register,
    logout,
    updateProfile,
    getTag,
    getHolidaysOnDate,
    getCalendarEventsForRange,
    refreshWorkspace,
    saveEvent,
    deleteEvent,
    toggleEventDone,
    saveTodo,
    deleteTodo,
    toggleTodoDone,
    scheduleTodoAsEvent,
    saveBrainDump,
    deleteBrainDump,
    cancelClassOccurrence,
    restoreCancelledClass,
    restoreAllCancelledClasses,
    upsertItem,
    removeItem,
    toggleHabitLog,
    resetMalaysiaHolidays,
    syncIcsSubscription,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    undo,
    redo,
    eventModal,
    openEventModal,
    closeEventModal,
    toast,
    showToast,
  };

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
};

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used within PlannerProvider');
  return ctx;
}
