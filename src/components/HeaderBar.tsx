import { useEffect, useState } from 'react';
import { Box, Check, LayoutList, Sunrise, Zap } from 'lucide-react';
import { getCountdownToTenPm } from '../lib/dateUtils';
import { useTaskStore } from '../store/useTaskStore';

export function HeaderBar() {
  const viewMode = useTaskStore((s) => s.viewMode);
  const toggleSpatialFocus = useTaskStore((s) => s.toggleSpatialFocus);
  const openMorningPlan = useTaskStore((s) => s.openMorningPlan);
  const executeRollover = useTaskStore((s) => s.executeRollover);
  const tasks = useTaskStore((s) => s.tasks);

  const [now, setNow] = useState(() => new Date());
  const [rolling, setRolling] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = getCountdownToTenPm(now);
  const formattedDate = now.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const pendingCount = tasks.filter((t) => !t.completed).length;
  const rolledCount = tasks.filter((t) => t.rolled_over === 1 && !t.completed).length;
  const isSpatial = viewMode !== 'tasks';

  const handleManualRollover = () => {
    setRolling(true);
    window.setTimeout(() => {
      executeRollover(true);
      openMorningPlan();
      setRolling(false);
    }, 180);
  };

  return (
    <header className="relative z-30 mx-auto w-full max-w-5xl px-4 pt-4 sm:px-6 sm:pt-5">
      <div className="obsidian-glass rounded-2xl px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand & Identity */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#00E5FF]/35 bg-[#00E5FF]/10 text-[#00E5FF] shadow-[0_0_20px_-6px_rgba(0,229,255,0.5)]">
              <Check className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-zinc-50 sm:text-lg">
                  TaskFlow
                </h1>
                <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                  শুভদীপ রায়
                </span>
              </div>
              <p className="font-mono-telemetry text-[11px] text-zinc-400">
                {formattedDate} • {pendingCount} ACTIVE / {rolledCount} ROLLED
              </p>
            </div>
          </div>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openMorningPlan}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.08]"
              title="View Prioritised Morning Plan"
            >
              <Sunrise className="h-3.5 w-3.5 text-[#FF5500]" />
              <span className="hidden sm:inline">Morning Plan</span>
            </button>

            <button
              type="button"
              onClick={toggleSpatialFocus}
              className={`font-mono-telemetry flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold tracking-wider transition ${
                isSpatial
                  ? 'border-[#00E5FF]/50 bg-[#00E5FF]/15 text-[#00E5FF] shadow-[0_0_24px_-6px_rgba(0,229,255,0.5)]'
                  : 'border-[#FF5500]/40 bg-[#FF5500]/12 text-[#FF5500] hover:bg-[#FF5500]/20'
              }`}
              title={isSpatial ? 'Return to 2D Task Board' : 'Launch 3D Spatial Orbit'}
            >
              {isSpatial ? (
                <>
                  <LayoutList className="h-3.5 w-3.5" />
                  <span>2D TASKS</span>
                </>
              ) : (
                <>
                  <Box className="h-3.5 w-3.5" />
                  <span>3D FOCUS</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 10:00 PM Nightly Rollover Telemetry Banner */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF5500] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF5500]" />
            </span>
            <span className="font-mono-telemetry text-[11px] text-zinc-300">
              NIGHTLY 22:00 ROLLOVER IN{' '}
              <span className="font-semibold text-[#FF5500]">{countdown.formatted}</span>
            </span>
          </div>

          <button
            type="button"
            disabled={rolling}
            onClick={handleManualRollover}
            className="font-mono-telemetry flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#FF5500]/30 bg-[#FF5500]/10 px-2.5 py-1 text-[11px] font-medium text-[#FF5500] transition hover:border-[#FF5500]/60 hover:bg-[#FF5500]/20 disabled:opacity-50"
          >
            <Zap className="h-3 w-3" />
            <span>{rolling ? 'ROLLING...' : 'Run 10 PM Rollover'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
