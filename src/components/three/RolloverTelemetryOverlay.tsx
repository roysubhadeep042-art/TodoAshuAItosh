import { useEffect, useState } from 'react';
import { Cpu, Flame, RotateCw, Sparkles, Zap } from 'lucide-react';
import { getCountdownToTenPm, getLocalDateString } from '../../lib/dateUtils';
import { useTaskStore } from '../../store/useTaskStore';
import type { RolloverTierId } from '../../types/task';

export function RolloverTelemetryOverlay() {
  const tasks = useTaskStore((s) => s.tasks);
  const activeTier = useTaskStore((s) => s.activeRolloverTier);
  const setActiveRolloverTier = useTaskStore((s) => s.setActiveRolloverTier);
  const executeRollover = useTaskStore((s) => s.executeRollover);
  const openMorningPlan = useTaskStore((s) => s.openMorningPlan);

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = getCountdownToTenPm(now);
  const todayStr = getLocalDateString(now);

  const datedCount = tasks.filter((t) => Boolean(t.due_date)).length;
  const highCount = tasks.filter((t) => t.priority === 'high').length;
  const completedCount = tasks.filter((t) => t.completed === 1).length;
  const pendingCount = tasks.filter((t) => !t.completed).length;
  const rolledCount = tasks.filter((t) => t.rolled_over === 1 && !t.completed).length;
  const overdueOrToday = tasks.filter((t) => !t.completed && t.due_date && t.due_date <= todayStr).length;
  const completionPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const cards: {
    id: RolloverTierId;
    badge: string;
    title: string;
    metric: string;
    detail: string;
    accent: 'cyan' | 'amber';
  }[] = [
    {
      id: 1,
      badge: 'TIER 01',
      title: 'Natural-Language Parser',
      metric: `${datedCount}/${tasks.length} CHRONO EXTRACTED`,
      detail: `Extracts dates, times & ${highCount} high-priority tags via chrono-node.`,
      accent: 'cyan',
    },
    {
      id: 2,
      badge: 'TIER 02',
      title: 'Live Task & Streak Engine',
      metric: `${completionPct}% EXECUTION · ${pendingCount} ACTIVE`,
      detail: `${completedCount} completed nodes fueling your daily execution streak.`,
      accent: 'cyan',
    },
    {
      id: 3,
      badge: 'TIER 03',
      title: 'Midnight Auto-Rollover Daemon',
      metric: `${rolledCount} ROLLED · ${overdueOrToday} QUEUED`,
      detail: `Next automatic carry-forward in ${countdown.formatted}.`,
      accent: 'amber',
    },
  ];

  return (
    <aside
      aria-label="Rollover Pipeline Telemetry"
      className="pointer-events-auto fixed top-36 left-4 z-30 flex w-[calc(100%-2rem)] max-w-xs flex-col gap-2 sm:top-36 sm:left-6"
    >
      {cards.map((card) => {
        const isActive = activeTier === card.id;
        const isAmber = card.accent === 'amber';
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => setActiveRolloverTier(card.id)}
            className={`obsidian-glass cursor-pointer rounded-xl p-3 text-left transition ${
              isActive
                ? isAmber
                  ? 'border-[#FF5500]/65 bg-[#FF5500]/12 shadow-[0_0_24px_-8px_rgba(255,85,0,0.5)]'
                  : 'border-[#00E5FF]/65 bg-[#00E5FF]/12 shadow-[0_0_24px_-8px_rgba(0,229,255,0.45)]'
                : 'border-white/10 hover:border-white/25'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`font-mono-telemetry flex items-center gap-1 text-[10px] font-semibold tracking-wider ${
                  isAmber ? 'text-[#FF5500]' : 'text-[#00E5FF]'
                }`}
              >
                {card.id === 1 && <Sparkles className="h-3 w-3" />}
                {card.id === 2 && <Cpu className="h-3 w-3" />}
                {card.id === 3 && <Flame className="h-3 w-3" />}
                {card.badge}
              </span>
              <span className="font-mono-telemetry text-[10px] text-zinc-400">{card.metric}</span>
            </div>
            <div className="mt-1 text-xs font-semibold text-zinc-100">{card.title}</div>
            <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">{card.detail}</p>
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => {
          executeRollover(true);
          openMorningPlan();
        }}
        className="font-mono-telemetry flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#FF5500]/45 bg-[#FF5500]/15 px-3 py-2 text-[11px] font-semibold text-[#FF5500] transition hover:bg-[#FF5500]/25"
      >
        <RotateCw className="h-3.5 w-3.5" />
        <span>TRIGGER PIPELINE ROLLOVER</span>
        <Zap className="h-3 w-3" />
      </button>
    </aside>
  );
}
