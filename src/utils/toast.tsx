// Non-blocking toast notification system for authentic iOS-style feedback
import React, { useState, useEffect } from 'react';

type ToastListener = (toast: { id: number; message: string; icon?: string }) => void;
const listeners = new Set<ToastListener>();

let toastId = 0;

export const showToast = (message: string, icon: string = '✨') => {
  const id = ++toastId;
  listeners.forEach((listener) => listener({ id, message, icon }));
};

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<{ id: number; message: string; icon?: string }[]>([]);

  useEffect(() => {
    const handleToast: ToastListener = (newToast) => {
      setToasts((prev) => [...prev, newToast]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 2500);
    };

    listeners.add(handleToast);
    return () => {
      listeners.delete(handleToast);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-3 inset-x-0 z-[9999] pointer-events-none flex flex-col items-center gap-1.5 px-4">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto max-w-sm px-4 py-2 bg-neutral-900/90 dark:bg-white/95 text-white dark:text-neutral-900 backdrop-blur-md rounded-full shadow-xl border border-white/10 dark:border-black/10 text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-3 duration-200"
        >
          <span>{toast.icon}</span>
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
};
