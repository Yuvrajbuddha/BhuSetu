import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  Plus,
  RotateCcw,
  Search,
  UserCheck,
} from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { AcquisitionProject } from '../../types/bhusetu';
import { STAGE_STATUS_META, getDueStatus } from '../../data/workflowData';
import { formatINRFromCr } from '../../utils/format';
import { EmptyState, Modal, PageHeader, StatusText } from '../../components/shared/Primitives';

export const ProjectsPage: React.FC = () => {
  const { projects, workflows, role, addProject } = useBhuSetu();
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [form, setForm] = useState({
    title: '',
    agency: 'UP Corridor Development Authority (Demo)',
    district: 'Lucknow',
    sector: 'Highway Corridor' as AcquisitionProject['sector'],
    totalParcelsTarget: '45',
    areaRequiredHa: '32',
    budgetAllocatedCr: '95',
    targetCompletion: 'Dec 2028',
    summary: '',
  });

  const wfMap = useMemo(() => {
    const m = new Map<string, (typeof workflows)[number]>();
    workflows.forEach((w) => m.set(w.projectId, w));
    return m;
  }, [workflows]);

  const portfolioStats = useMemo(() => {
    let pendingApprovals = 0;
    let overdueCount = 0;
    let totalCompletedStages = 0;

    const approvalItems: { projectId: string; code: string; title: string; stageNumber: number; stageTitle: string }[] = [];

    projects.forEach((p) => {
      const wf = wfMap.get(p.id);
      if (!wf) return;
      wf.stages.forEach((s) => {
        if (s.status === 'completed') totalCompletedStages += 1;
        if (s.status === 'pending_approval') {
          pendingApprovals += 1;
          approvalItems.push({
            projectId: p.id,
            code: p.code,
            title: p.title,
            stageNumber: s.stageNumber,
            stageTitle: s.title,
          });
        }
        const due = getDueStatus(s.dueDate, s.status);
        if (due.tone === 'overdue' && s.status !== 'completed') overdueCount += 1;
      });
    });

    const avgPct =
      projects.length > 0 ? Math.round((totalCompletedStages / (projects.length * 12)) * 100) : 0;

    return { pendingApprovals, overdueCount, avgPct, approvalItems };
  }, [projects, wfMap]);

  const hasFilters = query.trim() !== '' || districtFilter !== 'All' || statusFilter !== 'All';

  const resetFilters = () => {
    setQuery('');
    setDistrictFilter('All');
    setStatusFilter('All');
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (districtFilter !== 'All' && !p.districts.includes(districtFilter)) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.agency.toLowerCase().includes(q) ||
        p.sector.toLowerCase().includes(q) ||
        p.stage.toLowerCase().includes(q)
      );
    });
  }, [projects, query, districtFilter, statusFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim()) return;
    addProject({
      title: form.title.trim(),
      agency: form.agency.trim(),
      district: form.district,
      sector: form.sector,
      totalParcelsTarget: Number(form.totalParcelsTarget) || 30,
      areaRequiredHa: Number(form.areaRequiredHa) || 25,
      budgetAllocatedCr: Number(form.budgetAllocatedCr) || 80,
      targetCompletion: form.targetCompletion.trim() || 'Dec 2028',
      summary: form.summary.trim(),
    });
    setModalOpen(false);
    setForm({ ...form, title: '', summary: '' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Acquisition Projects"
        description="Track each project's 12-stage lifecycle from proposal through compensation, handover, and closure."
        actions={
          (role === 'admin' || role === 'state_admin' || role === 'agency' || role === 'officer') && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              New Project
            </button>
          )
        }
      />

      {/* Unified Hairline Portfolio Strip */}
      <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#0B1524]/8 dark:divide-slate-200/9 overflow-hidden">
        <div className="p-4">
          <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#8C99AB]">Total Projects</p>
          <p className="font-mono-num text-[22px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tracking-tight">
            {projects.length}
          </p>
          <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">12 mandatory stages</p>
        </div>
        <div className="p-4">
          <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#8C99AB]">Pending Approvals</p>
          <p
            className={`font-mono-num text-[22px] font-semibold mt-1 tracking-tight ${
              portfolioStats.pendingApprovals > 0 ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#0B1524] dark:text-[#EDF1F5]'
            }`}
          >
            {portfolioStats.pendingApprovals}
          </p>
          <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">Awaiting sign-off</p>
        </div>
        <div className="p-4">
          <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#8C99AB]">Overdue Milestones</p>
          <p
            className={`font-mono-num text-[22px] font-semibold mt-1 tracking-tight ${
              portfolioStats.overdueCount > 0 ? 'text-[#B91C1C] dark:text-[#F87171]' : 'text-[#0F6B5C] dark:text-[#4CC4AE]'
            }`}
          >
            {portfolioStats.overdueCount}
          </p>
          <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">Past target due date</p>
        </div>
        <div className="p-4">
          <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#8C99AB]">Avg. Lifecycle Progress</p>
          <p className="font-mono-num text-[22px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] mt-1 tracking-tight">
            {portfolioStats.avgPct}%
          </p>
          <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">Across portfolio</p>
        </div>
      </div>

      {/* Pending Approvals Callout */}
      {portfolioStats.approvalItems.length > 0 && (
        <div className="bg-white dark:bg-[#111A26] border border-[#B45309]/25 rounded-[6px] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0 mt-0.5" />
            <div className="min-w-0 text-[12.5px]">
              <p className="font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                {portfolioStats.approvalItems.length} stage approval
                {portfolioStats.approvalItems.length > 1 ? 's' : ''} pending review
              </p>
              <p className="text-[#5F6875] dark:text-[#8F9CAE] mt-0.5 truncate">
                {portfolioStats.approvalItems[0].code} — Stage{' '}
                {String(portfolioStats.approvalItems[0].stageNumber).padStart(2, '0')}:{' '}
                {portfolioStats.approvalItems[0].stageTitle} ({portfolioStats.approvalItems[0].title})
              </p>
            </div>
          </div>
          <Link
            to={`/app/projects/${portfolioStats.approvalItems[0].projectId}?stage=${portfolioStats.approvalItems[0].stageNumber}`}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336] whitespace-nowrap shrink-0"
          >
            Review Gate
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#7A8594] dark:text-[#7D8A9E] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search project title, code, sector, agency, or stage…"
            className="w-full h-8 pl-8 pr-3 text-[12.5px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] focus:bg-white focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            aria-label="Filter by district"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
          >
            <option value="All">All Districts</option>
            <option value="Lucknow">Lucknow</option>
            <option value="Gorakhpur">Gorakhpur</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by project status"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
          >
            <option value="All">All Statuses</option>
            <option value="Planning">Planning</option>
            <option value="Assessment">Assessment</option>
            <option value="Active">Active</option>
            <option value="Handover">Handover</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 h-8 px-2.5 text-[12px] font-medium text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] rounded-[4px] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching projects"
          description="Adjust your search keyword or clear district and status filters to view all corridor projects."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((proj) => {
            const wf = wfMap.get(proj.id);
            const activeStage = wf?.stages.find((s) => s.stageNumber === wf.currentStage);
            const completedCount = wf
              ? wf.stages.filter((s) => s.status === 'completed').length
              : 0;
            const stagePct = Math.round((completedCount / 12) * 100);
            const areaPct = Math.min(
              100,
              Math.round((proj.areaAcquiredHa / proj.areaRequiredHa) * 100)
            );
            const budgetPct = Math.min(
              100,
              Math.round((proj.budgetDisbursedCr / proj.budgetAllocatedCr) * 100)
            );
            const statusColor =
              proj.status === 'Active' || proj.status === 'Handover'
                ? '#0F6B5C'
                : proj.status === 'Assessment'
                ? '#B45309'
                : '#2563EB';
            const due = activeStage ? getDueStatus(activeStage.dueDate, activeStage.status) : null;

            return (
              <div
                key={proj.id}
                className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-5 flex flex-col justify-between gap-4 hover:border-[#0B1524]/18 dark:hover:border-slate-200/24 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono-num text-[11px] font-medium text-[#64748B] dark:text-[#8C99AB]">
                        {proj.code} · {proj.sector}
                      </p>
                      <Link
                        to={`/app/projects/${proj.id}`}
                        className="font-display text-[16.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] transition-colors mt-1 tracking-tight block"
                      >
                        {proj.title}
                      </Link>
                    </div>
                    <StatusText label={proj.status} color={statusColor} />
                  </div>
                  <p className="text-[12.5px] leading-[1.55] text-[#526071] dark:text-[#97A3B4] mt-1.5">{proj.summary}</p>
                  <p className="text-[11.5px] text-[#7A8594] dark:text-[#7D8A9E] mt-1.5">
                    {proj.agency} · {proj.districts.join(', ')}, {proj.state}
                  </p>
                </div>

                {/* 12-Stage Workflow Mini Timeline (hairline separated, no nested box) */}
                {wf && activeStage && (
                  <div className="pt-3.5 border-t border-[#0B1524]/7 dark:border-slate-200/9 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <span className="font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                        Stage {String(activeStage.stageNumber).padStart(2, '0')} / 12 ·{' '}
                        {activeStage.title}
                      </span>
                      <StatusText
                        label={STAGE_STATUS_META[activeStage.status].label}
                        color={STAGE_STATUS_META[activeStage.status].color}
                      />
                    </div>

                    <div
                      className="grid grid-cols-12 gap-1"
                      aria-label={`12-stage progress ${completedCount} of 12 completed`}
                    >
                      {wf.stages.map((st) => (
                        <span
                          key={st.stageNumber}
                          title={`${String(st.stageNumber).padStart(2, '0')}. ${st.title} (${STAGE_STATUS_META[st.status].label})`}
                          className="h-1.5 rounded-[1px]"
                          style={{
                            backgroundColor:
                              st.status === 'pending'
                                ? 'rgba(11, 21, 36, 0.08)'
                                : STAGE_STATUS_META[st.status].color,
                          }}
                        />
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="w-3 h-3 text-[#7A8594] dark:text-[#7D8A9E]" />
                        {activeStage.responsibleOfficer}
                      </span>
                      {due && (
                        <span
                          className={`inline-flex items-center gap-1 font-mono-num font-medium ${
                            due.tone === 'overdue'
                              ? 'text-[#B91C1C] dark:text-[#F87171]'
                              : due.tone === 'due_soon'
                              ? 'text-[#B45309] dark:text-[#FBBF24]'
                              : 'text-[#64748B] dark:text-[#8C99AB]'
                          }`}
                        >
                          {due.tone === 'overdue' ? (
                            <Clock className="w-3 h-3" />
                          ) : (
                            <Calendar className="w-3 h-3" />
                          )}
                          {due.label}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between text-[11.5px] mb-1">
                        <span className="text-[#64748B] dark:text-[#8C99AB]">Area Acquired</span>
                        <span className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5]">{areaPct}%</span>
                      </div>
                      <div className="h-1 bg-[#ECECE8] dark:bg-[#1E2E42] rounded-[1px] overflow-hidden">
                        <div className="h-full bg-[#0F6B5C]" style={{ width: `${areaPct}%` }} />
                      </div>
                      <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-1">
                        {proj.areaAcquiredHa.toFixed(1)} / {proj.areaRequiredHa.toFixed(1)} ha
                      </p>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11.5px] mb-1">
                        <span className="text-[#64748B] dark:text-[#8C99AB]">Budget (Demo)</span>
                        <span className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5]">
                          {budgetPct}%
                        </span>
                      </div>
                      <div className="h-1 bg-[#ECECE8] dark:bg-[#1E2E42] rounded-[1px] overflow-hidden">
                        <div className="h-full bg-[#0B1524] dark:bg-[#4CC4AE]" style={{ width: `${budgetPct}%` }} />
                      </div>
                      <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-1">
                        {formatINRFromCr(proj.budgetDisbursedCr)} /{' '}
                        {formatINRFromCr(proj.budgetAllocatedCr)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#0B1524]/7 dark:border-slate-200/9 gap-3">
                    <span className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB] font-mono-num whitespace-nowrap">
                      {completedCount}/12 stages · {stagePct}%
                    </span>
                    <div className="flex items-center gap-3">
                      <Link
                        to="/app/map"
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#526071] dark:text-[#97A3B4] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] whitespace-nowrap"
                      >
                        Map
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        to={`/app/projects/${proj.id}`}
                        className="inline-flex items-center gap-1.5 h-7 px-3 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap"
                      >
                        Open Workflow
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit New Project Proposal"
        subtitle="Creates a demo project with a complete 12-stage mandatory acquisition workflow."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Project Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="e.g. Bakshi Ka Talab Logistics Spur"
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">District</label>
              <select
                value={form.district}
                onChange={(e) => setForm((s) => ({ ...s, district: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              >
                <option value="Lucknow">Lucknow</option>
                <option value="Gorakhpur">Gorakhpur</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Sector</label>
              <select
                value={form.sector}
                onChange={(e) =>
                  setForm((s) => ({ ...s, sector: e.target.value as AcquisitionProject['sector'] }))
                }
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              >
                <option value="Highway Corridor">Highway Corridor</option>
                <option value="Industrial Park">Industrial Park</option>
                <option value="Rail Expansion">Rail Expansion</option>
                <option value="Multi-Modal Hub">Multi-Modal Hub</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Parcels</label>
              <input
                type="number"
                value={form.totalParcelsTarget}
                onChange={(e) => setForm((s) => ({ ...s, totalParcelsTarget: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Area (ha)</label>
              <input
                type="number"
                value={form.areaRequiredHa}
                onChange={(e) => setForm((s) => ({ ...s, areaRequiredHa: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
                Budget (₹ Cr)
              </label>
              <input
                type="number"
                value={form.budgetAllocatedCr}
                onChange={(e) => setForm((s) => ({ ...s, budgetAllocatedCr: e.target.value }))}
                className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Acquisition Purpose / Scope Summary
            </label>
            <textarea
              rows={3}
              value={form.summary}
              onChange={(e) => setForm((s) => ({ ...s, summary: e.target.value }))}
              placeholder="Outline corridor objectives, public purpose, and affected tehsils."
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E] resize-none"
              required
            />
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] dark:text-[#9DA9B9] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] rounded-[4px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338]"
            >
              Submit Proposal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
