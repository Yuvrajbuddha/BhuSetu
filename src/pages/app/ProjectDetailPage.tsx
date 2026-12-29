import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Lock,
  Map as MapIcon,
  MessageSquare,
  Paperclip,
  RotateCcw,
  ShieldCheck,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { DocumentCategory } from '../../types/bhusetu';
import { STAGE_STATUS_META, getDueStatus } from '../../data/workflowData';
import { STATUS_COLORS, formatHectares, formatINRFromCr } from '../../utils/format';
import { EmptyState, Modal, PageHeader, StatusText } from '../../components/shared/Primitives';
import { StatusBadge } from '../../components/shared/DataTable';

const DOC_CATEGORIES: DocumentCategory[] = [
  'Khatauni Extract',
  'Survey Map',
  'Section 11 Notice',
  'Section 19 Notice',
  'Consent Form',
  'Award Order',
  'Bank Mandate',
];

export const ProjectDetailPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    projects,
    workflows,
    parcels,
    role,
    advanceProjectStage,
    requestStageApproval,
    approveProjectStage,
    returnStageForRevision,
    addWorkflowRemark,
    addWorkflowDocument,
    updateWorkflowStageMeta,
  } = useBhuSetu();

  const project = useMemo(
    () => projects.find((p) => p.id === projectId || p.code === projectId),
    [projects, projectId]
  );

  const workflow = useMemo(
    () => (project ? workflows.find((w) => w.projectId === project.id) : undefined),
    [workflows, project]
  );

  const linkedParcels = useMemo(
    () => (project ? parcels.filter((p) => p.projectId === project.id) : []),
    [parcels, project]
  );

  const initialStage = Number(searchParams.get('stage')) || workflow?.currentStage || 1;
  const [selectedStageNum, setSelectedStageNum] = useState<number>(initialStage);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [remarkInput, setRemarkInput] = useState('');
  const [transitionNote, setTransitionNote] = useState('');

  // Revision modal state
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [revisionReason, setRevisionReason] = useState('');

  // Document attachment modal state
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState({
    title: '',
    fileName: '',
    category: 'Survey Map' as DocumentCategory,
    fileSize: '920 KB',
  });

  // Officer & due date edit state
  const [editingMeta, setEditingMeta] = useState(false);
  const [officerDraft, setOfficerDraft] = useState('');
  const [dueDraft, setDueDraft] = useState('');

  useEffect(() => {
    const paramStage = Number(searchParams.get('stage'));
    if (paramStage >= 1 && paramStage <= 12) {
      setSelectedStageNum(paramStage);
    } else if (workflow) {
      setSelectedStageNum(workflow.currentStage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, searchParams]);

  if (!project || !workflow) {
    return (
      <div className="space-y-4">
        <PageHeader
          breadcrumbs={[
            { label: 'BhuSetu', to: '/app' },
            { label: 'Acquisition Projects', to: '/app/projects' },
            { label: 'Not Found' },
          ]}
          title="Project Not Found"
        />
        <EmptyState
          title="Unable to locate this acquisition project"
          description="Return to the Acquisition Projects directory to open an active 12-stage workflow."
          action={
            <Link
              to="/app/projects"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Projects
            </Link>
          }
        />
      </div>
    );
  }

  const canManageWorkflow = role === 'admin' || role === 'state_admin' || role === 'officer';
  const selectedStage =
    workflow.stages.find((s) => s.stageNumber === selectedStageNum) || workflow.stages[0];
  const currentStageObj =
    workflow.stages.find((s) => s.stageNumber === workflow.currentStage) || workflow.stages[0];
  const completedCount = workflow.stages.filter((s) => s.status === 'completed').length;
  const lifecyclePct = Math.round((completedCount / 12) * 100);
  const dueMeta = getDueStatus(selectedStage.dueDate, selectedStage.status);

  // Determine whether jumping to selectedStage from currentStage is blocked by incomplete mandatory stages
  const incompletePredecessors = workflow.stages.filter(
    (s) =>
      s.stageNumber < selectedStage.stageNumber &&
      s.mandatory &&
      s.status !== 'completed' &&
      s.stageNumber !== workflow.currentStage
  );

  const currentNeedsApproval =
    currentStageObj.approvalRequired &&
    currentStageObj.status !== 'completed' &&
    !currentStageObj.approvedBy;

  const handleAdvanceToSelected = () => {
    setValidationError(null);
    const res = advanceProjectStage(project.id, selectedStage.stageNumber, transitionNote);
    if (!res.ok) {
      setValidationError(res.error || 'Unable to move to this stage.');
    } else {
      setTransitionNote('');
    }
  };

  const handleCompleteAndNext = () => {
    setValidationError(null);
    if (selectedStage.stageNumber === 12) {
      approveProjectStage(project.id, 12, transitionNote || 'Final acquisition closure signed off.');
      setTransitionNote('');
      return;
    }
    const nextNum = Math.min(12, selectedStage.stageNumber + 1);
    const res = advanceProjectStage(project.id, nextNum, transitionNote);
    if (!res.ok) {
      setValidationError(res.error || 'Unable to advance to next stage.');
    } else {
      setTransitionNote('');
      setSelectedStageNum(nextNum);
    }
  };

  const handleRequestApproval = () => {
    setValidationError(null);
    requestStageApproval(project.id, selectedStage.stageNumber, transitionNote);
    setTransitionNote('');
  };

  const handleApproveStage = () => {
    setValidationError(null);
    approveProjectStage(project.id, selectedStage.stageNumber, transitionNote);
    setTransitionNote('');
    if (selectedStage.stageNumber < 12) {
      setSelectedStageNum(selectedStage.stageNumber + 1);
    }
  };

  const handleRevisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    returnStageForRevision(project.id, selectedStage.stageNumber, revisionReason);
    setRevisionOpen(false);
    setRevisionReason('');
  };

  const handlePostRemark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remarkInput.trim()) return;
    addWorkflowRemark(project.id, selectedStage.stageNumber, remarkInput);
    setRemarkInput('');
  };

  const handleDocFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const kb = Math.max(1, Math.round(file.size / 1024));
    setDocForm((s) => ({
      ...s,
      fileName: file.name,
      fileSize: kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
      title: s.title || file.name.replace(/\.[^.]+$/, ''),
    }));
  };

  const handleAttachDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.title.trim()) return;
    addWorkflowDocument(project.id, selectedStage.stageNumber, {
      title: docForm.title.trim(),
      fileName: docForm.fileName.trim() || `${docForm.title.toLowerCase().replace(/\s+/g, '_')}.pdf`,
      category: docForm.category,
      fileSize: docForm.fileSize,
    });
    setDocModalOpen(false);
    setDocForm({ title: '', fileName: '', category: 'Survey Map', fileSize: '920 KB' });
  };

  const openEditMeta = () => {
    setOfficerDraft(selectedStage.responsibleOfficer);
    setDueDraft(selectedStage.dueDate);
    setEditingMeta(true);
  };

  const saveEditMeta = (e: React.FormEvent) => {
    e.preventDefault();
    updateWorkflowStageMeta(project.id, selectedStage.stageNumber, officerDraft, dueDraft);
    setEditingMeta(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Acquisition Projects', to: '/app/projects' },
          { label: project.code },
        ]}
        title={project.title}
        description={`${project.code} · ${project.agency} · ${project.districts.join(', ')}, ${project.state}`}
        actions={
          <>
            <Link
              to="/app/projects"
              className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Projects
            </Link>
            <Link
              to={`/app/audit?project=${encodeURIComponent(project.code)}`}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0F6B5C] dark:text-[#4CC4AE] hover:bg-[#EFF5F3] dark:hover:bg-[#132926] whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5" />
              Audit History
            </Link>
            <button
              type="button"
              onClick={() => navigate('/app/map')}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338] whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5" />
              View on GIS Map
            </button>
          </>
        }
      />

      {/* Configurable Compliance Notice */}
      <div className="flex items-start sm:items-center gap-2.5 px-3.5 py-2 bg-[#F4F4F1] dark:bg-[#162231] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] text-[12px] text-[#475569] dark:text-[#9DA9B9]">
        <ShieldCheck className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE] shrink-0 mt-0.5 sm:mt-0" />
        <span>
          <strong className="font-semibold text-[#0B1524] dark:text-[#EDF1F5]">Configurable compliance note:</strong>{' '}
          {workflow.complianceProfile}. Mandatory stage gates shown here prevent skipping steps in
          this prototype workflow.
        </span>
      </div>

      {/* Unified hairline KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-px bg-[#0B1524]/8 dark:bg-slate-200/10 border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
        <div className="bg-white dark:bg-[#111A26] p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Project ID</p>
          <p className="font-mono-num text-[14px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1">
            {project.code}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">{project.sector}</p>
        </div>
        <div className="bg-white dark:bg-[#111A26] p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Location</p>
          <p className="text-[14px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1">
            {project.districts.join(', ')}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">{project.state}</p>
        </div>
        <div className="bg-white dark:bg-[#111A26] p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Land Area</p>
          <p className="font-mono-num text-[14px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tabular-nums">
            {project.areaAcquiredHa.toFixed(1)} / {project.areaRequiredHa.toFixed(1)} ha
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">
            {project.totalParcelsTarget} target parcels
          </p>
        </div>
        <div className="bg-white dark:bg-[#111A26] p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Budget (Demo)</p>
          <p className="font-mono-num text-[14px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tabular-nums">
            {formatINRFromCr(project.budgetDisbursedCr)}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">
            of {formatINRFromCr(project.budgetAllocatedCr)} allocated
          </p>
        </div>
        <div className="bg-white dark:bg-[#111A26] p-3.5 sm:p-4 col-span-2 md:col-span-1">
          <p className="text-[11px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Current Lifecycle</p>
          <p className="font-mono-num text-[14px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] mt-1 tabular-nums">
            {completedCount}/12 done ({lifecyclePct}%)
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Target {project.targetCompletion}</p>
        </div>
      </div>

      {/* Acquisition Purpose & Stakeholders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B] dark:text-[#8C99AB]">
            Acquisition Purpose &amp; Scope
          </p>
          <p className="text-[13.5px] leading-[1.65] text-[#334155] dark:text-[#C5D0DD] mt-2">
            {workflow.acquisitionPurpose}
          </p>
          <div className="mt-4 pt-3 border-t border-[#0B1524]/8 dark:border-slate-200/9 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-[#5F6875] dark:text-[#8F9CAE]">
            <span>
              Current Active Stage:{' '}
              <strong className="text-[#0B1524] dark:text-[#EDF1F5]">
                {String(currentStageObj.stageNumber).padStart(2, '0')}. {currentStageObj.title}
              </strong>
            </span>
            <span>
              Status:{' '}
              <StatusText
                label={STAGE_STATUS_META[currentStageObj.status].label}
                color={STAGE_STATUS_META[currentStageObj.status].color}
              />
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B] dark:text-[#8C99AB]">
            <Users className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
            Key Stakeholders ({workflow.stakeholders.length})
          </div>
          <ul className="mt-3 divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 text-[12.5px]">
            {workflow.stakeholders.map((stk) => (
              <li key={stk.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-[#0B1524] dark:text-[#EDF1F5] truncate">{stk.name}</p>
                  <p className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE] truncate">
                    {stk.role} · {stk.organization}
                  </p>
                </div>
                <span className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB] whitespace-nowrap shrink-0">
                  {stk.contactMasked}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Interactive 12-Stage Visual Workflow Timeline */}
      <section className="bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-[16px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] tracking-tight">
              12-Stage Land Acquisition Lifecycle
            </h2>
            <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">
              Select any stage to inspect officers, due dates, documents, remarks, and approvals.
              Mandatory stages cannot be skipped.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5F6875] dark:text-[#8F9CAE]">
            {(['completed', 'in_progress', 'pending_approval', 'revision_needed', 'pending'] as const).map(
              (key) => (
                <span key={key} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-[2px]"
                    style={{ backgroundColor: STAGE_STATUS_META[key].color }}
                  />
                  {STAGE_STATUS_META[key].label}
                </span>
              )
            )}
          </div>
        </div>

        {/* Scrollable Horizontal Stepper */}
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-12 min-w-[960px] gap-1.5">
            {workflow.stages.map((st) => {
              const meta = STAGE_STATUS_META[st.status];
              const isSelected = st.stageNumber === selectedStage.stageNumber;
              const isCurrent = st.stageNumber === workflow.currentStage;
              const due = getDueStatus(st.dueDate, st.status);

              return (
                <button
                  key={st.stageNumber}
                  type="button"
                  onClick={() => {
                    setSelectedStageNum(st.stageNumber);
                    setValidationError(null);
                  }}
                  className={`relative text-left p-2.5 rounded-[4px] border transition-all flex flex-col justify-between min-h-[96px] ${
                    isSelected
                      ? 'border-[#0B1524] dark:border-[#4CC4AE] bg-[#F7F7F4] dark:bg-[#162231] ring-1 ring-[#0B1524]/15'
                      : 'border-[#0B1524]/9 dark:border-slate-200/10 bg-white dark:bg-[#111A26] hover:border-[#0B1524]/25 dark:hover:border-slate-200/28 hover:bg-[#FAFAF8] dark:hover:bg-[#162231]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="font-mono-num text-[11px] font-semibold"
                      style={{ color: meta.color }}
                    >
                      {String(st.stageNumber).padStart(2, '0')}
                    </span>
                    <span className="flex items-center gap-1">
                      {st.approvalRequired && st.status !== 'completed' && (
                        <span title="Approval gate required">
                          <Lock className="w-3 h-3 text-[#B45309] dark:text-[#FBBF24]" aria-label="Approval required" />
                        </span>
                      )}
                      {st.status === 'completed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                      ) : due.tone === 'overdue' ? (
                        <span className="w-2 h-2 rounded-full bg-[#B91C1C]" title={due.label} />
                      ) : (
                        <span
                          className="w-2 h-2 rounded-[2px]"
                          style={{ backgroundColor: meta.color }}
                        />
                      )}
                    </span>
                  </div>

                  <p className="text-[11.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] leading-snug mt-2">
                    {st.shortTitle}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-1">
                    <span
                      className="text-[10px] font-medium truncate"
                      style={{ color: meta.color }}
                    >
                      {isCurrent ? 'Active' : meta.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Inline Mandatory Stage Skip Validation Alert */}
      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 px-4 py-3 bg-[#FEF2F2] dark:bg-[#2A161A] border border-[#B91C1C]/30 rounded-[6px] text-[13px] text-[#991B1B] dark:text-[#FCA5A5]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Workflow Gate Validation</p>
            <p className="mt-0.5">{validationError}</p>
          </div>
          <button
            type="button"
            onClick={() => setValidationError(null)}
            className="text-[12px] font-medium underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Active Stage Workspace + Activity History */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: Selected Stage Details, Transitions, Documents & Remarks */}
        <motion.div
          key={selectedStage.stageNumber}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="xl:col-span-8 space-y-4"
        >
          <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] p-5 sm:p-6 space-y-5">
            {/* Stage Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#0B1524]/8 dark:border-slate-200/9">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                  <span className="font-mono-num font-semibold text-[#0F6B5C] dark:text-[#4CC4AE]">
                    STAGE {String(selectedStage.stageNumber).padStart(2, '0')} OF 12
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">
                    ·
                  </span>
                  <StatusText
                    label={STAGE_STATUS_META[selectedStage.status].label}
                    color={STAGE_STATUS_META[selectedStage.status].color}
                  />
                  {selectedStage.mandatory && (
                    <>
                      <span className="text-[#CBD5E1]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#475569] dark:text-[#9DA9B9] font-medium">Mandatory Gate</span>
                    </>
                  )}
                  {selectedStage.approvalRequired && (
                    <>
                      <span className="text-[#CBD5E1]" aria-hidden="true">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#B45309] dark:text-[#FBBF24] font-medium">
                        <Lock className="w-3 h-3" />
                        Approval Required
                      </span>
                    </>
                  )}
                </div>
                <h3 className="font-display text-[20px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tracking-tight">
                  {selectedStage.title}
                </h3>
                <p className="text-[13px] text-[#475569] dark:text-[#9DA9B9] mt-1 leading-relaxed">
                  {selectedStage.description}
                </p>
              </div>
              {canManageWorkflow && (
                <button
                  type="button"
                  onClick={openEditMeta}
                  className="text-[12px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:underline whitespace-nowrap shrink-0"
                >
                  Edit Assignment
                </button>
              )}
            </div>

            {/* Officer, Department, Due Date & Approval Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12.5px]">
              <div className="p-3 bg-[#FAFAF8] dark:bg-[#141F2E] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px]">
                <p className="text-[11px] text-[#5F6875] dark:text-[#8F9CAE] inline-flex items-center gap-1">
                  <UserCheck className="w-3 h-3 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                  Responsible Officer
                </p>
                <p className="font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1">
                  {selectedStage.responsibleOfficer}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">{selectedStage.department}</p>
              </div>

              <div className="p-3 bg-[#FAFAF8] dark:bg-[#141F2E] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px]">
                <p className="text-[11px] text-[#5F6875] dark:text-[#8F9CAE] inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                  Due Date &amp; Status
                </p>
                <p className="font-mono-num font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1">
                  {selectedStage.dueDate}
                </p>
                <p
                  className={`text-[11px] font-medium inline-flex items-center gap-1 mt-0.5 ${
                    dueMeta.tone === 'overdue'
                      ? 'text-[#B91C1C] dark:text-[#F87171]'
                      : dueMeta.tone === 'due_soon'
                      ? 'text-[#B45309] dark:text-[#FBBF24]'
                      : dueMeta.tone === 'done'
                      ? 'text-[#0F6B5C] dark:text-[#4CC4AE]'
                      : 'text-[#64748B] dark:text-[#8C99AB]'
                  }`}
                >
                  {dueMeta.tone === 'overdue' && <Clock className="w-3 h-3" />}
                  {dueMeta.label}
                </p>
              </div>

              <div className="p-3 bg-[#FAFAF8] dark:bg-[#141F2E] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px]">
                <p className="text-[11px] text-[#5F6875] dark:text-[#8F9CAE] inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                  Sign-Off Record
                </p>
                <p className="font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 truncate">
                  {selectedStage.approvedBy
                    ? selectedStage.approvedBy
                    : selectedStage.completedDate
                    ? 'Completed (no gate)'
                    : 'Pending action'}
                </p>
                <p className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB]">
                  {selectedStage.approvedDate || selectedStage.completedDate || '—'}
                </p>
              </div>
            </div>

            {/* Transition & Approval Actions */}
            <div className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-3">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#64748B] dark:text-[#8C99AB]">
                Stage Actions &amp; Gate Control
              </p>

              {!canManageWorkflow ? (
                <p className="text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE] p-3 bg-[#FAFAF8] dark:bg-[#141F2E] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px]">
                  Viewing in <strong className="text-[#0B1524] dark:text-[#EDF1F5]">{role}</strong> demo mode. Switch to{' '}
                  <strong className="text-[#0B1524] dark:text-[#EDF1F5]">Government Admin</strong> or{' '}
                  <strong className="text-[#0B1524] dark:text-[#EDF1F5]">District LAO</strong> in the top bar to
                  advance, approve, or return workflow stages. You can still post remarks below.
                </p>
              ) : (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={transitionNote}
                    onChange={(e) => setTransitionNote(e.target.value)}
                    placeholder="Optional note to log with this stage transition or approval..."
                    className="w-full px-3 py-2 text-[13px] bg-[#FAFAF8] dark:bg-[#141F2E] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Case 1: Selected stage is pending approval */}
                    {selectedStage.status === 'pending_approval' && (
                      <>
                        <button
                          type="button"
                          onClick={handleApproveStage}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold bg-[#0F6B5C] text-white rounded-[4px] hover:bg-[#0B5448] transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve &amp; Advance
                        </button>
                        <button
                          type="button"
                          onClick={() => setRevisionOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-medium border border-[#B91C1C]/30 bg-[#FEF2F2] dark:bg-[#2A161A] text-[#991B1B] dark:text-[#FCA5A5] rounded-[4px] hover:bg-[#B91C1C] hover:text-white transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Return for Revision
                        </button>
                      </>
                    )}

                    {/* Case 2: Selected stage is the active stage (in_progress / revision_needed) */}
                    {selectedStage.stageNumber === workflow.currentStage &&
                      selectedStage.status !== 'completed' &&
                      selectedStage.status !== 'pending_approval' && (
                        <>
                          {selectedStage.approvalRequired && !selectedStage.approvedBy ? (
                            <>
                              <button
                                type="button"
                                onClick={handleRequestApproval}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold bg-[#B45309] text-white rounded-[4px] hover:bg-[#92400E] transition-colors"
                              >
                                <AlertCircle className="w-3.5 h-3.5" />
                                Request Approval
                              </button>
                              <button
                                type="button"
                                onClick={handleApproveStage}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold bg-[#0F6B5C] text-white rounded-[4px] hover:bg-[#0B5448] transition-colors"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve &amp; Complete
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={handleCompleteAndNext}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338] transition-colors"
                            >
                              {selectedStage.stageNumber === 12
                                ? 'Close Acquisition Project'
                                : 'Complete & Move to Next Stage'}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}

                    {/* Case 3: User selected a FUTURE stage — let them test mandatory skip validation! */}
                    {selectedStage.stageNumber > workflow.currentStage && (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleAdvanceToSelected}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px] font-semibold rounded-[4px] transition-colors ${
                            incompletePredecessors.length > 0 || currentNeedsApproval
                              ? 'bg-[#ECECE8] dark:bg-[#1E2E42] text-[#475569] dark:text-[#9DA9B9] hover:bg-[#E2E2DC]'
                              : 'bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] hover:bg-[#152338]'
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          Attempt Move to Stage{' '}
                          {String(selectedStage.stageNumber).padStart(2, '0')}
                        </button>
                        {(incompletePredecessors.length > 0 || currentNeedsApproval) && (
                          <span className="text-[11.5px] text-[#B45309] dark:text-[#FBBF24]">
                            Prior mandatory stage(s) must be completed first.
                          </span>
                        )}
                      </div>
                    )}

                    {/* Case 4: User selected an already completed stage */}
                    {selectedStage.status === 'completed' && (
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE]">
                        <CheckCircle2 className="w-4 h-4" />
                        Stage completed on {selectedStage.completedDate || 'record'}.
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Attached Stage Documents */}
            <div className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#64748B] dark:text-[#8C99AB] inline-flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                  Stage Documents ({selectedStage.documents.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setDocModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/14 dark:border-slate-200/16 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] transition-colors"
                >
                  <Upload className="w-3 h-3 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                  Attach Document
                </button>
              </div>

              {selectedStage.documents.length === 0 ? (
                <p className="text-[12.5px] text-[#64748B] dark:text-[#8C99AB] py-3 px-3.5 bg-[#FAFAF8] dark:bg-[#141F2E] border border-dashed border-[#0B1524]/14 dark:border-slate-200/16 rounded-[4px]">
                  No documents attached to Stage {String(selectedStage.stageNumber).padStart(2, '0')} yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {selectedStage.documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-[4px] border border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FAFAF8] dark:bg-[#141F2E] text-[12.5px]"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-[#0F6B5C] dark:text-[#4CC4AE] mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0B1524] dark:text-[#EDF1F5] truncate">{doc.title}</p>
                          <p className="text-[11px] text-[#5F6875] dark:text-[#8F9CAE] truncate">
                            {doc.category} · {doc.fileName} · {doc.uploadedBy}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB] whitespace-nowrap shrink-0">
                        {doc.fileSize}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Remarks & Comments */}
            <div className="pt-4 border-t border-[#0B1524]/8 dark:border-slate-200/9 space-y-3">
              <h4 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[#64748B] dark:text-[#8C99AB] inline-flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                Remarks &amp; Comments ({selectedStage.remarks.length})
              </h4>

              <form onSubmit={handlePostRemark} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={remarkInput}
                  onChange={(e) => setRemarkInput(e.target.value)}
                  placeholder={`Add a comment on Stage ${String(selectedStage.stageNumber).padStart(2, '0')}...`}
                  className="flex-1 px-3 py-2 text-[13px] bg-[#FAFAF8] dark:bg-[#141F2E] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-[12.5px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338] whitespace-nowrap"
                >
                  Post Remark
                </button>
              </form>

              {selectedStage.remarks.length === 0 ? (
                <p className="text-[12.5px] text-[#64748B] dark:text-[#8C99AB]">No remarks recorded on this stage yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {selectedStage.remarks.map((r) => (
                    <li
                      key={r.id}
                      className="p-3 rounded-[4px] border border-[#0B1524]/8 dark:border-slate-200/9 bg-white dark:bg-[#111A26] text-[12.5px]"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#5F6875] dark:text-[#8F9CAE]">
                        <span>
                          <strong className="text-[#0B1524] dark:text-[#EDF1F5] font-semibold">{r.author}</strong> ·{' '}
                          {r.roleLabel}
                        </span>
                        <span className="font-mono-num">{r.timestamp}</span>
                      </div>
                      <p className="text-[#334155] dark:text-[#C5D0DD] mt-1 leading-relaxed">{r.text}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Linked Land Parcels Table */}
          {linkedParcels.length > 0 && (
            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FAFAF8] dark:bg-[#141F2E] flex items-center justify-between">
                <h3 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                  Linked Land Parcels ({linkedParcels.length})
                </h3>
                <Link
                  to="/app/records"
                  className="text-[12px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:underline"
                >
                  View all records
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[#0B1524]/8 dark:border-slate-200/9 text-[11px] font-semibold text-[#5F6875] dark:text-[#8F9CAE] bg-[#FAFAF8] dark:bg-[#141F2E]">
                      <th className="py-2.5 px-4 whitespace-nowrap">Parcel ID</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">Owner / Village</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-right">Area</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
                    {linkedParcels.map((p) => (
                      <tr
                        key={p.id}
                        onClick={() => navigate(`/app/map?parcel=${p.id}`)}
                        className="hover:bg-[#F7F7F4] dark:hover:bg-[#182536] cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5] whitespace-nowrap">
                          {p.parcelCode}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span className="font-medium text-[#0B1524] dark:text-[#EDF1F5]">{p.ownerName}</span>{' '}
                          <span className="text-[#5F6875] dark:text-[#8F9CAE]">· {p.village}</span>
                        </td>
                        <td className="py-2.5 px-4 font-mono-num text-right text-[#0B1524] dark:text-[#EDF1F5] whitespace-nowrap">
                          {formatHectares(p.areaHectares)}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <StatusBadge
                            label={p.acquisitionStatus}
                            color={STATUS_COLORS[p.acquisitionStatus].stroke}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>

        {/* Right: Chronological Activity History */}
        <aside className="xl:col-span-4 bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] p-5 space-y-4">
          <div className="flex items-center gap-1.5 pb-3 border-b border-[#0B1524]/8 dark:border-slate-200/9">
            <History className="w-4 h-4 text-[#0F6B5C] dark:text-[#4CC4AE]" />
            <h3 className="font-display text-[15px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">Activity History</h3>
          </div>

          <ol className="space-y-4 max-h-[560px] overflow-y-auto pr-1">
            {workflow.history.map((item) => (
              <li key={item.id} className="relative pl-4 border-l border-[#0B1524]/15 dark:border-slate-200/16">
                <span className="w-1.5 h-1.5 rounded-[2px] bg-[#0F6B5C] absolute -left-[3.5px] top-1.5" />
                <p className="text-[12.5px] text-[#0B1524] dark:text-[#EDF1F5] leading-snug">{item.summary}</p>
                <p className="text-[11px] text-[#5F6875] dark:text-[#8F9CAE] mt-1 font-mono-num">
                  {item.actor} ({item.roleLabel}) · {item.timestamp}
                </p>
              </li>
            ))}
          </ol>
        </aside>
      </div>

      {/* Attach Document Modal */}
      <Modal
        open={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        title={`Attach Document — Stage ${String(selectedStage.stageNumber).padStart(2, '0')}`}
        subtitle="Metadata is saved locally in your browser session."
      >
        <form onSubmit={handleAttachDoc} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Select File (optional)
            </label>
            <input
              type="file"
              onChange={handleDocFileChange}
              className="w-full text-[13px] file:mr-3 file:py-2 file:px-3.5 file:rounded-[4px] file:border-0 file:bg-[#F1F1EE] file:text-[#0B1524] file:font-medium hover:file:bg-[#E6E6E1]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Document Title
            </label>
            <input
              type="text"
              value={docForm.title}
              onChange={(e) => setDocForm((s) => ({ ...s, title: e.target.value }))}
              placeholder="e.g. Signed Objection Hearing Minutes"
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              required
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Category</label>
            <select
              value={docForm.category}
              onChange={(e) =>
                setDocForm((s) => ({ ...s, category: e.target.value as DocumentCategory }))
              }
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
            >
              {DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setDocModalOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] dark:text-[#9DA9B9] rounded-[4px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338]"
            >
              Attach File
            </button>
          </div>
        </form>
      </Modal>

      {/* Return for Revision Modal */}
      <Modal
        open={revisionOpen}
        onClose={() => setRevisionOpen(false)}
        title="Return Stage for Revision"
        subtitle={`Stage ${String(selectedStage.stageNumber).padStart(2, '0')} · ${selectedStage.title}`}
      >
        <form onSubmit={handleRevisionSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Reason / Required Action
            </label>
            <textarea
              rows={3}
              value={revisionReason}
              onChange={(e) => setRevisionReason(e.target.value)}
              placeholder="Explain what needs correction or additional documentation."
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E] resize-none"
              required
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setRevisionOpen(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] dark:text-[#9DA9B9] rounded-[4px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#B91C1C] text-white rounded-[4px] hover:bg-[#991B1B]"
            >
              Return Stage
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Officer & Due Date Modal */}
      <Modal
        open={editingMeta}
        onClose={() => setEditingMeta(false)}
        title="Edit Stage Assignment"
        subtitle={`Stage ${String(selectedStage.stageNumber).padStart(2, '0')} · ${selectedStage.title}`}
      >
        <form onSubmit={saveEditMeta} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">
              Responsible Officer
            </label>
            <input
              type="text"
              value={officerDraft}
              onChange={(e) => setOfficerDraft(e.target.value)}
              className="w-full px-3 py-2 text-[13px] border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              required
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#334155] dark:text-[#C5D0DD] mb-1">Due Date</label>
            <input
              type="date"
              value={dueDraft}
              onChange={(e) => setDueDraft(e.target.value)}
              className="w-full px-3 py-2 text-[13px] font-mono-num border border-[#0B1524]/15 dark:border-slate-200/16 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E]"
              required
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setEditingMeta(false)}
              className="px-4 py-2 text-[13px] font-medium text-[#475569] dark:text-[#9DA9B9] rounded-[4px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-[13px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338]"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
