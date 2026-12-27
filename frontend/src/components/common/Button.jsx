import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#4295A1] text-white hover:bg-[#367E89] border border-transparent shadow-xs disabled:opacity-60 dark:bg-[#4295A1] dark:hover:bg-[#4CA5B2]',
  secondary:
    'bg-[#DBEFED] text-[#222222] hover:bg-[#CCE5E7] border border-transparent dark:bg-[#263640] dark:text-[#F1F5F9] dark:hover:bg-[#30434D]',
  outline:
    'bg-white text-[#222222] border border-[#E5E7EB] hover:bg-[#F4F4F5] dark:bg-[#1B2933] dark:text-[#F1F5F9] dark:border-[#30434D] dark:hover:bg-[#263640]',
  ghost:
    'bg-transparent text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#222222] border border-transparent dark:text-[#94A3B8] dark:hover:bg-[#263640] dark:hover:text-[#F1F5F9]',
  danger:
    'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60 dark:hover:bg-rose-950/70',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-[15px] gap-2',
};

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  shape = 'rounded',
  fullWidth = false,
  loading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  ...props
}) {
  const radiusClass = shape === 'pill' ? 'rounded-full' : 'rounded-xl';
  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium cursor-pointer disabled:cursor-not-allowed select-none ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${radiusClass} ${widthClass} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        LeftIcon && <LeftIcon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      )}
      <span>{children}</span>
      {!loading && RightIcon && (
        <RightIcon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      )}
    </button>
  );
}
