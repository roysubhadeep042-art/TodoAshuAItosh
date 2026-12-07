import { motion } from 'framer-motion';
import { Cpu, Layers, ListTodo, Orbit } from 'lucide-react';
import type { ComponentType } from 'react';
import { useTaskStore } from '../store/useTaskStore';
import type { ViewMode } from '../types/task';

interface ModeConfig {
  id: ViewMode;
  label: string;
  shortLabel: string;
  hint: string;
  icon: ComponentType<{ className?: string }>;
  accent: 'cyan' | 'amber';
}

const VIEW_MODES: ModeConfig[] = [
  {
    id: 'tasks',
    label: 'TASKS',
    shortLabel: 'TASKS',
    hint: '2D Board',
    icon: ListTodo,
    accent: 'cyan',
  },
  {
    id: 'orbit',
    label: 'ORBIT',
    shortLabel: 'ORBIT',
    hint: 'Priority Ring',
    icon: Orbit,
    accent: 'cyan',
  },
  {
    id: 'rollover',
    label: 'ROLLOVER 3D',
    shortLabel: 'ROLLOVER',
    hint: 'Nightly Stack',
    icon: Layers,
    accent: 'amber',
  },
  {
    id: 'blueprint',
    label: 'BLUEPRINT',
    shortLabel: 'BLUEPRINT',
    hint: 'Wireframe',
    icon: Cpu,
    accent: 'cyan',
  },
];

export function ViewModeSwitcher() {
  const viewMode = useTaskStore((s) => s.viewMode);
  const setViewMode = useTaskStore((s) => s.setViewMode);

  return (
    <nav
      aria-label="Spatial View Mode Switcher"
      className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 sm:bottom-6"
    >
      <div className="obsidian-glass flex items-center justify-between gap-1 rounded-2xl p-1.5 shadow-2xl">
        {VIEW_MODES.map((mode) => {
          const isActive = viewMode === mode.id;
          const Icon = mode.icon;
          const isAmber = mode.accent === 'amber';

          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              aria-pressed={isActive}
              title={`${mode.label} — ${mode.hint}`}
              className={`relative flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-[11px] font-semibold tracking-wider transition-colors sm:px-3.5 ${
                isActive
                  ? isAmber
                    ? 'text-[#FF5500]'
                    : 'text-[#00E5FF]'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="viewModeActivePill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className={`absolute inset-0 rounded-xl border ${
                    isAmber
                      ? 'border-[#FF5500]/45 bg-[#FF5500]/12 shadow-[0_0_24px_-6px_rgba(255,85,0,0.45)]'
                      : 'border-[#00E5FF]/45 bg-[#00E5FF]/12 shadow-[0_0_24px_-6px_rgba(0,229,255,0.4)]'
                  }`}
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
              <span className="font-mono-telemetry relative z-10 hidden sm:inline">
                {mode.label}
              </span>
              <span className="font-mono-telemetry relative z-10 sm:hidden">
                {mode.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
