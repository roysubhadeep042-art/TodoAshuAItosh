import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Flame,
  Orbit,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { formatDateLabel, formatTime, getLocalDateString } from '../lib/dateUtils';
import { parseTaskInput } from '../lib/nlpParser';
import { useTaskStore } from '../store/useTaskStore';
import type { Priority, TaskFilter, TaskSort } from '../types/task';

const QUICK_SUGGESTIONS = [
  'call CA Friday 4pm, high',
  'doctor appointment tomorrow 10am urgent',
  'order groceries tonight low',
];

const PRIORITY_RANK: Record<Priority, number> = {
  high: 1,
  medium: 2,
  low: 3,
};

export function TaskBoard2D() {
  const tasks = useTaskStore((s) => s.tasks);
  const filter = useTaskStore((s) => s.filter);
  const sort = useTaskStore((s) => s.sort);
  const setFilter = useTaskStore((s) => s.setFilter);
  const setSort = useTaskStore((s) => s.setSort);
  const addTask = useTaskStore((s) => s.addTask);
  const toggleTask = useTaskStore((s) => s.toggleTask);
  const cyclePriority = useTaskStore((s) => s.cyclePriority);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const selectTask = useTaskStore((s) => s.selectTask);
  const setViewMode = useTaskStore((s) => s.setViewMode);

  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const liveParsed = useMemo(() => {
    if (!inputValue.trim()) return null;
    return parseTaskInput(inputValue);
  }, [inputValue]);

  const todayStr = getLocalDateString();

  const counts = useMemo(() => {
    const today = tasks.filter((t) => t.due_date === todayStr).length;
    const high = tasks.filter((t) => t.priority === 'high' && !t.completed).length;
    const pending = tasks.filter((t) => !t.completed).length;
    const completed = tasks.filter((t) => t.completed === 1).length;
    const rolled = tasks.filter((t) => t.rolled_over === 1 && !t.completed).length;
    return { all: tasks.length, today, high, pending, completed, rolled };
  }, [tasks, todayStr]);

  const filteredTasks = useMemo(() => {
    const base = tasks.filter((t) => {
      if (filter === 'pending') return !t.completed;
      if (filter === 'completed') return t.completed === 1;
      if (filter === 'today') return t.due_date === todayStr;
      if (filter === 'high') return t.priority === 'high';
      return true;
    });

    const sorted = [...base];
    if (sort === 'deadline') {
      sorted.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed - b.completed;
        if (!a.due_datetime && b.due_datetime) return 1;
        if (a.due_datetime && !b.due_datetime) return -1;
        if (a.due_datetime && b.due_datetime) {
          const dDiff = a.due_datetime.localeCompare(b.due_datetime);
          if (dDiff !== 0) return dDiff;
        }
        return (PRIORITY_RANK[a.priority] || 4) - (PRIORITY_RANK[b.priority] || 4);
      });
    } else if (sort === 'priority') {
      sorted.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed - b.completed;
        const pDiff = (PRIORITY_RANK[a.priority] || 4) - (PRIORITY_RANK[b.priority] || 4);
        if (pDiff !== 0) return pDiff;
        if (!a.due_datetime && b.due_datetime) return 1;
        if (a.due_datetime && !b.due_datetime) return -1;
        return (a.due_datetime || '').localeCompare(b.due_datetime || '');
      });
    } else {
      sorted.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed - b.completed;
        const getTier = (t: typeof a) => {
          if (!t.due_date) return 3;
          if (t.due_date < todayStr) return 0;
          if (t.due_date === todayStr) return 1;
          return 2;
        };
        const tierDiff = getTier(a) - getTier(b);
        if (tierDiff !== 0) return tierDiff;
        const pDiff = (PRIORITY_RANK[a.priority] || 4) - (PRIORITY_RANK[b.priority] || 4);
        if (pDiff !== 0) return pDiff;
        return (a.due_datetime || '9999').localeCompare(b.due_datetime || '9999');
      });
    }
    return sorted;
  }, [tasks, filter, sort, todayStr]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    addTask(inputValue);
    setInputValue('');
  };

  const filterTabs: { id: TaskFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'today', label: 'Today', count: counts.today },
    { id: 'high', label: 'High', count: counts.high },
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'completed', label: 'Done', count: counts.completed },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-5 pb-28 sm:px-6">
      {/* Natural Language Quick-Add Card */}
      <section className="obsidian-card rounded-2xl p-4 sm:p-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder='Type in plain English, e.g. "call CA Friday 4pm, high"'
                aria-label="New task in plain English"
                className="w-full rounded-xl border border-white/10 bg-[#040202]/90 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 transition outline-none focus:border-[#00E5FF]/60 focus:ring-2 focus:ring-[#00E5FF]/15"
              />
            </div>
            <button
              type="submit"
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#00E5FF] px-5 py-3 text-sm font-semibold text-[#040202] shadow-[0_0_24px_-6px_rgba(0,229,255,0.65)] transition hover:bg-[#33ECFF] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Add Task</span>
            </button>
          </div>

          {/* Live NLP Feedback Chips */}
          {liveParsed && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#00E5FF]/20 bg-[#00E5FF]/[0.05] px-3 py-2 text-xs">
              <span className="font-mono-telemetry flex items-center gap-1 text-[11px] font-semibold tracking-wider text-[#00E5FF]">
                <Sparkles className="h-3 w-3" />
                NLP PARSED:
              </span>
              <span className="rounded-lg border border-white/10 bg-black/40 px-2.5 py-1 text-zinc-100">
                {liveParsed.title || '(type title)'}
              </span>
              {liveParsed.dueDate && (
                <span className="font-mono-telemetry flex items-center gap-1 rounded-lg border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-2.5 py-1 text-[#00E5FF]">
                  <Calendar className="h-3 w-3" />
                  {formatDateLabel(liveParsed.dueDate)}
                  {liveParsed.dueTime ? ` · ${formatTime(liveParsed.dueTime)}` : ''}
                </span>
              )}
              <span
                className={`font-mono-telemetry flex items-center gap-1 rounded-lg border px-2.5 py-1 ${
                  liveParsed.priority === 'high'
                    ? 'border-[#FF5500]/45 bg-[#FF5500]/15 text-[#FF5500]'
                    : liveParsed.priority === 'medium'
                      ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                      : 'border-zinc-500/30 bg-zinc-500/10 text-zinc-300'
                }`}
              >
                <Zap className="h-3 w-3" />
                {liveParsed.priority.toUpperCase()}
              </span>
            </div>
          )}

          {/* Quick Suggestion Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="font-mono-telemetry mr-1 text-[11px] text-zinc-500">TRY:</span>
            {QUICK_SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setInputValue(suggestion);
                  inputRef.current?.focus();
                }}
                className="cursor-pointer rounded-lg border border-white/8 bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-400 transition hover:border-[#00E5FF]/35 hover:bg-[#00E5FF]/10 hover:text-zinc-100"
              >
                &ldquo;{suggestion}&rdquo;
              </button>
            ))}
          </div>
        </form>
      </section>

      {/* Filter & Sort Telemetry Controls */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`font-mono-telemetry flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-[#00E5FF]/45 bg-[#00E5FF]/12 text-[#00E5FF]'
                    : 'border-white/8 bg-white/[0.02] text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-[#00E5FF]/20 text-[#00E5FF]' : 'bg-white/[0.06] text-zinc-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sortSelect" className="font-mono-telemetry text-[11px] text-zinc-500">
            SORT
          </label>
          <select
            id="sortSelect"
            value={sort}
            onChange={(e) => setSort(e.target.value as TaskSort)}
            className="font-mono-telemetry cursor-pointer rounded-xl border border-white/10 bg-[#0C0A0E] px-3 py-1.5 text-xs text-zinc-200 outline-none focus:border-[#00E5FF]/50"
          >
            <option value="smart">Smart Prioritised</option>
            <option value="deadline">By Deadline</option>
            <option value="priority">By Priority</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      <section className="mt-4 space-y-2.5" aria-label="Task List">
        {filteredTasks.length === 0 ? (
          <div className="obsidian-card flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00E5FF]/25 bg-[#00E5FF]/10 text-[#00E5FF]">
              <Check className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-zinc-100">All caught up!</h3>
            <p className="mt-1 max-w-sm text-xs text-zinc-400">
              No tasks match this filter. Type a task in plain English above or switch to ORBIT to
              inspect your spatial ring.
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isCompleted = task.completed === 1;
            const isRolled = task.rolled_over === 1;
            const isOverdue = !isCompleted && Boolean(task.due_date && task.due_date < todayStr);
            const isToday = task.due_date === todayStr;
            const isUrgent = !isCompleted && (task.priority === 'high' || isOverdue || isRolled);

            return (
              <article
                key={task.id}
                className={`obsidian-card group flex items-start gap-3.5 rounded-2xl p-4 transition-all ${
                  isCompleted
                    ? 'border-white/[0.05] opacity-60'
                    : isUrgent
                      ? 'border-[#FF5500]/30 hover:border-[#FF5500]/55'
                      : 'hover:border-[#00E5FF]/35'
                }`}
              >
                {/* Completion Checkbox */}
                <button
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  role="checkbox"
                  aria-checked={isCompleted}
                  aria-label={isCompleted ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition ${
                    isCompleted
                      ? 'border-[#00E5FF] bg-[#00E5FF] text-[#040202] shadow-[0_0_12px_rgba(0,229,255,0.5)]'
                      : isUrgent
                        ? 'border-[#FF5500]/60 bg-[#FF5500]/10 hover:border-[#FF5500]'
                        : 'border-white/25 bg-black/40 hover:border-[#00E5FF]'
                  }`}
                >
                  {isCompleted && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </button>

                {/* Content & Telemetry Badges */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className={`text-sm font-medium leading-snug sm:text-[15px] ${
                        isCompleted ? 'text-zinc-500 line-through' : 'text-zinc-100'
                      }`}
                    >
                      {task.title}
                    </h3>

                    <div className="flex shrink-0 items-center gap-1 opacity-85 transition group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => {
                          selectTask(task.id);
                          setViewMode('orbit');
                        }}
                        title="Focus in 3D Orbit"
                        className="cursor-pointer rounded-lg border border-transparent p-1.5 text-zinc-500 transition hover:border-[#00E5FF]/30 hover:bg-[#00E5FF]/10 hover:text-[#00E5FF]"
                      >
                        <Orbit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => cyclePriority(task.id)}
                        title="Cycle Priority"
                        className="cursor-pointer rounded-lg border border-transparent p-1.5 text-zinc-500 transition hover:border-[#FF5500]/30 hover:bg-[#FF5500]/10 hover:text-[#FF5500]"
                      >
                        <Zap className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        title="Delete Task"
                        className="cursor-pointer rounded-lg border border-transparent p-1.5 text-zinc-500 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`font-mono-telemetry inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        task.priority === 'high'
                          ? 'border-[#FF5500]/45 bg-[#FF5500]/12 text-[#FF5500]'
                          : task.priority === 'medium'
                            ? 'border-amber-400/25 bg-amber-400/10 text-amber-300'
                            : 'border-white/10 bg-white/[0.04] text-zinc-400'
                      }`}
                    >
                      <Flame className="h-2.5 w-2.5" />
                      {task.priority}
                    </span>

                    {isRolled && (
                      <span
                        className="font-mono-telemetry inline-flex items-center gap-1 rounded-md border border-[#FF5500]/45 bg-[#FF5500]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FF5500]"
                        title="Automatically carried forward by nightly rollover"
                      >
                        <RotateCw className="h-2.5 w-2.5" />
                        ROLLED{task.rollover_count > 1 ? ` ${task.rollover_count}x` : ''}
                      </span>
                    )}

                    {task.due_date && (
                      <span
                        className={`font-mono-telemetry inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                          isOverdue
                            ? 'border-[#FF5500]/55 bg-[#FF5500]/20 text-[#FF5500]'
                            : isToday
                              ? 'border-[#00E5FF]/40 bg-[#00E5FF]/12 text-[#00E5FF]'
                              : 'border-white/10 bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {isOverdue ? (
                          <AlertTriangle className="h-2.5 w-2.5" />
                        ) : (
                          <Calendar className="h-2.5 w-2.5" />
                        )}
                        {isOverdue ? 'OVERDUE · ' : isToday ? 'TODAY · ' : ''}
                        {formatDateLabel(task.due_date)}
                        {task.due_time ? ` @ ${formatTime(task.due_time)}` : ''}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Telemetry Footer */}
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-4 text-[11px] text-zinc-500">
        <div className="font-mono-telemetry flex items-center gap-2.5">
          <span className="text-zinc-300">{counts.pending} pending</span>
          <span>•</span>
          <span className="text-[#FF5500]">{counts.rolled} rolled over</span>
          <span>•</span>
          <span className="text-[#00E5FF]">{counts.completed} completed</span>
        </div>
        <div className="font-mono-telemetry">
          CLIENT STORE · AUTO-ROLL AT 22:00
        </div>
      </footer>
    </main>
  );
}
