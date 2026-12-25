import { Check } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div id="toast-message" className="toast-banner" role="status" aria-live="polite">
      <Check size={15} strokeWidth={2.5} />
      <span>{message}</span>
    </div>
  );
}
