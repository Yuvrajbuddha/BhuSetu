import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  MoreHorizontal,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { downloadCSV } from '../../utils/format';
import { SortDirection } from './DataTableParts';
import { useTheme } from '../../context/ThemeContext';

const DARK_STATUS_COLOR_MAP: Record<string, string> = {
  '#0B1524': '#E2E8F0',
  '#0F6B5C': '#4CC4AE',
  '#0B5448': '#5CD0BA',
  '#15803D': '#4ADE80',
  '#16A34A': '#4ADE80',
  '#B45309': '#FBBF24',
  '#92400E': '#FCD34D',
  '#D97706': '#FBBF24',
  '#B91C1C': '#F87171',
  '#991B1B': '#FCA5A5',
  '#DC2626': '#F87171',
  '#6D28D9': '#A78BFA',
  '#5B21B6': '#C4B5FD',
  '#2563EB': '#60A5FA',
  '#1D4ED8': '#93C5FD',
  '#475569': '#94A3B8',
  '#64748B': '#94A3B8',
  '#526071': '#94A3B8',
  '#5F6875': '#94A3B8',
};

function resolveBadgeColor(color: string, isDark: boolean): string {
  if (!isDark) return color;
  return DARK_STATUS_COLOR_MAP[color.toUpperCase()] ?? DARK_STATUS_COLOR_MAP[color] ?? color;
}

export interface DataTableColumn<T> {
  id: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  exportValue?: (row: T) => string | number;
  defaultHidden?: boolean;
  hideable?: boolean;
  className?: string;
  headerClassName?: string;
}

export interface RowActionItem {
  label: string;
  onSelect: () => void;
  tone?: 'default' | 'danger' | 'accent';
  hidden?: boolean;
  dividerBefore?: boolean;
}

export interface BulkActionItem<T> {
  label: string;
  onSelect: (selectedRows: T[]) => void;
  tone?: 'default' | 'danger' | 'accent';
}

export interface DataTableProps<T> {
  data: T[];
  rowKey: (row: T) => string;
  columns: DataTableColumn<T>[];
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (q: string) => void;
  searchAccessor?: (row: T) => string;
  filters?: React.ReactNode;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  defaultSortKey?: string;
  defaultSortDir?: SortDirection;
  pageSizeOptions?: number[];
  defaultPageSize?: number;
  itemLabel?: string;
  selectable?: boolean;
  bulkActions?: BulkActionItem<T>[];
  rowActions?: (row: T) => RowActionItem[];
  onRowClick?: (row: T) => void;
  activeRowKey?: string | null;
  exportFileName?: string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbarExtra?: React.ReactNode;
  footerExtra?: React.ReactNode;
  hideToolbar?: boolean;
  hidePagination?: boolean;
}

/** Understated enterprise status badge (subtle tint, crisp square dot, tabular readability). */
export const StatusBadge: React.FC<{
  label: string;
  color: string;
  className?: string;
}> = ({ label, color, className = '' }) => {
  const { isDark } = useTheme();
  const c = resolveBadgeColor(color, isDark);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[11.5px] font-medium whitespace-nowrap leading-tight border ${className}`}
      style={{
        color: c,
        backgroundColor: isDark ? `${c}1E` : `${c}12`,
        borderColor: isDark ? `${c}3D` : `${c}28`,
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-[1px] shrink-0"
        style={{ backgroundColor: c }}
        aria-hidden="true"
      />
      {label}
    </span>
  );
};

/** Viewport-aware three-dot action menu rendered in a body portal so table scroll never clips it. */
export const RowActionMenu: React.FC<{
  items: RowActionItem[];
  ariaLabel?: string;
}> = ({ items, ariaLabel = 'Row actions' }) => {
  const visibleItems = items.filter((item) => !item.hidden);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const menuWidth = 192;
      const estimatedHeight = visibleItems.length * 34 + 14;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow < estimatedHeight + 12 && rect.top > estimatedHeight
          ? Math.max(8, rect.top - estimatedHeight - 4)
          : Math.min(window.innerHeight - 16, rect.bottom + 4);
      const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth));
      setCoords({ top, left });
    };

    updatePosition();

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const onScroll = () => setOpen(false);

    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);

    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open, visibleItems.length]);

  if (visibleItems.length === 0) return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`h-7 w-7 inline-flex items-center justify-center rounded-[4px] transition-colors ${
          open
            ? 'bg-[#ECECE8] dark:bg-[#1E2E42] text-[#0B1524] dark:text-[#EDF1F5]'
            : 'text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#EFEFEC]'
        }`}
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: coords.top, left: coords.left }}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-[1200] w-48 py-1 bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[6px] shadow-[0_12px_28px_-8px_rgba(11,21,36,0.22)]"
          >
            {visibleItems.map((item, idx) => (
              <React.Fragment key={`${item.label}-${idx}`}>
                {item.dividerBefore && idx > 0 && (
                  <div className="my-1 border-t border-[#0B1524]/7 dark:border-slate-200/9" role="separator" />
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    item.onSelect();
                  }}
                  className={`w-full text-left px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    item.tone === 'danger'
                      ? 'text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#2A161A]'
                      : item.tone === 'accent'
                      ? 'text-[#0F6B5C] dark:text-[#4CC4AE] hover:bg-[#EFF5F3] dark:hover:bg-[#132926]'
                      : 'text-[#1E293B] dark:text-[#DCE4EC] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B]'
                  }`}
                >
                  {item.label}
                </button>
              </React.Fragment>
            ))}
          </div>,
          document.body
        )}
    </>
  );
};

function buildPageList(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  if (current > 3) pages.push('ellipsis');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function DataTable<T>({
  data,
  rowKey,
  columns,
  searchPlaceholder = 'Search records…',
  searchValue,
  onSearchChange,
  searchAccessor,
  filters,
  hasActiveFilters = false,
  onResetFilters,
  defaultSortKey = '',
  defaultSortDir = 'asc',
  pageSizeOptions = [8, 12, 20, 50],
  defaultPageSize = 8,
  itemLabel = 'records',
  selectable = false,
  bulkActions = [],
  rowActions,
  onRowClick,
  activeRowKey = null,
  exportFileName,
  loading = false,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search query or clearing active filters.',
  toolbarExtra,
  footerExtra,
  hideToolbar = false,
  hidePagination = false,
}: DataTableProps<T>) {
  const isControlledSearch = typeof searchValue === 'string' && typeof onSearchChange === 'function';
  const [internalQuery, setInternalQuery] = useState('');
  const query = isControlledSearch ? searchValue : internalQuery;

  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDir, setSortDir] = useState<SortDirection>(defaultSortDir);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const [hiddenColIds, setHiddenColIds] = useState<string[]>(() =>
    columns.filter((c) => c.defaultHidden).map((c) => c.id)
  );
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const colMenuRef = useRef<HTMLDivElement | null>(null);

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());
  const selectAllRef = useRef<HTMLInputElement | null>(null);

  // Close column visibility popover on outside click / Escape
  useEffect(() => {
    if (!colMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) {
        setColMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setColMenuOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [colMenuOpen]);

  // Prune selection when rows disappear
  useEffect(() => {
    if (selectedKeys.size === 0) return;
    const valid = new Set(data.map((row) => rowKey(row)));
    setSelectedKeys((prev) => {
      const next = new Set<string>();
      prev.forEach((k) => {
        if (valid.has(k)) next.add(k);
      });
      return next.size === prev.size ? prev : next;
    });
  }, [data, rowKey, selectedKeys.size]);

  const setQuery = (next: string) => {
    if (isControlledSearch) {
      onSearchChange(next);
    } else {
      setInternalQuery(next);
    }
    setPage(1);
  };

  const handleSort = (colId: string) => {
    if (sortKey === colId) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(colId);
      setSortDir('asc');
    }
    setPage(1);
  };

  const visibleColumns = useMemo(
    () => columns.filter((col) => !hiddenColIds.includes(col.id)),
    [columns, hiddenColIds]
  );

  const toggleColumn = (colId: string) => {
    setHiddenColIds((prev) => {
      if (prev.includes(colId)) {
        return prev.filter((id) => id !== colId);
      }
      if (columns.length - prev.length <= 1) return prev;
      return [...prev, colId];
    });
  };

  const processedRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered =
      !isControlledSearch && searchAccessor && q
        ? data.filter((row) => searchAccessor(row).toLowerCase().includes(q))
        : data;

    if (!sortKey) return filtered;
    const activeCol = columns.find((c) => c.id === sortKey);
    if (!activeCol || !activeCol.sortable || !activeCol.sortValue) return filtered;

    return [...filtered].sort((a, b) => {
      const av = activeCol.sortValue!(a);
      const bv = activeCol.sortValue!(b);
      let cmp = 0;
      if (typeof av === 'number' && typeof bv === 'number') {
        cmp = av - bv;
      } else {
        cmp = String(av ?? '').localeCompare(String(bv ?? ''), 'en', { numeric: true });
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [data, query, isControlledSearch, searchAccessor, sortKey, sortDir, columns]);

  const totalItems = processedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);

  const pageRows = useMemo(
    () =>
      hidePagination
        ? processedRows
        : processedRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [processedRows, safePage, pageSize, hidePagination]
  );

  // Selection calculations
  const pageKeys = useMemo(() => pageRows.map((r) => rowKey(r)), [pageRows, rowKey]);
  const allPageSelected =
    selectable && pageKeys.length > 0 && pageKeys.every((k) => selectedKeys.has(k));
  const somePageSelected =
    selectable && !allPageSelected && pageKeys.some((k) => selectedKeys.has(k));

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = somePageSelected;
    }
  }, [somePageSelected]);

  const toggleSelectAllPage = () => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        pageKeys.forEach((k) => next.delete(k));
      } else {
        pageKeys.forEach((k) => next.add(k));
      }
      return next;
    });
  };

  const toggleRowSelect = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedKeys(new Set(processedRows.map((r) => rowKey(r))));
  };

  const clearSelection = () => {
    setSelectedKeys(new Set());
  };

  const selectedRows = useMemo(
    () => processedRows.filter((r) => selectedKeys.has(rowKey(r))),
    [processedRows, selectedKeys, rowKey]
  );

  const exportableColumns = useMemo(
    () => visibleColumns.filter((c) => c.exportValue),
    [visibleColumns]
  );

  const canExport = Boolean(exportFileName && exportableColumns.length > 0);

  const handleExport = (rowsToExport: T[], suffix?: string) => {
    if (!exportFileName || exportableColumns.length === 0) return;
    const baseName = exportFileName.replace(/\.csv$/i, '');
    const fileName = suffix ? `${baseName}-${suffix}.csv` : `${baseName}.csv`;
    downloadCSV(
      fileName,
      exportableColumns.map((c) => c.label),
      rowsToExport.map((row) => exportableColumns.map((c) => c.exportValue!(row)))
    );
  };

  const effectiveHasFilters = hasActiveFilters || (!isControlledSearch && query.trim().length > 0);

  const handleResetAll = () => {
    if (!isControlledSearch) setInternalQuery('');
    setPage(1);
    onResetFilters?.();
  };

  const showActionsCol = Boolean(rowActions);
  const totalColSpan = visibleColumns.length + (selectable ? 1 : 0) + (showActionsCol ? 1 : 0);
  const rangeStart = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = hidePagination ? totalItems : Math.min(totalItems, safePage * pageSize);
  const pageList = useMemo(() => buildPageList(safePage, totalPages), [safePage, totalPages]);

  const showColumnControls = columns.some((c) => c.hideable !== false);

  return (
    <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
      {/* Unified Enterprise Toolbar */}
      {!hideToolbar && (
        <div className="px-3 py-2.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-white dark:bg-[#111A26]">
          {selectable && selectedKeys.size > 0 ? (
            /* Contextual Bulk Action Bar */
            <div className="flex flex-wrap items-center justify-between gap-2 min-h-[32px]">
              <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
                <span className="font-semibold text-[#0B1524] dark:text-[#EDF1F5] tabular-nums">
                  {selectedKeys.size} selected
                </span>
                {selectedKeys.size < totalItems && (
                  <button
                    type="button"
                    onClick={selectAllFiltered}
                    className="text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4] font-medium transition-colors"
                  >
                    Select all {totalItems}
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] inline-flex items-center gap-1 transition-colors"
                >
                  <X className="w-3 h-3" />
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {bulkActions.map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() => {
                      action.onSelect(selectedRows);
                      clearSelection();
                    }}
                    className={`h-7 px-2.5 rounded-[4px] text-[12px] font-medium transition-colors whitespace-nowrap ${
                      action.tone === 'danger'
                        ? 'bg-[#FEF2F2] dark:bg-[#2A161A] text-[#B91C1C] dark:text-[#F87171] border border-[#B91C1C]/20 hover:bg-[#FEE2E2]'
                        : action.tone === 'accent'
                        ? 'bg-[#0F6B5C] text-white hover:bg-[#0B5448]'
                        : 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5] border border-[#0B1524]/12 dark:border-slate-200/14 hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B]'
                    }`}
                  >
                    {action.label}
                  </button>
                ))}
                {canExport && (
                  <button
                    type="button"
                    onClick={() => handleExport(selectedRows, 'selected')}
                    className="h-7 px-2.5 rounded-[4px] text-[12px] font-medium bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5] border border-[#0B1524]/12 dark:border-slate-200/14 hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                    Export ({selectedRows.length})
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Standard Search, Filters, Column Toggle & Export Bar */
            <div className="flex flex-col lg:flex-row lg:items-center gap-2">
              {(isControlledSearch || searchAccessor) && (
                <div className="relative flex-1 min-w-[200px] lg:max-w-[340px]">
                  <Search className="w-3.5 h-3.5 text-[#7A8594] dark:text-[#7D8A9E] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="w-full h-8 pl-8 pr-7 text-[12.5px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] placeholder:text-[#8A94A3] focus:bg-white focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F] transition-colors"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#7A8594] dark:text-[#7D8A9E] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5 lg:flex-1 lg:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  {filters}
                  {effectiveHasFilters && (
                    <button
                      type="button"
                      onClick={handleResetAll}
                      className="inline-flex items-center gap-1 h-8 px-2 text-[12px] font-medium text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] rounded-[4px] transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 ml-auto">
                  {toolbarExtra}

                  {showColumnControls && (
                    <div ref={colMenuRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setColMenuOpen((v) => !v)}
                        aria-expanded={colMenuOpen}
                        className={`h-8 px-2.5 rounded-[4px] border text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                          colMenuOpen
                            ? 'bg-[#F3F3F0] dark:bg-[#182536] border-[#0B1524]/18 dark:border-slate-200/20 text-[#0B1524] dark:text-[#EDF1F5]'
                            : 'bg-white dark:bg-[#111A26] border-[#0B1524]/9 dark:border-slate-200/10 text-[#526071] dark:text-[#97A3B4] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#F8F8F6] dark:hover:bg-[#162231]'
                        }`}
                      >
                        <Columns3 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Columns</span>
                        {hiddenColIds.length > 0 && (
                          <span className="font-mono-num text-[10.5px] text-[#0F6B5C] dark:text-[#4CC4AE] font-semibold">
                            {visibleColumns.length}/{columns.length}
                          </span>
                        )}
                      </button>

                      {colMenuOpen && (
                        <div className="absolute right-0 top-full mt-1.5 w-52 bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[6px] shadow-[0_12px_28px_-8px_rgba(11,21,36,0.22)] py-1.5 z-40">
                          <div className="px-3 py-1 flex items-center justify-between border-b border-[#0B1524]/7 dark:border-slate-200/9 mb-1">
                            <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#8C99AB]">
                              Visible columns
                            </span>
                            {hiddenColIds.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setHiddenColIds([])}
                                className="text-[11px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4]"
                              >
                                Show all
                              </button>
                            )}
                          </div>
                          {columns
                            .filter((c) => c.hideable !== false)
                            .map((col) => {
                              const visible = !hiddenColIds.includes(col.id);
                              const disabled = visible && visibleColumns.length <= 1;
                              return (
                                <button
                                  key={col.id}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => toggleColumn(col.id)}
                                  className="w-full px-3 py-1.5 text-left text-[12px] text-[#1E293B] dark:text-[#DCE4EC] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] disabled:opacity-45 flex items-center justify-between gap-2 transition-colors"
                                >
                                  <span className="truncate">{col.label}</span>
                                  <span
                                    className={`w-3.5 h-3.5 rounded-[3px] border inline-flex items-center justify-center shrink-0 ${
                                      visible
                                        ? 'bg-[#0F6B5C] border-[#0F6B5C] dark:border-[#2EA68F] text-white'
                                        : 'border-[#CBD5E1] bg-white dark:bg-[#111A26]'
                                    }`}
                                  >
                                    {visible && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                  </span>
                                </button>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}

                  {canExport && (
                    <button
                      type="button"
                      onClick={() => handleExport(processedRows)}
                      disabled={processedRows.length === 0}
                      className="h-8 px-2.5 rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-white dark:bg-[#111A26] text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F8F8F6] dark:hover:bg-[#162231] disabled:opacity-40 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                      <span className="hidden sm:inline">Export CSV</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Responsive Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E]">
              {selectable && (
                <th className="w-10 py-2 pl-3.5 pr-1">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectAllPage}
                    disabled={loading || pageRows.length === 0}
                    aria-label="Select all rows on this page"
                    className="w-3.5 h-3.5 rounded-[3px] accent-[#0F6B5C] cursor-pointer align-middle"
                  />
                </th>
              )}

              {visibleColumns.map((col) => {
                const isSorted = sortKey === col.id;
                const alignClass =
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                    ? 'text-center'
                    : 'text-left';

                return (
                  <th
                    key={col.id}
                    aria-sort={
                      col.sortable
                        ? isSorted
                          ? sortDir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                        : undefined
                    }
                    className={`py-2 px-3.5 whitespace-nowrap ${alignClass} ${col.headerClassName || ''}`}
                  >
                    {col.sortable && col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.id)}
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold tracking-[0.01em] transition-colors ${
                          isSorted ? 'text-[#0B1524] dark:text-[#EDF1F5]' : 'text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
                        }`}
                      >
                        <span>{col.label}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="w-3 h-3 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                          ) : (
                            <ArrowDown className="w-3 h-3 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 text-[#CBD5E1]" />
                        )}
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold tracking-[0.01em] text-[#64748B] dark:text-[#8C99AB]">
                        {col.label}
                      </span>
                    )}
                  </th>
                );
              })}

              {showActionsCol && (
                <th className="w-11 py-2 pl-1 pr-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 text-[12.5px]">
            {loading ? (
              Array.from({ length: Math.min(pageSize, 6) }).map((_, rIdx) => (
                <tr key={`sk-${rIdx}`} aria-hidden="true">
                  {selectable && (
                    <td className="py-3 pl-3.5 pr-1">
                      <div className="w-3.5 h-3.5 rounded-[3px] bg-[#ECECE8] dark:bg-[#1E2E42]" />
                    </td>
                  )}
                  {visibleColumns.map((col, cIdx) => (
                    <td key={`sk-${rIdx}-${col.id}`} className="py-3 px-3.5">
                      <div
                        className="h-3 rounded-[3px] bg-[#F0F0EC] dark:bg-[#1B293B] animate-pulse"
                        style={{
                          width: cIdx === 0 ? '68%' : col.align === 'right' ? '52%' : '76%',
                          marginLeft: col.align === 'right' ? 'auto' : undefined,
                        }}
                      />
                    </td>
                  ))}
                  {showActionsCol && (
                    <td className="py-3 pl-1 pr-3 text-right">
                      <div className="w-4 h-3 rounded-[2px] bg-[#F0F0EC] dark:bg-[#1B293B] ml-auto" />
                    </td>
                  )}
                </tr>
              ))
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={totalColSpan} className="px-6 py-12 text-center">
                  <p className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                    {emptyTitle}
                  </p>
                  <p className="text-[12.5px] text-[#64748B] dark:text-[#8C99AB] mt-1 max-w-md mx-auto">
                    {emptyDescription}
                  </p>
                  {effectiveHasFilters && (
                    <button
                      type="button"
                      onClick={handleResetAll}
                      className="mt-4 inline-flex items-center gap-1.5 h-8 px-3.5 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset filters
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              pageRows.map((row) => {
                const key = rowKey(row);
                const isSelected = selectable && selectedKeys.has(key);
                const isActive = activeRowKey === key;
                const actions = rowActions ? rowActions(row) : [];

                return (
                  <tr
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              onRowClick(row);
                            }
                          }
                        : undefined
                    }
                    className={`transition-colors ${
                      isSelected || isActive
                        ? 'bg-[#EFF5F3]/75 hover:bg-[#E7F1ED]'
                        : 'hover:bg-[#F8F8F6] dark:hover:bg-[#162231]'
                    } ${
                      onRowClick
                        ? 'cursor-pointer focus:outline-none focus-visible:bg-[#EFF5F3]'
                        : ''
                    }`}
                  >
                    {selectable && (
                      <td
                        className="py-2.5 pl-3.5 pr-1 align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRowSelect(key)}
                          aria-label={`Select row ${key}`}
                          className="w-3.5 h-3.5 rounded-[3px] accent-[#0F6B5C] cursor-pointer align-middle"
                        />
                      </td>
                    )}

                    {visibleColumns.map((col) => {
                      const alignClass =
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                          ? 'text-center'
                          : 'text-left';
                      return (
                        <td
                          key={col.id}
                          className={`py-2.5 px-3.5 align-middle ${alignClass} ${col.className || ''}`}
                        >
                          {col.render(row)}
                        </td>
                      );
                    })}

                    {showActionsCol && (
                      <td
                        className="py-2.5 pl-1 pr-3 text-right align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <RowActionMenu items={actions} />
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Optional compact legend / metadata strip */}
      {footerExtra}

      {/* Unified Pagination Footer */}
      {!hidePagination && totalItems > 0 && (
        <div className="px-3.5 py-2 border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[12px] text-[#64748B] dark:text-[#8C99AB]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular-nums">
              <strong className="text-[#0B1524] dark:text-[#EDF1F5] font-medium">
                {rangeStart}–{rangeEnd}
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
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
                className="h-7 px-1.5 text-[12px] bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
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
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              aria-label="Previous page"
              className="inline-flex items-center gap-0.5 h-7 px-2 rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            {pageList.map((entry, idx) =>
              entry === 'ellipsis' ? (
                <span key={`el-${idx}`} className="px-1.5 text-[#94A3B8] select-none">
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  onClick={() => setPage(entry)}
                  aria-current={entry === safePage ? 'page' : undefined}
                  className={`min-w-[28px] h-7 px-1.5 rounded-[4px] font-mono-num text-[11.5px] font-medium transition-colors ${
                    entry === safePage
                      ? 'bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815]'
                      : 'text-[#526071] dark:text-[#97A3B4] hover:bg-[#EFEFEC] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
                  }`}
                >
                  {entry}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              aria-label="Next page"
              className="inline-flex items-center gap-0.5 h-7 px-2 rounded-[4px] border border-[#0B1524]/9 dark:border-slate-200/10 bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
