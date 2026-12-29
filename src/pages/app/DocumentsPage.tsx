import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { DocumentCategory, DocumentItem } from '../../types/bhusetu';
import {
  ConfirmDialog,
  Drawer,
  Modal,
  PageHeader,
} from '../../components/shared/Primitives';
import {
  BulkActionItem,
  DataTable,
  DataTableColumn,
  RowActionItem,
  StatusBadge,
} from '../../components/shared/DataTable';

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

function docStatusColor(status: DocumentItem['status']): string {
  if (status === 'Verified') return '#0F6B5C';
  if (status === 'Rejected') return '#B91C1C';
  return '#B45309';
}

export const DocumentsPage: React.FC = () => {
  const { documents, parcels, role, addDocument, updateDocumentStatus, pushToast } = useBhuSetu();
  const navigate = useNavigate();

  const [category, setCategory] = useState<'All' | DocumentCategory>('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<DocumentItem | null>(null);

  const canReview = role === 'admin' || role === 'state_admin' || role === 'officer';

  const [form, setForm] = useState({
    title: '',
    category: 'Khatauni Extract' as DocumentCategory,
    parcelCode: parcels[0]?.parcelCode || 'UP-LKO-MHL-104',
    fileName: '',
    fileSize: '840 KB',
    notes: '',
  });

  const filteredDocuments = useMemo(() => {
    return documents.filter((d) => {
      if (category !== 'All' && d.category !== category) return false;
      if (statusFilter !== 'All' && d.status !== statusFilter) return false;
      return true;
    });
  }, [documents, category, statusFilter]);

  const hasFilters = category !== 'All' || statusFilter !== 'All';

  const resetFilters = () => {
    setCategory('All');
    setStatusFilter('All');
  };

  const columns = useMemo<DataTableColumn<DocumentItem>[]>(
    () => [
      {
        id: 'title',
        label: 'Document',
        sortable: true,
        hideable: false,
        sortValue: (d) => d.title,
        exportValue: (d) => d.title,
        render: (d) => (
          <div className="min-w-[200px]">
            <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate max-w-[280px]">{d.title}</p>
            <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E] truncate max-w-[260px]">
              {d.fileName}
            </p>
          </div>
        ),
      },
      {
        id: 'category',
        label: 'Category',
        sortable: true,
        sortValue: (d) => d.category,
        exportValue: (d) => d.category,
        render: (d) => <span className="text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">{d.category}</span>,
      },
      {
        id: 'parcelCode',
        label: 'Parcel ID',
        sortable: true,
        sortValue: (d) => d.parcelCode,
        exportValue: (d) => d.parcelCode,
        render: (d) => (
          <span className="font-mono-num text-[12px] text-[#0B1524] dark:text-[#EDF1F5] whitespace-nowrap">
            {d.parcelCode}
          </span>
        ),
      },
      {
        id: 'district',
        label: 'District',
        sortable: true,
        defaultHidden: true,
        sortValue: (d) => d.district,
        exportValue: (d) => d.district,
        render: (d) => <span className="text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">{d.district}</span>,
      },
      {
        id: 'uploadedDate',
        label: 'Uploaded',
        sortable: true,
        sortValue: (d) => d.uploadedDate,
        exportValue: (d) => `${d.uploadedBy} (${d.uploadedDate})`,
        render: (d) => (
          <div className="whitespace-nowrap">
            <p className="text-[#0B1524] dark:text-[#EDF1F5]">{d.uploadedBy}</p>
            <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">{d.uploadedDate}</p>
          </div>
        ),
      },
      {
        id: 'fileSize',
        label: 'Size',
        align: 'right',
        sortable: true,
        sortValue: (d) => d.fileSize,
        exportValue: (d) => d.fileSize,
        render: (d) => (
          <span className="font-mono-num text-[11.5px] text-[#64748B] dark:text-[#8C99AB] whitespace-nowrap">
            {d.fileSize}
          </span>
        ),
      },
      {
        id: 'status',
        label: 'Status',
        sortable: true,
        sortValue: (d) => d.status,
        exportValue: (d) => d.status,
        render: (d) => <StatusBadge label={d.status} color={docStatusColor(d.status)} />,
      },
    ],
    []
  );

  const bulkActions = useMemo<BulkActionItem<DocumentItem>[]>(() => {
    if (!canReview) return [];
    return [
      {
        label: 'Verify selected',
        tone: 'accent',
        onSelect: (rows) => {
          rows.forEach((doc) => updateDocumentStatus(doc.id, 'Verified'));
          pushToast(
            'Documents verified',
            `${rows.length} document${rows.length === 1 ? '' : 's'} marked Verified.`,
            'success'
          );
        },
      },
      {
        label: 'Reject selected',
        tone: 'danger',
        onSelect: (rows) => {
          rows.forEach((doc) => updateDocumentStatus(doc.id, 'Rejected'));
          pushToast(
            'Documents rejected',
            `${rows.length} document${rows.length === 1 ? '' : 's'} marked Rejected.`,
            'warning'
          );
        },
      },
    ];
  }, [canReview, updateDocumentStatus, pushToast]);

  const rowActions = (doc: DocumentItem): RowActionItem[] => [
    {
      label: 'View details',
      onSelect: () => setSelectedDoc(doc),
    },
    {
      label: 'Open linked parcel',
      onSelect: () => {
        const match = parcels.find((p) => p.parcelCode === doc.parcelCode);
        navigate(match ? `/app/map?parcel=${match.id}` : '/app/records');
      },
    },
    {
      label: 'Verify document',
      tone: 'accent',
      dividerBefore: true,
      hidden: !canReview || doc.status === 'Verified',
      onSelect: () => updateDocumentStatus(doc.id, 'Verified'),
    },
    {
      label: 'Reject document',
      tone: 'danger',
      hidden: !canReview || doc.status === 'Rejected',
      onSelect: () => setRejectTarget(doc),
    },
  ];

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
            className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Document
          </button>
        }
      />

      {/* Underline Category Tabs */}
      <div className="flex items-center gap-4 border-b border-[#0B1524]/8 dark:border-slate-200/9 overflow-x-auto">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`pb-2.5 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors ${
              category === c
                ? 'border-[#0F6B5C] dark:border-[#2EA68F] text-[#0B1524] dark:text-[#EDF1F5]'
                : 'border-transparent text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <DataTable
        data={filteredDocuments}
        rowKey={(d) => d.id}
        columns={columns}
        searchPlaceholder="Search title, filename, parcel ID, or uploader…"
        searchAccessor={(d) =>
          `${d.title} ${d.fileName} ${d.parcelCode} ${d.uploadedBy} ${d.category} ${d.district}`
        }
        filters={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by verification status"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
          >
            <option value="All">All Statuses</option>
            <option value="Verified">Verified</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Rejected">Rejected</option>
          </select>
        }
        hasActiveFilters={hasFilters}
        onResetFilters={resetFilters}
        defaultSortKey="uploadedDate"
        defaultSortDir="desc"
        selectable
        bulkActions={bulkActions}
        rowActions={rowActions}
        onRowClick={(doc) => setSelectedDoc(doc)}
        activeRowKey={selectedDoc?.id || null}
        exportFileName="bhusetu-documents-demo.csv"
        itemLabel="documents"
        emptyTitle="No documents match your filter"
        emptyDescription="Try another document category or clear the search query to view all uploaded records."
      />

      {/* Document Detail Drawer */}
      <Drawer
        open={selectedDoc !== null}
        onClose={() => setSelectedDoc(null)}
        title={selectedDoc?.title || ''}
        subtitle={selectedDoc ? `${selectedDoc.parcelCode} · ${selectedDoc.category}` : ''}
      >
        {selectedDoc && (
          <div className="space-y-5 text-[13px]">
            <div className="flex items-center justify-between pb-4 border-b border-[#0B1524]/8 dark:border-slate-200/9">
              <StatusBadge label={selectedDoc.status} color={docStatusColor(selectedDoc.status)} />
              <span className="font-mono-num text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">
                {selectedDoc.fileSize}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Filename</p>
                <p className="font-mono-num text-[12px] text-[#0B1524] dark:text-[#EDF1F5] mt-0.5 break-all">
                  {selectedDoc.fileName}
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">District</p>
                <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{selectedDoc.district}</p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Uploaded by</p>
                <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{selectedDoc.uploadedBy}</p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">Upload date</p>
                <p className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">{selectedDoc.uploadedDate}</p>
              </div>
            </div>

            <div>
              <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB] mb-1">Notes</p>
              <p className="text-[#526071] dark:text-[#97A3B4] leading-relaxed">
                {selectedDoc.notes || 'No reviewer notes attached.'}
              </p>
            </div>

            {canReview && (
              <div className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    updateDocumentStatus(selectedDoc.id, 'Verified');
                    setSelectedDoc({ ...selectedDoc, status: 'Verified' });
                  }}
                  className="h-8 px-3.5 text-[12px] font-semibold bg-[#0F6B5C] text-white rounded-[4px] hover:bg-[#0B5448] transition-colors"
                >
                  Verify Document
                </button>
                <button
                  type="button"
                  onClick={() => setRejectTarget(selectedDoc)}
                  className="h-8 px-3.5 text-[12px] font-medium text-[#B91C1C] dark:text-[#F87171] bg-[#FEF2F2] dark:bg-[#2A161A] border border-[#B91C1C]/20 rounded-[4px] hover:bg-[#FEE2E2] transition-colors"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Document (Demo Repository)"
        subtitle="File metadata is stored locally in your browser. Files are not transmitted externally."
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Choose File (optional)
            </label>
            <input
              type="file"
              onChange={handleFileChange}
              className="w-full text-[13px] file:mr-3 file:py-2 file:px-3.5 file:rounded-[4px] file:border-0 file:bg-[#F1F1EE] file:text-[#0B1524] file:font-medium hover:file:bg-[#E6E6E1]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Document Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="e.g. Updated Khatauni Copy — Khasra 112/4"
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((s) => ({ ...s, category: e.target.value as DocumentCategory }))
                }
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
                Linked Parcel
              </label>
              <select
                value={form.parcelCode}
                onChange={(e) => setForm((s) => ({ ...s, parcelCode: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] font-mono-num border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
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
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))}
              placeholder="Any context for the reviewing officer."
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E] resize-none"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] dark:text-[#9DA9B9] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] rounded-[4px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338]"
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
          if (rejectTarget) {
            updateDocumentStatus(rejectTarget.id, 'Rejected');
            if (selectedDoc?.id === rejectTarget.id) {
              setSelectedDoc({ ...rejectTarget, status: 'Rejected' });
            }
          }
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
