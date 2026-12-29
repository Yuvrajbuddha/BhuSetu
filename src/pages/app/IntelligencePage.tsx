import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  FileText,
  History,
  Loader2,
  MessageSquareWarning,
  Plus,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getDueStatus } from '../../data/workflowData';
import { getNormalizedPaymentStage, getOutstandingLakhs } from '../../utils/compensation';
import { ChartTooltip, PageHeader } from '../../components/shared/Primitives';
import { StatusBadge } from '../../components/shared/DataTable';
import {
  DocumentAnalysisResult,
  GrievanceClassificationResult,
  IntelligenceStatus,
  NLSearchResult,
  RiskAnalysisResult,
  SummaryResult,
  analyzeDocumentIntelligence,
  classifyGrievance,
  fetchIntelligenceStatus,
  generateSummary,
  runNaturalLanguageSearch,
  runRiskAnalysis,
} from '../../services/intelligenceApi';

type IntelTab = 'search' | 'document' | 'risk' | 'grievance' | 'summary';

interface ConversationThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    text: string;
    result?: NLSearchResult;
    error?: string;
    timestamp: string;
  }>;
}

const HISTORY_KEY = 'bhusetu_intel_threads_v1';

const SUGGESTED_QUERIES = [
  'Show acquisition projects pending in Lucknow district.',
  'Which projects have pending compensation?',
  'Show grievances awaiting resolution.',
  'List parcels with pending ownership verification.',
];

const RISK_META: Record<'critical' | 'high' | 'moderate' | 'low', { label: string; color: string }> = {
  critical: { label: 'Critical Attention', color: '#B91C1C' },
  high: { label: 'High Risk', color: '#B45309' },
  moderate: { label: 'Moderate', color: '#2563EB' },
  low: { label: 'Low Risk', color: '#0F6B5C' },
};

const URGENCY_COLOR: Record<'Critical' | 'High' | 'Medium' | 'Low', string> = {
  Critical: '#B91C1C',
  High: '#B45309',
  Medium: '#2563EB',
  Low: '#0F6B5C',
};

const TABS: { id: IntelTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'search', label: 'Ask & Search', icon: Search },
  { id: 'document', label: 'Document OCR', icon: FileSearch },
  { id: 'risk', label: 'Risk Intelligence', icon: AlertTriangle },
  { id: 'grievance', label: 'Grievance Classifier', icon: MessageSquareWarning },
  { id: 'summary', label: 'AI Summaries', icon: FileText },
];

function loadThreads(): ConversationThread[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export const IntelligencePage: React.FC = () => {
  const { isDark } = useTheme();
  const { user } = useAuth();
  const {
    parcels,
    projects,
    workflows,
    compensations,
    documents,
    grievances,
    verifications,
    pushToast,
  } = useBhuSetu();

  const [activeTab, setActiveTab] = useState<IntelTab>('search');
  const [status, setStatus] = useState<IntelligenceStatus | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // ── Tab 1: Natural Language Search + Conversation History ──────────────────
  const [threads, setThreads] = useState<ConversationThread[]>(loadThreads);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(() => loadThreads()[0]?.id ?? null);
  const [searchInput, setSearchInput] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(threads.slice(0, 12)));
    } catch {
      // ignore storage quota errors
    }
  }, [threads]);

  // Load AI backend status
  useEffect(() => {
    let alive = true;
    fetchIntelligenceStatus()
      .then((res) => {
        if (alive) setStatus(res);
      })
      .catch(() => {
        if (alive) {
          setStatus({
            configured: false,
            model: 'gemini-helium',
            mode: 'preview',
            notice: 'Unable to check AI service status. Showing workspace preview mode until connected.',
          });
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? null,
    [threads, activeThreadId]
  );

  // Compact grounded snapshot sent to NL search
  const workspaceSnapshot = useMemo(
    () => ({
      projects: projects.slice(0, 30).map((p) => {
        const wf = workflows.find((w) => w.projectId === p.id);
        const doneCount = wf ? wf.stages.filter((s) => s.status === 'completed').length : 0;
        const pct = wf ? Math.round((doneCount / wf.stages.length) * 100) : 0;
        return {
          id: p.id,
          code: p.code,
          title: p.title,
          districts: p.districts,
          status: p.status,
          stage: p.stage,
          progressPct: pct,
          budgetAllocatedCr: p.budgetAllocatedCr,
        };
      }),
      parcels: parcels.slice(0, 45).map((p) => ({
        id: p.id,
        parcelCode: p.parcelCode,
        khasraNumber: p.khasraNo,
        village: p.village,
        district: p.district,
        ownerName: p.ownerName,
        areaHectares: p.areaHectares,
        acquisitionStatus: p.acquisitionStatus,
        verificationStatus: p.verificationStatus,
      })),
      compensations: compensations.slice(0, 35).map((c) => ({
        id: c.id,
        parcelCode: c.parcelCode,
        ownerName: c.ownerName,
        district: c.district,
        paymentStatus: getNormalizedPaymentStage(c),
        approvedLakhs: c.approvedLakhs ?? c.totalAssessedLakhs,
        outstandingLakhs: getOutstandingLakhs(c),
      })),
      grievances: grievances.slice(0, 35).map((g) => ({
        id: g.id,
        subject: g.subject,
        category: g.category,
        priority: g.priority,
        status: g.status,
        district: g.district,
        parcelCode: g.parcelCode,
      })),
      verifications: verifications.slice(0, 30).map((v) => ({
        id: v.id,
        parcelCode: v.parcelCode,
        ownerName: v.ownerName,
        district: v.district,
        status: v.status,
      })),
      documents: documents.slice(0, 30).map((d) => ({
        id: d.id,
        title: d.title,
        category: d.category,
        status: d.status,
        parcelCode: d.parcelCode,
        district: d.district,
      })),
    }),
    [projects, workflows, parcels, compensations, grievances, verifications, documents]
  );

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  };

  const handleSendSearch = async (queryText?: string) => {
    const q = (queryText ?? searchInput).trim();
    if (!q || searchLoading) return;
    setSearchInput('');

    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const userMsg = { id: `u-${Date.now()}`, role: 'user' as const, text: q, timestamp: now };

    let targetId = activeThreadId;
    if (!targetId) {
      targetId = `th-${Date.now()}`;
      const newThread: ConversationThread = {
        id: targetId,
        title: q.slice(0, 48),
        updatedAt: now,
        messages: [userMsg],
      };
      setThreads((prev) => [newThread, ...prev].slice(0, 12));
      setActiveThreadId(targetId);
    } else {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetId ? { ...t, updatedAt: now, messages: [...t.messages, userMsg] } : t
        )
      );
    }

    const historyForApi = (activeThread?.messages ?? []).slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setSearchLoading(true);
    try {
      const result = await runNaturalLanguageSearch({
        query: q,
        history: historyForApi,
        context: workspaceSnapshot,
      });
      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant' as const,
        text: result.answer,
        result,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetId
            ? { ...t, updatedAt: assistantMsg.timestamp, messages: [...t.messages, assistantMsg] }
            : t
        )
      );
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Unable to complete search.';
      const errMsg = {
        id: `e-${Date.now()}`,
        role: 'assistant' as const,
        text: errText,
        error: errText,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetId ? { ...t, messages: [...t.messages, errMsg] } : t
        )
      );
    } finally {
      setSearchLoading(false);
      window.setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  };

  // ── Tab 2: Document Assistant (OCR + Officer Review) ───────────────────────
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docName, setDocName] = useState('');
  const [docCategory, setDocCategory] = useState('Khatauni Extract');
  const [docRawText, setDocRawText] = useState('');
  const [selectedParcelId, setSelectedParcelId] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docResult, setDocResult] = useState<DocumentAnalysisResult | null>(null);
  const [reviewedFields, setReviewedFields] = useState<Record<string, { value: string; checked: boolean }>>({});
  const [officerReviewRecorded, setOfficerReviewRecorded] = useState(false);

  const handleAnalyzeDoc = async () => {
    setDocError(null);
    setOfficerReviewRecorded(false);
    const refParcel = parcels.find((p) => p.id === selectedParcelId);
    const nameToUse = docName.trim() || docFile?.name || `${docCategory} Draft`;

    if (!docFile && docRawText.trim().length < 10) {
      setDocError('Upload a document file (PNG, JPG, PDF, or TXT) or paste text (at least 10 characters).');
      return;
    }

    setDocLoading(true);
    try {
      const res = await analyzeDocumentIntelligence({
        file: docFile,
        documentName: nameToUse,
        documentCategory: docCategory,
        rawText: docRawText.trim(),
        referenceParcel: refParcel
          ? {
              parcelCode: refParcel.parcelCode,
              khasraNumber: refParcel.khasraNo,
              ownerName: refParcel.ownerName,
              village: refParcel.village,
              district: refParcel.district,
              areaHectares: refParcel.areaHectares,
            }
          : undefined,
      });
      setDocResult(res);
      const initReview: Record<string, { value: string; checked: boolean }> = {};
      res.fields.forEach((f) => {
        initReview[f.key] = { value: f.value, checked: f.status === 'matched' };
      });
      setReviewedFields(initReview);
    } catch (err) {
      setDocError(err instanceof Error ? err.message : 'Document analysis failed.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleRecordOfficerReview = () => {
    const total = Object.keys(reviewedFields).length;
    const checked = Object.values(reviewedFields).filter((f) => f.checked).length;
    setOfficerReviewRecorded(true);
    pushToast(
      'Officer review note recorded',
      `${checked}/${total} suggested fields verified by ${user?.name ?? 'Officer'}. Official approval remains a separate statutory step.`,
      'success'
    );
  };

  // ── Tab 3: Acquisition Risk Intelligence ───────────────────────────────────
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskError, setRiskError] = useState<string | null>(null);
  const [riskResult, setRiskResult] = useState<RiskAnalysisResult | null>(null);

  const projectRiskPayload = useMemo(
    () =>
      projects.map((p) => {
        const wf = workflows.find((w) => w.projectId === p.id);
        const completed = wf ? wf.stages.filter((s) => s.status === 'completed').length : 0;
        const progressPct = wf ? Math.round((completed / wf.stages.length) * 100) : 0;
        const delayedStages = wf
          ? wf.stages.filter((s) => s.status !== 'completed' && getDueStatus(s.dueDate, s.status).tone === 'overdue').length
          : 0;
        const pendingApprovals = wf
          ? wf.stages.filter((s) => s.status === 'pending_approval').length
          : 0;
        const primaryDistrict = p.districts[0] ?? 'Lucknow';
        const districtParcels = parcels.filter((lp) => p.districts.includes(lp.district));
        const pendingVerifications = verifications.filter(
          (v) => p.districts.includes(v.district) && (v.status === 'Pending' || v.status === 'Clarification Needed')
        ).length;
        const openGrievances = grievances.filter(
          (g) => p.districts.includes(g.district) && g.status !== 'Resolved'
        ).length;
        const disputedParcels = districtParcels.filter((lp) => lp.acquisitionStatus === 'Disputed').length;
        const pendingCompensationLakhs = compensations
          .filter((c) => p.districts.includes(c.district))
          .reduce((sum, c) => sum + getOutstandingLakhs(c), 0);

        return {
          id: p.id,
          code: p.code,
          title: p.title,
          district: primaryDistrict,
          status: p.status,
          stage: p.stage,
          progressPct,
          delayedStages,
          pendingApprovals,
          pendingVerifications,
          openGrievances,
          disputedParcels,
          pendingCompensationLakhs: Number(pendingCompensationLakhs.toFixed(1)),
          targetCompletion: p.targetCompletion,
        };
      }),
    [projects, workflows, parcels, verifications, grievances, compensations]
  );

  const handleRunRisk = async () => {
    setRiskError(null);
    setRiskLoading(true);
    try {
      const res = await runRiskAnalysis(projectRiskPayload);
      setRiskResult(res);
    } catch (err) {
      setRiskError(err instanceof Error ? err.message : 'Risk analysis failed.');
    } finally {
      setRiskLoading(false);
    }
  };

  // ── Tab 4: Grievance Classification & Patterns ─────────────────────────────
  const [selectedGrievanceId, setSelectedGrievanceId] = useState('');
  const [grvSubject, setGrvSubject] = useState('');
  const [grvDesc, setGrvDesc] = useState('');
  const [grvParcel, setGrvParcel] = useState('');
  const [grvLoading, setGrvLoading] = useState(false);
  const [grvError, setGrvError] = useState<string | null>(null);
  const [grvResult, setGrvResult] = useState<GrievanceClassificationResult | null>(null);

  const grievancePatternBars = useMemo(() => {
    const map = new Map<string, number>();
    grievances.forEach((g) => map.set(g.category, (map.get(g.category) ?? 0) + 1));
    return Array.from(map.entries())
      .map(([category, count]) => ({
        name: category.length > 16 ? `${category.slice(0, 15)}…` : category,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [grievances]);

  const handlePickExistingGrievance = (id: string) => {
    setSelectedGrievanceId(id);
    const g = grievances.find((item) => item.id === id);
    if (!g) return;
    setGrvSubject(g.subject);
    setGrvDesc(g.description);
    setGrvParcel(g.parcelCode ?? '');
  };

  const handleClassifyGrievance = async () => {
    setGrvError(null);
    if (grvSubject.trim().length < 3 || grvDesc.trim().length < 5) {
      setGrvError('Select an existing grievance or enter a subject and description.');
      return;
    }
    setGrvLoading(true);
    try {
      const res = await classifyGrievance({
        subject: grvSubject.trim(),
        description: grvDesc.trim(),
        parcelCode: grvParcel.trim() || undefined,
        existingGrievances: grievances.slice(0, 40).map((g) => ({
          id: g.id,
          category: g.category,
          priority: g.priority,
          status: g.status,
          subject: g.subject,
        })),
      });
      setGrvResult(res);
    } catch (err) {
      setGrvError(err instanceof Error ? err.message : 'Classification failed.');
    } finally {
      setGrvLoading(false);
    }
  };

  // ── Tab 5: AI Summaries (Project / Document / District) ────────────────────
  const [summaryScope, setSummaryScope] = useState<'project' | 'document' | 'district'>('project');
  const [summaryTarget, setSummaryTarget] = useState<string>(() => projects[0]?.id ?? '');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryResult, setSummaryResult] = useState<SummaryResult | null>(null);

  const uniqueDistricts = useMemo(
    () => Array.from(new Set(parcels.map((p) => p.district))).sort(),
    [parcels]
  );

  useEffect(() => {
    if (summaryScope === 'project') setSummaryTarget(projects[0]?.id ?? '');
    else if (summaryScope === 'document') setSummaryTarget(documents[0]?.id ?? '');
    else setSummaryTarget(uniqueDistricts[0] ?? 'Lucknow');
  }, [summaryScope, projects, documents, uniqueDistricts]);

  const handleGenerateSummary = async () => {
    setSummaryError(null);
    setSummaryLoading(true);
    try {
      let targetLabel = summaryTarget;
      let data: Record<string, unknown> = {};

      if (summaryScope === 'project') {
        const p = projects.find((item) => item.id === summaryTarget) ?? projects[0];
        if (!p) throw new Error('No project available to summarize.');
        const wf = workflows.find((w) => w.projectId === p.id);
        const done = wf ? wf.stages.filter((s) => s.status === 'completed').length : 0;
        targetLabel = `${p.code} — ${p.title}`;
        data = {
          code: p.code,
          title: p.title,
          sector: p.sector,
          agency: p.agency,
          districts: p.districts,
          status: p.status,
          stage: p.stage,
          progressPct: wf ? Math.round((done / wf.stages.length) * 100) : 0,
          areaRequiredHa: p.areaRequiredHa,
          budgetAllocatedCr: p.budgetAllocatedCr,
          targetCompletion: p.targetCompletion,
          parcelCount: parcels.filter((lp) => p.districts.includes(lp.district)).length,
          openGrievances: grievances.filter((g) => p.districts.includes(g.district) && g.status !== 'Resolved').length,
          summary: p.summary,
        };
      } else if (summaryScope === 'document') {
        const d = documents.find((item) => item.id === summaryTarget) ?? documents[0];
        if (!d) throw new Error('No document available to summarize.');
        targetLabel = d.title;
        data = {
          id: d.id,
          title: d.title,
          category: d.category,
          status: d.status,
          parcelCode: d.parcelCode,
          district: d.district,
          uploadedBy: d.uploadedBy,
          uploadedAt: d.uploadedDate,
          fileSize: d.fileSize,
        };
      } else {
        const dist = summaryTarget || 'Lucknow';
        const dParcels = parcels.filter((lp) => lp.district === dist);
        const dProjects = projects.filter((pr) => pr.districts.includes(dist));
        const dComp = compensations.filter((c) => c.district === dist);
        const dGriev = grievances.filter((g) => g.district === dist);
        const pendingCompLakhs = dComp.reduce((acc, c) => acc + getOutstandingLakhs(c), 0);
        targetLabel = `${dist} District`;
        data = {
          district: dist,
          parcelCount: dParcels.length,
          projectCount: dProjects.length,
          disputedCount: dParcels.filter((p) => p.acquisitionStatus === 'Disputed').length,
          pendingVerifications: verifications.filter((v) => v.district === dist && v.status !== 'Verified').length,
          pendingCompLakhs: Number(pendingCompLakhs.toFixed(1)),
          openGrievances: dGriev.filter((g) => g.status !== 'Resolved').length,
        };
      }

      const res = await generateSummary({ scope: summaryScope, targetLabel, data });
      setSummaryResult(res);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : 'Summary generation failed.');
    } finally {
      setSummaryLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="BhuSetu Intelligence"
        description="AI-assisted document extraction, operational risk analysis, grievance triage, natural language search, and executive briefings."
        actions={
          <div
            className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[4px] border text-[11.5px] font-medium whitespace-nowrap ${
              status?.configured
                ? 'bg-[#F1F7F5] dark:bg-[#132926] border-[#0F6B5C]/25 dark:border-[#2EA68F]/35 text-[#0B5448] dark:text-[#5CD0BA]'
                : 'bg-[#FFFBEB] dark:bg-[#2A2213] border-[#B45309]/25 dark:border-[#FBBF24]/30 text-[#92400E] dark:text-[#FCD34D]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            {status?.configured ? `Live AI · ${status.model}` : 'Preview Mode · AI Not Configured'}
          </div>
        }
      />

      {/* Mandatory Human-in-the-Loop Governance Notice */}
      <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] px-4 py-2.5 flex items-start sm:items-center gap-2.5 text-[12px] text-[#3A4352] dark:text-[#B9C5D4]">
        <ShieldAlert className="w-4 h-4 text-[#0F6B5C] dark:text-[#4CC4AE] shrink-0 mt-0.5 sm:mt-0" />
        <p className="leading-[1.45]">
          <span className="font-semibold text-[#0B1524] dark:text-[#EDF1F5]">Suggestions only:</span>{' '}
          BhuSetu Intelligence never approves land ownership, determines legal entitlement, authorizes
          compensation, or issues statutory decisions. All outputs require review by an authorized officer.
        </p>
      </div>

      {/* Underline Tab Bar */}
      <div
        className="flex items-center gap-1 overflow-x-auto border-b border-[#0B1524]/9 dark:border-slate-200/10"
        role="tablist"
        aria-label="BhuSetu Intelligence modules"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`relative inline-flex items-center gap-1.5 px-3.5 py-2.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'text-[#0B1524] dark:text-[#EDF1F5]'
                  : 'text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#0F6B5C] dark:text-[#4CC4AE]' : ''}`} />
              {t.label}
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0F6B5C] dark:bg-[#2EA68F]" />
              )}
            </button>
          );
        })}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: NATURAL LANGUAGE SEARCH + CONVERSATION HISTORY                   */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'search' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Conversation History Sidebar */}
          <aside className="lg:col-span-3 bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] flex flex-col overflow-hidden max-h-[580px]">
            <div className="px-3.5 py-2.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5]">
                <History className="w-3.5 h-3.5 text-[#5F6875] dark:text-[#8F9CAE]" />
                History
              </span>
              <button
                type="button"
                onClick={() => setActiveThreadId(null)}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:underline"
              >
                <Plus className="w-3 h-3" />
                New
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
              {threads.length === 0 ? (
                <p className="p-4 text-[12px] text-[#5F6875] dark:text-[#8F9CAE] leading-relaxed">
                  Your past queries and matched record citations will appear here.
                </p>
              ) : (
                threads.map((th) => {
                  const selected = th.id === activeThreadId;
                  return (
                    <div
                      key={th.id}
                      className={`group flex items-start justify-between gap-2 px-3.5 py-2.5 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#F4F4F1] dark:bg-[#162231]'
                          : 'hover:bg-[#FAFAF8] dark:hover:bg-[#141F2E]'
                      }`}
                      onClick={() => setActiveThreadId(th.id)}
                    >
                      <div className="min-w-0">
                        <p className="text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate">
                          {th.title}
                        </p>
                        <p className="text-[11px] font-mono-num text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">
                          {th.messages.length} msg · {th.updatedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setThreads((prev) => prev.filter((item) => item.id !== th.id));
                          if (activeThreadId === th.id) setActiveThreadId(null);
                        }}
                        aria-label="Delete thread"
                        className="opacity-0 group-hover:opacity-100 p-1 text-[#7A8594] hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-opacity shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right: Main Query Console & Results Panel */}
          <section className="lg:col-span-9 bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] flex flex-col min-h-[520px] max-h-[680px]">
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {!activeThread || activeThread.messages.length === 0 ? (
                <div className="max-w-xl mx-auto py-8 text-center space-y-5">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                      Ask across your BhuSetu records
                    </h2>
                    <p className="text-[13px] text-[#5F6875] dark:text-[#8F9CAE] mt-1.5 leading-[1.55]">
                      Query active projects, compensation balances, verification queues, and citizen
                      grievances in plain English. Every response cites matched record references.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                    {SUGGESTED_QUERIES.map((sq) => (
                      <button
                        key={sq}
                        type="button"
                        onClick={() => handleSendSearch(sq)}
                        className="p-3 rounded-[4px] border border-[#0B1524]/10 dark:border-slate-200/12 bg-[#FAFAF8] dark:bg-[#141F2E] hover:border-[#0F6B5C] dark:hover:border-[#2EA68F] text-[12.5px] text-[#1F2733] dark:text-[#CBD5E1] transition-colors flex items-start justify-between gap-2"
                      >
                        <span className="leading-snug">{sq}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#7A8594] shrink-0 mt-0.5" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeThread.messages.map((msg) => (
                  <div key={msg.id} className={msg.role === 'user' ? 'flex justify-end' : 'space-y-3'}>
                    {msg.role === 'user' ? (
                      <div className="max-w-xl px-3.5 py-2 rounded-[6px] bg-[#0B1524] dark:bg-[#1B2D42] text-white text-[13px] leading-relaxed">
                        {msg.text}
                      </div>
                    ) : msg.error ? (
                      <div className="p-3.5 rounded-[6px] border border-[#B91C1C]/25 bg-[#FEF2F2] dark:bg-[#2A161A] text-[12.5px] text-[#991B1B] dark:text-[#FCA5A5] flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{msg.error}</span>
                      </div>
                    ) : (
                      <div className="border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] overflow-hidden bg-[#FBFBFA] dark:bg-[#141F2E]">
                        <div className="px-4 py-2 border-b border-[#0B1524]/7 dark:border-slate-200/8 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE]">
                            {msg.result?.mode === 'live'
                              ? 'Suggested Answer · Live AI'
                              : 'Suggested Preview · AI Not Configured'}
                          </span>
                          <span className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
                            {msg.timestamp}
                          </span>
                        </div>
                        <div className="p-4 space-y-3.5">
                          <p className="text-[13px] text-[#1F2733] dark:text-[#CBD5E1] leading-[1.6]">
                            {msg.text}
                          </p>

                          {msg.result && msg.result.results.length > 0 && (
                            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
                              {msg.result.results.map((item) => (
                                <Link
                                  key={`${item.entityType}-${item.id}`}
                                  to={item.link}
                                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#FAFAF8] dark:hover:bg-[#162231] transition-colors"
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 text-[11px] text-[#7A8594] dark:text-[#7D8A9E] font-mono-num">
                                      <span className="uppercase">{item.entityType}</span>
                                      <span>·</span>
                                      <span>{item.id}</span>
                                      <span>·</span>
                                      <span>{item.district}</span>
                                    </div>
                                    <p className="text-[12.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate mt-0.5">
                                      {item.title}
                                    </p>
                                    <p className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE] truncate">
                                      {item.subtitle}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <StatusBadge label={item.status} color="#0F6B5C" />
                                    <ArrowUpRight className="w-3.5 h-3.5 text-[#7A8594]" />
                                  </div>
                                </Link>
                              ))}
                            </div>
                          )}

                          {msg.result && msg.result.sourceRefs.length > 0 && (
                            <div className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">
                              <span className="font-medium text-[#3A4352] dark:text-[#B9C5D4]">
                                Sources:{' '}
                              </span>
                              <span className="font-mono-num">
                                {msg.result.sourceRefs.join(' · ')}
                              </span>
                            </div>
                          )}

                          {msg.result && msg.result.followUpSuggestions.length > 0 && (
                            <div className="pt-2 border-t border-[#0B1524]/7 dark:border-slate-200/8 flex flex-wrap gap-2">
                              {msg.result.followUpSuggestions.slice(0, 3).map((fu) => (
                                <button
                                  key={fu}
                                  type="button"
                                  onClick={() => handleSendSearch(fu)}
                                  className="text-[11.5px] text-[#0F6B5C] dark:text-[#4CC4AE] hover:underline"
                                >
                                  “{fu}”
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}

              {searchLoading && (
                <div className="flex items-center gap-2 text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0F6B5C] dark:text-[#4CC4AE]" />
                  Searching workspace records…
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendSearch();
              }}
              className="p-3.5 border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] flex items-center gap-2"
            >
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Ask e.g. “Show acquisition projects pending in Lucknow district.”"
                className="ds-input flex-1 h-9"
              />
              <button
                type="submit"
                disabled={searchLoading || !searchInput.trim()}
                className="ds-btn ds-btn-primary h-9 px-4"
              >
                <Send className="w-3.5 h-3.5" />
                Ask
              </button>
            </form>
          </section>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: AI DOCUMENT ASSISTANT (OCR + DISCREPANCIES + OFFICER REVIEW)     */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'document' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Upload & Parameters */}
          <section className="lg:col-span-5 ds-card p-5 space-y-4">
            <div>
              <h2 className="ds-h2">Upload Land Document</h2>
              <p className="ds-meta mt-0.5">
                Supports PNG, JPG, WEBP, PDF, or TXT (max 8 MB) for OCR extraction and missing-field checks.
              </p>
            </div>

            <label className="block border border-dashed border-[#0B1524]/18 dark:border-slate-200/20 rounded-[6px] p-4 text-center cursor-pointer hover:border-[#0F6B5C] dark:hover:border-[#2EA68F] bg-[#FAFAF8] dark:bg-[#141F2E] transition-colors">
              <Upload className="w-4 h-4 text-[#0F6B5C] dark:text-[#4CC4AE] mx-auto mb-1.5" />
              <span className="block text-[12.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5]">
                {docFile ? docFile.name : 'Choose a scanned land document'}
              </span>
              <span className="block text-[11px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">
                {docFile ? `${(docFile.size / 1024).toFixed(1)} KB` : 'Click to browse files'}
              </span>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf,.txt"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setDocFile(f);
                  if (f && !docName) setDocName(f.name);
                }}
                className="sr-only"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="ds-label">Document Title</label>
                <input
                  type="text"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="e.g. Khatauni Plot 412"
                  className="ds-input"
                />
              </div>
              <div>
                <label className="ds-label">Document Category</label>
                <select
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value)}
                  className="ds-select"
                >
                  {[
                    'Khatauni Extract',
                    'Khasra Record',
                    'Survey Map',
                    'Section 11 Notice',
                    'Section 19 Notice',
                    'Consent Form',
                    'Award Order',
                    'Bank Mandate',
                  ].map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="ds-label">Reference Land Parcel (optional cross-check)</label>
              <select
                value={selectedParcelId}
                onChange={(e) => setSelectedParcelId(e.target.value)}
                className="ds-select"
              >
                <option value="">None — inspect document standalone</option>
                {parcels.slice(0, 30).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.parcelCode} · {p.ownerName} ({p.village}, {p.areaHectares} ha)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="ds-label">Or paste extracted / typed document text</label>
              <textarea
                rows={4}
                value={docRawText}
                onChange={(e) => setDocRawText(e.target.value)}
                placeholder="Paste notice text, Khatauni lines, or award notes…"
                className="ds-textarea"
              />
            </div>

            {docError && (
              <div className="p-3 rounded-[4px] border border-[#B91C1C]/25 bg-[#FEF2F2] dark:bg-[#2A161A] text-[12px] text-[#991B1B] dark:text-[#FCA5A5]">
                {docError}
              </div>
            )}

            <button
              type="button"
              onClick={handleAnalyzeDoc}
              disabled={docLoading}
              className="ds-btn ds-btn-primary w-full h-9"
            >
              {docLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileSearch className="w-3.5 h-3.5" />}
              {docLoading ? 'Extracting & Checking…' : 'Analyze Document'}
            </button>
          </section>

          {/* Officer Review Results Panel */}
          <section className="lg:col-span-7 ds-card p-5 space-y-5">
            {!docResult ? (
              <div className="py-12 text-center">
                <FileSearch className="w-5 h-5 text-[#939BA6] mx-auto mb-2.5" />
                <p className="ds-h3">No document analyzed yet</p>
                <p className="ds-meta mt-1 max-w-md mx-auto">
                  Upload a land document or paste text to inspect OCR output, flagged missing fields,
                  discrepancies, and an editable officer review checklist.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#0B1524]/8 dark:border-slate-200/9">
                  <div>
                    <p className="text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE]">
                      {docResult.mode === 'live'
                        ? 'OCR Suggestions · Live AI'
                        : 'Suggested Preview · AI Not Configured'}
                    </p>
                    <h3 className="ds-h2 mt-0.5">Extracted Findings for Officer Review</h3>
                    <p className="text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE] mt-1 leading-relaxed">
                      {docResult.summary}
                    </p>
                  </div>
                  {officerReviewRecorded ? (
                    <StatusBadge label="Officer Reviewed" color="#0F6B5C" />
                  ) : (
                    <StatusBadge label="Pending Officer Review" color="#B45309" />
                  )}
                </div>

                {/* Editable Extracted Fields */}
                <div className="space-y-2">
                  <h4 className="ds-h3">Extracted Fields (editable before recording review)</h4>
                  <div className="border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[4px] divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
                    {docResult.fields.map((f) => {
                      const state = reviewedFields[f.key] ?? { value: f.value, checked: false };
                      return (
                        <div key={f.key} className="p-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
                          <label className="inline-flex items-center gap-2 min-w-[175px] shrink-0 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={state.checked}
                              onChange={(e) =>
                                setReviewedFields((prev) => ({
                                  ...prev,
                                  [f.key]: { ...state, checked: e.target.checked },
                                }))
                              }
                              className="w-3.5 h-3.5 accent-[#0F6B5C] rounded-[2px]"
                            />
                            <span className="text-[12px] font-medium text-[#3A4352] dark:text-[#B9C5D4]">
                              {f.key}
                            </span>
                          </label>
                          <input
                            type="text"
                            value={state.value}
                            onChange={(e) =>
                              setReviewedFields((prev) => ({
                                ...prev,
                                [f.key]: { ...state, value: e.target.value },
                              }))
                            }
                            className="ds-input h-8 flex-1 text-[12px]"
                          />
                          <StatusBadge
                            label={f.status === 'matched' ? 'Matched' : f.status === 'missing' ? 'Missing' : 'Review'}
                            color={f.status === 'matched' ? '#0F6B5C' : f.status === 'missing' ? '#B91C1C' : '#B45309'}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Missing Fields & Discrepancies */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="p-3.5 rounded-[4px] border border-[#B91C1C]/20 bg-[#FEF2F2]/60 dark:bg-[#2A161A]/60 space-y-2">
                    <h4 className="text-[12px] font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                      Flagged Missing Fields ({docResult.missingFields.length})
                    </h4>
                    <ul className="space-y-1 text-[12px] text-[#3A4352] dark:text-[#CBD5E1]">
                      {docResult.missingFields.map((m) => (
                        <li key={m}>· {m}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3.5 rounded-[4px] border border-[#B45309]/25 bg-[#FFFBEB]/60 dark:bg-[#2A2213]/60 space-y-2">
                    <h4 className="text-[12px] font-semibold text-[#92400E] dark:text-[#FCD34D]">
                      Possible Discrepancies ({docResult.discrepancies.length})
                    </h4>
                    <div className="space-y-2">
                      {docResult.discrepancies.map((d, idx) => (
                        <div key={`${d.field}-${idx}`} className="text-[12px] text-[#3A4352] dark:text-[#CBD5E1]">
                          <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5]">{d.field}</p>
                          <p className="mt-0.5 leading-snug">{d.finding}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* OCR Transcript */}
                <div className="space-y-1.5">
                  <h4 className="ds-h3">Extracted Text Transcript</h4>
                  <pre className="p-3 rounded-[4px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 font-mono-num text-[11.5px] text-[#3A4352] dark:text-[#CBD5E1] whitespace-pre-wrap max-h-44 overflow-y-auto leading-relaxed">
                    {docResult.extractedText}
                  </pre>
                </div>

                {/* Officer Review Action */}
                <div className="pt-3 border-t border-[#0B1524]/8 dark:border-slate-200/9 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">
                    Recording a review does not approve ownership or statutory entitlement.
                  </span>
                  <button
                    type="button"
                    onClick={handleRecordOfficerReview}
                    className="ds-btn ds-btn-accent"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {officerReviewRecorded ? 'Update Officer Review Note' : 'Record Officer Review'}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: ACQUISITION RISK INTELLIGENCE                                    */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'risk' && (
        <div className="space-y-4">
          <div className="ds-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="ds-h2">Acquisition Risk &amp; Bottleneck Scan</h2>
              <p className="ds-meta mt-0.5">
                Analyzes {projects.length} active projects, overdue workflow stages, pending ownership
                verifications, disputes, and compensation backlogs.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunRisk}
              disabled={riskLoading}
              className="ds-btn ds-btn-primary h-9 px-4"
            >
              {riskLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              {riskLoading ? 'Analyzing…' : riskResult ? 'Re-run Risk Scan' : 'Run Risk Analysis'}
            </button>
          </div>

          {riskError && (
            <div className="p-3.5 rounded-[6px] border border-[#B91C1C]/25 bg-[#FEF2F2] dark:bg-[#2A161A] text-[12.5px] text-[#991B1B] dark:text-[#FCA5A5]">
              {riskError}
            </div>
          )}

          {riskResult && (
            <>
              <div className="ds-card px-5 py-3.5 text-[13px] text-[#1F2733] dark:text-[#CBD5E1] flex flex-wrap items-center justify-between gap-3">
                <p>{riskResult.overview}</p>
                <span className="text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE]">
                  {riskResult.mode === 'live' ? 'Live AI Suggestions' : 'Structured Preview'}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {riskResult.items.map((item) => {
                  const meta = RISK_META[item.riskLevel] ?? RISK_META.moderate;
                  return (
                    <article key={item.projectId} className="ds-card p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
                            {item.projectCode} · {item.district}
                          </p>
                          <h3 className="ds-h3 mt-0.5 truncate">{item.title}</h3>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-num text-[12px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                            {item.score}/100
                          </span>
                          <StatusBadge label={meta.label} color={meta.color} />
                        </div>
                      </div>

                      <p className="text-[12.5px] text-[#3A4352] dark:text-[#CBD5E1] leading-[1.5]">
                        {item.explanation}
                      </p>

                      <ul className="space-y-1 text-[12px] text-[#5F6875] dark:text-[#8F9CAE]">
                        {item.bottlenecks.map((b) => (
                          <li key={b}>· {b}</li>
                        ))}
                      </ul>

                      <div className="pt-3 border-t border-[#0B1524]/8 dark:border-slate-200/9 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <span className="text-[#3A4352] dark:text-[#B9C5D4] truncate max-w-[340px]">
                          Suggested review: {item.recommendedReviewAction}
                        </span>
                        <Link
                          to={`/app/projects/${item.projectId}`}
                          className="inline-flex items-center gap-1 font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:underline shrink-0"
                        >
                          Open project
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 4: INTELLIGENT GRIEVANCE CLASSIFICATION                             */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'grievance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <section className="lg:col-span-5 ds-card p-5 space-y-4">
            <div>
              <h2 className="ds-h2">Classify Citizen Grievance</h2>
              <p className="ds-meta mt-0.5">
                Suggests category, urgency level, and routing department for officer triage.
              </p>
            </div>

            <div>
              <label className="ds-label">Select Existing Grievance (optional)</label>
              <select
                value={selectedGrievanceId}
                onChange={(e) => handlePickExistingGrievance(e.target.value)}
                className="ds-select"
              >
                <option value="">Draft or paste new grievance</option>
                {grievances.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.id} · {g.subject} ({g.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="ds-label">Subject</label>
              <input
                type="text"
                value={grvSubject}
                onChange={(e) => setGrvSubject(e.target.value)}
                placeholder="e.g. Delayed compensation tranche for Khasra 214"
                className="ds-input"
              />
            </div>

            <div>
              <label className="ds-label">Parcel Code (optional)</label>
              <input
                type="text"
                value={grvParcel}
                onChange={(e) => setGrvParcel(e.target.value)}
                placeholder="e.g. UP-LKO-1042"
                className="ds-input font-mono-num"
              />
            </div>

            <div>
              <label className="ds-label">Description</label>
              <textarea
                rows={4}
                value={grvDesc}
                onChange={(e) => setGrvDesc(e.target.value)}
                placeholder="Describe the citizen's concern…"
                className="ds-textarea"
              />
            </div>

            {grvError && (
              <div className="p-3 rounded-[4px] border border-[#B91C1C]/25 bg-[#FEF2F2] dark:bg-[#2A161A] text-[12px] text-[#991B1B] dark:text-[#FCA5A5]">
                {grvError}
              </div>
            )}

            <button
              type="button"
              onClick={handleClassifyGrievance}
              disabled={grvLoading}
              className="ds-btn ds-btn-primary w-full h-9"
            >
              {grvLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageSquareWarning className="w-3.5 h-3.5" />}
              {grvLoading ? 'Classifying…' : 'Suggest Classification'}
            </button>
          </section>

          <div className="lg:col-span-7 space-y-4">
            {grvResult && (
              <section className="ds-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#0B1524]/8 dark:border-slate-200/9">
                  <h3 className="ds-h2">Suggested Routing &amp; Triage</h3>
                  <StatusBadge label={`${grvResult.urgency} Urgency`} color={URGENCY_COLOR[grvResult.urgency]} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
                  <div className="p-3 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E] border border-[#0B1524]/7 dark:border-slate-200/8">
                    <p className="text-[11px] text-[#5F6875] dark:text-[#8F9CAE]">Suggested Category</p>
                    <p className="font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                      {grvResult.suggestedCategory}
                    </p>
                  </div>
                  <div className="p-3 rounded-[4px] bg-[#FAFAF8] dark:bg-[#141F2E] border border-[#0B1524]/7 dark:border-slate-200/8">
                    <p className="text-[11px] text-[#5F6875] dark:text-[#8F9CAE]">Suggested Department</p>
                    <p className="font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-0.5">
                      {grvResult.suggestedDepartment}
                    </p>
                  </div>
                </div>

                <p className="text-[12.5px] text-[#3A4352] dark:text-[#CBD5E1] leading-[1.55]">
                  {grvResult.reasoning}
                </p>

                <div className="p-3.5 rounded-[4px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-medium text-[#3A4352] dark:text-[#B9C5D4]">
                      Suggested Draft Acknowledgment (requires officer edit/approval)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(grvResult.suggestedResponseDraft, 'grv-draft')}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE]"
                    >
                      {copiedId === 'grv-draft' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedId === 'grv-draft' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[12.5px] text-[#1F2733] dark:text-[#CBD5E1] leading-relaxed">
                    {grvResult.suggestedResponseDraft}
                  </p>
                </div>
              </section>
            )}

            {/* Pattern Tracking Chart */}
            <section className="ds-card p-5 space-y-3">
              <div>
                <h3 className="ds-h3">Tracked Grievance Category Patterns</h3>
                <p className="ds-meta mt-0.5">
                  Volume distribution across {grievances.length} logged grievance records.
                </p>
              </div>
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={grievancePatternBars} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? 'rgba(226,232,240,0.08)' : 'rgba(11,21,36,0.06)'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: isDark ? '#8F9CAE' : '#5F6875' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: isDark ? '#8F9CAE' : '#5F6875' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<ChartTooltip unit="cases" />}
                      cursor={{ fill: isDark ? 'rgba(226,232,240,0.05)' : '#F4F4F1' }}
                    />
                    <Bar
                      dataKey="count"
                      name="Grievances"
                      fill={isDark ? '#2EA68F' : '#0F6B5C'}
                      radius={[3, 3, 0, 0]}
                      maxBarSize={40}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {/* TAB 5: AI SUMMARIES (PROJECT / DOCUMENT / DISTRICT)                     */}
      {/* ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'summary' && (
        <div className="space-y-4">
          <div className="ds-card p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-end gap-3">
              <div>
                <label className="ds-label">Summary Scope</label>
                <div className="flex items-center gap-0.5 p-0.5 bg-[#F4F4F1] dark:bg-[#162231] border border-[#0B1524]/8 dark:border-slate-200/10 rounded-[4px] h-9">
                  {(['project', 'document', 'district'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSummaryScope(s)}
                      className={`h-full px-3 text-[12px] font-medium rounded-[3px] capitalize transition-colors ${
                        summaryScope === s
                          ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5]'
                          : 'text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <label className="ds-label">Target {summaryScope}</label>
                <select
                  value={summaryTarget}
                  onChange={(e) => setSummaryTarget(e.target.value)}
                  className="ds-select"
                >
                  {summaryScope === 'project' &&
                    projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.title}
                      </option>
                    ))}
                  {summaryScope === 'document' &&
                    documents.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title} ({d.category})
                      </option>
                    ))}
                  {summaryScope === 'district' &&
                    uniqueDistricts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist} District
                      </option>
                    ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleGenerateSummary}
                disabled={summaryLoading}
                className="ds-btn ds-btn-primary h-9 px-4"
              >
                {summaryLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                {summaryLoading ? 'Generating…' : 'Generate Summary'}
              </button>
            </div>

            {summaryError && (
              <div className="p-3 rounded-[4px] border border-[#B91C1C]/25 bg-[#FEF2F2] dark:bg-[#2A161A] text-[12px] text-[#991B1B] dark:text-[#FCA5A5]">
                {summaryError}
              </div>
            )}
          </div>

          {summaryResult && (
            <article className="ds-card p-6 space-y-5 max-w-4xl">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#0B1524]/8 dark:border-slate-200/9">
                <div>
                  <p className="text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE]">
                    {summaryResult.mode === 'live'
                      ? 'Suggested Briefing · Live AI'
                      : 'Suggested Preview · AI Not Configured'}
                  </p>
                  <h3 className="font-display text-[18px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1">
                    {summaryResult.headline}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `${summaryResult.headline}\n\n${summaryResult.executiveSummary}\n\nKey Findings:\n${summaryResult.keyFindings.map((k) => `- ${k}`).join('\n')}\n\nFor Review:\n${summaryResult.actionItemsForReview.map((a) => `- ${a}`).join('\n')}`,
                      'summary-copy'
                    )
                  }
                  className="ds-btn ds-btn-secondary"
                >
                  {copiedId === 'summary-copy' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === 'summary-copy' ? 'Copied' : 'Copy briefing'}
                </button>
              </div>

              <p className="text-[13.5px] text-[#1F2733] dark:text-[#CBD5E1] leading-[1.65]">
                {summaryResult.executiveSummary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <h4 className="ds-h3">Key Findings</h4>
                  <ul className="space-y-1.5 text-[12.5px] text-[#3A4352] dark:text-[#CBD5E1]">
                    {summaryResult.keyFindings.map((k) => (
                      <li key={k} className="leading-snug">· {k}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="ds-h3">Suggested Items for Officer Review</h4>
                  <ul className="space-y-1.5 text-[12.5px] text-[#3A4352] dark:text-[#CBD5E1]">
                    {summaryResult.actionItemsForReview.map((a) => (
                      <li key={a} className="leading-snug">· {a}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {summaryResult.sourceRefs.length > 0 && (
                <p className="pt-3 border-t border-[#0B1524]/8 dark:border-slate-200/9 text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">
                  <span className="font-medium text-[#3A4352] dark:text-[#B9C5D4]">Sources: </span>
                  <span className="font-mono-num">{summaryResult.sourceRefs.join(' · ')}</span>
                </p>
              )}
            </article>
          )}
        </div>
      )}
    </div>
  );
};
