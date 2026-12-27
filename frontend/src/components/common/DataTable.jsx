import EmptyState from './EmptyState';

export default function DataTable({
  columns = [],
  data = [],
  keyField = 'id',
  loading = false,
  emptyIcon,
  emptyTitle = 'No records found',
  emptyDescription = 'There is nothing to display right now.',
  onRowClick,
}) {
  if (loading) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3].map((row) => (
          <div
            key={row}
            className="h-11 w-full animate-pulse rounded-xl bg-[#F4F4F5] dark:bg-[#263640]"
          />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="p-4">
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
        />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto medora-scroll">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#E5E7EB] bg-[#F7FAFA] dark:border-[#30434D] dark:bg-[#142129]">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#94A3B8] ${
                  col.className || ''
                }`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#30434D]">
          {data.map((row, index) => (
            <tr
              key={row[keyField] ?? index}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`hover:bg-[#DBEFED]/25 dark:hover:bg-[#263640]/45 ${
                onRowClick ? 'cursor-pointer' : ''
              }`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-5 py-3.5 text-sm text-[#222222] dark:text-[#F1F5F9] ${
                    col.cellClassName || ''
                  }`}
                >
                  {col.render ? col.render(row) : row[col.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
