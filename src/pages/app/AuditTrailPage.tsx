import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Download,
  FileText,
  Filter,
  History,
  Lock,
  RotateCcw,
  Search,
  ShieldCheck,
  UserCheck,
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
import { downloadCSV } from '../../utils/format';
import {
  ChartTooltip,
  Drawer,
  EmptyState,
  PageHeader,
} from '../../components/shared/Primitives';
import { PaginationBar } from '../../components/shared/DataTableParts';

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

  if (keys.length === 0) return <span className="text-[12px] text-[#7A8594]">—</span>;

  return (
    <div className="space-y-1">
      {keys.map((key) => {
        const before = previousValue ? previousValue[key] : null;
        const after = updatedValue ? updatedValue[key] : null;
        const beforeText = before === null || before === undefined ? 'None' : String(before);
        const afterText = after === null || after === undefined ? 'None' : String(after);
        return (
          <div key={key} className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            <span className="font-mono-num text-[#64748B]">{key}:</span>
            <span className="px-1.5 py-0.5 rounded-[3px] bg-[#FEF2F2] text-[#991B1B] line-through decoration-[#991B1B]/50">
              {beforeText}
            </span>
            <ArrowRight className="w-3 h-3 text-[#94A3B8] shrink-0" />
            <span className="px-1.5 py-0.5 rounded-[3px] bg-[#EFF5F3] text-[#0B5448] font-medium">
              {afterText}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const AuditTrailPage: React.FC = () => {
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md bg-[#EFF5F3] border border-[#0F6B5C]/20 text-[12px] font-semibold text-[#0B5448]">
              <Lock className="w-3.5 h-3.5" />
              Append-Only · Read-Only
            </span>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-9 px-3.5 rounded-md bg-[#0B1524] hover:bg-[#162338] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        }
      />

      {/* Access scope notice */}
      <div className="p-3.5 rounded-lg bg-white border border-[#0B1524]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px]">
        <div className="flex items-center gap-2.5 text-[#334155]">
          <ShieldCheck className="w-4 h-4 text-[#0F6B5C] shrink-0" />
          <span>
            Viewing scope:{' '}
            <strong className="text-[#0B1524]">
              {activeRole === 'citizen'
                ? 'Authorized public summaries & your own records'
                : activeRole === 'agency'
                ? 'Project workflow, parcel status & document records'
                : 'Full administrative audit ledger'}
            </strong>{' '}
            ({PORTAL_BY_ROLE.get(activeRole)?.shortTitle ?? activeRole}). Audit entries cannot be edited or deleted.
          </span>
        </div>
        <span className="font-mono-num text-[11.5px] text-[#64748B] shrink-0">
          Demo Records · Read-Only
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <div className="flex items-center justify-between text-[12px] text-[#64748B]">
            <span>Authorized Events</span>
            <History className="w-4 h-4 text-[#0F6B5C]" />
          </div>
          <p className="font-display text-[26px] font-bold text-[#0B1524] mt-1.5 tabular-nums">
            {authorizedRecords.length}
          </p>
          <p className="text-[11.5px] text-[#5A6577] mt-0.5">Chronological immutable log</p>
        </div>
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <div className="flex items-center justify-between text-[12px] text-[#64748B]">
            <span>Status Changes</span>
            <Clock className="w-4 h-4 text-[#0F6B5C]" />
          </div>
          <p className="font-display text-[26px] font-bold text-[#0B1524] mt-1.5 tabular-nums">
            {statusCount}
          </p>
          <p className="text-[11.5px] text-[#5A6577] mt-0.5">Parcel & notice transitions</p>
        </div>
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <div className="flex items-center justify-between text-[12px] text-[#64748B]">
            <span>Document Updates</span>
            <FileText className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          <p className="font-display text-[26px] font-bold text-[#0B1524] mt-1.5 tabular-nums">
            {docCount}
          </p>
          <p className="text-[11.5px] text-[#5A6577] mt-0.5">Uploads, reviews & verifications</p>
        </div>
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-4">
          <div className="flex items-center justify-between text-[12px] text-[#64748B]">
            <span>Project Milestones</span>
            <UserCheck className="w-4 h-4 text-[#0B1524]" />
          </div>
          <p className="font-display text-[26px] font-bold text-[#0B1524] mt-1.5 tabular-nums">
            {workflowCount}
          </p>
          <p className="text-[11.5px] text-[#5A6577] mt-0.5">Stage approvals & scope updates</p>
        </div>
      </div>

      {/* Category Distribution Chart */}
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#0B1524]">
              Activity Breakdown by Operation Type
            </h2>
            <p className="text-[12px] text-[#5A6577] mt-0.5">
              Distribution across all audit records visible to your current role.
            </p>
          </div>
        </div>
        <div className="h-[190px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11.5, fill: '#5A6577' }}
                axisLine={{ stroke: '#E5E7EB' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11.5, fill: '#5A6577' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip unit="events" />} cursor={{ fill: '#F5F5F2' }} />
              <Bar dataKey="events" name="Recorded Events" fill="#0F6B5C" radius={[4, 4, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#0B1524]/10">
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
                ? 'border-[#0F6B5C] text-[#0B1524]'
                : 'border-transparent text-[#5A6577] hover:text-[#0B1524]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#0B1524]/10 rounded-lg p-3.5 flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search audit ID, action, user ID, parcel, document, or project..."
            className="w-full h-9 pl-8 pr-3 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524] placeholder:text-[#7A8594] focus:border-[#0F6B5C]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-[#7A8594] hidden sm:block" />
          <select
            value={actorFilter}
            onChange={(e) => {
              setActorFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by user"
            className="h-9 px-2.5 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524]"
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
              className="h-9 px-2.5 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524]"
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
            className="h-9 px-2.5 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524]"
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
              className="h-9 px-2.5 text-[12.5px] bg-[#FAFAF8] border border-[#0B1524]/10 rounded-md text-[#0B1524]"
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
              className="h-9 px-2.5 rounded-md text-[12px] font-medium text-[#5A6577] hover:text-[#0B1524] hover:bg-[#F1F1EE] inline-flex items-center gap-1"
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
              className="h-9 px-4 rounded-md bg-[#0B1524] text-white text-[13px] font-semibold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          }
        />
      ) : tab === 'timeline' ? (
        <div className="space-y-5">
          {timelineGroups.map(([dateLabel, items]) => (
            <div key={dateLabel} className="bg-white border border-[#0B1524]/10 rounded-lg overflow-hidden">
              <div className="px-5 py-2.5 border-b border-[#0B1524]/8 bg-[#FCFCFB] flex items-center justify-between">
                <span className="font-display text-[13px] font-bold text-[#0B1524]">{dateLabel}</span>
                <span className="font-mono-num text-[11px] text-[#64748B]">
                  {items.length} {items.length === 1 ? 'event' : 'events'}
                </span>
              </div>
              <div className="divide-y divide-[#0B1524]/6">
                {items.map((rec) => {
                  const meta = AUDIT_CATEGORY_META[rec.category];
                  const { time } = formatTimestamp(rec.timestamp);
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelected(rec)}
                      className="w-full text-left px-5 py-4 hover:bg-[#FAFAF8] transition-colors flex flex-col md:flex-row md:items-start gap-4"
                    >
                      <div className="md:w-32 shrink-0">
                        <p className="font-mono-num text-[12px] font-semibold text-[#0B1524]">{time}</p>
                        <p className="font-mono-num text-[11px] text-[#7A8594] mt-0.5">{rec.id}</p>
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="px-2 py-0.5 rounded-[4px] text-[11px] font-semibold"
                            style={{ color: meta.color, backgroundColor: meta.bg }}
                          >
                            {meta.label}
                          </span>
                          <span className="font-mono-num text-[12px] font-medium text-[#0B1524]">
                            {rec.recordLabel}
                          </span>
                          {rec.projectCode && (
                            <span className="font-mono-num text-[11px] text-[#64748B]">
                              · {rec.projectCode}
                            </span>
                          )}
                        </div>
                        <p className="text-[13.5px] text-[#1E293B] leading-snug">{rec.summary}</p>
                        <DiffChips previousValue={rec.previousValue} updatedValue={rec.updatedValue} />
                        <p className="text-[11.5px] text-[#64748B]">
                          By <strong className="text-[#0B1524] font-medium">{rec.actorName}</strong> (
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
        <div className="bg-white border border-[#0B1524]/10 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#0B1524]/8 bg-[#FAFAF8] text-[11.5px] font-semibold text-[#5F6B7A]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Timestamp / ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Actor & Role</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Action / Category</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Record & Project</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Previous → Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B1524]/6 text-[12.5px]">
                {paginatedRows.map((rec) => {
                  const meta = AUDIT_CATEGORY_META[rec.category];
                  const { date, time } = formatTimestamp(rec.timestamp);
                  return (
                    <tr
                      key={rec.id}
                      tabIndex={0}
                      role="button"
                      onClick={() => setSelected(rec)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelected(rec);
                        }
                      }}
                      className="hover:bg-[#F7F7F4] focus:bg-[#F7F7F4] focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#0F6B5C] cursor-pointer transition-colors align-top"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-medium text-[#0B1524]">{date}</p>
                        <p className="font-mono-num text-[11px] text-[#64748B]">
                          {time} · {rec.id}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0B1524] whitespace-nowrap">{rec.actorName}</p>
                        <p className="text-[11px] text-[#5A6577] whitespace-nowrap">
                          {PORTAL_BY_ROLE.get(rec.actorRole)?.shortTitle ?? rec.actorRole} ·{' '}
                          <span className="font-mono-num">{rec.userId}</span>
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className="inline-block px-2 py-0.5 rounded-[4px] text-[11px] font-semibold whitespace-nowrap"
                          style={{ color: meta.color, backgroundColor: meta.bg }}
                        >
                          {meta.label}
                        </span>
                        <p className="font-mono-num text-[11px] text-[#64748B] mt-1">{rec.action}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#0B1524]">{rec.recordLabel}</p>
                        {rec.projectCode && (
                          <p className="font-mono-num text-[11px] text-[#64748B] mt-0.5">
                            {rec.projectCode}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[240px]">
                        <DiffChips previousValue={rec.previousValue} updatedValue={rec.updatedValue} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <PaginationBar
            totalItems={filteredRecords.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="audit entries"
          />
        </div>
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
            <div className="p-3.5 rounded-md bg-[#FAF9F6] border border-[#0B1524]/8 space-y-2.5">
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">Timestamp</span>
                <span className="font-mono-num text-[#0B1524]">
                  {formatTimestamp(selected.timestamp).date} · {formatTimestamp(selected.timestamp).time}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">User ID</span>
                <span className="font-mono-num text-[#0B1524]">{selected.userId}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">Actor</span>
                <span className="font-semibold text-[#0B1524]">{selected.actorName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">Role</span>
                <span className="text-[#0B1524]">
                  {PORTAL_BY_ROLE.get(selected.actorRole)?.title ?? selected.actorRole}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">Contact</span>
                <span className="font-mono-num text-[#5A6577]">{selected.actorEmail}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">Entity Affected</span>
                <span className="font-mono-num text-[#0B1524]">
                  {selected.entityType} · {selected.entityId}
                </span>
              </div>
              {selected.projectCode && (
                <div className="flex justify-between gap-3">
                  <span className="text-[#64748B]">Project</span>
                  <span className="font-mono-num text-[#0B1524]">
                    {selected.projectCode}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">Integrity Reference</span>
                <span className="font-mono-num text-[#0F6B5C] font-medium">
                  {selected.integrityRef}
                </span>
              </div>
            </div>

            <div>
              <h4 className="font-display text-[13.5px] font-bold text-[#0B1524] mb-1.5">Summary</h4>
              <p className="text-[#334155] leading-relaxed">{selected.summary}</p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="p-3.5 rounded-md bg-[#FEF2F2]/60 border border-[#DC2626]/15">
                <p className="text-[11.5px] font-semibold text-[#991B1B] mb-2">Previous Value</p>
                <pre className="font-mono-num text-[11.5px] text-[#7F1D1D] whitespace-pre-wrap break-words">
                  {selected.previousValue
                    ? JSON.stringify(selected.previousValue, null, 2)
                    : 'No previous state (new record created).'}
                </pre>
              </div>
              <div className="p-3.5 rounded-md bg-[#EFF5F3] border border-[#0F6B5C]/20">
                <p className="text-[11.5px] font-semibold text-[#0B5448] mb-2">Updated Value</p>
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
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#0B1524] hover:bg-[#162338] text-white text-[12px] font-semibold transition-colors"
                  >
                    View Parcel on GIS Map
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                {selected.projectId && activeRole !== 'citizen' && (
                  <Link
                    to={`/app/projects/${selected.projectId}`}
                    onClick={() => setSelected(null)}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-white border border-[#0B1524]/15 hover:bg-[#F5F5F2] text-[#0B1524] text-[12px] font-semibold transition-colors"
                  >
                    Open Project Workflow
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            )}

            <p className="text-[11.5px] text-[#64748B] flex items-center gap-1.5 pt-2 border-t border-[#0B1524]/8">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              This demonstration entry is read-only; live server audit logs reject edit and delete requests.
            </p>
          </div>
        )}
      </Drawer>
    </div>
  );
};
