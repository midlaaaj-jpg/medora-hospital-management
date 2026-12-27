const STATUS_STYLES = {
  pending: {
    label: 'Pending',
    dot: 'bg-amber-500',
    badge:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  },
  confirmed: {
    label: 'Confirmed',
    dot: 'bg-[#4295A1] dark:bg-[#80C5CD]',
    badge:
      'bg-[#DBEFED] text-[#265D66] border-[#CCE5E7] dark:bg-[#4295A1]/20 dark:text-[#80C5CD] dark:border-[#4295A1]/40',
  },
  completed: {
    label: 'Completed',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    badge:
      'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  cancelled: {
    label: 'Cancelled',
    dot: 'bg-rose-500',
    badge:
      'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
  },
  paid: {
    label: 'Paid',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    badge:
      'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  active: {
    label: 'Active',
    dot: 'bg-[#4295A1] dark:bg-[#80C5CD]',
    badge:
      'bg-[#DBEFED] text-[#265D66] border-[#CCE5E7] dark:bg-[#4295A1]/20 dark:text-[#80C5CD] dark:border-[#4295A1]/40',
  },
  inactive: {
    label: 'Inactive',
    dot: 'bg-zinc-400',
    badge:
      'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800/60 dark:text-zinc-300 dark:border-zinc-700',
  },
  available: {
    label: 'Available',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    badge:
      'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  unavailable: {
    label: 'Unavailable',
    dot: 'bg-amber-500',
    badge:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  },
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toLowerCase();
  const config = STATUS_STYLES[key] || {
    label: label || status || 'Unknown',
    dot: 'bg-zinc-400',
    badge:
      'bg-[#F4F4F5] text-[#71717A] border-[#E5E7EB] dark:bg-[#263640] dark:text-[#94A3B8] dark:border-[#30434D]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${config.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} aria-hidden="true" />
      <span>{label || config.label}</span>
    </span>
  );
}
