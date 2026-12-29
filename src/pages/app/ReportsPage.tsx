import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Download, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  FINANCIAL_YEARS,
  FinancialYear,
  MONTHLY_ACQ_WEIGHTS,
  MONTHLY_GRV_WEIGHTS,
  MONTH_LABELS_FY,
  NATIONAL_ACQUISITION_RECORDS,
  NATIONAL_STATUSES,
  NATIONAL_STATUS_META,
  NationalAcqStatus,
} from '../../data/nationalAnalyticsData';
import {
  IndiaAcquisitionMap,
  StateMapMetric,
} from '../../components/analytics/IndiaAcquisitionMap';
import { downloadCSV, formatINRFromCr } from '../../utils/format';
import { useTheme } from '../../context/ThemeContext';
import {
  ChartTooltip,
  EmptyState,
  PageHeader,
  StatusText,
} from '../../components/shared/Primitives';
import { DataTable, DataTableColumn } from '../../components/shared/DataTable';
import { SortDirection } from '../../components/shared/DataTableParts';

type StateSortKey =
  | 'state'
  | 'parcels'
  | 'areaHa'
  | 'completionPct'
  | 'pendingVerif'
  | 'disbursedCr'
  | 'pendingCr'
  | 'delayedProjects'
  | 'grvClosurePct';

export const ReportsPage: React.FC = () => {
  const { isDark } = useTheme();
  const chartGrid = isDark ? 'rgba(226,232,240,0.08)' : 'rgba(11,21,36,0.06)';
  const chartTick = isDark ? '#8F9CAE' : '#5F6875';
  const chartNeutralBar = isDark ? '#475569' : '#CBD5E1';
  const chartAccent = isDark ? '#2EA68F' : '#0F6B5C';
  const [fyFilter, setFyFilter] = useState<'All' | FinancialYear>('FY 2026-27');
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [districtFilter, setDistrictFilter] = useState<string>('All');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | NationalAcqStatus>('All');

  const [compareMode, setCompareMode] = useState<'state' | 'district'>('state');
  const [sortKey, setSortKey] = useState<StateSortKey>('areaHa');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  // Available cascading dropdown options
  const stateOptions = useMemo(
    () => Array.from(new Set(NATIONAL_ACQUISITION_RECORDS.map((r) => r.state))).sort(),
    []
  );

  const districtOptions = useMemo(() => {
    const src =
      stateFilter === 'All'
        ? NATIONAL_ACQUISITION_RECORDS
        : NATIONAL_ACQUISITION_RECORDS.filter((r) => r.state === stateFilter);
    return Array.from(new Set(src.map((r) => r.district))).sort();
  }, [stateFilter]);

  const projectOptions = useMemo(() => {
    const src = NATIONAL_ACQUISITION_RECORDS.filter((r) => {
      if (stateFilter !== 'All' && r.state !== stateFilter) return false;
      if (districtFilter !== 'All' && r.district !== districtFilter) return false;
      return true;
    });
    const map = new Map<string, string>();
    src.forEach((r) => map.set(r.projectCode, r.projectName));
    return Array.from(map.entries())
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [stateFilter, districtFilter]);

  const handleStateChange = (nextState: string) => {
    setStateFilter(nextState);
    setDistrictFilter('All');
    setProjectFilter('All');
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setDistrictFilter(nextDistrict);
    setProjectFilter('All');
  };

  const isDefaultFilters =
    fyFilter === 'FY 2026-27' &&
    stateFilter === 'All' &&
    districtFilter === 'All' &&
    projectFilter === 'All' &&
    statusFilter === 'All';

  const resetFilters = () => {
    setFyFilter('FY 2026-27');
    setStateFilter('All');
    setDistrictFilter('All');
    setProjectFilter('All');
    setStatusFilter('All');
  };

  // Filtered atomic slice — single source of truth for ALL KPIs, tables, and charts
  const filteredRecords = useMemo(
    () =>
      NATIONAL_ACQUISITION_RECORDS.filter((r) => {
        if (fyFilter !== 'All' && r.financialYear !== fyFilter) return false;
        if (stateFilter !== 'All' && r.state !== stateFilter) return false;
        if (districtFilter !== 'All' && r.district !== districtFilter) return false;
        if (projectFilter !== 'All' && r.projectCode !== projectFilter) return false;
        if (statusFilter !== 'All' && r.status !== statusFilter) return false;
        return true;
      }),
    [fyFilter, stateFilter, districtFilter, projectFilter, statusFilter]
  );

  // Records ignoring ONLY stateFilter so the India map stays interactive & shows all states contextually
  const mapSourceRecords = useMemo(
    () =>
      NATIONAL_ACQUISITION_RECORDS.filter((r) => {
        if (fyFilter !== 'All' && r.financialYear !== fyFilter) return false;
        if (statusFilter !== 'All' && r.status !== statusFilter) return false;
        return true;
      }),
    [fyFilter, statusFilter]
  );

  // Executive KPIs
  const kpis = useMemo(() => {
    const totalParcels = filteredRecords.reduce((s, r) => s + r.totalParcels, 0);
    const verifiedParcels = filteredRecords.reduce((s, r) => s + r.verifiedParcels, 0);
    const pendingVerification = filteredRecords.reduce((s, r) => s + r.pendingVerification, 0);
    const areaUnderAcqHa = filteredRecords.reduce((s, r) => s + r.areaUnderAcquisitionHa, 0);
    const areaAcquiredHa = filteredRecords.reduce((s, r) => s + r.areaAcquiredHa, 0);
    const compAssessedCr = filteredRecords.reduce((s, r) => s + r.compensationAssessedCr, 0);
    const compDisbursedCr = filteredRecords.reduce((s, r) => s + r.compensationDisbursedCr, 0);
    const compPendingCr = filteredRecords.reduce((s, r) => s + r.compensationPendingCr, 0);
    const projectsCompleted = filteredRecords.reduce((s, r) => s + r.projectsCompleted, 0);
    const projectsDelayed = filteredRecords.reduce((s, r) => s + r.projectsDelayed, 0);
    const totalProjectEntries = filteredRecords.length;
    const grievancesTotal = filteredRecords.reduce((s, r) => s + r.grievancesTotal, 0);
    const grievancesResolved = filteredRecords.reduce((s, r) => s + r.grievancesResolved, 0);
    const grievancesOpen = filteredRecords.reduce((s, r) => s + r.grievancesOpen, 0);
    const avgResolutionDays =
      filteredRecords.length > 0
        ? filteredRecords.reduce((s, r) => s + r.avgResolutionDays, 0) / filteredRecords.length
        : 0;

    return {
      totalParcels,
      verifiedPct: totalParcels > 0 ? (verifiedParcels / totalParcels) * 100 : 0,
      pendingVerification,
      areaUnderAcqHa,
      areaAcquiredHa,
      areaCompletionPct: areaUnderAcqHa > 0 ? (areaAcquiredHa / areaUnderAcqHa) * 100 : 0,
      compAssessedCr,
      compDisbursedCr,
      compPendingCr,
      disbPct: compAssessedCr > 0 ? (compDisbursedCr / compAssessedCr) * 100 : 0,
      projectsCompleted,
      projectsDelayed,
      totalProjectEntries,
      grievancesTotal,
      grievancesResolved,
      grievancesOpen,
      grvClosurePct: grievancesTotal > 0 ? (grievancesResolved / grievancesTotal) * 100 : 0,
      avgResolutionDays,
    };
  }, [filteredRecords]);

  // 1. India Map state metrics
  const stateMapMetrics = useMemo<StateMapMetric[]>(() => {
    const map = new Map<
      string,
      {
        state: string;
        parcels: number;
        areaHa: number;
        acquiredHa: number;
        disbursedCr: number;
        pendingCr: number;
        delayedProjects: number;
      }
    >();
    mapSourceRecords.forEach((r) => {
      const curr = map.get(r.state) || {
        state: r.state,
        parcels: 0,
        areaHa: 0,
        acquiredHa: 0,
        disbursedCr: 0,
        pendingCr: 0,
        delayedProjects: 0,
      };
      curr.parcels += r.totalParcels;
      curr.areaHa += r.areaUnderAcquisitionHa;
      curr.acquiredHa += r.areaAcquiredHa;
      curr.disbursedCr += r.compensationDisbursedCr;
      curr.pendingCr += r.compensationPendingCr;
      curr.delayedProjects += r.projectsDelayed;
      map.set(r.state, curr);
    });
    return Array.from(map.values()).map((m) => ({
      ...m,
      completionPct: m.areaHa > 0 ? (m.acquiredHa / m.areaHa) * 100 : 0,
    }));
  }, [mapSourceRecords]);

  // State-wise aggregation table
  const stateRows = useMemo(() => {
    const map = new Map<
      string,
      {
        state: string;
        districts: Set<string>;
        projects: Set<string>;
        parcels: number;
        areaHa: number;
        acquiredHa: number;
        pendingVerif: number;
        disbursedCr: number;
        pendingCr: number;
        completedProjects: number;
        delayedProjects: number;
        grvTotal: number;
        grvResolved: number;
      }
    >();
    filteredRecords.forEach((r) => {
      const curr = map.get(r.state) || {
        state: r.state,
        districts: new Set<string>(),
        projects: new Set<string>(),
        parcels: 0,
        areaHa: 0,
        acquiredHa: 0,
        pendingVerif: 0,
        disbursedCr: 0,
        pendingCr: 0,
        completedProjects: 0,
        delayedProjects: 0,
        grvTotal: 0,
        grvResolved: 0,
      };
      curr.districts.add(r.district);
      curr.projects.add(r.projectCode);
      curr.parcels += r.totalParcels;
      curr.areaHa += r.areaUnderAcquisitionHa;
      curr.acquiredHa += r.areaAcquiredHa;
      curr.pendingVerif += r.pendingVerification;
      curr.disbursedCr += r.compensationDisbursedCr;
      curr.pendingCr += r.compensationPendingCr;
      curr.completedProjects += r.projectsCompleted;
      curr.delayedProjects += r.projectsDelayed;
      curr.grvTotal += r.grievancesTotal;
      curr.grvResolved += r.grievancesResolved;
      map.set(r.state, curr);
    });

    const rows = Array.from(map.values()).map((r) => ({
      state: r.state,
      districtCount: r.districts.size,
      projectCount: r.projects.size,
      parcels: r.parcels,
      areaHa: Number(r.areaHa.toFixed(1)),
      acquiredHa: Number(r.acquiredHa.toFixed(1)),
      completionPct: r.areaHa > 0 ? Number(((r.acquiredHa / r.areaHa) * 100).toFixed(1)) : 0,
      pendingVerif: r.pendingVerif,
      disbursedCr: Number(r.disbursedCr.toFixed(1)),
      pendingCr: Number(r.pendingCr.toFixed(1)),
      completedProjects: r.completedProjects,
      delayedProjects: r.delayedProjects,
      grvTotal: r.grvTotal,
      grvResolved: r.grvResolved,
      grvClosurePct: r.grvTotal > 0 ? Number(((r.grvResolved / r.grvTotal) * 100).toFixed(1)) : 0,
    }));

    return rows.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filteredRecords, sortKey, sortDir]);

  // 2. State / District comparison data
  const comparisonData = useMemo(() => {
    const map = new Map<
      string,
      { label: string; areaHa: number; acquiredHa: number; disbursedCr: number; pendingCr: number }
    >();
    filteredRecords.forEach((r) => {
      const key = compareMode === 'state' ? r.state : r.district;
      const curr = map.get(key) || {
        label: key,
        areaHa: 0,
        acquiredHa: 0,
        disbursedCr: 0,
        pendingCr: 0,
      };
      curr.areaHa += r.areaUnderAcquisitionHa;
      curr.acquiredHa += r.areaAcquiredHa;
      curr.disbursedCr += r.compensationDisbursedCr;
      curr.pendingCr += r.compensationPendingCr;
      map.set(key, curr);
    });
    return Array.from(map.values())
      .map((d) => ({
        ...d,
        areaHa: Number(d.areaHa.toFixed(1)),
        acquiredHa: Number(d.acquiredHa.toFixed(1)),
        disbursedCr: Number(d.disbursedCr.toFixed(1)),
        pendingCr: Number(d.pendingCr.toFixed(1)),
      }))
      .sort((a, b) => b.areaHa - a.areaHa)
      .slice(0, 10);
  }, [filteredRecords, compareMode]);

  // 3. Monthly acquisition progress (distributed strictly from filtered totals)
  const monthlyAcquisitionData = useMemo(() => {
    let runningHa = 0;
    let runningParcels = 0;
    return MONTH_LABELS_FY.map((month, idx) => {
      const w = MONTHLY_ACQ_WEIGHTS[idx];
      const acquiredHa = Number((kpis.areaAcquiredHa * w).toFixed(1));
      const parcelsVerified = Math.round(
        (kpis.totalParcels - kpis.pendingVerification) * w
      );
      runningHa += acquiredHa;
      runningParcels += parcelsVerified;
      return {
        month,
        monthlyHa: acquiredHa,
        cumulativeHa: Number(runningHa.toFixed(1)),
        cumulativeParcels: runningParcels,
      };
    });
  }, [kpis]);

  // 4. Compensation distribution chart
  const compensationChartData = useMemo(
    () =>
      stateRows.map((r) => ({
        name: r.state.length > 12 ? r.state.replace('Madhya Pradesh', 'M.P.').replace('Uttar Pradesh', 'U.P.').replace('Tamil Nadu', 'T.N.').replace('Maharashtra', 'Mah.') : r.state,
        fullName: r.state,
        disbursedCr: r.disbursedCr,
        pendingCr: r.pendingCr,
      })),
    [stateRows]
  );

  // 5. Acquisition status distribution
  const statusDistribution = useMemo(() => {
    return NATIONAL_STATUSES.map((status) => {
      const rows = filteredRecords.filter((r) => r.status === status);
      const parcels = rows.reduce((s, r) => s + r.totalParcels, 0);
      return {
        status,
        count: rows.length,
        parcels,
        color: NATIONAL_STATUS_META[status].color,
      };
    }).filter((s) => s.count > 0);
  }, [filteredRecords]);

  // 6. Project completion trends across FY 2024-25 -> FY 2026-27 (respects state/district/project filters)
  const projectTrendData = useMemo(() => {
    return FINANCIAL_YEARS.map((fy) => {
      const slice = NATIONAL_ACQUISITION_RECORDS.filter((r) => {
        if (r.financialYear !== fy) return false;
        if (stateFilter !== 'All' && r.state !== stateFilter) return false;
        if (districtFilter !== 'All' && r.district !== districtFilter) return false;
        if (projectFilter !== 'All' && r.projectCode !== projectFilter) return false;
        return true;
      });
      return {
        fy,
        completed: slice.reduce((s, r) => s + r.projectsCompleted, 0),
        active: slice.reduce((s, r) => s + r.projectsActive, 0),
        delayed: slice.reduce((s, r) => s + r.projectsDelayed, 0),
      };
    });
  }, [stateFilter, districtFilter, projectFilter]);

  // 7. Grievance resolution trends (strictly consistent with filtered totals)
  const grievanceTrendData = useMemo(() => {
    return MONTH_LABELS_FY.map((month, idx) => {
      const w = MONTHLY_GRV_WEIGHTS[idx];
      const filed = Math.max(0, Math.round(kpis.grievancesTotal * w));
      // Slight ramp upward in resolution efficiency toward Q4
      const efficiencyAdj = 0.88 + (idx / 11) * 0.2;
      const resolved = Math.min(
        filed,
        Math.round(kpis.grievancesResolved * w * efficiencyAdj)
      );
      return {
        month,
        filed,
        resolved,
        closureRate: filed > 0 ? Math.round((resolved / filed) * 100) : 0,
      };
    });
  }, [kpis]);

  // Executive insight highlights
  const insights = useMemo(() => {
    if (stateRows.length === 0) return null;
    const leader = [...stateRows].sort((a, b) => b.completionPct - a.completionPct)[0];
    const highestPending = [...stateRows].sort((a, b) => b.pendingCr - a.pendingCr)[0];
    return {
      leader,
      highestPending,
    };
  }, [stateRows]);

  const handleSort = (key: string) => {
    const typed = key as StateSortKey;
    if (sortKey === typed) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(typed);
      setSortDir('desc');
    }
  };

  const handleExportRows = () => {
    downloadCSV(
      'bhusetu-national-analytics-filtered-demo.csv',
      [
        'Financial Year',
        'State',
        'District',
        'Project Code',
        'Project Name',
        'Sector',
        'Status',
        'Total Parcels',
        'Pending Verification',
        'Area Under Acq (ha)',
        'Area Acquired (ha)',
        'Assessed (Cr)',
        'Disbursed (Cr)',
        'Pending (Cr)',
        'Grievances Total',
        'Grievances Resolved',
        'Avg Resolution Days',
      ],
      filteredRecords.map((r) => [
        r.financialYear,
        r.state,
        r.district,
        r.projectCode,
        r.projectName,
        r.sector,
        r.status,
        r.totalParcels,
        r.pendingVerification,
        r.areaUnderAcquisitionHa,
        r.areaAcquiredHa,
        r.compensationAssessedCr,
        r.compensationDisbursedCr,
        r.compensationPendingCr,
        r.grievancesTotal,
        r.grievancesResolved,
        r.avgResolutionDays,
      ])
    );
  };

  const handleExportStateSummary = () => {
    downloadCSV(
      'bhusetu-state-summary-demo.csv',
      [
        'State',
        'Districts',
        'Projects',
        'Total Parcels',
        'Area Under Acq (ha)',
        'Area Acquired (ha)',
        'Completion %',
        'Pending Verification',
        'Disbursed (Cr)',
        'Pending (Cr)',
        'Completed Projects',
        'Delayed Projects',
        'Grievance Closure %',
      ],
      stateRows.map((r) => [
        r.state,
        r.districtCount,
        r.projectCount,
        r.parcels,
        r.areaHa,
        r.acquiredHa,
        r.completionPct,
        r.pendingVerif,
        r.disbursedCr,
        r.pendingCr,
        r.completedProjects,
        r.delayedProjects,
        r.grvClosurePct,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Governance' },
          { label: 'National Analytics' },
        ]}
        title="National Land Acquisition Monitoring"
        description="Executive analytics across states, districts, compensation expenditure, verification bottlenecks, project completion, and grievance resolution."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportStateSummary}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-medium bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              State Summary CSV
            </button>
            <button
              type="button"
              onClick={handleExportRows}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px] hover:bg-[#152338] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export Filtered CSV
            </button>
          </div>
        }
      />

      {/* Clear Sample Analytics Disclaimer */}
      <div className="flex items-start gap-2.5 px-3.5 py-2 rounded-[6px] bg-[#FEFCE8] border border-[#FDE68A]/80 text-[12px] text-[#854D0E]">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B45309] dark:text-[#FBBF24]" />
        <p>
          <span className="font-semibold">Illustrative sample analytics only:</span> All state,
          district, financial, project, and grievance figures on this page come from a consistent
          demonstration dataset and do <span className="font-semibold">not</span> represent official
          government statistics.
        </p>
      </div>

      {/* 5-Filter Bar */}
      <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
        <div>
          <label className="block text-[11px] font-semibold text-[#5F6875] dark:text-[#8F9CAE] mb-1">
            Financial Year
          </label>
          <select
            value={fyFilter}
            onChange={(e) => setFyFilter(e.target.value as 'All' | FinancialYear)}
            className="w-full h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
          >
            <option value="All">All Financial Years</option>
            {FINANCIAL_YEARS.map((fy) => (
              <option key={fy} value={fy}>
                {fy}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#5F6875] dark:text-[#8F9CAE] mb-1">State</label>
          <select
            value={stateFilter}
            onChange={(e) => handleStateChange(e.target.value)}
            className="w-full h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
          >
            <option value="All">All States (8)</option>
            {stateOptions.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#5F6875] dark:text-[#8F9CAE] mb-1">District</label>
          <select
            value={districtFilter}
            onChange={(e) => handleDistrictChange(e.target.value)}
            className="w-full h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
          >
            <option value="All">All Districts</option>
            {districtOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#5F6875] dark:text-[#8F9CAE] mb-1">Project</label>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="w-full h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
          >
            <option value="All">All Projects</option>
            {projectOptions.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#5F6875] dark:text-[#8F9CAE] mb-1">
            Acquisition Status
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | NationalAcqStatus)}
            className="w-full h-8 px-2.5 text-[12px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#0B1524] dark:text-[#EDF1F5]"
          >
            <option value="All">All Statuses</option>
            {NATIONAL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          disabled={isDefaultFilters}
          className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-[12px] font-medium bg-[#F4F4F1] dark:bg-[#162231] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[4px] text-[#334155] dark:text-[#C5D0DD] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#EAEAE5] disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filters
        </button>
      </div>

      {filteredRecords.length === 0 ? (
        <EmptyState
          title="No sample records match this filter combination"
          description="Try resetting filters or broadening the state, project, or acquisition status selection."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="h-8 px-3.5 text-[12px] font-semibold bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] rounded-[4px]"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          {/* Executive Summary Strip */}
          {insights && (
            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F6B5C] dark:text-[#4CC4AE]">
                  Executive Summary · {fyFilter === 'All' ? 'FY 2024–27 Combined' : fyFilter}
                </p>
                <p className="text-[13.5px] text-[#334155] dark:text-[#C5D0DD] leading-relaxed">
                  Across <strong className="text-[#0B1524] dark:text-[#EDF1F5]">{stateRows.length}</strong> monitored{' '}
                  {stateRows.length === 1 ? 'state' : 'states'},{' '}
                  <strong className="font-mono-num text-[#0F6B5C] dark:text-[#4CC4AE]">
                    {kpis.areaCompletionPct.toFixed(1)}%
                  </strong>{' '}
                  of targeted land area is acquired and{' '}
                  <strong className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">
                    {kpis.disbPct.toFixed(1)}%
                  </strong>{' '}
                  of assessed compensation has been disbursed. Leading completion:{' '}
                  <strong className="text-[#0B1524] dark:text-[#EDF1F5]">
                    {insights.leader.state} ({insights.leader.completionPct}%)
                  </strong>
                  . Largest pending payout:{' '}
                  <strong className="text-[#B45309] dark:text-[#FBBF24]">
                    {insights.highestPending.state} (₹{insights.highestPending.pendingCr} Cr)
                  </strong>
                  .
                </p>
              </div>
              {kpis.projectsDelayed > 0 && (
                <div className="inline-flex items-center gap-2 px-3 py-2 rounded-[4px] bg-[#FEF2F2] dark:bg-[#2A161A] border border-[#FECACA] text-[12px] font-medium text-[#991B1B] dark:text-[#FCA5A5] shrink-0">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {kpis.projectsDelayed} delayed{' '}
                    {kpis.projectsDelayed === 1 ? 'project' : 'projects'} require review
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Unified 8-Cell Hairline KPI Matrix */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#0B1524]/8 dark:bg-slate-200/10 border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden">
            <div className="bg-white dark:bg-[#111A26] p-4">
              <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Total Land Parcels</p>
              <p className="font-mono-num text-[20px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tracking-tight tabular-nums">
                {kpis.totalParcels.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-[#0F6B5C] dark:text-[#4CC4AE] mt-0.5 font-mono-num">
                {kpis.verifiedPct.toFixed(1)}% ownership verified
              </p>
            </div>

            <div className="bg-white dark:bg-[#111A26] p-4">
              <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Area Under Acquisition</p>
              <p className="font-mono-num text-[20px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tracking-tight tabular-nums">
                {kpis.areaUnderAcqHa.toLocaleString('en-IN', { maximumFractionDigits: 1 })} ha
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5 font-mono-num">
                {kpis.areaAcquiredHa.toFixed(1)} ha acquired ({kpis.areaCompletionPct.toFixed(1)}%)
              </p>
            </div>

            <div className="bg-white dark:bg-[#111A26] p-4">
              <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Compensation Expenditure</p>
              <p className="font-mono-num text-[20px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] mt-1 tracking-tight tabular-nums">
                {formatINRFromCr(kpis.compDisbursedCr)}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5 font-mono-num">
                {kpis.disbPct.toFixed(1)}% of {formatINRFromCr(kpis.compAssessedCr)} assessed
              </p>
            </div>

            <div className="bg-white dark:bg-[#111A26] p-4">
              <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Pending Compensation</p>
              <p className="font-mono-num text-[20px] font-semibold text-[#B45309] dark:text-[#FBBF24] mt-1 tracking-tight tabular-nums">
                {formatINRFromCr(kpis.compPendingCr)}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Awaiting approval or release</p>
            </div>

            <div className="bg-white dark:bg-[#111A26] p-4">
              <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Completed Projects</p>
              <p className="font-mono-num text-[20px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] mt-1 tracking-tight tabular-nums">
                {kpis.projectsCompleted}
                <span className="text-[13px] font-normal text-[#64748B] dark:text-[#8C99AB]">
                  {' '}
                  / {kpis.totalProjectEntries}
                </span>
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Handover &amp; closure recorded</p>
            </div>

            <div className="bg-white dark:bg-[#111A26] p-4">
              <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Delayed Projects</p>
              <p className="font-mono-num text-[20px] font-semibold text-[#B91C1C] dark:text-[#F87171] mt-1 tracking-tight tabular-nums">
                {kpis.projectsDelayed}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Beyond target schedule</p>
            </div>

            <div className="bg-white dark:bg-[#111A26] p-4">
              <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Pending Verification</p>
              <p className="font-mono-num text-[20px] font-semibold text-[#2563EB] dark:text-[#60A5FA] mt-1 tracking-tight tabular-nums">
                {kpis.pendingVerification.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5">Parcels awaiting title sign-off</p>
            </div>

            <div className="bg-white dark:bg-[#111A26] p-4">
              <p className="text-[11.5px] font-medium text-[#5F6875] dark:text-[#8F9CAE]">Grievance Resolution</p>
              <p className="font-mono-num text-[20px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] mt-1 tracking-tight tabular-nums">
                {kpis.grvClosurePct.toFixed(1)}%
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] mt-0.5 font-mono-num">
                {kpis.grievancesResolved}/{kpis.grievancesTotal} closed · avg{' '}
                {kpis.avgResolutionDays.toFixed(0)}d
              </p>
            </div>
          </div>

          {/* Row 1: India State Map + Acquisition Status Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                    India State-Wise Acquisition Map
                  </h2>
                  <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE]">
                    Marker size reflects land area (ha); color reflects completion %. Click a state
                    to filter the dashboard.
                  </p>
                </div>
                {stateFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => handleStateChange('All')}
                    className="text-[12px] font-semibold text-[#0F6B5C] dark:text-[#4CC4AE] hover:underline whitespace-nowrap"
                  >
                    Clear {stateFilter}
                  </button>
                )}
              </div>
              <IndiaAcquisitionMap
                stateMetrics={stateMapMetrics}
                selectedState={stateFilter}
                onSelectState={handleStateChange}
              />
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5 flex flex-col">
              <div>
                <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                  Acquisition Status Distribution
                </h2>
                <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5">
                  Parcel distribution across stages. Click a row to filter.
                </p>
              </div>
              <div className="h-[200px] w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      dataKey="parcels"
                      nameKey="status"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={2}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    >
                      {statusDistribution.map((entry) => (
                        <Cell key={entry.status} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip unit="parcels" />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 mt-2 flex-1">
                {statusDistribution.map((s) => {
                  const pct = kpis.totalParcels > 0 ? (s.parcels / kpis.totalParcels) * 100 : 0;
                  const active = statusFilter === s.status;
                  return (
                    <button
                      key={s.status}
                      type="button"
                      onClick={() => setStatusFilter(active ? 'All' : s.status)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[4px] text-[12px] transition-colors ${
                        active ? 'bg-[#F4F4F1] dark:bg-[#162231] font-semibold' : 'hover:bg-[#FAFAF8] dark:hover:bg-[#162231]'
                      }`}
                    >
                      <StatusText label={s.status} color={s.color} />
                      <span className="font-mono-num text-[#475569] dark:text-[#9DA9B9]">
                        {s.parcels.toLocaleString('en-IN')} ({pct.toFixed(0)}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 2: State/District Comparison + Compensation Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                    {compareMode === 'state' ? 'State' : 'District'} Land Acquisition Comparison
                  </h2>
                  <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE]">
                    Target area under acquisition vs. acquired area (ha).
                  </p>
                </div>
                <div className="inline-flex rounded-[4px] border border-[#0B1524]/12 dark:border-slate-200/14 p-0.5 bg-[#F4F4F1] dark:bg-[#162231] self-start">
                  <button
                    type="button"
                    onClick={() => setCompareMode('state')}
                    className={`px-2.5 py-1 text-[11.5px] font-semibold rounded-[4px] ${
                      compareMode === 'state' ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5]' : 'text-[#5F6875] dark:text-[#8F9CAE]'
                    }`}
                  >
                    By State
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareMode('district')}
                    className={`px-2.5 py-1 text-[11.5px] font-semibold rounded-[4px] ${
                      compareMode === 'district' ? 'bg-white dark:bg-[#111A26] text-[#0B1524] dark:text-[#EDF1F5]' : 'text-[#5F6875] dark:text-[#8F9CAE]'
                    }`}
                  >
                    By District
                  </button>
                </div>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={comparisonData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartGrid}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: chartTick, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      angle={-18}
                      textAnchor="end"
                    />
                    <YAxis
                      tick={{ fill: chartTick, fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ChartTooltip unit="ha" />} />
                    <Bar
                      dataKey="areaHa"
                      name="Under Acquisition"
                      fill={chartNeutralBar}
                      radius={[3, 3, 0, 0]}
                      maxBarSize={32}
                    />
                    <Bar
                      dataKey="acquiredHa"
                      name="Acquired"
                      fill={chartAccent}
                      radius={[3, 3, 0, 0]}
                      maxBarSize={32}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                    Compensation Distribution (₹ Cr)
                  </h2>
                  <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE]">
                    Disbursed expenditure vs. pending compensation by state.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11.5px] text-[#5F6875] dark:text-[#8F9CAE]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0F6B5C]" />
                    Disbursed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#D97706]" />
                    Pending
                  </span>
                </div>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={compensationChartData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 20 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartGrid}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: chartTick, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis
                      tick={{ fill: chartTick, fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ChartTooltip unit="₹ Cr" />} />
                    <Bar
                      dataKey="disbursedCr"
                      name="Disbursed"
                      stackId="a"
                      fill={chartAccent}
                      maxBarSize={38}
                    />
                    <Bar
                      dataKey="pendingCr"
                      name="Pending"
                      stackId="a"
                      fill={isDark ? '#F59E0B' : '#D97706'}
                      radius={[3, 3, 0, 0]}
                      maxBarSize={38}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 3: Monthly Acquisition Progress + Project Completion Trends + Grievance Resolution Trends */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5">
              <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                Monthly Acquisition Progress
              </h2>
              <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5 mb-3">
                Cumulative acquired land area (ha) across fiscal months.
              </p>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={monthlyAcquisitionData}
                    margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartGrid}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: chartTick, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: chartTick, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ChartTooltip unit="ha" />} />
                    <Area
                      type="monotone"
                      dataKey="cumulativeHa"
                      name="Cumulative Acquired"
                      stroke={chartAccent}
                      fill={isDark ? 'rgba(46,166,143,0.16)' : '#ECF5F3'}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5">
              <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                Project Completion Trends
              </h2>
              <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5 mb-3">
                Completed, active &amp; delayed projects (FY 2024–27).
              </p>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={projectTrendData}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartGrid}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="fy"
                      tick={{ fill: chartTick, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: chartTick, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="completed"
                      name="Completed"
                      stroke={chartAccent}
                      strokeWidth={2.2}
                      dot={{ r: 3.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="active"
                      name="Active"
                      stroke={isDark ? '#60A5FA' : '#2563EB'}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="delayed"
                      name="Delayed"
                      stroke={isDark ? '#F87171' : '#B91C1C'}
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] p-4 sm:p-5">
              <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                Grievance Resolution Trends
              </h2>
              <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5 mb-3">
                Monthly complaints filed vs. resolved.
              </p>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={grievanceTrendData}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={chartGrid}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: chartTick, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: chartTick, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar
                      dataKey="filed"
                      name="Filed"
                      fill={chartNeutralBar}
                      radius={[2, 2, 0, 0]}
                      maxBarSize={16}
                    />
                    <Line
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#0F6B5C"
                      strokeWidth={2.2}
                      dot={{ r: 2.5 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Sortable State-Wise Performance Table */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
              <div>
                <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                  State-Wise Acquisition Statistics (Demo)
                </h2>
                <p className="text-[12px] text-[#64748B] dark:text-[#8C99AB]">
                  Sort any column, toggle visible metrics, or click a state row to filter charts.
                </p>
              </div>
              <span className="font-mono-num text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
                {stateRows.length} {stateRows.length === 1 ? 'state' : 'states'} ·{' '}
                {filteredRecords.length} project entries
              </span>
            </div>

            <DataTable
              data={stateRows}
              rowKey={(row) => row.state}
              searchPlaceholder="Search state…"
              searchAccessor={(row) => row.state}
              defaultSortKey="completionPct"
              defaultSortDir="desc"
              defaultPageSize={12}
              pageSizeOptions={[8, 12, 20, 40]}
              selectable
              exportFileName="bhusetu-state-statistics-demo.csv"
              itemLabel="states"
              activeRowKey={stateFilter === 'All' ? null : stateFilter}
              onRowClick={(row) =>
                handleStateChange(stateFilter === row.state ? 'All' : row.state)
              }
              columns={
                [
                  {
                    id: 'state',
                    label: 'State',
                    sortable: true,
                    hideable: false,
                    sortValue: (row) => row.state,
                    exportValue: (row) => row.state,
                    render: (row) => (
                      <div className="whitespace-nowrap">
                        <p className="font-semibold text-[#0B1524] dark:text-[#EDF1F5]">{row.state}</p>
                        <p className="text-[11px] text-[#7A8594] dark:text-[#7D8A9E]">
                          {row.districtCount} districts · {row.projectCount} projects
                        </p>
                      </div>
                    ),
                  },
                  {
                    id: 'parcels',
                    label: 'Parcels',
                    align: 'right',
                    sortable: true,
                    sortValue: (row) => row.parcels,
                    exportValue: (row) => row.parcels,
                    render: (row) => (
                      <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">
                        {row.parcels.toLocaleString('en-IN')}
                      </span>
                    ),
                  },
                  {
                    id: 'areaHa',
                    label: 'Area (ha)',
                    align: 'right',
                    sortable: true,
                    sortValue: (row) => row.areaHa,
                    exportValue: (row) => Number(row.areaHa.toFixed(1)),
                    render: (row) => (
                      <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">{row.areaHa.toFixed(1)}</span>
                    ),
                  },
                  {
                    id: 'completionPct',
                    label: 'Completion',
                    align: 'right',
                    sortable: true,
                    sortValue: (row) => row.completionPct,
                    exportValue: (row) => `${row.completionPct.toFixed(1)}%`,
                    render: (row) => (
                      <span className="font-mono-num font-semibold text-[#0F6B5C] dark:text-[#4CC4AE]">
                        {row.completionPct.toFixed(1)}%
                      </span>
                    ),
                  },
                  {
                    id: 'pendingVerif',
                    label: 'Pending Verif.',
                    align: 'right',
                    sortable: true,
                    sortValue: (row) => row.pendingVerif,
                    exportValue: (row) => row.pendingVerif,
                    render: (row) => (
                      <span className="font-mono-num text-[#2563EB] dark:text-[#60A5FA]">
                        {row.pendingVerif.toLocaleString('en-IN')}
                      </span>
                    ),
                  },
                  {
                    id: 'disbursedCr',
                    label: 'Disbursed (₹ Cr)',
                    align: 'right',
                    sortable: true,
                    sortValue: (row) => row.disbursedCr,
                    exportValue: (row) => Number(row.disbursedCr.toFixed(1)),
                    render: (row) => (
                      <span className="font-mono-num font-semibold text-[#0F6B5C] dark:text-[#4CC4AE]">
                        ₹{row.disbursedCr.toFixed(1)}
                      </span>
                    ),
                  },
                  {
                    id: 'pendingCr',
                    label: 'Pending (₹ Cr)',
                    align: 'right',
                    sortable: true,
                    sortValue: (row) => row.pendingCr,
                    exportValue: (row) => Number(row.pendingCr.toFixed(1)),
                    render: (row) => (
                      <span className="font-mono-num text-[#B45309] dark:text-[#FBBF24]">
                        ₹{row.pendingCr.toFixed(1)}
                      </span>
                    ),
                  },
                  {
                    id: 'delayedProjects',
                    label: 'Delayed',
                    align: 'right',
                    sortable: true,
                    sortValue: (row) => row.delayedProjects,
                    exportValue: (row) => row.delayedProjects,
                    render: (row) => (
                      <span
                        className={`font-mono-num ${
                          row.delayedProjects > 0
                            ? 'font-semibold text-[#B91C1C] dark:text-[#F87171]'
                            : 'text-[#64748B] dark:text-[#8C99AB]'
                        }`}
                      >
                        {row.delayedProjects}
                      </span>
                    ),
                  },
                  {
                    id: 'grvClosurePct',
                    label: 'Grievance Closure',
                    align: 'right',
                    sortable: true,
                    sortValue: (row) => row.grvClosurePct,
                    exportValue: (row) => `${row.grvClosurePct.toFixed(1)}%`,
                    render: (row) => (
                      <span className="font-mono-num text-[#0B1524] dark:text-[#EDF1F5]">
                        {row.grvClosurePct.toFixed(1)}%
                      </span>
                    ),
                  },
                ] as DataTableColumn<(typeof stateRows)[number]>[]
              }
            />
          </div>
        </>
      )}
    </div>
  );
};
