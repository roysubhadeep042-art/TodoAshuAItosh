import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Terminal } from 'lucide-react';
import { useTaskStore } from '../store/useTaskStore';

export function ToastBanner() {
  const toastMessage = useTaskStore((s) => s.toastMessage);
  const clearToast = useTaskStore((s) => s.clearToast);

  useEffect(() => {
    if (!toastMessage) return;
    const id = window.setTimeout(() => clearToast(), 2600);
    return () => window.clearTimeout(id);
  }, [toastMessage, clearToast]);

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          className="obsidian-glass font-mono-telemetry fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[#00E5FF]/35 px-3.5 py-2 text-xs text-zinc-100 shadow-lg sm:bottom-24"
        >
          <Terminal className="h-3.5 w-3.5 text-[#00E5FF]" />
          <span>{toastMessage}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
