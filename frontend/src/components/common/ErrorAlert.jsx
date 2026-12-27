import { AlertCircle, CheckCircle2, Info, RefreshCw, X } from 'lucide-react';

const STYLES = {
  error: {
    container:
      'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800/60 dark:text-rose-200',
    icon: AlertCircle,
    iconColor: 'text-rose-600 dark:text-rose-400',
  },
  success: {
    container:
      'bg-[#DBEFED]/70 border-[#CCE5E7] text-[#1E4F57] dark:bg-[#4295A1]/15 dark:border-[#4295A1]/40 dark:text-[#B9E2E7]',
    icon: CheckCircle2,
    iconColor: 'text-[#4295A1] dark:text-[#80C5CD]',
  },
  info: {
    container:
      'bg-[#F4F4F5] border-[#E5E7EB] text-[#222222] dark:bg-[#1B2933] dark:border-[#30434D] dark:text-[#F1F5F9]',
    icon: Info,
    iconColor: 'text-[#4295A1] dark:text-[#80C5CD]',
  },
};

export default function ErrorAlert({
  variant = 'error',
  title,
  message,
  onRetry,
  onDismiss,
  className = '',
}) {
  if (!message) return null;
  const style = STYLES[variant] || STYLES.error;
  const Icon = style.icon;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${style.container} ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon
          className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`}
          strokeWidth={1.9}
          aria-hidden="true"
        />
        <div className="min-w-0">
          {title && <p className="font-medium leading-snug">{title}</p>}
          <p className={title ? 'mt-0.5 text-xs opacity-90' : 'leading-snug'}>
            {message}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1 rounded-lg border border-current/25 px-2.5 py-1 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
