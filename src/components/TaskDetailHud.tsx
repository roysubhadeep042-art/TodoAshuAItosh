import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, CheckCircle2, RotateCw, Trash2, X, Zap } from 'lucide-react';
import { formatDateLabel, formatTime, getLocalDateString } from '../lib/dateUtils';
import { getTaskOrbitGroup, useTaskStore } from '../store/useTaskStore';

export function TaskDetailHud() {
  const tasks = useTaskStore((s) => s.tasks);
  const selectedTaskId = useTaskStore((s) => s.selectedTaskId);
  const hoveredTaskId = useTaskStore((s) => s.hoveredTaskId);
  const selectTask = useTaskStore((s) => s.selectTask);
  const toggleTask = useTaskStore((s) => s.toggleTask);
  const cyclePriority = useTaskStore((s) => s.cyclePriority);
  const deleteTask = useTaskStore((s) => s.deleteTask);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;
  const hoveredTask =
    !selectedTask && hoveredTaskId ? tasks.find((t) => t.id === hoveredTaskId) || null : null;

  const activeTask = selectedTask || hoveredTask;
  const isLocked = Boolean(selectedTask);

  const todayStr = getLocalDateString();

  return (
    <AnimatePresence>
      {activeTask && (
        <motion.aside
          key={activeTask.id}
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.97 }}
          transition={{ duration: 0.18 }}
          className="obsidian-glass pointer-events-auto fixed right-4 bottom-24 z-30 w-[calc(100%-2rem)] max-w-sm rounded-2xl p-4 sm:right-6"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono-telemetry flex items-center gap-2 text-[10px] uppercase tracking-wider">
                <span
                  className={
                    getTaskOrbitGroup(activeTask, todayStr) === 'rolled'
                      ? 'text-[#FF5500]'
                      : 'text-[#00E5FF]'
                  }
                >
                  {isLocked ? 'NODE LOCKED' : 'HOVER PREVIEW'} ·{' '}
                  {getTaskOrbitGroup(activeTask, todayStr)}
                </span>
              </div>
              <h3 className="mt-1 truncate text-sm font-semibold text-zinc-50">
                {activeTask.title}
              </h3>
            </div>
            {isLocked && (
              <button
                type="button"
                onClick={() => selectTask(null)}
                aria-label="Close task inspector"
                className="cursor-pointer rounded-lg border border-white/10 p-1 text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="font-mono-telemetry mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px]">
            <span
              className={`rounded border px-2 py-0.5 uppercase ${
                activeTask.priority === 'high'
                  ? 'border-[#FF5500]/50 bg-[#FF5500]/15 text-[#FF5500]'
                  : 'border-[#00E5FF]/35 bg-[#00E5FF]/10 text-[#00E5FF]'
              }`}
            >
              {activeTask.priority}
            </span>
            {activeTask.due_date && (
              <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 text-zinc-300">
                <Calendar className="h-2.5 w-2.5 text-[#00E5FF]" />
                {formatDateLabel(activeTask.due_date)}
                {activeTask.due_time ? ` @ ${formatTime(activeTask.due_time)}` : ''}
              </span>
            )}
            {activeTask.rolled_over === 1 && (
              <span className="inline-flex items-center gap-1 rounded border border-[#FF5500]/45 bg-[#FF5500]/15 px-2 py-0.5 text-[#FF5500]">
                <RotateCw className="h-2.5 w-2.5" />
                ROLLED {activeTask.rollover_count}x
              </span>
            )}
          </div>

          <p className="font-mono-telemetry mt-2.5 truncate rounded-lg border border-white/[0.06] bg-black/40 px-2.5 py-1.5 text-[10px] text-zinc-400">
            RAW: &ldquo;{activeTask.raw_input}&rdquo;
          </p>

          {isLocked ? (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleTask(activeTask.id)}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  activeTask.completed === 1
                    ? 'border border-white/15 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.1]'
                    : 'bg-[#00E5FF] text-[#040202] hover:bg-[#33ECFF]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{activeTask.completed === 1 ? 'Reopen' : 'Complete'}</span>
              </button>
              <button
                type="button"
                onClick={() => cyclePriority(activeTask.id)}
                title="Cycle Priority"
                className="cursor-pointer rounded-xl border border-[#FF5500]/35 bg-[#FF5500]/12 p-2 text-[#FF5500] hover:bg-[#FF5500]/20"
              >
                <Zap className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteTask(activeTask.id)}
                title="Delete Task"
                className="cursor-pointer rounded-xl border border-red-500/30 bg-red-500/10 p-2 text-red-400 hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <p className="font-mono-telemetry mt-2 text-[10px] text-zinc-500">
              CLICK NODE TO LOCK & EDIT · DOUBLE-CLICK TO COMPLETE
            </p>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
