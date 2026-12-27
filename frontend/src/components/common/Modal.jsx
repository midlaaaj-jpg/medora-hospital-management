import { useEffect } from 'react';
import { X } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export default function Modal({
  open,
  title,
  subtitle,
  size = 'md',
  onClose,
  children,
  footer,
  disableClose = false,
}) {
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !disableClose) {
        onClose?.();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, disableClose, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="medora-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#101A20]/55 backdrop-blur-[2px]"
        onClick={() => {
          if (!disableClose) onClose?.();
        }}
        aria-hidden="true"
      />

      {/* Dialog container */}
      <div
        className={`relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl dark:border-[#30434D] dark:bg-[#1B2933] ${
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        }`}
      >
        {/* Sticky Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E5E7EB] px-5 py-4 sm:px-6 dark:border-[#30434D]">
          <div className="min-w-0">
            <h3
              id="medora-modal-title"
              className="font-display text-lg font-semibold tracking-tight text-[#222222] dark:text-[#F1F5F9]"
            >
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#71717A] dark:text-[#94A3B8]">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={disableClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#222222] disabled:opacity-50 dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto medora-scroll px-5 py-5 sm:px-6">
          {children}
        </div>

        {/* Optional Sticky Footer */}
        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[#E5E7EB] bg-[#F7FAFA]/70 px-5 py-3.5 sm:px-6 dark:border-[#30434D] dark:bg-[#142129]/80">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
