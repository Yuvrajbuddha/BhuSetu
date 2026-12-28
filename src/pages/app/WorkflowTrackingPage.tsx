import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import {
  STAGE_STATUS_META,
  WORKFLOW_STAGE_TEMPLATES,
  getDueStatus,
} from '../../data/workflowData';
import { EmptyState, PageHeader, StatusText } from '../../components/shared/Primitives';
import type { WorkflowStageStatus } from '../../types/bhusetu';

type TrackerFilter = 'all' | 'pending_approval' | 'overdue' | 'in_progress';

export const WorkflowTrackingPage: React.FC = () => {
  const { projects, workflows } = useBhuSetu();
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | number>('all');
  const [statusFilter, setStatusFilter] = useState<TrackerFilter>('all');

  const wfMap = useMemo(() => {
    const map = new Map<string, (typeof workflows)[number]>();
    workflows.forEach((wf) => map.set(wf.projectId, wf));
    return map;
  }, [workflows]);

  const rows = useMemo(() => {
    return projects.map((project) => {
      const wf = wfMap.get(project.id);
      const stages = wf?.stages ?? [];
      const currentStageNum = wf?.currentStage ?? 1;
      const currentStage =
        stages.find((s) => s.stageNumber === currentStageNum) || stages[0];
      const completedCount = stages.filter((s) => s.status === 'completed').length;
      const pendingApprovals = stages.filter((s) => s.status === 'pending_approval');
      const overdueStages = stages.filter(
        (s) => s.status !== 'completed' && getDueStatus(s.dueDate, s.status).tone === 'overdue'
      );
      const progressPct = Math.round((completedCount / 12) * 100);
      return {
        project,
        wf,
        stages,
        currentStageNum,
        currentStage,
        completedCount,
        pendingApprovals,
        overdueStages,
        progressPct,
      };
    });
  }, [projects, wfMap]);

  const summary = useMemo(() => {
    const totalPending = rows.reduce((sum, r) => sum + r.pendingApprovals.length, 0);
    const totalOverdue = rows.reduce((sum, r) => sum + r.overdueStages.length, 0);
    const avgPct =
      rows.length > 0
        ? Math.round(rows.reduce((sum, r) => sum + r.progressPct, 0) / rows.length)
        : 0;
    return { totalPending, totalOverdue, avgPct };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (stageFilter !== 'all' && r.currentStageNum !== stageFilter) return false;
      if (statusFilter === 'pending_approval' && r.pendingApprovals.length === 0) return false;
      if (statusFilter === 'overdue' && r.overdueStages.length === 0) return false;
      if (
        statusFilter === 'in_progress' &&
        !r.stages.some((s) => s.status === 'in_progress')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.project.title.toLowerCase().includes(q) ||
        r.project.code.toLowerCase().includes(q) ||
        r.project.districts.join(' ').toLowerCase().includes(q) ||
        (r.currentStage?.responsibleOfficer ?? '').toLowerCase().includes(q) ||
        (r.currentStage?.title ?? '').toLowerCase().includes(q)
      );
    });
  }, [rows, query, stageFilter, statusFilter]);

  const hasFilters = query.trim() !== '' || stageFilter !== 'all' || statusFilter !== 'all';

  const resetFilters = () => {
    setQuery('');
    setStageFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Workflow Tracking"
        description="Cross-project 12-stage lifecycle matrix, pending approval gates, and officer due dates."
        actions={
          <Link
            to="/app/projects"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[4px] bg-white border border-[#0B1524]/12 hover:bg-[#F4F4F1] text-[12px] font-medium text-[#0B1524] transition-colors whitespace-nowrap"
          >
            All Projects
            <ArrowUpRight className="w-3.5 h-3.5 text-[#5F6B7A]" />
          </Link>
        }
      />

      {/* Unified hairline KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#0B1524]/8 border border-[#0B1524]/8 rounded-[6px] overflow-hidden">
        <div className="bg-white p-4">
          <p className="text-[11.5px] font-medium text-[#5F6B7A]">Tracked Projects</p>
          <p className="font-display text-[22px] font-bold text-[#0B1524] mt-1 tabular-nums leading-tight">
            {rows.length}
          </p>
          <p className="text-[11px] text-[#64748B] mt-0.5">12 mandatory stages each</p>
        </div>
        <div className="bg-white p-4">
          <p className="text-[11.5px] font-medium text-[#5F6B7A]">Average Completion</p>
          <p className="font-display text-[22px] font-bold text-[#0F6B5C] mt-1 tabular-nums leading-tight">
            {summary.avgPct}%
          </p>
          <p className="text-[11px] text-[#64748B] mt-0.5">Across active corridors</p>
        </div>
        <div className="bg-white p-4">
          <p className="text-[11.5px] font-medium text-[#5F6B7A]">Pending Approvals</p>
          <p className="font-display text-[22px] font-bold text-[#B45309] mt-1 tabular-nums leading-tight">
            {summary.totalPending}
          </p>
          <p className="text-[11px] text-[#64748B] mt-0.5">Awaiting officer sign-off</p>
        </div>
        <div className="bg-white p-4">
          <p className="text-[11.5px] font-medium text-[#5F6B7A]">Overdue Stages</p>
          <p className="font-display text-[22px] font-bold text-[#B91C1C] mt-1 tabular-nums leading-tight">
            {summary.totalOverdue}
          </p>
          <p className="text-[11px] text-[#64748B] mt-0.5">Past target due date</p>
        </div>
      </div>

      {/* Underline filter tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#0B1524]/8">
        {(
          [
            { id: 'all', label: 'All Projects' },
            { id: 'pending_approval', label: 'Pending Approval' },
            { id: 'overdue', label: 'Overdue' },
            { id: 'in_progress', label: 'In Progress' },
          ] as { id: TrackerFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3 py-2 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors ${
              statusFilter === tab.id
                ? 'border-[#0F6B5C] text-[#0B1524] font-semibold'
                : 'border-transparent text-[#5F6B7A] hover:text-[#0B1524]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Compact filter toolbar */}
      <div className="bg-white border border-[#0B1524]/8 rounded-[6px] p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search project ID, title, district, stage, or officer..."
            className="w-full h-8 pl-8 pr-3 text-[12.5px] bg-[#F8F8F6] border border-[#0B1524]/10 rounded-[4px] focus:outline-none focus:border-[#0F6B5C]"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={stageFilter}
            onChange={(e) =>
              setStageFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            aria-label="Filter by active stage"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] border border-[#0B1524]/10 rounded-[4px] text-[#0B1524] focus:border-[#0F6B5C]"
          >
            <option value="all">All Active Stages</option>
            {WORKFLOW_STAGE_TEMPLATES.map((tpl) => (
              <option key={tpl.stageNumber} value={tpl.stageNumber}>
                {String(tpl.stageNumber).padStart(2, '0')}. {tpl.shortTitle}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 h-8 px-2.5 text-[12px] font-medium text-[#5A6577] hover:text-[#0B1524] rounded-[4px] hover:bg-[#F1F1EE] whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* 12-Stage Workflow Matrix Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No project workflows match"
          description="Try clearing the search query or adjusting the active stage and status filters."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12px] font-semibold bg-[#0B1524] text-white rounded-[4px]"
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
                <tr className="border-b border-[#0B1524]/8 bg-[#F8F8F6] text-[11px] font-semibold text-[#5F6B7A]">
                  <th className="py-2 px-3.5 whitespace-nowrap">Project</th>
                  <th className="py-2 px-3.5 whitespace-nowrap">Current Stage</th>
                  <th className="py-2 px-3.5 whitespace-nowrap">12-Stage Progress</th>
                  <th className="py-2 px-3.5 whitespace-nowrap">Responsible Officer</th>
                  <th className="py-2 px-3.5 whitespace-nowrap">Due Date</th>
                  <th className="py-2 px-3.5 whitespace-nowrap text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B1524]/6 text-[12.5px]">
                {filtered.map((row) => {
                  const stageMeta = row.currentStage
                    ? STAGE_STATUS_META[row.currentStage.status]
                    : STAGE_STATUS_META.pending;
                  const due = row.currentStage
                    ? getDueStatus(row.currentStage.dueDate, row.currentStage.status)
                    : { label: '—', tone: 'neutral' as const };
                  const dueColor =
                    due.tone === 'overdue'
                      ? 'text-[#B91C1C] font-semibold'
                      : due.tone === 'due_soon'
                      ? 'text-[#B45309] font-medium'
                      : 'text-[#5F6B7A]';

                  return (
                    <tr key={row.project.id} className="hover:bg-[#F7F7F4] transition-colors">
                      <td className="py-3 px-3.5 min-w-[200px]">
                        <Link
                          to={`/app/projects/${row.project.id}`}
                          className="font-semibold text-[#0B1524] hover:text-[#0F6B5C] transition-colors"
                        >
                          {row.project.title}
                        </Link>
                        <p className="font-mono-num text-[11px] text-[#64748B] mt-0.5">
                          {row.project.code} · {row.project.districts.join(', ')}
                        </p>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <p className="text-[#0B1524] font-medium">
                          {String(row.currentStageNum).padStart(2, '0')}.{' '}
                          {row.currentStage?.title ?? '—'}
                        </p>
                        <div className="mt-0.5">
                          <StatusText label={stageMeta.label} color={stageMeta.color} />
                        </div>
                      </td>
                      <td className="py-3 px-3.5 min-w-[220px]">
                        <div className="flex items-center gap-0.5 mb-1.5" aria-label="Stage progress matrix">
                          {WORKFLOW_STAGE_TEMPLATES.map((tpl) => {
                            const st = row.stages.find(
                              (s) => s.stageNumber === tpl.stageNumber
                            );
                            const status: WorkflowStageStatus = st?.status ?? 'pending';
                            const fill =
                              status === 'completed'
                                ? '#0F6B5C'
                                : status === 'in_progress'
                                ? '#2563EB'
                                : status === 'pending_approval'
                                ? '#D97706'
                                : status === 'revision_needed'
                                ? '#DC2626'
                                : '#E6E6E1';
                            return (
                              <Link
                                key={tpl.stageNumber}
                                to={`/app/projects/${row.project.id}?stage=${tpl.stageNumber}`}
                                title={`${String(tpl.stageNumber).padStart(2, '0')}. ${tpl.title} — ${
                                  STAGE_STATUS_META[status].label
                                }`}
                                className="h-2.5 flex-1 rounded-[1px] transition-opacity hover:opacity-75"
                                style={{ backgroundColor: fill }}
                              />
                            );
                          })}
                        </div>
                        <p className="font-mono-num text-[11px] text-[#64748B] tabular-nums">
                          {row.completedCount}/12 complete ({row.progressPct}%)
                        </p>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <p className="text-[#0B1524] font-medium">
                          {row.currentStage?.responsibleOfficer ?? '—'}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {row.currentStage?.department ?? ''}
                        </p>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap font-mono-num text-[11.5px]">
                        <p className="text-[#0B1524]">{row.currentStage?.dueDate ?? '—'}</p>
                        <p className={dueColor}>{due.label}</p>
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <Link
                          to={`/app/projects/${row.project.id}?stage=${row.currentStageNum}`}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-[4px] bg-white border border-[#0B1524]/12 hover:bg-[#F4F4F1] text-[11.5px] font-medium text-[#0B1524] transition-colors"
                        >
                          Open Stage
                          <ArrowUpRight className="w-3 h-3 text-[#0F6B5C]" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Compact stage legend */}
          <div className="px-3.5 py-2.5 border-t border-[#0B1524]/8 bg-[#F8F8F6] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#5F6B7A]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-[1px] bg-[#0F6B5C]" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-[1px] bg-[#2563EB]" />
              In Progress
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-[1px] bg-[#D97706]" />
              Pending Approval
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-[1px] bg-[#DC2626]" />
              Revision Required
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2 rounded-[1px] bg-[#E6E6E1]" />
              Not Started
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
