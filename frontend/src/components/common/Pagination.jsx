import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="flex flex-col gap-3 border-t border-[#E5E7EB] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#30434D]">
      <p className="text-xs text-[#71717A] dark:text-[#94A3B8]">
        Showing <span className="font-medium text-[#222222] dark:text-[#F1F5F9]">{startItem}</span>
        –
        <span className="font-medium text-[#222222] dark:text-[#F1F5F9]">{endItem}</span> of{' '}
        <span className="font-medium text-[#222222] dark:text-[#F1F5F9]">{totalItems}</span>
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#222222] hover:bg-[#F4F4F5] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#30434D] dark:bg-[#1B2933] dark:text-[#F1F5F9] dark:hover:bg-[#263640] cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Prev
        </button>

        <span className="px-2 text-xs font-medium text-[#71717A] dark:text-[#94A3B8]">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#222222] hover:bg-[#F4F4F5] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#30434D] dark:bg-[#1B2933] dark:text-[#F1F5F9] dark:hover:bg-[#263640] cursor-pointer"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
