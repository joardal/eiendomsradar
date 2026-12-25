import { CheckCircle2, Info } from 'lucide-react';
import type { ToastMessage } from '../types/lead';

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 left-1/2 z-[1400] -translate-x-1/2 px-4"
    >
      <div className="animate-pop-up flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-float">
        {toast.tone === 'info' ? (
          <Info className="h-4 w-4 shrink-0 text-sky-300" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        )}
        <span className="whitespace-nowrap">{toast.text}</span>
      </div>
    </div>
  );
}
