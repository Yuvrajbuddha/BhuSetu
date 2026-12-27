import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';

export type SortDirection = 'asc' | 'desc';

export const SortableTh: React.FC<{
  label: string;
  sortKey: string;
  activeKey: string;
  direction: SortDirection;
  onSort: (key: string) => void;
  align?: 'left' | 'right';
}> = ({ label, sortKey, activeKey, direction, onSort, align = 'left' }) => {
  const isActive = activeKey === sortKey;
  return (
    <th
      className={`py-2.5 px-4 whitespace-nowrap ${align === 'right' ? 'text-right' : 'text-left'}`}
      aria-sort={isActive ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 text-[11.5px] font-semibold tracking-[0.01em] transition-colors ${
          isActive ? 'text-[#0B1524]' : 'text-[#5F6B7A] hover:text-[#0B1524]'
        }`}
      >
        <span>{label}</span>
        {isActive ? (
          direction === 'asc' ? (
            <ArrowUp className="w-3 h-3 text-[#0F6B5C]" />
          ) : (
            <ArrowDown className="w-3 h-3 text-[#0F6B5C]" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 text-[#9AA5B4]" />
        )}
      </button>
    </th>
  );
};

export const PaginationBar: React.FC<{
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
}> = ({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 8, 12, 20],
  itemLabel = 'records',
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  const pageNumbers: number[] = [];
  for (let i = 1; i <= totalPages; i += 1) {
    pageNumbers.push(i);
  }

  return (
    <div className="px-4 py-2.5 border-t border-[#0B1524]/8 bg-[#FAFAF8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12px] text-[#5F6B7A]">
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">
          Showing <strong className="text-[#0B1524] font-semibold">{start}–{end}</strong> of{' '}
          <strong className="text-[#0B1524] font-semibold">{totalItems}</strong> {itemLabel}
        </span>
        <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">|</span>
        <label className="inline-flex items-center gap-1.5">
          <span>Rows</span>
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            aria-label="Rows per page"
            className="px-2 py-1 text-[12px] bg-white border border-[#0B1524]/12 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#0B1524]/12 bg-white text-[#0B1524] hover:bg-[#F1F1EE] disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Prev</span>
        </button>

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            aria-current={num === safePage ? 'page' : undefined}
            className={`min-w-[28px] h-7 px-2 rounded-md font-mono-num text-[12px] font-medium transition-colors ${
              num === safePage
                ? 'bg-[#0B1524] text-white'
                : 'text-[#475569] hover:bg-[#ECECE8] hover:text-[#0B1524]'
            }`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          disabled={safePage >= totalPages}
          aria-label="Next page"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#0B1524]/12 bg-white text-[#0B1524] hover:bg-[#F1F1EE] disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
