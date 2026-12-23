import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { GrievanceItem, GrievanceStatus } from '../../types/bhusetu';
import { GRIEVANCE_COLOR } from '../../utils/format';
import { Drawer, Modal, StatusText } from '../../components/shared/Primitives';

export const GrievancesPage: React.FC = () => {
  const { grievances, parcels, role, currentProfile, addGrievance, updateGrievanceStatus } = useBhuSetu();
  const [searchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState<'All' | GrievanceStatus>('All');
  const [selected, setSelected] = useState<GrievanceItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [officerNote, setOfficerNote] = useState('');

  const [form, setForm] = useState({
    parcelCode: searchParams.get('parcel') || parcels[0]?.parcelCode || 'UP-LKO-MHL-104',
    claimantName: role === 'citizen' ? currentProfile.name : '',
    category: 'Valuation Dispute' as GrievanceItem['category'],
    priority: 'Medium' as GrievanceItem['priority'],
    subject: '',
    description: '',
  });

  useEffect(() => {
    const p = searchParams.get('parcel');
    if (p) {
      setForm((s) => ({ ...s, parcelCode: p }));
      setCreateOpen(true);
    }
  }, [searchParams]);

  const filtered = useMemo(
    () => (statusFilter === 'All' ? grievances : grievances.filter((g) => g.status === statusFilter)),
    [grievances, statusFilter]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) return;
    const parcel = parcels.find((p) => p.parcelCode === form.parcelCode);
    addGrievance({
      parcelCode: form.parcelCode,
      claimantName: form.claimantName.trim() || currentProfile.name,
      district: parcel?.district || 'Lucknow',
      category: form.category,
      priority: form.priority,
      subject: form.subject.trim(),
      description: form.description.trim(),
    });
    setCreateOpen(false);
    setForm({ ...form, subject: '', description: '' });
  };

  const applyStatusUpdate = (next: GrievanceStatus) => {
    if (!selected) return;
    updateGrievanceStatus(selected.id, next, officerNote);
    const updated = {
      ...selected,
      status: next,
      timeline: [
        ...selected.timeline,
        {
          date: new Date().toISOString().slice(0, 10),
          actor: currentProfile.name,
          text: officerNote.trim() || `Status updated to ${next}.`,
        },
      ],
    };
    setSelected(updated);
    setOfficerNote('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[#0B1524]">
            Grievance Redressal
          </h1>
          <p className="text-[13.5px] text-[#5A6577] mt-0.5">
            Register valuation disputes, boundary mismatches, or payment queries with transparent hearing timelines.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-[#FAF9F6] rounded-lg hover:bg-[#142238] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Submit Grievance
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(['All', 'Open', 'In Review', 'Hearing Scheduled', 'Resolved'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-lg border whitespace-nowrap transition-colors ${
              statusFilter === s
                ? 'bg-[#0B1524] text-[#FAF9F6] border-[#0B1524]'
                : 'bg-white text-[#475569] border-[#0B1524]/10 hover:text-[#0B1524]'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#0B1524]/8 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#0B1524]/8 bg-[#FAF9F6] text-[12px] font-semibold text-[#5A6577]">
                <th className="py-3 px-4 whitespace-nowrap">Ticket</th>
                <th className="py-3 px-4">Subject & Claimant</th>
                <th className="py-3 px-4 whitespace-nowrap">Parcel</th>
                <th className="py-3 px-4 whitespace-nowrap">Category</th>
                <th className="py-3 px-4 whitespace-nowrap">Priority</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 whitespace-nowrap">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B1524]/6 text-[13px]">
              {filtered.map((g) => (
                <tr
                  key={g.id}
                  onClick={() => setSelected(g)}
                  className="hover:bg-[#FAF9F6] cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-4 font-mono-num text-[12px] font-medium text-[#0B1524] whitespace-nowrap">
                    {g.ticketNo}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-[#0B1524]">{g.subject}</p>
                    <p className="text-[12px] text-[#5A6577]">
                      {g.claimantName} · {g.district}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 font-mono-num text-[12px] text-[#475569] whitespace-nowrap">
                    {g.parcelCode}
                  </td>
                  <td className="py-3.5 px-4 text-[#475569] whitespace-nowrap">{g.category}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap text-[12.5px] font-medium text-[#334155]">
                    {g.priority}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusText label={g.status} color={GRIEVANCE_COLOR[g.status].dot} />
                  </td>
                  <td className="py-3.5 px-4 font-mono-num text-[12px] text-[#64748B] whitespace-nowrap">
                    {g.submittedDate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Grievance Detail Drawer */}
      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.ticketNo || ''}
        subtitle={selected ? `${selected.parcelCode} · ${selected.category}` : ''}
      >
        {selected && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#0B1524]/8">
              <StatusText label={selected.status} color={GRIEVANCE_COLOR[selected.status].dot} />
              <span className="text-[12px] text-[#5A6577]">Priority: {selected.priority}</span>
            </div>

            <div>
              <h3 className="font-display text-[17px] font-bold text-[#0B1524]">{selected.subject}</h3>
              <p className="text-[13.5px] leading-[1.65] text-[#475569] mt-2">{selected.description}</p>
              <p className="text-[12.5px] text-[#5A6577] mt-3">
                Claimant: <strong className="text-[#0B1524]">{selected.claimantName}</strong> · Assigned:{' '}
                <strong className="text-[#0B1524]">{selected.assignedTo}</strong>
              </p>
            </div>

            {/* Chronological Timeline */}
            <div className="pt-4 border-t border-[#0B1524]/8">
              <p className="text-[12px] font-semibold text-[#5A6577] mb-3">Case Timeline</p>
              <ol className="space-y-4">
                {selected.timeline.map((ev, idx) => (
                  <li key={idx} className="relative pl-4 border-l border-[#0B1524]/15">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0F6B5C] absolute -left-[3.5px] top-1.5" />
                    <p className="text-[13px] text-[#0B1524]">{ev.text}</p>
                    <p className="font-mono-num text-[11px] text-[#64748B] mt-0.5">
                      {ev.actor} · {ev.date}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Officer Resolution Controls */}
            {(role === 'admin' || role === 'officer') && (
              <div className="pt-4 border-t border-[#0B1524]/8 space-y-3">
                <label className="block text-[12px] font-medium text-[#334155]">
                  Add Hearing or Resolution Note
                </label>
                <textarea
                  rows={2}
                  value={officerNote}
                  onChange={(e) => setOfficerNote(e.target.value)}
                  placeholder="Enter inspection finding, hearing date, or closure note."
                  className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6] resize-none"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyStatusUpdate('In Review')}
                    className="px-3 py-1.5 text-[12px] font-medium border border-[#0B1524]/15 rounded-lg hover:bg-[#F4F2EC]"
                  >
                    Mark In Review
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStatusUpdate('Hearing Scheduled')}
                    className="px-3 py-1.5 text-[12px] font-medium border border-[#1E40AF]/25 text-[#1E3A8A] bg-[#EFF6FF] rounded-lg"
                  >
                    Schedule Hearing
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStatusUpdate('Resolved')}
                    className="px-3 py-1.5 text-[12px] font-semibold bg-[#0F6B5C] text-white rounded-lg hover:bg-[#0B5448]"
                  >
                    Mark Resolved
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Submit Grievance Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Submit New Grievance"
        subtitle="Demo ticket will be assigned to the district land acquisition desk."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Parcel ID</label>
              <select
                value={form.parcelCode}
                onChange={(e) => setForm((s) => ({ ...s, parcelCode: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] font-mono-num border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              >
                {parcels.map((p) => (
                  <option key={p.id} value={p.parcelCode}>
                    {p.parcelCode}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Claimant Name</label>
              <input
                type="text"
                value={form.claimantName}
                onChange={(e) => setForm((s) => ({ ...s, claimantName: e.target.value }))}
                placeholder={currentProfile.name}
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((s) => ({ ...s, category: e.target.value as GrievanceItem['category'] }))
                }
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              >
                <option value="Valuation Dispute">Valuation Dispute</option>
                <option value="Boundary Mismatch">Boundary Mismatch</option>
                <option value="Ownership Claim">Ownership Claim</option>
                <option value="Payment Delay">Payment Delay</option>
                <option value="Documentation">Documentation</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm((s) => ({ ...s, priority: e.target.value as GrievanceItem['priority'] }))
                }
                className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              >
                <option value="Standard">Standard</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Subject</label>
            <input
              type="text"
              value={form.subject}
              onChange={(e) => setForm((s) => ({ ...s, subject: e.target.value }))}
              placeholder="Brief summary of the concern"
              className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6]"
              required
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] mb-1">Detailed Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
              placeholder="Include relevant survey or Khasra context."
              className="w-full px-3 py-2 text-[13.5px] border border-[#0B1524]/15 rounded-lg bg-[#FAF9F6] resize-none"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-lg hover:bg-[#142238]"
            >
              Register Grievance
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
