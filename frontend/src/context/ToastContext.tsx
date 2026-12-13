import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type Kind = 'success' | 'error';
interface ToastItem { id: number; kind: Kind; message: string }

interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast must be used inside <ToastProvider>');
  return value;
}

let nextId = 1;

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), toast.kind === 'error' ? 7000 : 4500);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  const tone = toast.kind === 'success' ? 'bg-forest text-cream' : 'bg-vermilion-700 text-white';
  return (
    // errors use role="alert" (announced at once); successes use role="status" (announced politely)
    <div role={toast.kind === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-xl px-4 py-3 shadow-[0_4px_0_0_rgba(27,26,23,.25)] ${tone}`}>
      <p className="flex-1 font-medium">{toast.message}</p>
      <button type="button" aria-label="Dismiss notification" onClick={() => onDismiss(toast.id)} className="-mr-1 grid h-6 w-6 place-items-center rounded text-lg leading-none opacity-80 hover:opacity-100">×</button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const push = useCallback((kind: Kind, message: string) => setToasts((all) => [...all, { id: nextId++, kind, message }]), []);

  const api = useMemo<ToastApi>(() => ({ success: (m) => push('success', m), error: (m) => push('error', m) }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed inset-x-4 bottom-4 z-[70] ml-auto flex max-w-sm flex-col gap-2">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
