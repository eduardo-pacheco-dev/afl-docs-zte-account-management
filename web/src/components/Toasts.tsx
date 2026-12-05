import { ToastNotification } from '@carbon/react';
import type { ToastItem } from '../hooks/useToasts';

interface ToastsProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function Toasts({ toasts, onDismiss }: ToastsProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <ToastNotification
          key={toast.id}
          kind={toast.kind}
          title={toast.title}
          subtitle={toast.subtitle}
          timeout={6000}
          lowContrast
          onClose={() => onDismiss(toast.id)}
        />
      ))}
    </div>
  );
}
