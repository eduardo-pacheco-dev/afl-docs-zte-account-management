import { useCallback, useState } from 'react';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  kind: ToastKind;
  title: string;
  subtitle?: string;
}

let toastSequence = 0;

export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback(
    (kind: ToastKind, title: string, subtitle?: string) => {
      toastSequence += 1;
      const id = `toast-${toastSequence}`;
      setToasts((current) => [...current, { id, kind, title, subtitle }]);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  return { toasts, pushToast, dismissToast };
}
