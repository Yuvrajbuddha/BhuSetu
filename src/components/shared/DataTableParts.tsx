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
      className={`py-2 px-3.5 whitespace-nowrap ${align === 'right' ? 'text-right' : 'text-left'}`}
      aria-sort={isActive ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 text-[11.5px] font-semibold tracking-[0.005em] transition-colors ${
          isActive ? 'text-[#0B1524] dark:text-[#EDF1F5]' : 'text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
        }`}
      >
        <span>{label}</span>
        {isActive ? (
          direction === 'asc' ? (
            <ArrowUp className="w-3 h-3 text-[#0F6B5C] dark:text-[#4CC4AE]" />
          ) : (
            <ArrowDown className="w-3 h-3 text-[#0F6B5C] dark:text-[#4CC4AE]" />
          )
        ) : (
          <ArrowUpDown className="w-3 h-3 text-[#CBD5E1]" />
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
    <div className="px-3.5 py-2 border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[12px] text-[#64748B] dark:text-[#8C99AB]">
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">
          <strong className="text-[#0B1524] dark:text-[#EDF1F5] font-medium">
            {start}–{end}
          </strong>{' '}
          of <strong className="text-[#0B1524] dark:text-[#EDF1F5] font-medium">{totalItems}</strong> {itemLabel}
        </span>
        <span className="text-[#D4D4CE] hidden sm:inline" aria-hidden="true">
          |
        </span>
        <label className="inline-flex items-center gap-1.5">
          <span>Rows</span>
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            aria-label="Rows per page"
            className="h-7 px-1.5 text-[12px] bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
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
          className="inline-flex items-center gap-0.5 h-7 px-2 rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] disabled:opacity-40 disabled:pointer-events-none transition-colors"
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
            className={`min-w-[28px] h-7 px-1.5 rounded-[4px] font-mono-num text-[11.5px] font-medium transition-colors ${
              num === safePage
                ? 'bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815]'
                : 'text-[#526071] dark:text-[#97A3B4] hover:bg-[#EFEFEC] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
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
          className="inline-flex items-center gap-0.5 h-7 px-2 rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
