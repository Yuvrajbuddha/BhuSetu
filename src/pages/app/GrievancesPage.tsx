import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { GrievanceItem, GrievanceStatus } from '../../types/bhusetu';
import { GRIEVANCE_COLOR } from '../../utils/format';
import {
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

const PRIORITY_RANK: Record<GrievanceItem['priority'], number> = {
  Standard: 1,
  Medium: 2,
  High: 3,
};

export const GrievancesPage: React.FC = () => {
  const {
    grievances,
    parcels,
    role,
    currentProfile,
    addGrievance,
    updateGrievanceStatus,
    pushToast,
  } = useBhuSetu();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<'All' | GrievanceStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const [selected, setSelected] = useState<GrievanceItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [officerNote, setOfficerNote] = useState('');

  const canManage = role === 'admin' || role === 'state_admin' || role === 'officer';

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

  const filteredGrievances = useMemo(() => {
    return grievances.filter((g) => {
      if (statusFilter !== 'All' && g.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && g.priority !== priorityFilter) return false;
      return true;
    });
  }, [grievances, statusFilter, priorityFilter]);

  const hasFilters = statusFilter !== 'All' || priorityFilter !== 'All';

  const resetFilters = () => {
    setStatusFilter('All');
    setPriorityFilter('All');
  };

  const columns = useMemo<DataTableColumn<GrievanceItem>[]>(
    () => [
      {
        id: 'ticketNo',
        label: 'Ticket',
        sortable: true,
        hideable: false,
        sortValue: (g) => g.ticketNo,
        exportValue: (g) => g.ticketNo,
        render: (g) => (
          <span className="font-mono-num text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] whitespace-nowrap">
            {g.ticketNo}
          </span>
        ),
      },
      {
        id: 'subject',
        label: 'Subject & Claimant',
        sortable: true,
        sortValue: (g) => g.subject,
        exportValue: (g) => `${g.subject} (${g.claimantName})`,
        render: (g) => (
          <div className="min-w-[200px]">
            <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate max-w-[300px]">{g.subject}</p>
            <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
              {g.claimantName} · {g.district}
            </p>
          </div>
        ),
      },
      {
        id: 'parcelCode',
        label: 'Parcel',
        sortable: true,
        sortValue: (g) => g.parcelCode,
        exportValue: (g) => g.parcelCode,
        render: (g) => (
          <span className="font-mono-num text-[12px] text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">
            {g.parcelCode}
          </span>
        ),
      },
      {
        id: 'category',
        label: 'Category',
        sortable: true,
        sortValue: (g) => g.category,
        exportValue: (g) => g.category,
        render: (g) => <span className="text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">{g.category}</span>,
      },
      {
        id: 'priority',
        label: 'Priority',
        sortable: true,
        sortValue: (g) => PRIORITY_RANK[g.priority],
        exportValue: (g) => g.priority,
        render: (g) => {
          const color =
            g.priority === 'High'
              ? '#B91C1C'
              : g.priority === 'Medium'
              ? '#B45309'
              : '#64748B';
          return (
            <span className="text-[12px] font-medium whitespace-nowrap" style={{ color }}>
              {g.priority}
            </span>
          );
        },
      },
      {
        id: 'assignedTo',
        label: 'Assigned Officer',
        sortable: true,
        defaultHidden: true,
        sortValue: (g) => g.assignedTo,
        exportValue: (g) => g.assignedTo,
        render: (g) => <span className="text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">{g.assignedTo}</span>,
      },
      {
        id: 'status',
        label: 'Status',
        sortable: true,
        sortValue: (g) => g.status,
        exportValue: (g) => g.status,
        render: (g) => <StatusBadge label={g.status} color={GRIEVANCE_COLOR[g.status].dot} />,
      },
      {
        id: 'submittedDate',
        label: 'Submitted',
        sortable: true,
        sortValue: (g) => g.submittedDate,
        exportValue: (g) => g.submittedDate,
        render: (g) => (
          <span className="font-mono-num text-[11.5px] text-[#64748B] dark:text-[#8C99AB] whitespace-nowrap">
            {g.submittedDate}
          </span>
        ),
      },
    ],
    []
  );

  const bulkActions = useMemo<BulkActionItem<GrievanceItem>[]>(() => {
    if (!canManage) return [];
    return [
      {
        label: 'Mark In Review',
        onSelect: (rows) => {
          rows.forEach((g) => updateGrievanceStatus(g.id, 'In Review', 'Bulk status update.'));
          pushToast(
            'Tickets updated',
            `${rows.length} grievance${rows.length === 1 ? '' : 's'} moved to In Review.`,
            'info'
          );
        },
      },
      {
        label: 'Mark Resolved',
        tone: 'accent',
        onSelect: (rows) => {
          rows.forEach((g) => updateGrievanceStatus(g.id, 'Resolved', 'Resolved in bulk review.'));
          pushToast(
            'Tickets resolved',
            `${rows.length} grievance${rows.length === 1 ? '' : 's'} marked Resolved.`,
            'success'
          );
        },
      },
    ];
  }, [canManage, updateGrievanceStatus, pushToast]);

  const rowActions = (g: GrievanceItem): RowActionItem[] => [
    {
      label: 'View case timeline',
      onSelect: () => setSelected(g),
    },
    {
      label: 'Open linked parcel',
      onSelect: () => {
        const match = parcels.find((p) => p.parcelCode === g.parcelCode);
        navigate(match ? `/app/map?parcel=${match.id}` : '/app/records');
      },
    },
    {
      label: 'Mark In Review',
      dividerBefore: true,
      hidden: !canManage || g.status === 'In Review',
      onSelect: () => updateGrievanceStatus(g.id, 'In Review', 'Moved to review from table.'),
    },
    {
      label: 'Schedule Hearing',
      hidden: !canManage || g.status === 'Hearing Scheduled',
      onSelect: () =>
        updateGrievanceStatus(g.id, 'Hearing Scheduled', 'Hearing scheduled from table.'),
    },
    {
      label: 'Mark Resolved',
      tone: 'accent',
      hidden: !canManage || g.status === 'Resolved',
      onSelect: () => updateGrievanceStatus(g.id, 'Resolved', 'Resolved from table.'),
    },
  ];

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
    setSelected({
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
    });
    setOfficerNote('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Grievance Redressal"
        description="Register valuation disputes, boundary mismatches, or payment queries with transparent hearing timelines."
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Submit Grievance
          </button>
        }
      />

      {/* Underline Status Tabs */}
      <div className="flex items-center gap-4 overflow-x-auto border-b border-[#0B1524]/8 dark:border-slate-200/9">
        {(['All', 'Open', 'In Review', 'Hearing Scheduled', 'Resolved'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`pb-2.5 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors ${
              statusFilter === s
                ? 'border-[#0F6B5C] dark:border-[#2EA68F] text-[#0B1524] dark:text-[#EDF1F5]'
                : 'border-transparent text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <DataTable
        data={filteredGrievances}
        rowKey={(g) => g.id}
        columns={columns}
        searchPlaceholder="Search ticket, subject, claimant, or parcel…"
        searchAccessor={(g) =>
          `${g.ticketNo} ${g.subject} ${g.claimantName} ${g.parcelCode} ${g.category} ${g.district}`
        }
        filters={
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
          >
            <option value="All">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Standard">Standard</option>
          </select>
        }
        hasActiveFilters={hasFilters}
        onResetFilters={resetFilters}
        defaultSortKey="submittedDate"
        defaultSortDir="desc"
        selectable
        bulkActions={bulkActions}
        rowActions={rowActions}
        onRowClick={(g) => setSelected(g)}
        activeRowKey={selected?.id || null}
        exportFileName="bhusetu-grievances-demo.csv"
        itemLabel="grievances"
        emptyTitle="No grievances found"
        emptyDescription="No grievance tickets match the active status, priority, or search filters."
      />

      {/* Grievance Detail Drawer */}
      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.ticketNo || ''}
        subtitle={selected ? `${selected.parcelCode} · ${selected.category}` : ''}
      >
        {selected && (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#0B1524]/8 dark:border-slate-200/9">
              <StatusBadge label={selected.status} color={GRIEVANCE_COLOR[selected.status].dot} />
              <span className="text-[12px] text-[#64748B] dark:text-[#8C99AB]">Priority: {selected.priority}</span>
            </div>

            <div>
              <h3 className="font-display text-[17px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                {selected.subject}
              </h3>
              <p className="text-[13px] leading-[1.65] text-[#526071] dark:text-[#97A3B4] mt-2">
                {selected.description}
              </p>
              <p className="text-[12.5px] text-[#64748B] dark:text-[#8C99AB] mt-3">
                Claimant: <strong className="text-[#0B1524] dark:text-[#EDF1F5]">{selected.claimantName}</strong> ·
                Assigned: <strong className="text-[#0B1524] dark:text-[#EDF1F5]">{selected.assignedTo}</strong>
              </p>
            </div>

            <div className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9">
              <p className="text-[12px] font-semibold text-[#64748B] dark:text-[#8C99AB] mb-3">Case Timeline</p>
              <ol className="space-y-4">
                {selected.timeline.map((ev, idx) => (
                  <li key={idx} className="relative pl-4 border-l border-[#0B1524]/15 dark:border-slate-200/16">
                    <span className="w-1.5 h-1.5 rounded-[2px] bg-[#0F6B5C] absolute -left-[3.5px] top-1.5" />
                    <p className="text-[13px] text-[#0B1524] dark:text-[#EDF1F5]">{ev.text}</p>
                    <p className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">
                      {ev.actor} · {ev.date}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {canManage && (
              <div className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-3">
                <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD]">
                  Add Hearing or Resolution Note
                </label>
                <textarea
                  rows={2}
                  value={officerNote}
                  onChange={(e) => setOfficerNote(e.target.value)}
                  placeholder="Enter inspection finding, hearing date, or closure note."
                  className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E] resize-none"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyStatusUpdate('In Review')}
                    className="h-8 px-3 text-[12px] font-medium border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] hover:bg-[#F1F1EE] dark:hover:bg-[#1E2E42]"
                  >
                    Mark In Review
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStatusUpdate('Hearing Scheduled')}
                    className="h-8 px-3 text-[12px] font-medium border border-[#1E40AF]/25 text-[#1E3A8A] bg-[#EFF6FF] dark:bg-[#142238] rounded-[4px]"
                  >
                    Schedule Hearing
                  </button>
                  <button
                    type="button"
                    onClick={() => applyStatusUpdate('Resolved')}
                    className="h-8 px-3 text-[12px] font-semibold bg-[#0F6B5C] text-white rounded-[4px] hover:bg-[#0B5448]"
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
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Parcel ID</label>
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
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
                Claimant Name
              </label>
              <input
                type="text"
                value={form.claimantName}
                onChange={(e) => setForm((s) => ({ ...s, claimantName: e.target.value }))}
                placeholder={currentProfile.name}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((s) => ({ ...s, category: e.target.value as GrievanceItem['category'] }))
                }
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              >
                <option value="Valuation Dispute">Valuation Dispute</option>
                <option value="Boundary Mismatch">Boundary Mismatch</option>
                <option value="Ownership Claim">Ownership Claim</option>
                <option value="Payment Delay">Payment Delay</option>
                <option value="Documentation">Documentation</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm((s) => ({ ...s, priority: e.target.value as GrievanceItem['priority'] }))
                }
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              >
                <option value="Standard">Standard</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Subject</label>
            <input
              type="text"
              value={form.subject}
              onChange={(e) => setForm((s) => ({ ...s, subject: e.target.value }))}
              placeholder="Brief summary of the concern"
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              required
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Detailed Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
              placeholder="Include relevant survey or Khasra context."
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E] resize-none"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] dark:text-[#9DA9B9] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] rounded-[4px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338]"
            >
              Register Grievance
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
