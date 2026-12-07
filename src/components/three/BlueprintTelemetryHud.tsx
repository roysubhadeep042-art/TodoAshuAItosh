import { Activity, Cpu, Layers } from 'lucide-react';
import { useTaskStore } from '../../store/useTaskStore';

export function BlueprintTelemetryHud() {
  const telemetry = useTaskStore((s) => s.telemetry);
  const tasks = useTaskStore((s) => s.tasks);

  return (
    <aside
      aria-label="Blueprint Render Telemetry"
      className="obsidian-glass font-mono-telemetry pointer-events-none fixed top-36 left-4 z-30 w-64 rounded-2xl border border-[#00E5FF]/35 p-3.5 sm:left-6"
    >
      <div className="flex items-center justify-between border-b border-[#00E5FF]/20 pb-2">
        <span className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#00E5FF]">
          <Cpu className="h-3.5 w-3.5" />
          BLUEPRINT INSPECTOR
        </span>
        <span className="rounded bg-[#00E5FF]/15 px-1.5 py-0.5 text-[9px] uppercase text-[#00E5FF]">
          {telemetry.perfTier}
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-lg border border-white/8 bg-black/45 p-2">
          <div className="flex items-center gap-1 text-[9px] text-zinc-500">
            <Activity className="h-2.5 w-2.5 text-[#00E5FF]" />
            FPS
          </div>
          <div className="mt-0.5 text-sm font-bold text-[#00E5FF]">{telemetry.fps}</div>
        </div>
        <div className="rounded-lg border border-white/8 bg-black/45 p-2">
          <div className="flex items-center gap-1 text-[9px] text-zinc-500">
            <Layers className="h-2.5 w-2.5 text-[#FF5500]" />
            DRAW CALLS
          </div>
          <div className="mt-0.5 text-sm font-bold text-[#FF5500]">{telemetry.drawCalls}</div>
        </div>
        <div className="rounded-lg border border-white/8 bg-black/45 p-2">
          <div className="text-[9px] text-zinc-500">TRIANGLES</div>
          <div className="mt-0.5 text-xs font-semibold text-zinc-200">
            {telemetry.triangles.toLocaleString()}
          </div>
        </div>
        <div className="rounded-lg border border-white/8 bg-black/45 p-2">
          <div className="text-[9px] text-zinc-500">DPR / NODES</div>
          <div className="mt-0.5 text-xs font-semibold text-zinc-200">
            {telemetry.dpr.toFixed(1)}x / {tasks.length}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[9px] text-zinc-400">
        <span>GEOMS: {telemetry.geometries}</span>
        <span className="text-[#00E5FF]">WIREFRAME · SCHEMATIC</span>
      </div>
    </aside>
  );
}
