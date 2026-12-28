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
import { ArrowRight, ArrowUpRight, Check, X } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { PROGRESS_TIMELINE_DATA } from '../../data/demoData';
import {
  AnimatedNumber,
  ChartTooltip,
  PageHeader,
  StatusText,
} from '../../components/shared/Primitives';
import { STATUS_COLORS, formatINRFromLakhs } from '../../utils/format';

export const DashboardHome: React.FC = () => {
  const {
    role,
    currentProfile,
    parcels,
    projects,
    workflows,
    verifications,
    grievances,
    notifications,
    activities,
    updateVerification,
    markNotificationRead,
  } = useBhuSetu();

  const [chartRange, setChartRange] = useState<'6m' | '12m'>('12m');
  const [chartMetric, setChartMetric] = useState<'parcels' | 'disbursed'>('parcels');
  const [feedTab, setFeedTab] = useState<'activity' | 'notifications'>('notifications');

  const scopedParcels = useMemo(() => {
    if (role === 'citizen') {
      return parcels
        .filter((p) => p.ownerName === 'Ramesh Chandra Verma' || p.village === 'Atrauli')
        .slice(0, 4);
    }
    return parcels;
  }, [parcels, role]);

  const metrics = useMemo(() => {
    const totalParcels = scopedParcels.length;
    const acquiredCount = scopedParcels.filter((p) =>
      ['Acquired', 'Disbursed'].includes(p.acquisitionStatus)
    ).length;
    const verifiedCount = scopedParcels.filter(
      (p) => p.verificationStatus === 'Verified'
    ).length;
    const pendingVerification = scopedParcels.filter(
      (p) => p.verificationStatus === 'Pending' || p.verificationStatus === 'Clarification Needed'
    ).length;
    const disputedCount = scopedParcels.filter(
      (p) => p.verificationStatus === 'Disputed'
    ).length;
    const disbursedLakhs = scopedParcels.reduce((s, p) => s + p.disbursedAmountLakhs, 0);
    const assessedLakhs = scopedParcels.reduce((s, p) => s + p.assessedAmountLakhs, 0);
    const pendingLakhs = scopedParcels.reduce(
      (s, p) => s + Math.max(0, p.assessedAmountLakhs - p.disbursedAmountLakhs),
      0
    );
    const openGrievances = grievances.filter((g) => g.status !== 'Resolved').length;
    const highPriorityGrievances = grievances.filter(
      (g) => g.status !== 'Resolved' && g.priority === 'High'
    ).length;

    const pendingWorkflowGates = workflows.reduce(
      (acc, w) => acc + w.stages.filter((s) => s.status === 'pending_approval').length,
      0
    );

    return {
      totalParcels,
      acquiredCount,
      acquisitionPct: totalParcels > 0 ? Math.round((acquiredCount / totalParcels) * 100) : 0,
      verifiedCount,
      verifiedPct: totalParcels > 0 ? Math.round((verifiedCount / totalParcels) * 100) : 0,
      pendingVerification,
      disputedCount,
      disbursedLakhs,
      assessedLakhs,
      pendingLakhs,
      disbursedPct: assessedLakhs > 0 ? Math.round((disbursedLakhs / assessedLakhs) * 100) : 0,
      openGrievances,
      highPriorityGrievances,
      pendingWorkflowGates,
    };
  }, [scopedParcels, grievances, workflows]);

  const chartData = useMemo(
    () => (chartRange === '6m' ? PROGRESS_TIMELINE_DATA.slice(-6) : PROGRESS_TIMELINE_DATA),
    [chartRange]
  );

  const statusDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    scopedParcels.forEach((p) => {
      counts.set(p.acquisitionStatus, (counts.get(p.acquisitionStatus) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, value]) => ({
        name,
        value,
        pct: scopedParcels.length > 0 ? Math.round((value / scopedParcels.length) * 100) : 0,
        color: STATUS_COLORS[name as keyof typeof STATUS_COLORS]?.stroke || '#64748B',
      }))
      .sort((a, b) => b.value - a.value);
  }, [scopedParcels]);

  const pendingApprovals = useMemo(
    () =>
      verifications
        .filter((v) => v.status === 'Pending' || v.status === 'Clarification Needed')
        .slice(0, 4),
    [verifications]
  );

  const roleNotifications = useMemo(
    () =>
      notifications
        .filter(
          (n) =>
            n.targetRoles.includes(role) ||
            (role === 'state_admin' && n.targetRoles.includes('admin'))
        )
        .slice(0, 5),
    [notifications, role]
  );

  const wfMap = useMemo(() => new Map(workflows.map((w) => [w.projectId, w])), [workflows]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={
          role === 'citizen'
            ? 'Landholding Overview'
            : role === 'agency'
            ? 'Corridor Readiness'
            : role === 'officer'
            ? 'District Acquisition Desk'
            : role === 'state_admin'
            ? 'State Acquisition Overview'
            : 'National Acquisition Overview'
        }
        description={`${currentProfile.label} · ${currentProfile.jurisdiction}`}
        actions={
          role === 'citizen' ? (
            <Link
              to="/app/grievances"
              className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] text-white rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap"
            >
              Submit Grievance
            </Link>
          ) : (
            <>
              <Link
                to="/app/records"
                className="inline-flex items-center h-8 px-3 text-[12.5px] font-medium bg-white border border-[#0B1524]/12 text-[#0B1524] rounded-[4px] hover:bg-[#F6F6F4] transition-colors whitespace-nowrap"
              >
                Land Records
              </Link>
              <Link
                to="/app/map"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] text-white rounded-[4px] hover:bg-[#162336] transition-colors whitespace-nowrap"
              >
                Open GIS Map
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </>
          )
        }
      />

      {/* Unified Hairline Summary Strip (Replaces 7 repetitive KPI cards) */}
      <section
        aria-label="Key acquisition summaries"
        className="bg-white border border-[#0B1524]/8 rounded-[6px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#0B1524]/8 overflow-hidden"
      >
        <Link
          to="/app/records"
          className="p-4 sm:p-5 hover:bg-[#FBFBFA] transition-colors flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#64748B]">Acquisition Progress</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#CBD5E1] group-hover:text-[#0F6B5C] transition-colors" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-display text-[24px] font-bold tracking-tight text-[#0B1524] tabular-nums leading-none">
              <AnimatedNumber value={metrics.acquisitionPct} suffix="%" />
            </span>
            <span className="font-mono-num text-[11.5px] text-[#64748B]">
              {metrics.acquiredCount}/{metrics.totalParcels} parcels
            </span>
          </div>
          <div className="mt-3 h-1 bg-[#ECECE8] rounded-[1px] overflow-hidden">
            <div
              className="h-full bg-[#0F6B5C] transition-all duration-500"
              style={{ width: `${metrics.acquisitionPct}%` }}
            />
          </div>
        </Link>

        <Link
          to={role === 'citizen' ? '/app/records' : '/app/verification'}
          className="p-4 sm:p-5 hover:bg-[#FBFBFA] transition-colors flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#64748B]">Pending Approvals</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#CBD5E1] group-hover:text-[#0F6B5C] transition-colors" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-display text-[24px] font-bold tracking-tight text-[#0B1524] tabular-nums leading-none">
              <AnimatedNumber value={metrics.pendingVerification + metrics.pendingWorkflowGates} />
            </span>
            <span className="text-[11.5px] text-[#B45309] font-medium">
              {metrics.pendingVerification} verification
            </span>
          </div>
          <p className="mt-3 text-[11.5px] text-[#64748B] truncate">
            {metrics.pendingWorkflowGates} stage gate{metrics.pendingWorkflowGates === 1 ? '' : 's'} ·{' '}
            {metrics.disputedCount} disputed
          </p>
        </Link>

        <Link
          to="/app/compensation"
          className="p-4 sm:p-5 hover:bg-[#FBFBFA] transition-colors flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#64748B]">Compensation Disbursed</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#CBD5E1] group-hover:text-[#0F6B5C] transition-colors" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-mono-num text-[21px] font-semibold tracking-tight text-[#0B1524] leading-none">
              {formatINRFromLakhs(metrics.disbursedLakhs)}
            </span>
            <span className="font-mono-num text-[11.5px] text-[#0F6B5C] font-medium">
              {metrics.disbursedPct}%
            </span>
          </div>
          <p className="mt-3 text-[11.5px] text-[#64748B] font-mono-num truncate">
            Pending {formatINRFromLakhs(metrics.pendingLakhs)}
          </p>
        </Link>

        <Link
          to="/app/grievances"
          className="p-4 sm:p-5 hover:bg-[#FBFBFA] transition-colors flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#64748B]">Open Grievances</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#CBD5E1] group-hover:text-[#0F6B5C] transition-colors" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-display text-[24px] font-bold tracking-tight text-[#0B1524] tabular-nums leading-none">
              <AnimatedNumber value={metrics.openGrievances} />
            </span>
            {metrics.highPriorityGrievances > 0 && (
              <span className="text-[11.5px] text-[#B91C1C] font-medium">
                {metrics.highPriorityGrievances} high priority
              </span>
            )}
          </div>
          <p className="mt-3 text-[11.5px] text-[#64748B] truncate">
            Active across {projects.length} corridors (demo)
          </p>
        </Link>
      </section>

      {/* Primary Data Row: Progress Chart + Verification & Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white border border-[#0B1524]/8 rounded-[6px] p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#0B1524]/7">
            <div>
              <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524]">
                {chartMetric === 'parcels' ? 'Acquisition progress' : 'Compensation disbursement'}
              </h2>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                {chartMetric === 'parcels'
                  ? 'Cumulative verified and acquired parcels over time'
                  : 'Cumulative demo disbursement trend (₹ Crore)'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center p-0.5 bg-[#F3F3F0] rounded-[4px]">
                {(['parcels', 'disbursed'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setChartMetric(m)}
                    className={`px-2.5 py-1 text-[11.5px] font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                      chartMetric === m
                        ? 'bg-white text-[#0B1524]'
                        : 'text-[#64748B] hover:text-[#0B1524]'
                    }`}
                  >
                    {m === 'parcels' ? 'Parcels' : '₹ Cr'}
                  </button>
                ))}
              </div>
              <div className="flex items-center p-0.5 bg-[#F3F3F0] rounded-[4px]">
                {(['6m', '12m'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setChartRange(r)}
                    className={`px-2 py-1 text-[11.5px] font-medium rounded-[3px] transition-colors whitespace-nowrap ${
                      chartRange === r
                        ? 'bg-white text-[#0B1524]'
                        : 'text-[#64748B] hover:text-[#0B1524]'
                    }`}
                  >
                    {r.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="h-[250px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="2 3"
                  stroke="rgba(11,21,36,0.07)"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(11,21,36,0.08)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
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
                      strokeWidth={1.75}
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

        {/* Land Verification & Status Breakdown */}
        <div className="lg:col-span-4 bg-white border border-[#0B1524]/8 rounded-[6px] p-4 sm:p-5 flex flex-col">
          <div className="pb-3.5 border-b border-[#0B1524]/7 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524]">
                Verification & status
              </h2>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                {metrics.verifiedPct}% ownership verified
              </p>
            </div>
            <span className="font-mono-num text-[12px] text-[#64748B]">
              {metrics.totalParcels} total
            </span>
          </div>

          <ul className="divide-y divide-[#0B1524]/6 flex-1 mt-1">
            {statusDistribution.map((item) => (
              <li key={item.name} className="py-2.5">
                <Link to="/app/records" className="block group">
                  <div className="flex items-center justify-between gap-2 text-[12px] mb-1.5">
                    <StatusText label={item.name} color={item.color} />
                    <span className="font-mono-num text-[#0B1524] font-medium">
                      {item.value}{' '}
                      <span className="text-[#94A3B8] font-normal">({item.pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1 bg-[#F1F1EE] rounded-[1px] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Operational Row: Active Projects + Approvals | Notifications & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-4">
          {/* Active Projects Table */}
          {role !== 'citizen' && (
            <section className="bg-white border border-[#0B1524]/8 rounded-[6px] overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-[#0B1524]/7 flex items-center justify-between gap-3">
                <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524]">
                  Active projects
                </h2>
                <Link
                  to="/app/projects"
                  className="text-[12px] font-medium text-[#0F6B5C] hover:text-[#0B5448] inline-flex items-center gap-1"
                >
                  All projects
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#0B1524]/7 bg-[#FBFBFA] text-[11px] font-medium text-[#64748B]">
                      <th className="py-2 px-4 sm:px-5 whitespace-nowrap">Project</th>
                      <th className="py-2 px-3 whitespace-nowrap">District</th>
                      <th className="py-2 px-3 whitespace-nowrap">Stage</th>
                      <th className="py-2 px-4 sm:px-5 text-right whitespace-nowrap">Progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0B1524]/6 text-[12.5px]">
                    {projects.slice(0, 4).map((proj) => {
                      const wf = wfMap.get(proj.id);
                      const completed = wf
                        ? wf.stages.filter((s) => s.status === 'completed').length
                        : 0;
                      const pct = Math.round((completed / 12) * 100);
                      return (
                        <tr key={proj.id} className="hover:bg-[#FBFBFA] transition-colors">
                          <td className="py-2.5 px-4 sm:px-5">
                            <Link
                              to={`/app/projects/${proj.id}`}
                              className="font-medium text-[#0B1524] hover:text-[#0F6B5C] transition-colors block truncate max-w-[240px]"
                            >
                              {proj.title}
                            </Link>
                            <span className="font-mono-num text-[11px] text-[#7A8594]">
                              {proj.code}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[#526071] whitespace-nowrap">
                            {proj.districts.join(', ')}
                          </td>
                          <td className="py-2.5 px-3 text-[#526071] whitespace-nowrap">
                            {wf ? `Stage ${String(wf.currentStage).padStart(2, '0')}/12` : proj.status}
                          </td>
                          <td className="py-2.5 px-4 sm:px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <div className="w-16 h-1 bg-[#ECECE8] rounded-[1px] overflow-hidden hidden sm:block">
                                <div
                                  className="h-full bg-[#0F6B5C]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-mono-num text-[11.5px] font-medium text-[#0B1524] w-8 text-right">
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
            </section>
          )}

          {/* Pending Approvals / Citizen Parcels */}
          <section className="bg-white border border-[#0B1524]/8 rounded-[6px] overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#0B1524]/7 flex items-center justify-between gap-3">
              <h2 className="font-display text-[14.5px] font-semibold text-[#0B1524]">
                {role === 'citizen' ? 'My land parcels' : 'Pending approvals'}
              </h2>
              <Link
                to={role === 'citizen' ? '/app/records' : '/app/verification'}
                className="text-[12px] font-medium text-[#0F6B5C] hover:text-[#0B5448] inline-flex items-center gap-1"
              >
                View all
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {role === 'citizen' ? (
              <div className="divide-y divide-[#0B1524]/6">
                {scopedParcels.map((p) => (
                  <Link
                    key={p.id}
                    to={`/app/map?parcel=${p.id}`}
                    className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#FBFBFA] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-mono-num text-[12px] font-medium text-[#0B1524]">
                        {p.parcelCode}
                      </p>
                      <p className="text-[12px] text-[#64748B] truncate">
                        {p.village}, {p.tehsil} · Khasra {p.khasraNo}
                      </p>
                    </div>
                    <StatusText
                      label={p.acquisitionStatus}
                      color={STATUS_COLORS[p.acquisitionStatus].stroke}
                    />
                  </Link>
                ))}
              </div>
            ) : pendingApprovals.length === 0 ? (
              <p className="text-[12.5px] text-[#64748B] py-9 text-center">
                All verification items have been reviewed.
              </p>
            ) : (
              <div className="divide-y divide-[#0B1524]/6">
                {pendingApprovals.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#FBFBFA] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#0B1524] truncate">
                        {item.ownerName}
                      </p>
                      <p className="text-[11.5px] text-[#64748B] mt-0.5 truncate">
                        <span className="font-mono-num">{item.parcelCode}</span> · Khasra{' '}
                        {item.khasraNo} · {item.district}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          updateVerification(item.id, 'Verified', 'Approved from dashboard queue.')
                        }
                        title="Verify and approve"
                        aria-label={`Verify ${item.ownerName}`}
                        className="h-7 px-2 rounded-[4px] bg-[#EFF5F3] text-[#0F6B5C] hover:bg-[#0F6B5C] hover:text-white inline-flex items-center gap-1 text-[11.5px] font-medium transition-colors"
                      >
                        <Check className="w-3 h-3" />
                        <span className="hidden sm:inline">Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateVerification(
                            item.id,
                            'Clarification Needed',
                            'Returned for review.'
                          )
                        }
                        title="Request clarification"
                        aria-label={`Request clarification for ${item.ownerName}`}
                        className="h-7 w-7 rounded-[4px] border border-[#0B1524]/10 text-[#64748B] hover:text-[#B45309] hover:border-[#B45309]/40 inline-flex items-center justify-center transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Rail: Tabbed Critical Notifications / Recent Activities */}
        <section className="lg:col-span-5 bg-white border border-[#0B1524]/8 rounded-[6px] flex flex-col overflow-hidden">
          <div className="px-4 sm:px-5 pt-3 border-b border-[#0B1524]/8 flex items-center justify-between gap-2">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setFeedTab('notifications')}
                className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap ${
                  feedTab === 'notifications'
                    ? 'border-[#0F6B5C] text-[#0B1524]'
                    : 'border-transparent text-[#64748B] hover:text-[#0B1524]'
                }`}
              >
                Notifications
              </button>
              <button
                type="button"
                onClick={() => setFeedTab('activity')}
                className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap ${
                  feedTab === 'activity'
                    ? 'border-[#0F6B5C] text-[#0B1524]'
                    : 'border-transparent text-[#64748B] hover:text-[#0B1524]'
                }`}
              >
                Recent activity
              </button>
            </div>
            <Link
              to={feedTab === 'notifications' ? '/app/notifications' : '/app/audit'}
              className="pb-2.5 text-[11.5px] font-medium text-[#0F6B5C] hover:text-[#0B5448] whitespace-nowrap"
            >
              {feedTab === 'notifications' ? 'Inbox' : 'Audit log'}
            </Link>
          </div>

          {feedTab === 'notifications' ? (
            <div className="divide-y divide-[#0B1524]/6 flex-1">
              {roleNotifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className={`w-full text-left px-4 sm:px-5 py-3 transition-colors ${
                    n.read ? 'hover:bg-[#FBFBFA]' : 'bg-[#F5FAF8] hover:bg-[#ECF5F1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-[#0F6B5C]">{n.category}</span>
                    <span className="font-mono-num text-[#7A8594]">{n.date}</span>
                  </div>
                  <p
                    className={`text-[12.5px] mt-1 leading-snug ${
                      n.read ? 'text-[#526071]' : 'text-[#0B1524] font-semibold'
                    }`}
                  >
                    {n.title}
                  </p>
                  <p className="text-[11.5px] text-[#64748B] mt-0.5 line-clamp-2">{n.message}</p>
                </button>
              ))}
            </div>
          ) : (
            <ol className="divide-y divide-[#0B1524]/6 flex-1">
              {activities.slice(0, 6).map((act) => (
                <li key={act.id} className="px-4 sm:px-5 py-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#7A8594]">
                    <span className="font-medium text-[#526071] truncate">{act.actor}</span>
                    <span className="font-mono-num shrink-0">{act.timestamp}</span>
                  </div>
                  <p className="text-[12.5px] font-medium text-[#0B1524] mt-0.5 leading-snug">
                    {act.action}
                  </p>
                  <p className="text-[11.5px] text-[#64748B] mt-0.5 leading-snug">{act.detail}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
};
