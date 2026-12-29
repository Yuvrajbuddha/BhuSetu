import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import {
  STAGE_STATUS_META,
  WORKFLOW_STAGE_TEMPLATES,
  getDueStatus,
} from '../../data/workflowData';
import { Drawer, PageHeader } from '../../components/shared/Primitives';
import {
  DataTable,
  DataTableColumn,
  RowActionItem,
  StatusBadge,
} from '../../components/shared/DataTable';
import type { AcquisitionProject, ProjectWorkflowRecord, WorkflowStageInstance, WorkflowStageStatus } from '../../types/bhusetu';

type TrackerFilter = 'all' | 'pending_approval' | 'overdue' | 'in_progress';

interface WorkflowTrackerRow {
  project: AcquisitionProject;
  wf: ProjectWorkflowRecord | undefined;
  stages: WorkflowStageInstance[];
  currentStageNum: number;
  currentStage: WorkflowStageInstance | undefined;
  completedCount: number;
  pendingApprovals: WorkflowStageInstance[];
  overdueStages: WorkflowStageInstance[];
  progressPct: number;
}

export const WorkflowTrackingPage: React.FC = () => {
  const { projects, workflows } = useBhuSetu();
  const navigate = useNavigate();

  const [stageFilter, setStageFilter] = useState<'all' | number>('all');
  const [statusFilter, setStatusFilter] = useState<TrackerFilter>('all');
  const [selectedRow, setSelectedRow] = useState<WorkflowTrackerRow | null>(null);

  const wfMap = useMemo(() => {
    const map = new Map<string, ProjectWorkflowRecord>();
    workflows.forEach((wf) => map.set(wf.projectId, wf));
    return map;
  }, [workflows]);

  const rows = useMemo<WorkflowTrackerRow[]>(() => {
    return projects.map((project) => {
      const wf = wfMap.get(project.id);
      const stages = wf?.stages ?? [];
      const currentStageNum = wf?.currentStage ?? 1;
      const currentStage = stages.find((s) => s.stageNumber === currentStageNum) || stages[0];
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
      return true;
    });
  }, [rows, stageFilter, statusFilter]);

  const hasFilters = stageFilter !== 'all' || statusFilter !== 'all';

  const resetFilters = () => {
    setStageFilter('all');
    setStatusFilter('all');
  };

  const columns = useMemo<DataTableColumn<WorkflowTrackerRow>[]>(
    () => [
      {
        id: 'project',
        label: 'Project',
        sortable: true,
        hideable: false,
        sortValue: (r) => r.project.title,
        exportValue: (r) => `${r.project.code} - ${r.project.title}`,
        render: (r) => (
          <div className="min-w-[210px]">
            <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5]">{r.project.title}</p>
            <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">
              {r.project.code} · {r.project.districts.join(', ')}
            </p>
          </div>
        ),
      },
      {
        id: 'currentStage',
        label: 'Current Stage',
        sortable: true,
        sortValue: (r) => r.currentStageNum,
        exportValue: (r) =>
          `Stage ${String(r.currentStageNum).padStart(2, '0')} - ${r.currentStage?.title ?? ''}`,
        render: (r) => {
          const stageMeta = r.currentStage
            ? STAGE_STATUS_META[r.currentStage.status]
            : STAGE_STATUS_META.pending;
          return (
            <div className="whitespace-nowrap space-y-1">
              <p className="text-[#0B1524] dark:text-[#EDF1F5] font-medium">
                {String(r.currentStageNum).padStart(2, '0')}. {r.currentStage?.shortTitle ?? '—'}
              </p>
              <StatusBadge label={stageMeta.label} color={stageMeta.color} />
            </div>
          );
        },
      },
      {
        id: 'progress',
        label: '12-Stage Progress',
        sortable: true,
        sortValue: (r) => r.progressPct,
        exportValue: (r) => `${r.completedCount}/12 (${r.progressPct}%)`,
        render: (r) => (
          <div className="min-w-[190px]">
            <div className="flex items-center gap-0.5 mb-1" aria-label="Stage progress matrix">
              {WORKFLOW_STAGE_TEMPLATES.map((tpl) => {
                const st = r.stages.find((s) => s.stageNumber === tpl.stageNumber);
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
                  <span
                    key={tpl.stageNumber}
                    title={`${String(tpl.stageNumber).padStart(2, '0')}. ${tpl.title} — ${
                      STAGE_STATUS_META[status].label
                    }`}
                    className="h-2 flex-1 rounded-[1px]"
                    style={{ backgroundColor: fill }}
                  />
                );
              })}
            </div>
            <p className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB] tabular-nums">
              {r.completedCount}/12 complete ({r.progressPct}%)
            </p>
          </div>
        ),
      },
      {
        id: 'officer',
        label: 'Responsible Officer',
        sortable: true,
        sortValue: (r) => r.currentStage?.responsibleOfficer ?? '',
        exportValue: (r) => r.currentStage?.responsibleOfficer ?? '—',
        render: (r) => (
          <div className="whitespace-nowrap">
            <p className="text-[#0B1524] dark:text-[#EDF1F5] font-medium">
              {r.currentStage?.responsibleOfficer ?? '—'}
            </p>
            <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">{r.currentStage?.department ?? ''}</p>
          </div>
        ),
      },
      {
        id: 'dueDate',
        label: 'Due Date',
        sortable: true,
        sortValue: (r) => r.currentStage?.dueDate ?? '9999-99-99',
        exportValue: (r) => r.currentStage?.dueDate ?? '—',
        render: (r) => {
          const due = r.currentStage
            ? getDueStatus(r.currentStage.dueDate, r.currentStage.status)
            : { label: '—', tone: 'neutral' as const };
          const dueColor =
            due.tone === 'overdue'
              ? 'text-[#B91C1C] dark:text-[#F87171] font-semibold'
              : due.tone === 'due_soon'
              ? 'text-[#B45309] dark:text-[#FBBF24] font-medium'
              : 'text-[#64748B] dark:text-[#8C99AB]';
          return (
            <div className="whitespace-nowrap font-mono-num text-[11.5px]">
              <p className="text-[#0B1524] dark:text-[#EDF1F5]">{r.currentStage?.dueDate ?? '—'}</p>
              <p className={dueColor}>{due.label}</p>
            </div>
          );
        },
      },
    ],
    []
  );

  const rowActions = (row: WorkflowTrackerRow): RowActionItem[] => [
    {
      label: 'View stage summary',
      onSelect: () => setSelectedRow(row),
    },
    {
      label: 'Open active stage',
      tone: 'accent',
      onSelect: () => navigate(`/app/projects/${row.project.id}?stage=${row.currentStageNum}`),
    },
    {
      label: 'Open project overview',
      onSelect: () => navigate(`/app/projects/${row.project.id}`),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Workflow Tracking"
        description="Cross-project 12-stage lifecycle matrix, pending approval gates, and officer due dates."
        actions={
          <Link
            to="/app/projects"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[4px] bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] transition-colors whitespace-nowrap"
          >
            All Projects
            <ArrowUpRight className="w-3.5 h-3.5 text-[#5F6875] dark:text-[#8F9CAE]" />
          </Link>
        }
      />

      {/* Unified hairline KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#0B1524]/8 dark:bg-slate-200/10 border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#8C99AB]">Tracked Projects</p>
          <p className="font-display text-[22px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tabular-nums leading-tight">
            {rows.length}
          </p>
          <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">12 mandatory stages each</p>
        </div>
        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#8C99AB]">Average Completion</p>
          <p className="font-display text-[22px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] mt-1 tabular-nums leading-tight">
            {summary.avgPct}%
          </p>
          <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">Across active corridors</p>
        </div>
        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#8C99AB]">Pending Approvals</p>
          <p className="font-display text-[22px] font-semibold text-[#B45309] dark:text-[#FBBF24] mt-1 tabular-nums leading-tight">
            {summary.totalPending}
          </p>
          <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">Awaiting officer sign-off</p>
        </div>
        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#8C99AB]">Overdue Stages</p>
          <p className="font-display text-[22px] font-semibold text-[#B91C1C] dark:text-[#F87171] mt-1 tabular-nums leading-tight">
            {summary.totalOverdue}
          </p>
          <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">Past target due date</p>
        </div>
      </div>

      {/* Underline filter tabs */}
      <div className="flex items-center gap-4 overflow-x-auto border-b border-[#0B1524]/8 dark:border-slate-200/9">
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
            className={`pb-2.5 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors ${
              statusFilter === tab.id
                ? 'border-[#0F6B5C] dark:border-[#2EA68F] text-[#0B1524] dark:text-[#EDF1F5]'
                : 'border-transparent text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <DataTable
        data={filtered}
        rowKey={(r) => r.project.id}
        columns={columns}
        searchPlaceholder="Search project, district, stage, or officer…"
        searchAccessor={(r) =>
          `${r.project.title} ${r.project.code} ${r.project.districts.join(' ')} ${
            r.currentStage?.responsibleOfficer ?? ''
          } ${r.currentStage?.title ?? ''}`
        }
        filters={
          <select
            value={stageFilter}
            onChange={(e) =>
              setStageFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            aria-label="Filter by active stage"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
          >
            <option value="all">All Active Stages</option>
            {WORKFLOW_STAGE_TEMPLATES.map((tpl) => (
              <option key={tpl.stageNumber} value={tpl.stageNumber}>
                {String(tpl.stageNumber).padStart(2, '0')}. {tpl.shortTitle}
              </option>
            ))}
          </select>
        }
        hasActiveFilters={hasFilters}
        onResetFilters={resetFilters}
        defaultSortKey="progress"
        defaultSortDir="desc"
        selectable
        rowActions={rowActions}
        onRowClick={(row) => setSelectedRow(row)}
        activeRowKey={selectedRow?.project.id || null}
        exportFileName="bhusetu-workflow-tracking.csv"
        itemLabel="projects"
        emptyTitle="No project workflows match"
        emptyDescription="Try clearing the search query or adjusting the active stage and status filters."
        footerExtra={
          <div className="px-3.5 py-2 border-t border-[#0B1524]/6 dark:border-slate-200/8 bg-[#FBFBFA] dark:bg-[#141F2E] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B] dark:text-[#8C99AB]">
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
        }
      />

      {/* Workflow Stage Summary Drawer */}
      <Drawer
        open={selectedRow !== null}
        onClose={() => setSelectedRow(null)}
        title={selectedRow?.project.title || ''}
        subtitle={
          selectedRow
            ? `${selectedRow.project.code} · ${selectedRow.project.districts.join(', ')}`
            : ''
        }
      >
        {selectedRow && (
          <div className="space-y-5 text-[13px]">
            <div className="flex items-center justify-between pb-4 border-b border-[#0B1524]/8 dark:border-slate-200/9">
              <span className="font-mono-num text-[12px] text-[#526071] dark:text-[#97A3B4]">
                {selectedRow.completedCount}/12 stages complete ({selectedRow.progressPct}%)
              </span>
              <Link
                to={`/app/projects/${selectedRow.project.id}?stage=${selectedRow.currentStageNum}`}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4]"
              >
                Open workspace
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <ol className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
              {WORKFLOW_STAGE_TEMPLATES.map((tpl) => {
                const st = selectedRow.stages.find((s) => s.stageNumber === tpl.stageNumber);
                const status: WorkflowStageStatus = st?.status ?? 'pending';
                const meta = STAGE_STATUS_META[status];
                return (
                  <li key={tpl.stageNumber} className="py-2.5 flex items-center justify-between gap-3">
                    <Link
                      to={`/app/projects/${selectedRow.project.id}?stage=${tpl.stageNumber}`}
                      className="min-w-0 flex-1 group"
                    >
                      <p className="text-[12.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] truncate">
                        {String(tpl.stageNumber).padStart(2, '0')}. {tpl.title}
                      </p>
                      <p className="text-[11px] font-mono-num text-[#7A8594] dark:text-[#7D8A9E]">
                        {st?.responsibleOfficer || '—'} · Due {st?.dueDate || '—'}
                      </p>
                    </Link>
                    <StatusBadge label={meta.label} color={meta.color} />
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </Drawer>
    </div>
  );
};
