export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E5E7EB] bg-[#F7FAFA]/60 px-6 py-10 text-center dark:border-[#30434D] dark:bg-[#142129]/60 ${className}`}
    >
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DBEFED] text-[#4295A1] dark:bg-[#263640] dark:text-[#80C5CD]">
          <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
        </div>
      )}
      <h3 className="font-display text-sm font-semibold text-[#222222] dark:text-[#F1F5F9]">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-[#71717A] dark:text-[#94A3B8]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
