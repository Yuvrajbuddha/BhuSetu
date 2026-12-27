import React, { useMemo, useState } from 'react';
import { Check, FileText, RotateCcw, Search, Upload, X } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { DocumentCategory } from '../../types/bhusetu';
import { EmptyState, Modal, PageHeader, StatusText } from '../../components/shared/Primitives';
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
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Land Operations' },
          { label: 'Documents' },
        ]}
        title="Document Management"
        description="Centralized demo vault for Khatauni extracts, survey sheets, notices, mandates, and award copies."
        actions={
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold bg-[#0B1524] text-[#FAF9F6] rounded-md hover:bg-[#152338] transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Document
          </button>
        }
      />

      {/* Category Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setCategory(c);
              setPage(1);
            }}
            className={`px-3 py-1.5 text-[12px] font-medium rounded-md border whitespace-nowrap transition-colors ${
              category === c
                ? 'bg-[#0B1524] text-[#FAF9F6] border-[#0B1524]'
                : 'bg-white text-[#475569] border-[#0B1524]/10 hover:text-[#0B1524] hover:border-[#0B1524]/20'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Search & Status Toolbar */}
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, filename, parcel ID, or uploader..."
            className="w-full pl-8 pr-3 py-1.5 text-[13px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md focus:outline-none focus:border-[#0F6B5C]"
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
            className="px-2.5 py-1.5 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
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
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12.5px] font-medium text-[#5A6577] hover:text-[#0B1524] rounded-md hover:bg-[#F1F1EE] whitespace-nowrap"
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
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-[#0B1524]/10 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#0B1524]/8 bg-[#FAFAF8]">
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
                    <tr key={doc.id} className="hover:bg-[#F7F7F4] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-start gap-2.5">
                          <FileText className="w-4 h-4 text-[#0F6B5C] mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0B1524]">{doc.title}</p>
                            <p className="font-mono-num text-[11.5px] text-[#5F6B7A] truncate">
                              {doc.fileName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#475569] whitespace-nowrap">{doc.category}</td>
                      <td className="py-3 px-4 font-mono-num text-[12px] text-[#0B1524] whitespace-nowrap">
                        {doc.parcelCode}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="text-[#0B1524]">{doc.uploadedBy}</p>
                        <p className="font-mono-num text-[11px] text-[#64748B]">
                          {doc.uploadedDate}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono-num text-[12px] text-[#5F6B7A] whitespace-nowrap">
                        {doc.fileSize}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusText label={doc.status} color={color} />
                      </td>
                      {(role === 'admin' || role === 'state_admin' || role === 'officer') && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateDocumentStatus(doc.id, 'Verified')}
                              title="Verify document"
                              className="p-1.5 rounded-md bg-[#EFF5F3] text-[#0F6B5C] hover:bg-[#0F6B5C] hover:text-white transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateDocumentStatus(doc.id, 'Rejected')}
                              title="Reject document"
                              className="p-1.5 rounded-md bg-[#FEF2F2] text-[#991B1B] hover:bg-[#B91C1C] hover:text-white transition-colors"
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
    </div>
  );
};
