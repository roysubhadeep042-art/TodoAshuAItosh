export type Priority = 'high' | 'medium' | 'low';

export type ViewMode = 'tasks' | 'orbit' | 'rollover' | 'blueprint';

export type TaskFilter = 'all' | 'today' | 'high' | 'pending' | 'completed';

export type TaskSort = 'smart' | 'deadline' | 'priority';

export type RolloverTierId = 1 | 2 | 3;

export interface Task {
  id: string;
  title: string;
  raw_input: string;
  due_date: string | null;
  due_time: string | null;
  due_datetime: string | null;
  has_specific_time: number;
  priority: Priority;
  completed: number;
  completed_at: string | null;
  rolled_over: number;
  rollover_count: number;
  created_at: string;
}

export interface ParsedTaskInput {
  title: string;
  rawInput: string;
  dueDate: string | null;
  dueTime: string | null;
  hasSpecificTime: boolean;
  dueDateTime: string | null;
  priority: Priority;
  extractedDetails: {
    dateText: string;
    priorityText: string;
  };
}

export interface ScheduleTaskRef {
  id: string;
  title: string;
  priority: Priority;
  rolled: number;
}

export interface ScheduleBlock {
  slot: string;
  title: string;
  description: string;
  tasks: ScheduleTaskRef[];
}

export interface MorningPlan {
  id: string;
  plan_date: string;
  summary: string;
  schedule: ScheduleBlock[];
  focus: {
    mustDo: Task[];
    shouldDo: Task[];
    couldDo: Task[];
  };
  rolled_task_count: number;
  total_task_count: number;
  created_at: string;
}

export interface TelemetryStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  dpr: number;
  geometries: number;
  perfTier: 'high' | 'balanced' | 'low';
}

export type TaskOrbitGroup = 'rolled' | 'today' | 'upcoming' | 'completed';
