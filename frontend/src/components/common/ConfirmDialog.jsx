import { useEffect } from 'react';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';
import Button from './Button';

export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  description = 'Please confirm that you want to proceed with this action.',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger', // 'danger' | 'primary'
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !loading) {
        onCancel?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const isDanger = variant === 'danger';
  const Icon = isDanger ? AlertTriangle : HelpCircle;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#101A20]/50 backdrop-blur-[2px]"
        onClick={() => {
          if (!loading) onCancel?.();
        }}
        aria-hidden="true"
      />

      {/* Dialog Card */}
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xl dark:border-[#30434D] dark:bg-[#1B2933]">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          aria-label="Close dialog"
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#222222] disabled:opacity-50 dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#F1F5F9] cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.8} />
        </button>

        <div className="flex items-start gap-3.5 pr-6">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              isDanger
                ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-400'
                : 'border-[#CCE5E7] bg-[#DBEFED] text-[#4295A1] dark:border-[#30434D] dark:bg-[#263640] dark:text-[#80C5CD]'
            }`}
          >
            <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <h3
              id="confirm-dialog-title"
              className="font-display text-base font-semibold text-[#222222] dark:text-[#F1F5F9]"
            >
              {title}
            </h3>
            <p
              id="confirm-dialog-description"
              className="mt-1.5 text-sm leading-relaxed text-[#71717A] dark:text-[#94A3B8]"
            >
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={isDanger ? 'danger' : 'primary'}
            size="sm"
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
