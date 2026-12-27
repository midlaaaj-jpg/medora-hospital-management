export default function StatCard({
  label,
  value,
  icon: Icon,
  helper,
  tone = 'mint',
  loading = false,
}) {
  const containerClasses =
    tone === 'white'
      ? 'bg-white border-[#E5E7EB] dark:bg-[#1B2933] dark:border-[#30434D]'
      : 'bg-[#DBEFED]/70 border-[#CCE5E7] dark:bg-[#1B2933] dark:border-[#30434D]';

  const iconClasses =
    tone === 'white'
      ? 'bg-[#DBEFED] text-[#4295A1] dark:bg-[#263640] dark:text-[#80C5CD]'
      : 'bg-white text-[#4295A1] dark:bg-[#263640] dark:text-[#80C5CD]';

  return (
    <div
      className={`rounded-2xl border p-5 flex items-start justify-between gap-4 ${containerClasses}`}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-[#71717A] dark:text-[#94A3B8] truncate">
          {label}
        </p>

        {loading ? (
          <div className="mt-2.5 h-8 w-16 animate-pulse rounded-lg bg-[#CCE5E7]/80 dark:bg-[#263640]" />
        ) : (
          <p className="mt-1.5 font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#222222] dark:text-[#F1F5F9]">
            {value ?? '0'}
          </p>
        )}

        {helper && (
          <p className="mt-1 text-xs text-[#71717A] dark:text-[#94A3B8]">
            {helper}
          </p>
        )}
      </div>

      {Icon && (
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#CCE5E7]/60 dark:border-[#30434D] ${iconClasses}`}
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </div>
      )}
    </div>
  );
}
