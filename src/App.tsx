import { lazy, Suspense, useEffect } from 'react';
import { HeaderBar } from './components/HeaderBar';
import { MorningPlanModal } from './components/MorningPlanModal';
import { TaskBoard2D } from './components/TaskBoard2D';
import { TaskDetailHud } from './components/TaskDetailHud';
import { ToastBanner } from './components/ToastBanner';
import { ViewModeSwitcher } from './components/ViewModeSwitcher';
import { SpatialErrorBoundary } from './components/three/SpatialErrorBoundary';
import { useTaskStore } from './store/useTaskStore';

const SpatialViewport = lazy(() =>
  import('./components/three/SpatialViewport').then((mod) => ({
    default: mod.SpatialViewport,
  }))
);

export function App() {
  const viewMode = useTaskStore((s) => s.viewMode);
  const setViewMode = useTaskStore((s) => s.setViewMode);
  const checkNightlyRollover = useTaskStore((s) => s.checkNightlyRollover);

  // Automatic 10:00 PM nightly rollover check on mount & every 15s
  useEffect(() => {
    checkNightlyRollover();
    const id = window.setInterval(() => {
      checkNightlyRollover();
    }, 15000);
    return () => window.clearInterval(id);
  }, [checkNightlyRollover]);

  // Quick numeric keyboard shortcuts (1-4) outside text inputs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '1') setViewMode('tasks');
      if (e.key === '2') setViewMode('orbit');
      if (e.key === '3') setViewMode('rollover');
      if (e.key === '4') setViewMode('blueprint');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setViewMode]);

  const is2D = viewMode === 'tasks';

  return (
    <div
      className={`void-canvas-bg relative min-h-screen w-full text-zinc-100 ${
        viewMode === 'blueprint' ? 'blueprint-grid' : ''
      }`}
    >
      <HeaderBar />

      {is2D ? (
        <TaskBoard2D />
      ) : (
        <SpatialErrorBoundary onResetToTasks={() => setViewMode('tasks')}>
          <Suspense
            fallback={
              <div className="flex h-[calc(100vh-140px)] items-center justify-center">
                <div className="obsidian-glass font-mono-telemetry flex items-center gap-2.5 rounded-2xl border border-[#00E5FF]/35 px-4 py-3 text-xs text-[#00E5FF]">
                  <span className="h-2 w-2 animate-ping rounded-full bg-[#00E5FF]" />
                  <span>INITIALIZING 3D SPATIAL ENGINE...</span>
                </div>
              </div>
            }
          >
            <SpatialViewport />
          </Suspense>
          {(viewMode === 'orbit' || viewMode === 'blueprint') && <TaskDetailHud />}
        </SpatialErrorBoundary>
      )}

      <ViewModeSwitcher />
      <MorningPlanModal />
      <ToastBanner />
    </div>
  );
}

export default App;
