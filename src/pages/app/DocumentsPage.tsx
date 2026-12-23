import React, { useMemo, useState } from 'react';
import { Check, FileText, Upload, X } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { DocumentCategory } from '../../types/bhusetu';
import { Modal, StatusText } from '../../components/shared/Primitives';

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

export const DocumentsPage: React.FC = () => {
  const { documents, parcels, role, addDocument, updateDocumentStatus } = useBhuSetu();
  const [category, setCategory] = useState<'All' | DocumentCategory>('All');
  const [uploadOpen, setUploadOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Khatauni Extract' as DocumentCategory,
    parcelCode: parcels[0]?.parcelCode || 'UP-LKO-MHL-104',
    fileName: '',
    fileSize: '840 KB',
    notes: '',
  });

  const filtered = useMemo(
    () => (category === 'All' ? documents : documents.filter((d) => d.category === category)),
    [documents, category]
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#0B1524]">
            Document Management
          </h1>
          <p className="text-[13.5px] text-[#5A6577] mt-0.5">
            Centralized demo vault for Khatauni extracts, survey sheets, notices, mandates, and award copies.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-[#FAF9F6] rounded-lg hover:bg-[#142238] transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" />
          Upload Document
        </button>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 text-[12.5px] font-medium rounded-lg border whitespace-nowrap transition-colors ${
              category === c
                ? 'bg-[#0B1524] text-[#FAF9F6] border-[#0B1524]'
                : 'bg-white text-[#475569] border-[#0B1524]/10 hover:text-[#0B1524]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#0B1524]/8 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#0B1524]/8 bg-[#FAF9F6] text-[12px] font-semibold text-[#5A6577]">
                <th className="py-3 px-4">Document</th>
                <th className="py-3 px-4 whitespace-nowrap">Category</th>
                <th className="py-3 px-4 whitespace-nowrap">Parcel ID</th>
                <th className="py-3 px-4 whitespace-nowrap">Uploaded By</th>
                <th className="py-3 px-4 whitespace-nowrap">Size</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                {(role === 'admin' || role === 'officer') && (
                  <th className="py-3 px-4 text-right whitespace-nowrap">Review</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B1524]/6 text-[13px]">
              {filtered.map((doc) => {
                const color =
                  doc.status === 'Verified'
                    ? '#0F6B5C'
                    : doc.status === 'Rejected'
                    ? '#B91C1C'
                    : '#B45309';
                return (
                  <tr key={doc.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-start gap-2.5">
                        <FileText className="w-4 h-4 text-[#0F6B5C] mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0B1524]">{doc.title}</p>
                          <p className="font-mono-num text-[11.5px] text-[#5A6577] truncate">{doc.fileName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">{doc.category}</td>
                    <td className="py-3.5 px-4 font-mono-num text-[12px] text-[#0B1524] whitespace-nowrap">
                      {doc.parcelCode}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="text-[#0B1524]">{doc.uploadedBy}</p>
                      <p className="font-mono-num text-[11px] text-[#64748B]">{doc.uploadedDate}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-[12px] text-[#5A6577] whitespace-nowrap">
                      {doc.fileSize}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusText label={doc.status} color={color} />
                    </td>
                    {(role === 'admin' || role === 'officer') && (
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateDocumentStatus(doc.id, 'Verified')}
                            title="Verify document"
                            className="p-1.5 rounded bg-[#ECF5F3] text-[#0F6B5C] hover:bg-[#0F6B5C] hover:text-white transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateDocumentStatus(doc.id, 'Rejected')}
                            title="Reject document"
                            className="p-1.5 rounded bg-[#FEF2F2] text-[#991B1B] hover:bg-[#B91C1C] hover:text-white transition-colors"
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
      </div>

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Document (Demo Repository)"
        subtitle="File metadata is stored locally in your browser. Files are not transmitted externally."
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Choose File (optional)</label>
            <input
              type="file"
              onChange={handleFileChange}
              className="w-full text-[13px] file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:bg-[#F4F2EC] file:text-[#0B1524] file:font-medium hover:file:bg-[#E8E5DC]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Document Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="e.g. Updated Khatauni Copy — Khasra 112/4"
              className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((s) => ({ ...s, category: e.target.value as DocumentCategory }))}
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Linked Parcel</label>
              <select
                value={form.parcelCode}
                onChange={(e) => setForm((s) => ({ ...s, parcelCode: e.target.value }))}
                className="w-full px-3 py-2 text-[13.5px] font-mono-num border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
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
              className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6] resize-none"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-lg hover:bg-[#142238]"
            >
              Save Document
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
