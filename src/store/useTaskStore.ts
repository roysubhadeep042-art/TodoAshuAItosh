import { create } from 'zustand';
import { getLocalDateString, getOffsetDateString } from '../lib/dateUtils';
import { parseTaskInput } from '../lib/nlpParser';
import type {
  MorningPlan,
  Priority,
  RolloverTierId,
  ScheduleBlock,
  Task,
  TaskFilter,
  TaskOrbitGroup,
  TaskSort,
  TelemetryStats,
  ViewMode,
} from '../types/task';

const STORAGE_KEYS = {
  TASKS: 'taskflow_tasks_v2',
  PLANS: 'taskflow_morning_plans_v2',
  LAST_ROLLOVER: 'taskflow_last_rollover_date_v2',
} as const;

const memoryStorage: Record<string, string> = {};

function readStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    }
  } catch {
    // Fallback to in-memory cache
  }
  if (memoryStorage[key]) {
    try {
      return JSON.parse(memoryStorage[key]) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function writeStorage<T>(key: string, value: T): void {
  const serialized = JSON.stringify(value);
  memoryStorage[key] = serialized;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function getHydrationSafeDefaultTasks(): Task[] {
  const today = getOffsetDateString(0);
  const tomorrow = getOffsetDateString(1);
  const friday = getOffsetDateString(4);
  const nowIso = new Date().toISOString();

  return [
    {
      id: 'task-1',
      title: 'Call CA about Q4 filing',
      raw_input: 'call CA Friday 4pm, high',
      due_date: friday,
      due_time: '16:00',
      due_datetime: `${friday}T16:00:00`,
      has_specific_time: 1,
      priority: 'high',
      completed: 0,
      completed_at: null,
      rolled_over: 0,
      rollover_count: 0,
      created_at: nowIso,
    },
    {
      id: 'task-2',
      title: 'Review investor presentation',
      raw_input: 'Review investor presentation tomorrow 10am urgent',
      due_date: tomorrow,
      due_time: '10:00',
      due_datetime: `${tomorrow}T10:00:00`,
      has_specific_time: 1,
      priority: 'high',
      completed: 0,
      completed_at: null,
      rolled_over: 0,
      rollover_count: 0,
      created_at: nowIso,
    },
    {
      id: 'task-3',
      title: 'Submit monthly expenses',
      raw_input: 'Submit monthly expenses today 6pm, medium',
      due_date: today,
      due_time: '18:00',
      due_datetime: `${today}T18:00:00`,
      has_specific_time: 1,
      priority: 'medium',
      completed: 0,
      completed_at: null,
      rolled_over: 1,
      rollover_count: 1,
      created_at: nowIso,
    },
    {
      id: 'task-4',
      title: 'Order ergonomic chair',
      raw_input: 'Order ergonomic chair low priority',
      due_date: null,
      due_time: null,
      due_datetime: null,
      has_specific_time: 0,
      priority: 'low',
      completed: 0,
      completed_at: null,
      rolled_over: 0,
      rollover_count: 0,
      created_at: nowIso,
    },
    {
      id: 'task-5',
      title: 'Send weekly team recap',
      raw_input: 'Send weekly team recap',
      due_date: today,
      due_time: '11:00',
      due_datetime: `${today}T11:00:00`,
      has_specific_time: 1,
      priority: 'medium',
      completed: 1,
      completed_at: nowIso,
      rolled_over: 0,
      rollover_count: 0,
      created_at: nowIso,
    },
  ];
}

function loadInitialTasks(): Task[] {
  const stored = readStorage<Task[] | null>(STORAGE_KEYS.TASKS, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    const defaults = getHydrationSafeDefaultTasks();
    writeStorage(STORAGE_KEYS.TASKS, defaults);
    return defaults;
  }
  return stored;
}

function buildMorningPlan(tasks: Task[], rolledCount: number, tomorrowStr: string): MorningPlan {
  const tomorrowTasks = tasks.filter((t) => !t.completed && t.due_date === tomorrowStr);
  const priorityRank: Record<Priority, number> = { high: 1, medium: 2, low: 3 };

  tomorrowTasks.sort((a, b) => {
    const pDiff = (priorityRank[a.priority] || 4) - (priorityRank[b.priority] || 4);
    if (pDiff !== 0) return pDiff;
    if (a.due_datetime && b.due_datetime) return a.due_datetime.localeCompare(b.due_datetime);
    return 0;
  });

  const mustDo = tomorrowTasks.filter((t) => t.priority === 'high');
  const shouldDo = tomorrowTasks.filter((t) => t.priority === 'medium');
  const couldDo = tomorrowTasks.filter((t) => t.priority === 'low');

  const schedule: ScheduleBlock[] = [];
  if (mustDo.length > 0) {
    schedule.push({
      slot: '09:00 AM - 11:30 AM',
      title: 'Morning High-Focus Block',
      description: 'Tackle urgent priorities and rolled-over tasks first thing.',
      tasks: mustDo.map((t) => ({
        id: t.id,
        title: t.title,
        priority: t.priority,
        rolled: t.rolled_over,
      })),
    });
  }

  if (shouldDo.length > 0) {
    schedule.push({
      slot: '11:30 AM - 01:30 PM',
      title: 'Midday Execution Block',
      description: 'Important tasks to power through before the afternoon dip.',
      tasks: shouldDo.map((t) => ({
        id: t.id,
        title: t.title,
        priority: t.priority,
        rolled: t.rolled_over,
      })),
    });
  }

  if (couldDo.length > 0 || schedule.length === 0) {
    schedule.push({
      slot: '02:30 PM - 04:30 PM',
      title: 'Afternoon Wrap-up & Quick Wins',
      description: 'Low-friction tasks, planning, and follow-ups.',
      tasks: couldDo.map((t) => ({
        id: t.id,
        title: t.title,
        priority: t.priority,
        rolled: t.rolled_over,
      })),
    });
  }

  const topTask = mustDo[0] || shouldDo[0] || couldDo[0];
  const totalCount = tomorrowTasks.length;
  const summary =
    totalCount === 0
      ? `All clear for tomorrow (${tomorrowStr})! No overdue or pending tasks. Enjoy a fresh start!`
      : `Prepared for ${tomorrowStr}: ${rolledCount} task${rolledCount === 1 ? '' : 's'} rolled over, with ${totalCount} total planned task${totalCount === 1 ? '' : 's'}. ${topTask ? `Top priority: "${topTask.title}". ` : ''}Recommended action: knock out high-priority items before noon.`;

  return {
    id: `plan-${Date.now()}`,
    plan_date: tomorrowStr,
    summary,
    schedule,
    focus: { mustDo, shouldDo, couldDo },
    rolled_task_count: rolledCount,
    total_task_count: totalCount,
    created_at: new Date().toISOString(),
  };
}

export function getTaskOrbitGroup(task: Task, todayStr: string = getLocalDateString()): TaskOrbitGroup {
  if (task.completed === 1) return 'completed';
  const isOverdue = Boolean(task.due_date && task.due_date < todayStr);
  if (task.rolled_over === 1 || isOverdue || task.priority === 'high') return 'rolled';
  if (task.due_date === todayStr) return 'today';
  return 'upcoming';
}

interface TaskStoreState {
  tasks: Task[];
  plans: MorningPlan[];
  lastRolloverDate: string | null;
  viewMode: ViewMode;
  filter: TaskFilter;
  sort: TaskSort;
  selectedTaskId: string | null;
  hoveredTaskId: string | null;
  activeRolloverTier: RolloverTierId;
  morningPlanOpen: boolean;
  toastMessage: string | null;
  telemetry: TelemetryStats;

  setViewMode: (mode: ViewMode) => void;
  toggleSpatialFocus: () => void;
  setFilter: (filter: TaskFilter) => void;
  setSort: (sort: TaskSort) => void;
  selectTask: (id: string | null) => void;
  hoverTask: (id: string | null) => void;
  setActiveRolloverTier: (tier: RolloverTierId) => void;
  openMorningPlan: () => void;
  closeMorningPlan: () => void;
  showToast: (message: string) => void;
  clearToast: () => void;
  setTelemetry: (partial: Partial<TelemetryStats>) => void;

  addTask: (rawInput: string) => Task | null;
  toggleTask: (id: string) => void;
  cyclePriority: (id: string) => void;
  deleteTask: (id: string) => void;
  executeRollover: (isForced?: boolean) => MorningPlan;
  checkNightlyRollover: () => MorningPlan | null;
}

export const useTaskStore = create<TaskStoreState>((set, get) => ({
  tasks: loadInitialTasks(),
  plans: readStorage<MorningPlan[]>(STORAGE_KEYS.PLANS, []),
  lastRolloverDate: readStorage<string | null>(STORAGE_KEYS.LAST_ROLLOVER, null),
  viewMode: 'tasks',
  filter: 'all',
  sort: 'smart',
  selectedTaskId: null,
  hoveredTaskId: null,
  activeRolloverTier: 1,
  morningPlanOpen: false,
  toastMessage: null,
  telemetry: {
    fps: 60,
    drawCalls: 0,
    triangles: 0,
    dpr: 1,
    geometries: 0,
    perfTier: 'high',
  },

  setViewMode: (viewMode) => set({ viewMode }),

  toggleSpatialFocus: () =>
    set((state) => ({
      viewMode: state.viewMode === 'tasks' ? 'orbit' : 'tasks',
    })),

  setFilter: (filter) => set({ filter }),
  setSort: (sort) => set({ sort }),
  selectTask: (selectedTaskId) => set({ selectedTaskId }),
  hoverTask: (hoveredTaskId) => set({ hoveredTaskId }),
  setActiveRolloverTier: (activeRolloverTier) => set({ activeRolloverTier }),

  openMorningPlan: () => {
    const { plans, executeRollover } = get();
    if (plans.length === 0) {
      executeRollover(false);
    }
    set({ morningPlanOpen: true });
  },

  closeMorningPlan: () => set({ morningPlanOpen: false }),

  showToast: (toastMessage) => set({ toastMessage }),
  clearToast: () => set({ toastMessage: null }),

  setTelemetry: (partial) =>
    set((state) => ({
      telemetry: { ...state.telemetry, ...partial },
    })),

  addTask: (rawInput) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;

    const parsed = parseTaskInput(trimmed);
    const newTask: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: parsed.title,
      raw_input: parsed.rawInput || parsed.title,
      due_date: parsed.dueDate,
      due_time: parsed.dueTime,
      due_datetime: parsed.dueDateTime,
      has_specific_time: parsed.hasSpecificTime ? 1 : 0,
      priority: parsed.priority,
      completed: 0,
      completed_at: null,
      rolled_over: 0,
      rollover_count: 0,
      created_at: new Date().toISOString(),
    };

    const nextTasks = [newTask, ...get().tasks];
    writeStorage(STORAGE_KEYS.TASKS, nextTasks);
    set({ tasks: nextTasks, toastMessage: `Added: "${newTask.title}"` });
    return newTask;
  },

  toggleTask: (id) => {
    const nextTasks = get().tasks.map((task) => {
      if (task.id !== id) return task;
      const nextCompleted = task.completed === 1 ? 0 : 1;
      return {
        ...task,
        completed: nextCompleted,
        completed_at: nextCompleted === 1 ? new Date().toISOString() : null,
      };
    });
    writeStorage(STORAGE_KEYS.TASKS, nextTasks);
    const toggled = nextTasks.find((t) => t.id === id);
    set({
      tasks: nextTasks,
      toastMessage: toggled
        ? toggled.completed === 1
          ? `Completed: "${toggled.title}"`
          : `Reopened: "${toggled.title}"`
        : null,
    });
  },

  cyclePriority: (id) => {
    const nextMap: Record<Priority, Priority> = {
      low: 'medium',
      medium: 'high',
      high: 'low',
    };
    let nextP: Priority = 'medium';
    const nextTasks = get().tasks.map((task) => {
      if (task.id !== id) return task;
      nextP = nextMap[task.priority] || 'medium';
      return { ...task, priority: nextP };
    });
    writeStorage(STORAGE_KEYS.TASKS, nextTasks);
    set({ tasks: nextTasks, toastMessage: `Priority set to ${nextP}` });
  },

  deleteTask: (id) => {
    const nextTasks = get().tasks.filter((task) => task.id !== id);
    writeStorage(STORAGE_KEYS.TASKS, nextTasks);
    set((state) => ({
      tasks: nextTasks,
      selectedTaskId: state.selectedTaskId === id ? null : state.selectedTaskId,
      hoveredTaskId: state.hoveredTaskId === id ? null : state.hoveredTaskId,
      toastMessage: 'Task deleted',
    }));
  },

  executeRollover: (isForced = false) => {
    const now = new Date();
    const todayStr = getLocalDateString(now);
    const tomorrowStr = getOffsetDateString(1);

    let rolledCount = 0;
    const nextTasks = get().tasks.map((task) => {
      if (!task.completed && task.due_date && task.due_date <= todayStr) {
        rolledCount++;
        return {
          ...task,
          due_date: tomorrowStr,
          due_datetime: task.due_time
            ? `${tomorrowStr}T${task.due_time}:00`
            : `${tomorrowStr}T23:59:59`,
          rolled_over: 1,
          rollover_count: (task.rollover_count || 0) + 1,
        };
      }
      return task;
    });

    writeStorage(STORAGE_KEYS.TASKS, nextTasks);
    writeStorage(STORAGE_KEYS.LAST_ROLLOVER, todayStr);

    const plan = buildMorningPlan(nextTasks, rolledCount, tomorrowStr);
    const nextPlans = [plan, ...get().plans].slice(0, 30);
    writeStorage(STORAGE_KEYS.PLANS, nextPlans);

    set({
      tasks: nextTasks,
      plans: nextPlans,
      lastRolloverDate: todayStr,
      toastMessage: isForced
        ? `Rollover complete! ${rolledCount} task${rolledCount === 1 ? '' : 's'} carried to tomorrow.`
        : `10:00 PM reached! Rolled ${rolledCount} task${rolledCount === 1 ? '' : 's'} to tomorrow.`,
    });

    return plan;
  },

  checkNightlyRollover: () => {
    const now = new Date();
    const todayStr = getLocalDateString(now);
    const { lastRolloverDate, executeRollover } = get();
    if (now.getHours() >= 22 && lastRolloverDate !== todayStr) {
      return executeRollover(false);
    }
    return null;
  },
}));
