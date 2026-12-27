export default function PageHeader({
  title,
  subtitle,
  badge,
  actions,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="min-w-0">
        {badge && (
          <span className="mb-2 inline-flex items-center rounded-full border border-[#CCE5E7] bg-[#DBEFED]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#28636C] dark:border-[#30434D] dark:bg-[#1B2933] dark:text-[#80C5CD]">
            {badge}
          </span>
        )}
        <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#222222] dark:text-[#F1F5F9]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-[#71717A] dark:text-[#94A3B8]">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {actions}
        </div>
      )}
    </div>
  );
}
