'use client';

import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertCircle, Info, X, HelpCircle } from 'lucide-react';

const DialogContext = createContext(null);

export function DialogProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const confirmResolverRef = useRef(null);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 3500) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const toast = {
    success: (msg, duration) => showToast(msg, 'success', duration),
    error: (msg, duration) => showToast(msg, 'error', duration),
    info: (msg, duration) => showToast(msg, 'info', duration),
  };

  const confirm = useCallback((options) => {
    const config =
      typeof options === 'string'
        ? { title: 'ยืนยันการทำรายการ', message: options }
        : options;

    return new Promise((resolve) => {
      confirmResolverRef.current = resolve;
      setConfirmState({
        title: config.title || 'ยืนยันการทำรายการ',
        message: config.message || '',
        confirmText: config.confirmText || 'ยืนยัน',
        cancelText: config.cancelText || 'ยกเลิก',
        variant: config.variant || 'emerald',
      });
    });
  }, []);

  const handleConfirmClose = (result) => {
    if (confirmResolverRef.current) {
      confirmResolverRef.current(result);
      confirmResolverRef.current = null;
    }
    setConfirmState(null);
  };

  return (
    <DialogContext.Provider value={{ toast, confirm }}>
      {children}

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-4 z-50 mx-auto flex max-w-md flex-col gap-2.5 px-4"
      >
        {toasts.map((item) => {
          const styles = {
            success:
              'border-emerald-200 bg-white text-slate-900 dark:border-emerald-800/80 dark:bg-slate-900 dark:text-slate-100',
            error:
              'border-red-200 bg-white text-slate-900 dark:border-red-800/80 dark:bg-slate-900 dark:text-slate-100',
            info: 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
          }[item.type];

          const Icon = {
            success: CheckCircle2,
            error: AlertCircle,
            info: Info,
          }[item.type];

          const iconColor = {
            success: 'text-emerald-600 dark:text-emerald-400',
            error: 'text-red-600 dark:text-red-400',
            info: 'text-sky-600 dark:text-sky-400',
          }[item.type];

          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-xl shadow-slate-950/10 transition-all animate-[fadeSlideUp_0.2s_ease-out] dark:shadow-black/50 ${styles}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
              <p className="min-w-0 flex-1 text-sm font-semibold leading-5">{item.message}</p>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                aria-label="ปิดการแจ้งเตือน"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>

      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-[fadeSlideUp_0.15s_ease-out]"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${
                  confirmState.variant === 'danger'
                    ? 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-400'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400'
                }`}
              >
                <HelpCircle className="h-5 w-5" />
              </span>
              <h3
                id="confirm-dialog-title"
                className="text-base font-extrabold text-slate-900 dark:text-white"
              >
                {confirmState.title}
              </h3>
            </div>

            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {confirmState.message}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {confirmState.cancelText}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                className={`min-h-11 rounded-xl px-4 text-sm font-bold text-white transition active:scale-95 ${
                  confirmState.variant === 'danger'
                    ? 'bg-red-600 hover:bg-red-700 dark:bg-red-800 dark:hover:bg-red-700'
                    : 'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-800 dark:hover:bg-emerald-700'
                }`}
              >
                {confirmState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('useDialog must be used inside DialogProvider');
  return ctx;
}