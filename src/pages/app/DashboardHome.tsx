import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  FileText,
  IndianRupee,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { useTheme } from '../../context/ThemeContext';
import { PROGRESS_TIMELINE_DATA } from '../../data/demoData';
import { STAGE_STATUS_META, getDueStatus } from '../../data/workflowData';
import {
  AnimatedNumber,
  ChartTooltip,
  PageHeader,
} from '../../components/shared/Primitives';
import { formatINRFromLakhs } from '../../utils/format';

type DateRangeKey = 'all' | '7d' | '30d' | '90d' | '12m';
type ActivityCategory = 'all' | 'status' | 'applications' | 'compensation' | 'documents';

interface FeedItem {
  id: string;
  category: Exclude<ActivityCategory, 'all'>;
  categoryLabel: string;
  title: string;
  subtitle: string;
  date: string; // YYYY-MM-DD or YYYY-MM-DD HH:mm
  district: string;
  to: string;
  meta: string;
}

const DATE_RANGE_OPTIONS: { value: DateRangeKey; label: string; days: number | null }[] = [
  { value: 'all', label: 'All time', days: null },
  { value: '7d', label: 'Last 7 days', days: 7 },
  { value: '30d', label: 'Last 30 days', days: 30 },
  { value: '90d', label: 'Last 90 days', days: 90 },
  { value: '12m', label: 'Last 12 months', days: 365 },
];

const ACTIVITY_TABS: { id: ActivityCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'status', label: 'Status changes' },
  { id: 'applications', label: 'New applications' },
  { id: 'compensation', label: 'Compensation updates' },
  { id: 'documents', label: 'Document submissions' },
];

function parseDateMs(raw?: string): number {
  if (!raw) return 0;
  const iso = raw.trim().replace(' ', 'T');
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso;
  const t = Date.parse(normalized);
  return Number.isNaN(t) ? 0 : t;
}

function shortDate(raw?: string): string {
  if (!raw) return '—';
  return raw.slice(0, 10);
}

function formatShortMonthDay(raw?: string): string {
  if (!raw) return '—';
  const d = new Date(parseDateMs(raw));
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export const DashboardHome: React.FC = () => {
  const { isDark } = useTheme();
  const {
    role,
    currentProfile,
    parcels,
    projects,
    workflows,
    verifications,
    compensations,
    documents,
    grievances,
    activities,
    updateVerification,
  } = useBhuSetu();

  const [dateRange, setDateRange] = useState<DateRangeKey>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('All');
  const [chartMetric, setChartMetric] = useState<'parcels' | 'disbursed'>('parcels');
  const [activityTab, setActivityTab] = useState<ActivityCategory>('all');

  const isCitizen = role === 'citizen';

  // Anchor relative date filters to the latest record date (or today if later) so demo filters always return meaningful slices.
  const anchorMs = useMemo(() => {
    let maxMs = Date.parse('2026-12-28T23:59:59');
    const consider = (d?: string) => {
      const t = parseDateMs(d);
      if (t > maxMs) maxMs = t;
    };
    parcels.forEach((p) => consider(p.lastUpdated));
    verifications.forEach((v) => consider(v.submittedDate));
    grievances.forEach((g) => consider(g.submittedDate));
    documents.forEach((d) => consider(d.uploadedDate));
    activities.forEach((a) => consider(a.timestamp));
    return maxMs;
  }, [parcels, verifications, grievances, documents, activities]);

  const cutoffMs = useMemo(() => {
    const opt = DATE_RANGE_OPTIONS.find((o) => o.value === dateRange);
    if (!opt || opt.days === null) return null;
    return anchorMs - opt.days * 86_400_000;
  }, [dateRange, anchorMs]);

  const withinDate = (raw?: string) => {
    if (cutoffMs === null) return true;
    const t = parseDateMs(raw);
    return t === 0 ? true : t >= cutoffMs;
  };

  // Base role scoping
  const roleParcels = useMemo(() => {
    if (isCitizen) {
      return parcels.filter((p) => p.ownerName === 'Ramesh Chandra Verma' || p.village === 'Atrauli');
    }
    return parcels;
  }, [parcels, isCitizen]);

  const citizenParcelIds = useMemo(
    () => new Set(roleParcels.map((p) => p.id)),
    [roleParcels]
  );

  const citizenParcelCodes = useMemo(
    () => new Set(roleParcels.map((p) => p.parcelCode)),
    [roleParcels]
  );

  // Available districts for the filter dropdown
  const availableDistricts = useMemo(() => {
    const set = new Set<string>();
    roleParcels.forEach((p) => p.district && set.add(p.district));
    if (!isCitizen) {
      projects.forEach((proj) => proj.districts.forEach((d) => set.add(d)));
      grievances.forEach((g) => g.district && set.add(g.district));
    }
    return Array.from(set).sort();
  }, [roleParcels, projects, grievances, isCitizen]);

  const matchesDistrict = (d?: string) =>
    districtFilter === 'All' || !d || d === districtFilter;

  const projectMatchesDistrict = (projectDistricts: string[]) =>
    districtFilter === 'All' || projectDistricts.includes(districtFilter);

  // Filtered datasets driving all four executive sections
  const filteredParcels = useMemo(
    () =>
      roleParcels.filter(
        (p) => matchesDistrict(p.district) && withinDate(p.lastUpdated)
      ),
    [roleParcels, districtFilter, cutoffMs]
  );

  const filteredProjects = useMemo(() => {
    const base = isCitizen
      ? projects.filter((proj) => roleParcels.some((p) => p.projectId === proj.id))
      : projects;
    return base.filter((proj) => projectMatchesDistrict(proj.districts));
  }, [projects, roleParcels, isCitizen, districtFilter]);

  const filteredProjectIds = useMemo(
    () => new Set(filteredProjects.map((p) => p.id)),
    [filteredProjects]
  );

  const filteredVerifications = useMemo(
    () =>
      verifications.filter((v) => {
        if (isCitizen && !citizenParcelIds.has(v.parcelId)) return false;
        return matchesDistrict(v.district) && withinDate(v.submittedDate);
      }),
    [verifications, isCitizen, citizenParcelIds, districtFilter, cutoffMs]
  );

  const filteredGrievances = useMemo(
    () =>
      grievances.filter((g) => {
        if (isCitizen && !citizenParcelIds.has(g.parcelId)) return false;
        return matchesDistrict(g.district) && withinDate(g.submittedDate);
      }),
    [grievances, isCitizen, citizenParcelIds, districtFilter, cutoffMs]
  );

  const filteredCompensations = useMemo(
    () =>
      compensations.filter((c) => {
        if (isCitizen && !citizenParcelIds.has(c.parcelId)) return false;
        return matchesDistrict(c.district) && withinDate(c.paymentDate || c.awardDate);
      }),
    [compensations, isCitizen, citizenParcelIds, districtFilter, cutoffMs]
  );

  const filteredDocuments = useMemo(
    () =>
      documents.filter((d) => {
        if (isCitizen && !citizenParcelCodes.has(d.parcelCode)) return false;
        return matchesDistrict(d.district) && withinDate(d.uploadedDate);
      }),
    [documents, isCitizen, citizenParcelCodes, districtFilter, cutoffMs]
  );

  const projectById = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const parcelByCode = useMemo(
    () => new Map(parcels.map((p) => [p.parcelCode, p])),
    [parcels]
  );

  const workflowByProject = useMemo(
    () => new Map(workflows.map((w) => [w.projectId, w])),
    [workflows]
  );

  // --- SECTION 1: OVERVIEW METRICS ---
  const overview = useMemo(() => {
    const activeProjects = filteredProjects.filter((p) => p.status !== 'Handover').length;
    const handoverProjects = filteredProjects.filter((p) => p.status === 'Handover').length;

    const totalAreaHa = filteredParcels.reduce((s, p) => s + p.areaHectares, 0);
    const acquiredAreaHa = filteredParcels
      .filter((p) => ['Acquired', 'Disbursed'].includes(p.acquisitionStatus))
      .reduce((s, p) => s + p.areaHectares, 0);
    const areaPct = totalAreaHa > 0 ? Math.round((acquiredAreaHa / totalAreaHa) * 100) : 0;

    const pendingVerificationCount = filteredParcels.filter(
      (p) => p.verificationStatus === 'Pending' || p.verificationStatus === 'Clarification Needed'
    ).length;
    const disputedCount = filteredParcels.filter(
      (p) => p.verificationStatus === 'Disputed'
    ).length;

    const assessedLakhs = filteredParcels.reduce((s, p) => s + p.assessedAmountLakhs, 0);
    const disbursedLakhs = filteredParcels.reduce((s, p) => s + p.disbursedAmountLakhs, 0);
    const pendingLakhs = filteredParcels.reduce(
      (s, p) => s + Math.max(0, p.assessedAmountLakhs - p.disbursedAmountLakhs),
      0
    );
    const disbursedPct = assessedLakhs > 0 ? Math.round((disbursedLakhs / assessedLakhs) * 100) : 0;

    return {
      activeProjects,
      totalProjects: filteredProjects.length,
      handoverProjects,
      totalAreaHa,
      acquiredAreaHa,
      areaPct,
      pendingVerificationCount,
      disputedCount,
      pendingLakhs,
      disbursedLakhs,
      disbursedPct,
      parcelCount: filteredParcels.length,
    };
  }, [filteredProjects, filteredParcels]);

  // --- SECTION 2: ACTION REQUIRED QUEUES ---
  const actionQueues = useMemo(() => {
    const awaitingApproval: {
      key: string;
      title: string;
      subtitle: string;
      tag: string;
      to: string;
    }[] = [];

    const delayedStages: {
      key: string;
      title: string;
      subtitle: string;
      tag: string;
      to: string;
      dueDate: string;
    }[] = [];

    workflows.forEach((wf) => {
      if (!filteredProjectIds.has(wf.projectId)) return;
      const proj = projectById.get(wf.projectId);
      if (!proj) return;

      wf.stages.forEach((stage) => {
        if (stage.status === 'pending_approval') {
          awaitingApproval.push({
            key: `app-${wf.projectId}-${stage.stageNumber}`,
            title: `Stage ${String(stage.stageNumber).padStart(2, '0')} · ${stage.title}`,
            subtitle: `${proj.title} · ${proj.districts.join(', ')}`,
            tag: stage.responsibleOfficer.split(' ')[0] || 'Review',
            to: `/app/projects/${proj.id}?stage=${stage.stageNumber}`,
          });
        }
        const due = getDueStatus(stage.dueDate, stage.status);
        if (due.tone === 'overdue') {
          delayedStages.push({
            key: `dly-${wf.projectId}-${stage.stageNumber}`,
            title: `Stage ${String(stage.stageNumber).padStart(2, '0')} · ${stage.title}`,
            subtitle: `${proj.code} · ${proj.districts.join(', ')}`,
            tag: due.label,
            dueDate: stage.dueDate,
            to: `/app/projects/${proj.id}?stage=${stage.stageNumber}`,
          });
        }
      });
    });

    delayedStages.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const pendingVerificationItems = filteredVerifications.filter(
      (v) => v.status === 'Pending' || v.status === 'Clarification Needed'
    );

    const unresolvedGrievances = filteredGrievances
      .filter((g) => g.status !== 'Resolved')
      .sort((a, b) => {
        const rank = (p: string) => (p === 'High' ? 0 : p === 'Medium' ? 1 : 2);
        return rank(a.priority) - rank(b.priority);
      });

    return {
      awaitingApproval,
      pendingVerificationItems,
      delayedStages,
      unresolvedGrievances,
    };
  }, [workflows, filteredProjectIds, projectById, filteredVerifications, filteredGrievances]);

  // --- SECTION 3: PROJECT MONITORING ---
  const districtScaleFactor = useMemo(() => {
    if (districtFilter === 'All') return 1;
    const total = Math.max(1, roleParcels.length);
    const matched = roleParcels.filter((p) => p.district === districtFilter).length;
    return Math.max(0.15, matched / total);
  }, [districtFilter, roleParcels]);

  const chartData = useMemo(() => {
    const sliceCount =
      dateRange === '7d' ? 3 : dateRange === '30d' ? 4 : dateRange === '90d' ? 6 : 12;
    return PROGRESS_TIMELINE_DATA.slice(-sliceCount).map((row) => ({
      ...row,
      verified: Math.round(row.verified * districtScaleFactor),
      acquired: Math.round(row.acquired * districtScaleFactor),
      disbursedCr: Number((row.disbursedCr * districtScaleFactor).toFixed(1)),
    }));
  }, [dateRange, districtScaleFactor]);

  const monitoredProjects = useMemo(() => {
    return filteredProjects
      .map((proj) => {
        const wf = workflowByProject.get(proj.id);
        const completed = wf
          ? wf.stages.filter((s) => s.status === 'completed').length
          : 0;
        const pct = Math.round((completed / 12) * 100);
        const activeStage = wf
          ? wf.stages.find((s) => s.stageNumber === wf.currentStage)
          : undefined;
        const lastStamp = wf?.history?.[0]?.timestamp || proj.targetCompletion;
        const areaPct =
          proj.areaRequiredHa > 0
            ? Math.round((proj.areaAcquiredHa / proj.areaRequiredHa) * 100)
            : 0;
        return {
          proj,
          wf,
          pct,
          areaPct,
          activeStage,
          lastStamp,
        };
      })
      .sort((a, b) => parseDateMs(b.lastStamp) - parseDateMs(a.lastStamp));
  }, [filteredProjects, workflowByProject]);

  const districtRows = useMemo(() => {
    const map = new Map<
      string,
      { district: string; parcels: number; acquired: number; areaHa: number; pendingLakhs: number }
    >();
    const source = roleParcels.filter((p) => withinDate(p.lastUpdated));
    source.forEach((p) => {
      const existing = map.get(p.district) || {
        district: p.district,
        parcels: 0,
        acquired: 0,
        areaHa: 0,
        pendingLakhs: 0,
      };
      existing.parcels += 1;
      if (['Acquired', 'Disbursed'].includes(p.acquisitionStatus)) existing.acquired += 1;
      existing.areaHa += p.areaHectares;
      existing.pendingLakhs += Math.max(0, p.assessedAmountLakhs - p.disbursedAmountLakhs);
      map.set(p.district, existing);
    });
    return Array.from(map.values())
      .map((r) => ({
        ...r,
        acquiredPct: r.parcels > 0 ? Math.round((r.acquired / r.parcels) * 100) : 0,
      }))
      .sort((a, b) => b.parcels - a.parcels);
  }, [roleParcels, cutoffMs]);

  const upcomingDeadlines = useMemo(() => {
    const items: {
      key: string;
      stageLabel: string;
      projectCode: string;
      district: string;
      dueDate: string;
      tone: 'overdue' | 'due_soon' | 'on_track' | 'done' | 'neutral';
      dueLabel: string;
      to: string;
    }[] = [];

    workflows.forEach((wf) => {
      if (!filteredProjectIds.has(wf.projectId)) return;
      const proj = projectById.get(wf.projectId);
      if (!proj) return;
      wf.stages.forEach((stage) => {
        if (stage.status === 'completed') return;
        const due = getDueStatus(stage.dueDate, stage.status);
        if (due.tone === 'overdue' || due.tone === 'due_soon' || stage.stageNumber === wf.currentStage) {
          items.push({
            key: `dl-${wf.projectId}-${stage.stageNumber}`,
            stageLabel: `Stage ${String(stage.stageNumber).padStart(2, '0')} · ${stage.title}`,
            projectCode: proj.code,
            district: proj.districts[0] || '',
            dueDate: stage.dueDate,
            tone: due.tone,
            dueLabel: due.label,
            to: `/app/projects/${proj.id}?stage=${stage.stageNumber}`,
          });
        }
      });
    });

    return items
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5);
  }, [workflows, filteredProjectIds, projectById]);

  // --- SECTION 4: RECENT ACTIVITY FEED ---
  const unifiedFeed = useMemo<FeedItem[]>(() => {
    const items: FeedItem[] = [];

    // Status changes from activity log & workflow audit logs
    activities.forEach((act) => {
      if (!matchesDistrict(act.district) || !withinDate(act.timestamp)) return;
      if (isCitizen && act.parcelCode && !citizenParcelCodes.has(act.parcelCode)) return;
      const parcel = act.parcelCode ? parcelByCode.get(act.parcelCode) : undefined;
      const lower = `${act.action} ${act.detail}`.toLowerCase();
      let category: FeedItem['category'] = 'status';
      let categoryLabel = 'Status change';
      let to = parcel ? `/app/map?parcel=${parcel.id}` : '/app/audit';

      if (lower.includes('compensat') || lower.includes('disburs') || lower.includes('payment')) {
        category = 'compensation';
        categoryLabel = 'Compensation';
        to = '/app/compensation';
      } else if (lower.includes('document') || lower.includes('upload') || lower.includes('deed')) {
        category = 'documents';
        categoryLabel = 'Document';
        to = '/app/documents';
      } else if (lower.includes('application') || lower.includes('submitted') || lower.includes('grievance')) {
        category = 'applications';
        categoryLabel = 'Application';
        to = lower.includes('grievance') ? '/app/grievances' : '/app/verification';
      }

      items.push({
        id: `act-${act.id}`,
        category,
        categoryLabel,
        title: act.action,
        subtitle: `${act.actor} · ${act.detail}`,
        date: act.timestamp,
        district: act.district,
        to,
        meta: act.parcelCode || act.district,
      });
    });

    // Compensation updates
    filteredCompensations.slice(0, 6).forEach((c) => {
      items.push({
        id: `comp-${c.id}`,
        category: 'compensation',
        categoryLabel: 'Compensation',
        title: `${c.paymentStage || c.status} · ${c.ownerName}`,
        subtitle: `${c.parcelCode} · Disbursed ${formatINRFromLakhs(c.disbursedLakhs)} of ${formatINRFromLakhs(c.totalAssessedLakhs)}`,
        date: c.paymentDate || c.awardDate,
        district: c.district,
        to: '/app/compensation',
        meta: c.paymentRef || c.district,
      });
    });

    // Document submissions
    filteredDocuments.slice(0, 6).forEach((d) => {
      items.push({
        id: `doc-${d.id}`,
        category: 'documents',
        categoryLabel: 'Document',
        title: d.title,
        subtitle: `${d.uploadedBy} · ${d.category} (${d.fileSize})`,
        date: d.uploadedDate,
        district: d.district,
        to: '/app/documents',
        meta: d.status,
      });
    });

    // New verification applications & grievances
    filteredVerifications.slice(0, 5).forEach((v) => {
      items.push({
        id: `ver-${v.id}`,
        category: 'applications',
        categoryLabel: 'Application',
        title: `Ownership verification · ${v.ownerName}`,
        subtitle: `${v.parcelCode} · Khasra ${v.khasraNo} · ${v.status}`,
        date: v.submittedDate,
        district: v.district,
        to: isCitizen ? `/app/map?parcel=${v.parcelId}` : '/app/verification',
        meta: v.status,
      });
    });

    filteredGrievances.slice(0, 4).forEach((g) => {
      items.push({
        id: `grv-${g.id}`,
        category: 'applications',
        categoryLabel: 'Grievance',
        title: g.subject,
        subtitle: `${g.ticketNo} · ${g.claimantName} · ${g.category}`,
        date: g.submittedDate,
        district: g.district,
        to: '/app/grievances',
        meta: g.status,
      });
    });

    return items.sort((a, b) => parseDateMs(b.date) - parseDateMs(a.date));
  }, [
    activities,
    filteredCompensations,
    filteredDocuments,
    filteredVerifications,
    filteredGrievances,
    districtFilter,
    cutoffMs,
    isCitizen,
    citizenParcelCodes,
    parcelByCode,
  ]);

  const visibleFeed = useMemo(() => {
    const list =
      activityTab === 'all'
        ? unifiedFeed
        : unifiedFeed.filter((item) => item.category === activityTab);
    return list.slice(0, 8);
  }, [unifiedFeed, activityTab]);

  const hasActiveFilters = dateRange !== 'all' || districtFilter !== 'All';
  const totalActionCount =
    actionQueues.awaitingApproval.length +
    actionQueues.pendingVerificationItems.length +
    actionQueues.delayedStages.length +
    actionQueues.unresolvedGrievances.length;

  return (
    <div className="space-y-6">
      {/* Executive Header with Global Date & District Filters */}
      <PageHeader
        title={
          isCitizen
            ? 'Landholding Overview'
            : role === 'agency'
            ? 'Corridor Readiness'
            : role === 'officer'
            ? 'District Acquisition Desk'
            : role === 'state_admin'
            ? 'State Acquisition Overview'
            : 'National Acquisition Overview'
        }
        description={`${currentProfile.label} · ${currentProfile.jurisdiction}${
          hasActiveFilters
            ? ` · Filtered${districtFilter !== 'All' ? ` (${districtFilter})` : ''}${
                dateRange !== 'all'
                  ? ` · ${DATE_RANGE_OPTIONS.find((o) => o.value === dateRange)?.label}`
                  : ''
              }`
            : ''
        }`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative inline-flex items-center">
              <span className="sr-only">Filter by date range</span>
              <Calendar className="w-3.5 h-3.5 text-[#64748B] dark:text-[#8C99AB] absolute left-2.5 pointer-events-none" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as DateRangeKey)}
                className="h-8 pl-8 pr-7 text-[12px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:border-[#0B1524]/25 dark:hover:border-slate-200/28 focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F] transition-colors cursor-pointer"
              >
                {DATE_RANGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="relative inline-flex items-center">
              <span className="sr-only">Filter by district</span>
              <MapPin className="w-3.5 h-3.5 text-[#64748B] dark:text-[#8C99AB] absolute left-2.5 pointer-events-none" />
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                className="h-8 pl-8 pr-7 text-[12px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:border-[#0B1524]/25 dark:hover:border-slate-200/28 focus:outline-none focus:border-[#0F6B5C] dark:focus:border-[#2EA68F] transition-colors cursor-pointer"
              >
                <option value="All">All districts</option>
                {availableDistricts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setDateRange('all');
                  setDistrictFilter('All');
                }}
                className="inline-flex items-center gap-1 h-8 px-2.5 text-[12px] font-medium text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}

            <Link
              to={isCitizen ? '/app/grievances' : '/app/map'}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap"
            >
              {isCitizen ? 'Submit Grievance' : 'Open GIS Map'}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        }
      />

      {/* 1. OVERVIEW */}
      <section aria-labelledby="section-overview" className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2
            id="section-overview"
            className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#64748B] dark:text-[#8C99AB]"
          >
            Overview
          </h2>
          <span className="text-[11px] font-mono-num text-[#7A8594] dark:text-[#7D8A9E]">
            {overview.parcelCount} parcels in view
          </span>
        </div>

        <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#0B1524]/8 dark:divide-slate-200/9 overflow-hidden">
          <Link
            to="/app/projects"
            className="p-4 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#526071] dark:text-[#97A3B4]">
                Active acquisition projects
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#CBD5E1] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] transition-colors shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-[26px] font-semibold tracking-tight text-[#0B1524] dark:text-[#EDF1F5] tabular-nums leading-none">
                <AnimatedNumber value={overview.activeProjects} />
              </span>
              <span className="text-[11.5px] font-mono-num text-[#7A8594] dark:text-[#7D8A9E]">
                of {overview.totalProjects} total
              </span>
            </div>
            <p className="mt-2.5 text-[11.5px] text-[#64748B] dark:text-[#8C99AB] truncate">
              {overview.handoverProjects > 0
                ? `${overview.handoverProjects} in handover stage`
                : 'Active corridor execution'}
            </p>
          </Link>

          <Link
            to="/app/records"
            className="p-4 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#526071] dark:text-[#97A3B4]">
                Land area under acquisition
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#CBD5E1] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] transition-colors shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-[26px] font-semibold tracking-tight text-[#0B1524] dark:text-[#EDF1F5] tabular-nums leading-none">
                {overview.totalAreaHa.toFixed(1)}
              </span>
              <span className="text-[11.5px] font-mono-num text-[#7A8594] dark:text-[#7D8A9E]">
                ha · {overview.areaPct}% acquired
              </span>
            </div>
            <div className="mt-3 h-1 bg-[#ECECE8] dark:bg-[#1E2E42] rounded-[1px] overflow-hidden">
              <div
                className="h-full bg-[#0F6B5C] transition-all duration-500"
                style={{ width: `${overview.areaPct}%` }}
              />
            </div>
          </Link>

          <Link
            to={isCitizen ? '/app/records' : '/app/verification'}
            className="p-4 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#526071] dark:text-[#97A3B4]">
                Pending verification
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#CBD5E1] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] transition-colors shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-[26px] font-semibold tracking-tight text-[#0B1524] dark:text-[#EDF1F5] tabular-nums leading-none">
                <AnimatedNumber value={overview.pendingVerificationCount} />
              </span>
              {overview.disputedCount > 0 && (
                <span className="text-[11.5px] font-medium text-[#B91C1C] dark:text-[#F87171]">
                  {overview.disputedCount} disputed
                </span>
              )}
            </div>
            <p className="mt-2.5 text-[11.5px] text-[#64748B] dark:text-[#8C99AB] truncate">
              {overview.pendingVerificationCount === 0
                ? 'All parcels in scope verified'
                : 'Awaiting record or eKYC check'}
            </p>
          </Link>

          <Link
            to="/app/compensation"
            className="p-4 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#526071] dark:text-[#97A3B4]">
                Compensation pending
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#CBD5E1] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] transition-colors shrink-0" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono-num text-[22px] font-semibold tracking-tight text-[#0B1524] dark:text-[#EDF1F5] leading-none">
                {formatINRFromLakhs(overview.pendingLakhs)}
              </span>
              <span className="text-[11.5px] font-mono-num text-[#0F6B5C] dark:text-[#4CC4AE] font-medium">
                {overview.disbursedPct}% paid
              </span>
            </div>
            <p className="mt-2.5 text-[11.5px] text-[#64748B] dark:text-[#8C99AB] font-mono-num truncate">
              Disbursed {formatINRFromLakhs(overview.disbursedLakhs)}
            </p>
          </Link>
        </div>
      </section>

      {/* 2. ACTION REQUIRED */}
      <section aria-labelledby="section-action-required" className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2
            id="section-action-required"
            className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#64748B] dark:text-[#8C99AB]"
          >
            Action Required
          </h2>
          <span className="text-[11px] font-mono-num text-[#7A8594] dark:text-[#7D8A9E]">
            {totalActionCount} open item{totalActionCount === 1 ? '' : 's'}
          </span>
        </div>

        <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#0B1524]/8 dark:divide-slate-200/9 overflow-hidden">
          {/* Bucket 1: Applications awaiting approval */}
          <div className="flex flex-col min-w-0 md:border-b xl:border-b-0 border-[#0B1524]/8 dark:border-slate-200/9">
            <div className="px-4 py-3 border-b border-[#0B1524]/7 dark:border-slate-200/9 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] truncate">
                  Awaiting approval
                </p>
                <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">Workflow stage gates</p>
              </div>
              <span
                className={`font-mono-num text-[14px] font-semibold tabular-nums ${
                  actionQueues.awaitingApproval.length > 0 ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-[#94A3B8]'
                }`}
              >
                {actionQueues.awaitingApproval.length}
              </span>
            </div>
            <div className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 flex-1">
              {actionQueues.awaitingApproval.length === 0 ? (
                <p className="px-4 py-6 text-[12px] text-[#7A8594] dark:text-[#7D8A9E]">
                  No stage approvals pending.
                </p>
              ) : (
                actionQueues.awaitingApproval.slice(0, 3).map((item) => (
                  <Link
                    key={item.key}
                    to={item.to}
                    className="block px-4 py-2.5 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] truncate">
                        {item.title}
                      </p>
                      <ArrowUpRight className="w-3 h-3 text-[#CBD5E1] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] shrink-0" />
                    </div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] truncate mt-0.5">{item.subtitle}</p>
                  </Link>
                ))
              )}
            </div>
            <Link
              to="/app/workflow"
              className="px-4 py-2 border-t border-[#0B1524]/6 dark:border-slate-200/8 text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:bg-[#FBFBFA] dark:hover:bg-[#162231] inline-flex items-center justify-between transition-colors"
            >
              <span>Review approvals</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Bucket 2: Pending ownership verification */}
          <div className="flex flex-col min-w-0 md:border-b xl:border-b-0 border-[#0B1524]/8 dark:border-slate-200/9">
            <div className="px-4 py-3 border-b border-[#0B1524]/7 dark:border-slate-200/9 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] truncate">
                  Ownership verification
                </p>
                <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">Pending title & eKYC</p>
              </div>
              <span
                className={`font-mono-num text-[14px] font-semibold tabular-nums ${
                  actionQueues.pendingVerificationItems.length > 0
                    ? 'text-[#0B1524] dark:text-[#EDF1F5]'
                    : 'text-[#94A3B8]'
                }`}
              >
                {actionQueues.pendingVerificationItems.length}
              </span>
            </div>
            <div className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 flex-1">
              {actionQueues.pendingVerificationItems.length === 0 ? (
                <p className="px-4 py-6 text-[12px] text-[#7A8594] dark:text-[#7D8A9E]">
                  All submitted records verified.
                </p>
              ) : (
                actionQueues.pendingVerificationItems.slice(0, 3).map((v) => (
                  <div
                    key={v.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors"
                  >
                    <Link
                      to={isCitizen ? `/app/map?parcel=${v.parcelId}` : '/app/verification'}
                      className="min-w-0 flex-1 group"
                    >
                      <p className="text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] truncate">
                        {v.ownerName}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] truncate mt-0.5 font-mono-num">
                        {v.parcelCode} · {v.district}
                      </p>
                    </Link>
                    {!isCitizen && (
                      <button
                        type="button"
                        onClick={() =>
                          updateVerification(
                            v.id,
                            'Verified',
                            'Approved from executive dashboard.'
                          )
                        }
                        title={`Approve ${v.ownerName}`}
                        aria-label={`Approve ${v.ownerName}`}
                        className="h-6 w-6 rounded-[4px] bg-[#EFF5F3] dark:bg-[#132926] text-[#0F6B5C] dark:text-[#4CC4AE] hover:bg-[#0F6B5C] hover:text-white inline-flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
            <Link
              to={isCitizen ? '/app/records' : '/app/verification'}
              className="px-4 py-2 border-t border-[#0B1524]/6 dark:border-slate-200/8 text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:bg-[#FBFBFA] dark:hover:bg-[#162231] inline-flex items-center justify-between transition-colors"
            >
              <span>{isCitizen ? 'My records' : 'Open queue'}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Bucket 3: Delayed acquisition stages */}
          <div className="flex flex-col min-w-0">
            <div className="px-4 py-3 border-b border-[#0B1524]/7 dark:border-slate-200/9 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] truncate">
                  Delayed stages
                </p>
                <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">Past scheduled due date</p>
              </div>
              <span
                className={`font-mono-num text-[14px] font-semibold tabular-nums ${
                  actionQueues.delayedStages.length > 0 ? 'text-[#B91C1C] dark:text-[#F87171]' : 'text-[#94A3B8]'
                }`}
              >
                {actionQueues.delayedStages.length}
              </span>
            </div>
            <div className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 flex-1">
              {actionQueues.delayedStages.length === 0 ? (
                <p className="px-4 py-6 text-[12px] text-[#7A8594] dark:text-[#7D8A9E]">
                  No overdue stages in scope.
                </p>
              ) : (
                actionQueues.delayedStages.slice(0, 3).map((item) => (
                  <Link
                    key={item.key}
                    to={item.to}
                    className="block px-4 py-2.5 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] truncate">
                        {item.title}
                      </p>
                      <span className="text-[10.5px] font-mono-num font-medium text-[#B91C1C] dark:text-[#F87171] shrink-0">
                        {item.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] truncate mt-0.5">{item.subtitle}</p>
                  </Link>
                ))
              )}
            </div>
            <Link
              to="/app/workflow"
              className="px-4 py-2 border-t border-[#0B1524]/6 dark:border-slate-200/8 text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:bg-[#FBFBFA] dark:hover:bg-[#162231] inline-flex items-center justify-between transition-colors"
            >
              <span>Track workflows</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Bucket 4: Unresolved grievances */}
          <div className="flex flex-col min-w-0">
            <div className="px-4 py-3 border-b border-[#0B1524]/7 dark:border-slate-200/9 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] truncate">
                  Unresolved grievances
                </p>
                <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">Open citizen objections</p>
              </div>
              <span
                className={`font-mono-num text-[14px] font-semibold tabular-nums ${
                  actionQueues.unresolvedGrievances.length > 0
                    ? 'text-[#B91C1C] dark:text-[#F87171]'
                    : 'text-[#94A3B8]'
                }`}
              >
                {actionQueues.unresolvedGrievances.length}
              </span>
            </div>
            <div className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 flex-1">
              {actionQueues.unresolvedGrievances.length === 0 ? (
                <p className="px-4 py-6 text-[12px] text-[#7A8594] dark:text-[#7D8A9E]">
                  No unresolved grievances.
                </p>
              ) : (
                actionQueues.unresolvedGrievances.slice(0, 3).map((g) => (
                  <Link
                    key={g.id}
                    to="/app/grievances"
                    className="block px-4 py-2.5 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] truncate">
                        {g.subject}
                      </p>
                      <span
                        className={`text-[10.5px] font-medium shrink-0 ${
                          g.priority === 'High'
                            ? 'text-[#B91C1C] dark:text-[#F87171]'
                            : g.priority === 'Medium'
                            ? 'text-[#B45309] dark:text-[#FBBF24]'
                            : 'text-[#64748B] dark:text-[#8C99AB]'
                        }`}
                      >
                        {g.priority}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] truncate mt-0.5 font-mono-num">
                      {g.ticketNo} · {g.district}
                    </p>
                  </Link>
                ))
              )}
            </div>
            <Link
              to="/app/grievances"
              className="px-4 py-2 border-t border-[#0B1524]/6 dark:border-slate-200/8 text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:bg-[#FBFBFA] dark:hover:bg-[#162231] inline-flex items-center justify-between transition-colors"
            >
              <span>Resolve grievances</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. PROJECT MONITORING */}
      <section aria-labelledby="section-monitoring" className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2
            id="section-monitoring"
            className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#64748B] dark:text-[#8C99AB]"
          >
            Project Monitoring
          </h2>
          <Link
            to="/app/reports"
            className="text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4] inline-flex items-center gap-1"
          >
            National analytics
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Acquisition Progress Chart + Recently Updated Projects */}
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#0B1524]/7 dark:border-slate-200/9">
                <div>
                  <h3 className="font-display text-[14px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                    {chartMetric === 'parcels'
                      ? 'Acquisition progress'
                      : 'Compensation disbursement trend'}
                  </h3>
                  <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">
                    {districtFilter === 'All'
                      ? 'Cumulative trend across all districts (demo)'
                      : `Scaled view for ${districtFilter} district (demo)`}
                  </p>
                </div>
                <div className="flex items-center p-0.5 bg-[#F3F3F0] dark:bg-[#182536] rounded-[4px] self-start sm:self-auto">
                  {(['parcels', 'disbursed'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setChartMetric(m)}
                      className={`px-2.5 py-1 text-[11.5px] font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                        chartMetric === m
                          ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5]'
                          : 'text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
                      }`}
                    >
                      {m === 'parcels' ? 'Parcels' : '₹ Cr'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[220px] w-full mt-3.5">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 6, right: 10, left: -18, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="2 3"
                      stroke={isDark ? 'rgba(226,232,240,0.08)' : 'rgba(11,21,36,0.07)'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: isDark ? '#8F9CAE' : '#5F6875', fontSize: 11 }}
                      axisLine={{ stroke: isDark ? 'rgba(226,232,240,0.1)' : 'rgba(11,21,36,0.08)' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: isDark ? '#8F9CAE' : '#5F6875', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={
                        <ChartTooltip unit={chartMetric === 'disbursed' ? 'Cr' : 'parcels'} />
                      }
                    />
                    {chartMetric === 'parcels' ? (
                      <>
                        <Area
                          type="monotone"
                          dataKey="verified"
                          name="Verified"
                          stroke="#0B1524"
                          strokeWidth={1.6}
                          fill="#0B1524"
                          fillOpacity={0.04}
                          activeDot={{ r: 3.5, fill: '#0B1524', strokeWidth: 0 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="acquired"
                          name="Acquired"
                          stroke="#0F6B5C"
                          strokeWidth={2}
                          fill="#0F6B5C"
                          fillOpacity={0.08}
                          activeDot={{ r: 3.5, fill: '#0F6B5C', strokeWidth: 0 }}
                        />
                      </>
                    ) : (
                      <Area
                        type="monotone"
                        dataKey="disbursedCr"
                        name="Disbursed"
                        stroke="#0F6B5C"
                        strokeWidth={2}
                        fill="#0F6B5C"
                        fillOpacity={0.08}
                        activeDot={{ r: 3.5, fill: '#0F6B5C', strokeWidth: 0 }}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recently updated projects */}
            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
              <div className="px-4 sm:px-5 py-3 border-b border-[#0B1524]/7 dark:border-slate-200/9 flex items-center justify-between gap-2">
                <h3 className="font-display text-[14px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                  Recently updated projects
                </h3>
                <Link
                  to="/app/projects"
                  className="text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4] inline-flex items-center gap-1"
                >
                  All projects
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {monitoredProjects.length === 0 ? (
                <p className="px-5 py-8 text-[12.5px] text-[#7A8594] dark:text-[#7D8A9E]">
                  No projects match the selected district filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#0B1524]/7 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] text-[11px] font-medium text-[#64748B] dark:text-[#8C99AB]">
                        <th className="py-2 px-4 sm:px-5 whitespace-nowrap">Project</th>
                        <th className="py-2 px-3 whitespace-nowrap">District</th>
                        <th className="py-2 px-3 whitespace-nowrap">Active stage</th>
                        <th className="py-2 px-3 whitespace-nowrap">Updated</th>
                        <th className="py-2 px-4 sm:px-5 text-right whitespace-nowrap">Progress</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 text-[12.5px]">
                      {monitoredProjects.map(({ proj, wf, pct, activeStage, lastStamp }) => {
                        const meta = activeStage ? STAGE_STATUS_META[activeStage.status] : null;
                        return (
                          <tr key={proj.id} className="hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors">
                            <td className="py-2.5 px-4 sm:px-5">
                              <Link
                                to={`/app/projects/${proj.id}`}
                                className="font-medium text-[#0B1524] dark:text-[#EDF1F5] hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] transition-colors block truncate max-w-[230px]"
                              >
                                {proj.title}
                              </Link>
                              <span className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
                                {proj.code}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-[#526071] dark:text-[#97A3B4] whitespace-nowrap">
                              {proj.districts.join(', ')}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <Link
                                to={
                                  wf
                                    ? `/app/projects/${proj.id}?stage=${wf.currentStage}`
                                    : `/app/projects/${proj.id}`
                                }
                                className="inline-flex items-center gap-1.5 text-[12px] text-[#334155] dark:text-[#C5D0DD] hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA]"
                              >
                                {meta && (
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: meta.color }}
                                  />
                                )}
                                <span className="font-mono-num">
                                  {wf ? `S${String(wf.currentStage).padStart(2, '0')}/12` : proj.status}
                                </span>
                              </Link>
                            </td>
                            <td className="py-2.5 px-3 font-mono-num text-[11.5px] text-[#64748B] dark:text-[#8C99AB] whitespace-nowrap">
                              {formatShortMonthDay(lastStamp)}
                            </td>
                            <td className="py-2.5 px-4 sm:px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <div className="w-14 h-1 bg-[#ECECE8] dark:bg-[#1E2E42] rounded-[1px] overflow-hidden hidden sm:block">
                                  <div
                                    className="h-full bg-[#0F6B5C]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="font-mono-num text-[11.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] w-8 text-right">
                                  {pct}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right: District-wise Status + Upcoming Deadlines */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#0B1524]/7 dark:border-slate-200/9 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-[14px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                    District-wise status
                  </h3>
                  <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">Click a district to filter view</p>
                </div>
                {districtFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setDistrictFilter('All')}
                    className="text-[11px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4]"
                  >
                    Show all
                  </button>
                )}
              </div>

              {districtRows.length === 0 ? (
                <p className="px-4 py-6 text-[12px] text-[#7A8594] dark:text-[#7D8A9E]">
                  No district records in the selected date window.
                </p>
              ) : (
                <ul className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
                  {districtRows.map((row) => {
                    const isSelected = districtFilter === row.district;
                    return (
                      <li key={row.district}>
                        <button
                          type="button"
                          onClick={() =>
                            setDistrictFilter(isSelected ? 'All' : row.district)
                          }
                          className={`w-full text-left px-4 py-3 transition-colors ${
                            isSelected ? 'bg-[#EFF5F3] dark:bg-[#132926]' : 'hover:bg-[#FBFBFA] dark:hover:bg-[#162231]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[12.5px]">
                            <span className="font-medium text-[#0B1524] dark:text-[#EDF1F5] flex items-center gap-1.5">
                              {row.district}
                              {isSelected && (
                                <Check className="w-3 h-3 text-[#0F6B5C] dark:text-[#4CC4AE]" />
                              )}
                            </span>
                            <span className="font-mono-num text-[11.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5]">
                              {row.acquiredPct}%
                            </span>
                          </div>
                          <div className="mt-1.5 h-1 bg-[#ECECE8] dark:bg-[#1E2E42] rounded-[1px] overflow-hidden">
                            <div
                              className="h-full bg-[#0F6B5C] transition-all duration-300"
                              style={{ width: `${row.acquiredPct}%` }}
                            />
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#8C99AB] font-mono-num">
                            <span>
                              {row.acquired}/{row.parcels} parcels · {row.areaHa.toFixed(1)} ha
                            </span>
                            <span>Pending {formatINRFromLakhs(row.pendingLakhs)}</span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#0B1524]/7 dark:border-slate-200/9 flex items-center justify-between gap-2">
                <h3 className="font-display text-[14px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                  Upcoming deadlines
                </h3>
                <Link
                  to="/app/workflow"
                  className="text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4]"
                >
                  Schedule
                </Link>
              </div>
              {upcomingDeadlines.length === 0 ? (
                <p className="px-4 py-6 text-[12px] text-[#7A8594] dark:text-[#7D8A9E]">
                  No pending deadlines in view.
                </p>
              ) : (
                <ul className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
                  {upcomingDeadlines.map((dl) => (
                    <li key={dl.key}>
                      <Link
                        to={dl.to}
                        className="block px-4 py-2.5 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] truncate">
                            {dl.stageLabel}
                          </span>
                          <span
                            className={`text-[10.5px] font-mono-num font-medium shrink-0 ${
                              dl.tone === 'overdue'
                                ? 'text-[#B91C1C] dark:text-[#F87171]'
                                : dl.tone === 'due_soon'
                                ? 'text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[#64748B] dark:text-[#8C99AB]'
                            }`}
                          >
                            {dl.dueLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] font-mono-num mt-0.5 truncate">
                          {dl.projectCode} · {dl.district} · Due {dl.dueDate}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. RECENT ACTIVITY */}
      <section aria-labelledby="section-recent-activity" className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2
            id="section-recent-activity"
            className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#64748B] dark:text-[#8C99AB]"
          >
            Recent Activity
          </h2>
          <Link
            to="/app/audit"
            className="text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4] inline-flex items-center gap-1"
          >
            Audit trail
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
          <div className="px-4 sm:px-5 pt-2.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 flex items-center gap-5 overflow-x-auto">
            {ACTIVITY_TABS.map((tab) => {
              const active = activityTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivityTab(tab.id)}
                  className={`pb-2.5 text-[12.5px] font-medium border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#0F6B5C] dark:border-[#2EA68F] text-[#0B1524] dark:text-[#EDF1F5]'
                      : 'border-transparent text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {visibleFeed.length === 0 ? (
            <p className="px-5 py-9 text-[12.5px] text-[#7A8594] dark:text-[#7D8A9E]">
              No activity recorded for the selected filters.
            </p>
          ) : (
            <ul className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
              {visibleFeed.map((item) => (
                <li key={item.id}>
                  <Link
                    to={item.to}
                    className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#FBFBFA] dark:hover:bg-[#162231] transition-colors group"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="mt-0.5 text-[#64748B] dark:text-[#8C99AB] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] shrink-0">
                        {item.category === 'compensation' ? (
                          <IndianRupee className="w-3.5 h-3.5" />
                        ) : item.category === 'documents' ? (
                          <FileText className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11.5px] text-[#64748B] dark:text-[#8C99AB] truncate mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 pl-6 sm:pl-0 shrink-0 text-[11px] font-mono-num text-[#7A8594] dark:text-[#7D8A9E]">
                      <span className="text-[#526071] dark:text-[#97A3B4] font-sans font-medium">
                        {item.categoryLabel}
                      </span>
                      <span className="hidden md:inline truncate max-w-[110px]">
                        {item.meta}
                      </span>
                      <span>{shortDate(item.date)}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#CBD5E1] group-hover:text-[#0F6B5C] dark:hover:text-[#5CD0BA] transition-colors" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};
