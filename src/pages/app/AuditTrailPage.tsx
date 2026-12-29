import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  Filter,
  Lock,
  RotateCcw,
  Search,
  ShieldCheck,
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
import {
  AUDIT_CATEGORY_META,
  DEMO_AUDIT_RECORDS,
  type AuditRecord,
} from '../../data/auditDemoData';
import type { AuditCategory, UserRole } from '../../shared/types';
import { useAuth, PORTAL_BY_ROLE } from '../../context/AuthContext';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { useTheme } from '../../context/ThemeContext';
import { downloadCSV } from '../../utils/format';
import {
  ChartTooltip,
  Drawer,
  EmptyState,
  PageHeader,
} from '../../components/shared/Primitives';
import {
  DataTable,
  DataTableColumn,
  RowActionItem,
  StatusBadge,
} from '../../components/shared/DataTable';

type AuditViewTab = 'timeline' | 'logs' | 'status' | 'documents';

function formatTimestamp(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: iso.slice(0, 10), time: '' };
  return {
    date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
  };
}

function safeIsoTimestamp(value: string): string {
  if (!value) return new Date().toISOString();
  const normalized = value.includes('T') ? value : value.replace(' ', 'T');
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

const DiffChips: React.FC<{
  previousValue: AuditRecord['previousValue'];
  updatedValue: AuditRecord['updatedValue'];
}> = ({ previousValue, updatedValue }) => {
  const keys = Array.from(
    new Set([
      ...Object.keys(previousValue ?? {}),
      ...Object.keys(updatedValue ?? {}),
    ])
  ).slice(0, 3);

  if (keys.length === 0) return <span className="text-[12px] text-[#7A8594] dark:text-[#7D8A9E]">—</span>;

  return (
    <div className="space-y-1">
      {keys.map((key) => {
        const before = previousValue ? previousValue[key] : null;
        const after = updatedValue ? updatedValue[key] : null;
        const beforeText = before === null || before === undefined ? 'None' : String(before);
        const afterText = after === null || after === undefined ? 'None' : String(after);
        return (
          <div key={key} className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            <span className="font-mono-num text-[#64748B] dark:text-[#8C99AB]">{key}:</span>
            <span className="px-1.5 py-0.5 rounded-[3px] bg-[#FEF2F2] dark:bg-[#2A161A] text-[#991B1B] dark:text-[#FCA5A5] line-through decoration-[#991B1B]/50">
              {beforeText}
            </span>
            <ArrowRight className="w-3 h-3 text-[#94A3B8] shrink-0" />
            <span className="px-1.5 py-0.5 rounded-[3px] bg-[#EFF5F3] dark:bg-[#132926] text-[#0B5448] dark:text-[#5CD0BA] font-medium">
              {afterText}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const AuditTrailPage: React.FC = () => {
  const { isDark } = useTheme();
  const { user } = useAuth();
  const { activities, parcels, projects, role, pushToast } = useBhuSetu();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeRole: UserRole = user?.role ?? role;
  const activeUserName = user?.name ?? 'Ramesh Chandra Verma';

  const [tab, setTab] = useState<AuditViewTab>('timeline');
  const [query, setQuery] = useState('');
  const [actorFilter, setActorFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [projectFilter, setProjectFilter] = useState(() => searchParams.get('project') || 'all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AuditCategory>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [selected, setSelected] = useState<AuditRecord | null>(null);

  // Combine rich demonstration records with live workspace session activities
  const combinedRecords = useMemo<AuditRecord[]>(() => {
    const parcelByCode = new Map(parcels.map((p) => [p.parcelCode, p]));
    const projectById = new Map(projects.map((pr) => [pr.id, pr]));

    const liveMapped: AuditRecord[] = activities.slice(0, 12).map((act, idx) => {
      const lower = `${act.action} ${act.detail}`.toLowerCase();
      const cat: AuditCategory = lower.includes('doc')
        ? 'document_update'
        : lower.includes('disburs') || lower.includes('comp') || lower.includes('award')
        ? 'compensation'
        : lower.includes('verif') || lower.includes('disput')
        ? 'verification'
        : lower.includes('griev')
        ? 'grievance'
        : lower.includes('stage') || lower.includes('project') || lower.includes('corridor')
        ? 'project_workflow'
        : 'status_change';

      const matchedParcel = act.parcelCode ? parcelByCode.get(act.parcelCode) : undefined;
      const matchedProject = matchedParcel
        ? projectById.get(matchedParcel.projectId)
        : projects.find((pr) => pr.districts.includes(act.district));

      return {
        id: `ACT-${act.id}-${idx}`,
        userId: `USR-DEMO-${act.actor.slice(0, 3).toUpperCase()}`,
        actorName: act.actor,
        actorEmail: `${act.actor.toLowerCase().replace(/\s+/g, '.')}@bhusetu.demo.in`,
        actorRole:
          act.roleLabel.toLowerCase().includes('citizen') ||
          act.roleLabel.toLowerCase().includes('landowner')
            ? 'citizen'
            : act.roleLabel.toLowerCase().includes('state')
            ? 'state_admin'
            : act.roleLabel.toLowerCase().includes('agency')
            ? 'agency'
            : act.roleLabel.toLowerCase().includes('officer') ||
              act.roleLabel.toLowerCase().includes('lao')
            ? 'officer'
            : 'admin',
        action: act.action.toLowerCase().replace(/\s+/g, '_'),
        category: cat,
        entityType: matchedParcel ? 'LandParcel' : 'WorkspaceEvent',
        entityId: matchedParcel?.id ?? act.parcelCode ?? act.id,
        recordLabel: act.parcelCode
          ? `${act.parcelCode} · ${act.district}`
          : `${act.action} · ${act.district}`,
        projectId: matchedProject?.id ?? null,
        projectCode: matchedProject?.code ?? null,
        projectTitle: matchedProject?.title ?? null,
        previousValue: null,
        updatedValue: { action: act.action, district: act.district },
        timestamp: safeIsoTimestamp(act.timestamp),
        visibility:
          cat === 'compensation' || cat === 'verification'
            ? 'internal'
            : matchedParcel
            ? 'citizen_own'
            : 'public_summary',
        ownerName: matchedParcel?.ownerName,
        summary: act.detail,
        integrityRef: `SHA-DEMO-${String(act.id).slice(-6).toUpperCase().padStart(6, '0')}`,
      };
    });

    const all = [...DEMO_AUDIT_RECORDS, ...liveMapped];
    return all.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activities, parcels, projects]);

  // Enforce strict role-based visibility matching server-side rules
  const authorizedRecords = useMemo(() => {
    if (activeRole === 'citizen') {
      return combinedRecords
        .filter(
          (r) =>
            r.visibility === 'public_summary' ||
            (r.visibility === 'citizen_own' &&
              (r.ownerName === activeUserName || r.actorName === activeUserName))
        )
        .map((r) => ({
          ...r,
          actorEmail: r.actorRole === 'citizen' ? r.actorEmail : 'official-desk@redacted',
        }));
    }
    if (activeRole === 'agency') {
      return combinedRecords.filter(
        (r) =>
          r.category === 'project_workflow' ||
          r.category === 'status_change' ||
          r.category === 'document_update'
      );
    }
    return combinedRecords;
  }, [combinedRecords, activeRole, activeUserName]);

  const actorOptions = useMemo(
    () => Array.from(new Set(authorizedRecords.map((r) => r.actorName))).sort(),
    [authorizedRecords]
  );

  const projectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of authorizedRecords) {
      if (r.projectCode) map.set(r.projectCode, r.projectTitle || r.projectCode);
    }
    return Array.from(map.entries());
  }, [authorizedRecords]);

  // Filter records according to active tab + toolbar filters
  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return authorizedRecords.filter((r) => {
      if (tab === 'status' && r.category !== 'status_change' && r.category !== 'project_workflow' && r.category !== 'compensation' && r.category !== 'grievance') {
        return false;
      }
      if (tab === 'documents' && r.category !== 'document_update') {
        return false;
      }
      if (actorFilter !== 'all' && r.actorName !== actorFilter) return false;
      if (roleFilter !== 'all' && r.actorRole !== roleFilter) return false;
      if (projectFilter !== 'all' && r.projectCode !== projectFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.action.toLowerCase().includes(q) ||
        r.actorName.toLowerCase().includes(q) ||
        r.userId.toLowerCase().includes(q) ||
        r.recordLabel.toLowerCase().includes(q) ||
        (r.projectCode ?? '').toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q)
      );
    });
  }, [authorizedRecords, tab, query, actorFilter, roleFilter, projectFilter, categoryFilter]);

  const chartData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of authorizedRecords) {
      const label = AUDIT_CATEGORY_META[r.category]?.label ?? r.category;
      counts[label] = (counts[label] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, events]) => ({ name, events }))
      .sort((a, b) => b.events - a.events);
  }, [authorizedRecords]);

  // Group timeline rows by calendar day
  const timelineGroups = useMemo(() => {
    const groups = new Map<string, AuditRecord[]>();
    for (const rec of filteredRecords) {
      const { date } = formatTimestamp(rec.timestamp);
      const list = groups.get(date) ?? [];
      list.push(rec);
      groups.set(date, list);
    }
    return Array.from(groups.entries());
  }, [filteredRecords]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => filteredRecords.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRecords, safePage, pageSize]
  );

  const hasFilters =
    query.trim() !== '' ||
    actorFilter !== 'all' ||
    roleFilter !== 'all' ||
    projectFilter !== 'all' ||
    categoryFilter !== 'all';

  const resetFilters = () => {
    setQuery('');
    setActorFilter('all');
    setRoleFilter('all');
    setProjectFilter('all');
    setCategoryFilter('all');
    setPage(1);
    if (searchParams.has('project')) {
      const next = new URLSearchParams(searchParams);
      next.delete('project');
      setSearchParams(next, { replace: true });
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Audit ID',
      'Timestamp',
      'User ID',
      'User Name',
      'User Role',
      'Action',
      'Category',
      'Record',
      'Project Code',
      'Previous Value',
      'Updated Value',
      'Summary',
    ];
    const rows = filteredRecords.map((r) => [
      r.id,
      r.timestamp,
      r.userId,
      r.actorName,
      r.actorRole,
      r.action,
      AUDIT_CATEGORY_META[r.category]?.label ?? r.category,
      r.recordLabel,
      r.projectCode ?? '',
      r.previousValue ? JSON.stringify(r.previousValue) : '',
      r.updatedValue ? JSON.stringify(r.updatedValue) : '',
      r.summary,
    ]);
    downloadCSV(`bhusetu-audit-trail-${activeRole}.csv`, headers, rows);
    pushToast('Audit CSV exported', `Exported ${filteredRecords.length} authorized records (demo).`, 'success');
  };

  const statusCount = authorizedRecords.filter((r) => r.category === 'status_change').length;
  const docCount = authorizedRecords.filter((r) => r.category === 'document_update').length;
  const workflowCount = authorizedRecords.filter((r) => r.category === 'project_workflow').length;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Governance' },
          { label: 'Audit Trail & Transparency' },
        ]}
        title="Audit Trail & Transparency"
        description={
          activeRole === 'citizen'
            ? 'Read-only public transparency notices and activity history for your authorized landholding records (demo data).'
            : 'Immutable, append-only record of administrative operations, status transitions, document reviews, and project approvals (demo records).'
        }
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE] whitespace-nowrap">
              <Lock className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE]" />
              Append-only ledger
            </span>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-8 px-3 rounded-[4px] bg-[#0B1524] dark:bg-[#2EA68F] hover:bg-[#162338] dark:hover:bg-[#3AB7A1] text-white dark:text-[#071815] text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        }
      />

      {/* Access scope notice */}
      <div className="px-3.5 py-2.5 rounded-[6px] bg-[#F4F4F1] dark:bg-[#162231] border border-[#0B1524]/8 dark:border-slate-200/9 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2 text-[#334155] dark:text-[#C5D0DD]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE] shrink-0" />
          <span>
            Viewing scope:{' '}
            <strong className="text-[#0B1524] dark:text-[#EDF1F5] font-semibold">
              {activeRole === 'citizen'
                ? 'Authorized public summaries & your own records'
                : activeRole === 'agency'
                ? 'Project workflow, parcel status & document records'
                : 'Full administrative audit ledger'}
            </strong>{' '}
            ({PORTAL_BY_ROLE.get(activeRole)?.shortTitle ?? activeRole}). Entries cannot be edited or deleted.
          </span>
        </div>
        <span className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB] shrink-0 whitespace-nowrap">
          Demo Records · Read-Only
        </span>
      </div>

      {/* Unified hairline KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#0B1524]/8 dark:bg-slate-200/10 border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Authorized Events</p>
          <p className="font-display text-[22px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tabular-nums leading-tight">
            {authorizedRecords.length}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Chronological immutable log</p>
        </div>
        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Status Changes</p>
          <p className="font-display text-[22px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tabular-nums leading-tight">
            {statusCount}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Parcel &amp; notice transitions</p>
        </div>
        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Document Updates</p>
          <p className="font-display text-[22px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tabular-nums leading-tight">
            {docCount}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Uploads, reviews &amp; verifications</p>
        </div>
        <div className="bg-white dark:bg-[#111A26] p-4">
          <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Project Milestones</p>
          <p className="font-display text-[22px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tabular-nums leading-tight">
            {workflowCount}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Stage approvals &amp; scope updates</p>
        </div>
      </div>

      {/* Category Distribution Chart */}
      <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <div>
            <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
              Activity Breakdown by Operation Type
            </h2>
            <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">
              Distribution across all audit records visible to your current role.
            </p>
          </div>
        </div>
        <div className="h-[190px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isDark ? 'rgba(226,232,240,0.08)' : '#E5E7EB'}
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11.5, fill: isDark ? '#8F9CAE' : '#5F6875' }}
                axisLine={{ stroke: isDark ? 'rgba(226,232,240,0.1)' : '#E5E7EB' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11.5, fill: isDark ? '#8F9CAE' : '#5F6875' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<ChartTooltip unit="events" />}
                cursor={{ fill: isDark ? 'rgba(226,232,240,0.05)' : '#F4F4F1' }}
              />
              <Bar
                dataKey="events"
                name="Recorded Events"
                fill={isDark ? '#2EA68F' : '#0F6B5C'}
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#0B1524]/9 dark:border-slate-200/10">
        {(
          [
            { id: 'timeline', label: 'Activity Timeline' },
            { id: 'logs', label: 'Searchable Audit Log' },
            { id: 'status', label: 'Status Change History' },
            { id: 'documents', label: 'Document Update History' },
          ] as Array<{ id: AuditViewTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setPage(1);
            }}
            className={`px-3.5 py-2 text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors ${
              tab === item.id
                ? 'border-[#0F6B5C] dark:border-[#2EA68F] text-[#0B1524] dark:text-[#EDF1F5]'
                : 'border-transparent text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-2.5 flex flex-col lg:flex-row lg:items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-[#64748B] dark:text-[#8C99AB] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search audit ID, action, user ID, parcel, document, or project..."
            className="w-full h-8 pl-8 pr-3 text-[12.5px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] placeholder:text-[#7A8594] focus:border-[#0F6B5C] dark:focus:border-[#2EA68F]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#7A8594] dark:text-[#7D8A9E] hidden sm:block" />
          <select
            value={actorFilter}
            onChange={(e) => {
              setActorFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by user"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
          >
            <option value="all">All Users</option>
            {actorOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          {activeRole !== 'citizen' && (
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as 'all' | UserRole);
                setPage(1);
              }}
              aria-label="Filter by role"
              className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
            >
              <option value="all">All Roles</option>
              <option value="admin">National Admin</option>
              <option value="state_admin">State Admin</option>
              <option value="officer">District LAO</option>
              <option value="agency">Agency</option>
              <option value="citizen">Citizen</option>
            </select>
          )}

          <select
            value={projectFilter}
            onChange={(e) => {
              setProjectFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by project"
            className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
          >
            <option value="all">All Projects</option>
            {projectOptions.map(([code, title]) => (
              <option key={code} value={code}>
                {code} · {title}
              </option>
            ))}
          </select>

          {tab === 'timeline' || tab === 'logs' ? (
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value as 'all' | AuditCategory);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
            >
              <option value="all">All Categories</option>
              {Object.entries(AUDIT_CATEGORY_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          ) : null}

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-8 px-2.5 rounded-[4px] text-[12px] font-medium text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#F1F1EE] dark:hover:bg-[#1E2E42] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {filteredRecords.length === 0 ? (
        <EmptyState
          title="No audit events match these filters"
          description="Try clearing the search query or widening the user, role, project, or category filters."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="h-8 px-3.5 rounded-[4px] bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] text-[12px] font-semibold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          }
        />
      ) : tab === 'timeline' ? (
        <div className="space-y-4">
          {timelineGroups.map(([dateLabel, items]) => (
            <div key={dateLabel} className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
              <div className="px-4 py-2 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#F8F8F6] dark:bg-[#0C1219] flex items-center justify-between">
                <span className="font-display text-[12.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">{dateLabel}</span>
                <span className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB]">
                  {items.length} {items.length === 1 ? 'event' : 'events'}
                </span>
              </div>
              <div className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
                {items.map((rec) => {
                  const meta = AUDIT_CATEGORY_META[rec.category];
                  const { time } = formatTimestamp(rec.timestamp);
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelected(rec)}
                      className="w-full text-left px-5 py-4 hover:bg-[#FAFAF8] dark:hover:bg-[#162231] transition-colors flex flex-col md:flex-row md:items-start gap-4"
                    >
                      <div className="md:w-32 shrink-0">
                        <p className="font-mono-num text-[12px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">{time}</p>
                        <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">{rec.id}</p>
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="px-2 py-0.5 rounded-[4px] text-[11px] font-semibold"
                            style={{ color: meta.color, backgroundColor: meta.bg }}
                          >
                            {meta.label}
                          </span>
                          <span className="font-mono-num text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5]">
                            {rec.recordLabel}
                          </span>
                          {rec.projectCode && (
                            <span className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB]">
                              · {rec.projectCode}
                            </span>
                          )}
                        </div>
                        <p className="text-[13.5px] text-[#1E293B] dark:text-[#DCE4EC] leading-snug">{rec.summary}</p>
                        <DiffChips previousValue={rec.previousValue} updatedValue={rec.updatedValue} />
                        <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB]">
                          By <strong className="text-[#0B1524] dark:text-[#EDF1F5] font-medium">{rec.actorName}</strong> (
                          {PORTAL_BY_ROLE.get(rec.actorRole)?.shortTitle ?? rec.actorRole}) ·{' '}
                          <span className="font-mono-num">{rec.userId}</span>
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DataTable
          data={filteredRecords}
          rowKey={(rec) => rec.id}
          defaultSortKey="timestamp"
          defaultSortDir="desc"
          selectable
          exportFileName="bhusetu-audit-trail-export.csv"
          itemLabel="audit entries"
          activeRowKey={selected?.id || null}
          onRowClick={(rec) => setSelected(rec)}
          emptyTitle="No audit records match"
          emptyDescription="Adjust filters or search terms above to view audit history."
          columns={
            [
              {
                id: 'timestamp',
                label: 'Timestamp / ID',
                sortable: true,
                hideable: false,
                sortValue: (rec) => rec.timestamp,
                exportValue: (rec) => `${rec.timestamp} (${rec.id})`,
                render: (rec) => {
                  const { date, time } = formatTimestamp(rec.timestamp);
                  return (
                    <div className="whitespace-nowrap">
                      <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5]">{date}</p>
                      <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
                        {time} · {rec.id}
                      </p>
                    </div>
                  );
                },
              },
              {
                id: 'actor',
                label: 'Actor & Role',
                sortable: true,
                sortValue: (rec) => rec.actorName,
                exportValue: (rec) => `${rec.actorName} (${rec.actorRole})`,
                render: (rec) => (
                  <div className="whitespace-nowrap">
                    <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5]">{rec.actorName}</p>
                    <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
                      {PORTAL_BY_ROLE.get(rec.actorRole)?.shortTitle ?? rec.actorRole} ·{' '}
                      <span className="font-mono-num">{rec.userId}</span>
                    </p>
                  </div>
                ),
              },
              {
                id: 'category',
                label: 'Action / Category',
                sortable: true,
                sortValue: (rec) => rec.action,
                exportValue: (rec) => `${AUDIT_CATEGORY_META[rec.category].label}: ${rec.action}`,
                render: (rec) => {
                  const meta = AUDIT_CATEGORY_META[rec.category];
                  return (
                    <div>
                      <StatusBadge label={meta.label} color={meta.color} />
                      <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-1">{rec.action}</p>
                    </div>
                  );
                },
              },
              {
                id: 'record',
                label: 'Record & Project',
                sortable: true,
                sortValue: (rec) => rec.recordLabel,
                exportValue: (rec) =>
                  rec.projectCode ? `${rec.recordLabel} (${rec.projectCode})` : rec.recordLabel,
                render: (rec) => (
                  <div>
                    <p className="font-medium text-[#0B1524] dark:text-[#EDF1F5]">{rec.recordLabel}</p>
                    {rec.projectCode && (
                      <p className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E] mt-0.5">
                        {rec.projectCode}
                      </p>
                    )}
                  </div>
                ),
              },
              {
                id: 'diff',
                label: 'Previous → Updated',
                sortable: false,
                exportValue: (rec) =>
                  `${rec.previousValue ?? '—'} → ${rec.updatedValue ?? '—'}`,
                render: (rec) => (
                  <div className="min-w-[220px]">
                    <DiffChips previousValue={rec.previousValue} updatedValue={rec.updatedValue} />
                  </div>
                ),
              },
            ] as DataTableColumn<AuditRecord>[]
          }
          rowActions={(rec): RowActionItem[] => [
            {
              label: 'Inspect audit entry',
              onSelect: () => setSelected(rec),
            },
            {
              label: 'Copy entry ID',
              onSelect: () => {
                navigator.clipboard?.writeText(rec.id).catch(() => {});
              },
            },
          ]}
        />
      )}

      {/* Read-Only Audit Record Detail Drawer */}
      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? `Audit Entry ${selected.id}` : ''}
        subtitle={selected ? `${selected.action} · Read-only immutable log` : undefined}
      >
        {selected && (
          <div className="space-y-5 text-[13px]">
            <div className="p-3.5 rounded-[4px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 space-y-2.5">
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B] dark:text-[#8C99AB]">Timestamp</span>
                <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">
                  {formatTimestamp(selected.timestamp).date} · {formatTimestamp(selected.timestamp).time}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B] dark:text-[#8C99AB]">User ID</span>
                <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">{selected.userId}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B] dark:text-[#8C99AB]">Actor</span>
                <span className="font-semibold text-[#0B1524] dark:text-[#EDF1F5]">{selected.actorName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B] dark:text-[#8C99AB]">Role</span>
                <span className="text-[#0B1524] dark:text-[#EDF1F5]">
                  {PORTAL_BY_ROLE.get(selected.actorRole)?.title ?? selected.actorRole}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B] dark:text-[#8C99AB]">Contact</span>
                <span className="font-mono-num text-[#5F6875] dark:text-[#8F9CAE]">{selected.actorEmail}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B] dark:text-[#8C99AB]">Entity Affected</span>
                <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">
                  {selected.entityType} · {selected.entityId}
                </span>
              </div>
              {selected.projectCode && (
                <div className="flex justify-between gap-3">
                  <span className="text-[#64748B] dark:text-[#8C99AB]">Project</span>
                  <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">
                    {selected.projectCode}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B] dark:text-[#8C99AB]">Integrity Reference</span>
                <span className="font-mono-num text-[#0F6B5C] dark:text-[#4CC4AE] font-medium">
                  {selected.integrityRef}
                </span>
              </div>
            </div>

            <div>
              <h4 className="font-display text-[13.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mb-1.5">Summary</h4>
              <p className="text-[#334155] dark:text-[#C5D0DD] leading-relaxed">{selected.summary}</p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="p-3.5 rounded-[4px] bg-[#FEF2F2]/60 border border-[#DC2626]/15">
                <p className="text-[11.5px] font-semibold text-[#991B1B] dark:text-[#FCA5A5] mb-2">Previous Value</p>
                <pre className="font-mono-num text-[11.5px] text-[#7F1D1D] whitespace-pre-wrap break-words">
                  {selected.previousValue
                    ? JSON.stringify(selected.previousValue, null, 2)
                    : 'No previous state (new record created).'}
                </pre>
              </div>
              <div className="p-3.5 rounded-[4px] bg-[#EFF5F3] dark:bg-[#132926] border border-[#0F6B5C]/20 dark:border-[#2EA68F]/30">
                <p className="text-[11.5px] font-semibold text-[#0B5448] dark:text-[#5CD0BA] mb-2">Updated Value</p>
                <pre className="font-mono-num text-[11.5px] text-[#064E3B] whitespace-pre-wrap break-words">
                  {selected.updatedValue
                    ? JSON.stringify(selected.updatedValue, null, 2)
                    : 'No updated snapshot recorded.'}
                </pre>
              </div>
            </div>

            {((selected.entityType === 'LandParcel' && selected.entityId.startsWith('UP-')) ||
              (selected.projectId && activeRole !== 'citizen')) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {selected.entityType === 'LandParcel' && selected.entityId.startsWith('UP-') && (
                  <Link
                    to={`/app/map?parcel=${selected.entityId}`}
                    onClick={() => setSelected(null)}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[4px] bg-[#0B1524] dark:bg-[#2EA68F] hover:bg-[#162338] dark:hover:bg-[#3AB7A1] text-white dark:text-[#071815] text-[12px] font-semibold transition-colors"
                  >
                    View Parcel on GIS Map
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                {selected.projectId && activeRole !== 'citizen' && (
                  <Link
                    to={`/app/projects/${selected.projectId}`}
                    onClick={() => setSelected(null)}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[4px] bg-white dark:bg-[#111A26] border border-[#0B1524]/15 dark:border-slate-200/16 hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] text-[#0B1524] dark:text-[#EDF1F5] text-[12px] font-semibold transition-colors"
                  >
                    Open Project Workflow
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            )}

            <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB] flex items-center gap-1.5 pt-2 border-t border-[#0B1524]/8 dark:border-slate-200/9">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              This demonstration entry is read-only; live server audit logs reject edit and delete requests.
            </p>
          </div>
        )}
      </Drawer>
    </div>
  );
};
