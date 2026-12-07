import { AnimatePresence, motion } from 'framer-motion';
import { Clock, RotateCw, Sunrise, X } from 'lucide-react';
import { formatDateLong } from '../lib/dateUtils';
import { useTaskStore } from '../store/useTaskStore';

export function MorningPlanModal() {
  const open = useTaskStore((s) => s.morningPlanOpen);
  const closeMorningPlan = useTaskStore((s) => s.closeMorningPlan);
  const plans = useTaskStore((s) => s.plans);
  const executeRollover = useTaskStore((s) => s.executeRollover);

  const plan = plans[0];

  return (
    <AnimatePresence>
      {open && plan && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeMorningPlan}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="morningPlanTitle"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="obsidian-card flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/15"
          >
            <div className="flex items-start justify-between border-b border-white/10 px-5 py-4">
              <div>
                <div className="font-mono-telemetry inline-flex items-center gap-1.5 rounded-md border border-[#FF5500]/40 bg-[#FF5500]/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FF5500]">
                  <Sunrise className="h-3 w-3" />
                  Morning Briefing
                </div>
                <h2 id="morningPlanTitle" className="mt-1.5 text-lg font-bold text-zinc-50">
                  Prioritised Morning Plan
                </h2>
                <p className="font-mono-telemetry text-xs text-zinc-400">
                  {formatDateLong(plan.plan_date)} • {plan.total_task_count} tasks queued
                </p>
              </div>
              <button
                type="button"
                onClick={closeMorningPlan}
                aria-label="Close modal"
                className="cursor-pointer rounded-xl border border-white/10 p-2 text-zinc-400 transition hover:border-white/20 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto px-5 py-4">
              <div className="rounded-xl border border-[#00E5FF]/25 bg-[#00E5FF]/[0.05] p-3.5">
                <div className="font-mono-telemetry text-[10px] font-semibold uppercase tracking-wider text-[#00E5FF]">
                  Executive Summary
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-200">{plan.summary}</p>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-mono-telemetry text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Recommended Morning Schedule
                </h3>
                {plan.schedule.map((block) => (
                  <div
                    key={block.slot}
                    className="rounded-xl border border-white/10 bg-black/45 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-zinc-100">{block.title}</span>
                      <span className="font-mono-telemetry flex items-center gap-1 text-[11px] text-[#00E5FF]">
                        <Clock className="h-3 w-3" />
                        {block.slot}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">{block.description}</p>
                    <div className="mt-2.5 space-y-1.5">
                      {block.tasks.length > 0 ? (
                        block.tasks.map((t) => (
                          <div
                            key={t.id}
                            className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-xs"
                          >
                            <span className="text-zinc-200">{t.title}</span>
                            <span
                              className={`font-mono-telemetry rounded px-1.5 py-0.5 text-[10px] uppercase ${
                                t.priority === 'high' || t.rolled
                                  ? 'bg-[#FF5500]/15 text-[#FF5500]'
                                  : 'bg-[#00E5FF]/12 text-[#00E5FF]'
                              }`}
                            >
                              {t.priority}
                              {t.rolled ? ' · ROLLED' : ''}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-zinc-500">No tasks assigned to this block.</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 px-5 py-3.5">
              <button
                type="button"
                onClick={() => executeRollover(true)}
                className="font-mono-telemetry flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.08]"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Re-run 10 PM Rollover
              </button>
              <button
                type="button"
                onClick={closeMorningPlan}
                className="cursor-pointer rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-semibold text-[#040202] transition hover:bg-[#33ECFF]"
              >
                Got it, let&apos;s execute
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
