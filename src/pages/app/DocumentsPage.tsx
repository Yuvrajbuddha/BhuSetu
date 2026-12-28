import React, { useMemo, useState } from 'react';
import { Check, RotateCcw, Search, Upload, X } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { DocumentCategory, DocumentItem } from '../../types/bhusetu';
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  StatusText,
} from '../../components/shared/Primitives';
import {
  PaginationBar,
  SortDirection,
  SortableTh,
} from '../../components/shared/DataTableParts';

const CATEGORIES: ('All' | DocumentCategory)[] = [
  'All',
  'Khatauni Extract',
  'Survey Map',
  'Section 11 Notice',
  'Section 19 Notice',
  'Consent Form',
  'Award Order',
  'Bank Mandate',
];

type DocSortKey = 'title' | 'category' | 'parcelCode' | 'uploadedDate' | 'status';

export const DocumentsPage: React.FC = () => {
  const { documents, parcels, role, addDocument, updateDocumentStatus } = useBhuSetu();
  const [category, setCategory] = useState<'All' | DocumentCategory>('All');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortKey, setSortKey] = useState<DocSortKey>('uploadedDate');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<DocumentItem | null>(null);

  const [form, setForm] = useState({
    title: '',
    category: 'Khatauni Extract' as DocumentCategory,
    parcelCode: parcels[0]?.parcelCode || 'UP-LKO-MHL-104',
    fileName: '',
    fileSize: '840 KB',
    notes: '',
  });

  const hasFilters = category !== 'All' || query.trim() !== '' || statusFilter !== 'All';

  const resetFilters = () => {
    setCategory('All');
    setQuery('');
    setStatusFilter('All');
    setPage(1);
  };

  const handleSort = (key: string) => {
    const typed = key as DocSortKey;
    if (sortKey === typed) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(typed);
      setSortDir('asc');
    }
    setPage(1);
  };

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = documents.filter((d) => {
      if (category !== 'All' && d.category !== category) return false;
      if (statusFilter !== 'All' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        d.parcelCode.toLowerCase().includes(q) ||
        d.uploadedBy.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const cmp = String(a[sortKey]).localeCompare(String(b[sortKey]), 'en', { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [documents, category, query, statusFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredAndSorted, safePage, pageSize]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const kb = Math.max(1, Math.round(file.size / 1024));
    setForm((s) => ({
      ...s,
      fileName: file.name,
      fileSize: kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
      title: s.title || file.name.replace(/\.[^.]+$/, ''),
    }));
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const parcel = parcels.find((p) => p.parcelCode === form.parcelCode);
    addDocument({
      title: form.title.trim(),
      fileName: form.fileName.trim() || `${form.title.toLowerCase().replace(/\s+/g, '_')}.pdf`,
      category: form.category,
      parcelCode: form.parcelCode,
      district: parcel?.district || 'Lucknow',
      fileSize: form.fileSize,
      notes: form.notes.trim(),
    });
    setUploadOpen(false);
    setForm({ ...form, title: '', fileName: '', notes: '' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Documents"
        description="Centralized vault for Khatauni extracts, survey sheets, notices, mandates, and award copies."
        actions={
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] text-white rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Document
          </button>
        }
      />

      {/* Underline Category Tabs */}
      <div className="flex items-center gap-4 border-b border-[#0B1524]/8 overflow-x-auto">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setCategory(c);
              setPage(1);
            }}
            className={`pb-2.5 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors ${
              category === c
                ? 'border-[#0F6B5C] text-[#0B1524]'
                : 'border-transparent text-[#64748B] hover:text-[#0B1524]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Search & Status Toolbar */}
      <div className="bg-white border border-[#0B1524]/8 rounded-[6px] p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#7A8594] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, filename, parcel ID, or uploader…"
            className="w-full h-8 pl-8 pr-3 text-[12.5px] bg-[#F8F8F6] border border-[#0B1524]/8 rounded-[4px] focus:bg-white focus:outline-none focus:border-[#0F6B5C]"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by verification status"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] border border-[#0B1524]/8 rounded-[4px] text-[#0B1524] focus:border-[#0F6B5C]"
          >
            <option value="All">All Statuses</option>
            <option value="Verified">Verified</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Rejected">Rejected</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 h-8 px-2.5 text-[12px] font-medium text-[#64748B] hover:text-[#0B1524] rounded-[4px] hover:bg-[#F3F3F0] whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <EmptyState
          title="No documents match your filter"
          description="Try another document category or clear the search query to view all uploaded records."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] text-white rounded-[4px] hover:bg-[#162336]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-[#0B1524]/8 rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#0B1524]/8 bg-[#FBFBFA]">
                  <SortableTh
                    label="Document"
                    sortKey="title"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Category"
                    sortKey="category"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Parcel ID"
                    sortKey="parcelCode"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <SortableTh
                    label="Uploaded"
                    sortKey="uploadedDate"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  <th className="py-2.5 px-4 whitespace-nowrap text-[11.5px] font-semibold tracking-[0.01em] text-[#5F6B7A]">
                    Size
                  </th>
                  <SortableTh
                    label="Status"
                    sortKey="status"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={handleSort}
                  />
                  {(role === 'admin' || role === 'state_admin' || role === 'officer') && (
                    <th className="py-2.5 px-4 text-right whitespace-nowrap text-[11.5px] font-semibold tracking-[0.01em] text-[#5F6B7A]">
                      Review
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B1524]/6 text-[13px]">
                {paginatedRows.map((doc) => {
                  const color =
                    doc.status === 'Verified'
                      ? '#0F6B5C'
                      : doc.status === 'Rejected'
                      ? '#B91C1C'
                      : '#B45309';
                  return (
                    <tr key={doc.id} className="hover:bg-[#FBFBFA] transition-colors">
                      <td className="py-2.5 px-3.5">
                        <p className="font-medium text-[#0B1524]">{doc.title}</p>
                        <p className="font-mono-num text-[11px] text-[#7A8594] truncate max-w-[260px]">
                          {doc.fileName}
                        </p>
                      </td>
                      <td className="py-2.5 px-3.5 text-[#526071] whitespace-nowrap text-[12.5px]">
                        {doc.category}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono-num text-[12px] text-[#0B1524] whitespace-nowrap">
                        {doc.parcelCode}
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap text-[12.5px]">
                        <p className="text-[#0B1524]">{doc.uploadedBy}</p>
                        <p className="font-mono-num text-[11px] text-[#7A8594]">
                          {doc.uploadedDate}
                        </p>
                      </td>
                      <td className="py-2.5 px-3.5 font-mono-num text-[11.5px] text-[#64748B] whitespace-nowrap">
                        {doc.fileSize}
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <StatusText label={doc.status} color={color} />
                      </td>
                      {(role === 'admin' || role === 'state_admin' || role === 'officer') && (
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => updateDocumentStatus(doc.id, 'Verified')}
                              title="Verify document"
                              aria-label={`Verify ${doc.title}`}
                              className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] bg-[#EFF5F3] text-[#0F6B5C] hover:bg-[#0F6B5C] hover:text-white transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectTarget(doc)}
                              title="Reject document"
                              aria-label={`Reject ${doc.title}`}
                              className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] border border-[#0B1524]/10 text-[#64748B] hover:text-[#B91C1C] hover:border-[#B91C1C]/35 hover:bg-[#FEF2F2] transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PaginationBar
            totalItems={filteredAndSorted.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="documents"
          />
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Document (Demo Repository)"
        subtitle="File metadata is stored locally in your browser. Files are not transmitted externally."
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">
              Choose File (optional)
            </label>
            <input
              type="file"
              onChange={handleFileChange}
              className="w-full text-[13px] file:mr-3 file:py-2 file:px-3.5 file:rounded-md file:border-0 file:bg-[#F1F1EE] file:text-[#0B1524] file:font-medium hover:file:bg-[#E6E6E1]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">
              Document Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="e.g. Updated Khatauni Copy — Khasra 112/4"
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((s) => ({ ...s, category: e.target.value as DocumentCategory }))
                }
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">
                Linked Parcel
              </label>
              <select
                value={form.parcelCode}
                onChange={(e) => setForm((s) => ({ ...s, parcelCode: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] font-mono-num border border-[#0B1524]/15 rounded-md bg-[#FAFAF8]"
              >
                {parcels.map((p) => (
                  <option key={p.id} value={p.parcelCode}>
                    {p.parcelCode}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))}
              placeholder="Any context for the reviewing officer."
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-md bg-[#FAFAF8] resize-none"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] hover:text-[#0B1524] rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338]"
            >
              Save Document
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        onConfirm={() => {
          if (rejectTarget) updateDocumentStatus(rejectTarget.id, 'Rejected');
        }}
        title="Reject document?"
        description={
          rejectTarget
            ? `Mark "${rejectTarget.title}" (${rejectTarget.parcelCode}) as rejected so the uploader can re-submit a corrected copy.`
            : ''
        }
        confirmLabel="Reject Document"
        tone="danger"
      />
    </div>
  );
};
