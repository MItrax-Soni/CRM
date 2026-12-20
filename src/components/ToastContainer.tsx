import React from 'react';
import { useCrm } from '../context/useCrm';
import type { ToastType } from '../types';

const TOAST_STYLE: Record<ToastType, { icon: string; color: string }> = {
  success: { icon: 'check_circle', color: 'text-tertiary' },
  warning: { icon: 'warning', color: 'text-error' },
  info: { icon: 'info', color: 'text-secondary' },
  purple: { icon: 'auto_awesome', color: 'text-primary' },
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useCrm();

  return (
    <div aria-live="polite" className="fixed bottom-6 right-6 z-[60] flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map((toast) => {
        const style = TOAST_STYLE[toast.type];
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-center gap-3 p-3.5 rounded-xl bg-surface-container-high border border-outline-variant/40 shadow-2xl glass-panel-elevated animate-slide-in-up"
          >
            <span className={`material-symbols-outlined text-xl shrink-0 ${style.color}`}>{style.icon}</span>
            <p className="text-xs text-on-surface leading-snug font-medium flex-1">{toast.message}</p>
            <button onClick={() => removeToast(toast.id)} className="p-1 text-outline hover:text-white transition-colors" title="Dismiss">
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
