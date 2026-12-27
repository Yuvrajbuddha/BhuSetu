import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Check,
  FileSpreadsheet,
  FolderKanban,
  IndianRupee,
  Map as MapIcon,
  MessageSquareWarning,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { PROGRESS_TIMELINE_DATA } from '../../data/demoData';
import { AnimatedNumber, ChartTooltip, PageHeader, StatusText } from '../../components/shared/Primitives';
import { STATUS_COLORS, formatINRFromLakhs } from '../../utils/format';

export const DashboardHome: React.FC = () => {
  const {
    role,
    currentProfile,
    parcels,
    projects,
    verifications,
    grievances,
    notifications,
    activities,
    updateVerification,
    markNotificationRead,
  } = useBhuSetu();

  const [chartRange, setChartRange] = useState<'6m' | '12m'>('12m');
  const [chartMetric, setChartMetric] = useState<'parcels' | 'disbursed'>('parcels');

  const scopedParcels = useMemo(() => {
    if (role === 'citizen') {
      return parcels.filter((p) => p.ownerName === 'Ramesh Chandra Verma' || p.village === 'Atrauli').slice(0, 4);
    }
    return parcels;
  }, [parcels, role]);

  const metrics = useMemo(() => {
    const totalParcels = scopedParcels.length;
    const underAcquisition = scopedParcels.filter(
      (p) => !['Acquired', 'Disbursed'].includes(p.acquisitionStatus)
    ).length;
    const pendingVerification = scopedParcels.filter(
      (p) => p.verificationStatus === 'Pending' || p.verificationStatus === 'Clarification Needed'
    ).length;
    const disbursedLakhs = scopedParcels.reduce((s, p) => s + p.disbursedAmountLakhs, 0);
    const assessedLakhs = scopedParcels.reduce((s, p) => s + p.assessedAmountLakhs, 0);
    const pendingLakhs = scopedParcels.reduce(
      (s, p) => s + Math.max(0, p.assessedAmountLakhs - p.disbursedAmountLakhs),
      0
    );
    const acquiredCount = scopedParcels.filter((p) =>
      ['Acquired', 'Disbursed'].includes(p.acquisitionStatus)
    ).length;
    const activeProjects = projects.length;
    const openGrievances = grievances.filter((g) => g.status !== 'Resolved').length;
    const highPriorityGrievances = grievances.filter(
      (g) => g.status !== 'Resolved' && g.priority === 'High'
    ).length;

    return {
      totalParcels,
      underAcquisition,
      pendingVerification,
      disbursedLakhs,
      assessedLakhs,
      pendingLakhs,
      acquiredCount,
      disbursedPct: assessedLakhs > 0 ? Math.round((disbursedLakhs / assessedLakhs) * 100) : 0,
      activeProjects,
      openGrievances,
      highPriorityGrievances,
    };
  }, [scopedParcels, projects, grievances]);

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
        color: STATUS_COLORS[name as keyof typeof STATUS_COLORS]?.stroke || '#64748B',
      }))
      .sort((a, b) => b.value - a.value);
  }, [scopedParcels]);

  const pendingApprovals = useMemo(
    () => verifications.filter((v) => v.status === 'Pending' || v.status === 'Clarification Needed').slice(0, 4),
    [verifications]
  );

  const roleNotifications = useMemo(
    () => notifications.filter((n) => n.targetRoles.includes(role)).slice(0, 4),
    [notifications, role]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Overview' },
          { label: 'Dashboard' },
        ]}
        title={
          role === 'citizen'
            ? 'Your Landholding & Notice Summary'
            : role === 'agency'
            ? 'Corridor Readiness Overview'
            : role === 'officer'
            ? 'District Acquisition Desk'
            : role === 'state_admin'
            ? 'State Acquisition Overview'
            : 'National Acquisition Overview'
        }
        description={`${currentProfile.label} · ${currentProfile.jurisdiction}. All values reflect clearly labelled interactive demo data.`}
        actions={
          role === 'citizen' ? (
            <Link
              to="/app/grievances"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-[#FAF9F6] rounded-md hover:bg-[#152338] transition-colors whitespace-nowrap"
            >
              <MessageSquareWarning className="w-4 h-4" />
              Submit Grievance
            </Link>
          ) : (
            <>
              <Link
                to="/app/records"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium bg-white border border-[#0B1524]/12 text-[#0B1524] rounded-md hover:bg-[#FAFAF8] transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#5A6577]" />
                View Records
              </Link>
              <Link
                to="/app/map"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-[#FAF9F6] rounded-md hover:bg-[#152338] transition-colors whitespace-nowrap"
              >
                <MapIcon className="w-4 h-4" />
                Open GIS Map
              </Link>
            </>
          )
        }
      />

      {/* Refined 7-Metric Enterprise Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Link
          to="/app/records"
          className="group bg-white border border-[#0B1524]/10 hover:border-[#0B1524]/25 rounded-lg p-5 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium text-[#5A6577]">Total Land Parcels</p>
            <span className="p-1.5 rounded-[5px] bg-[#F5F5F2] text-[#475569] group-hover:text-[#0B1524] transition-colors">
              <FileSpreadsheet className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="font-display text-[28px] font-bold tracking-tight text-[#0B1524] mt-3 leading-none">
            <AnimatedNumber value={metrics.totalParcels} />
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-3 flex items-center justify-between">
            <span>{metrics.acquiredCount} settled or handed over</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#0F6B5C] transition-opacity" />
          </p>
        </Link>

        <Link
          to="/app/map"
          className="group bg-white border border-[#0B1524]/10 hover:border-[#0B1524]/25 rounded-lg p-5 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium text-[#5A6577]">Under Acquisition</p>
            <span className="p-1.5 rounded-[5px] bg-[#F5F5F2] text-[#475569] group-hover:text-[#0B1524] transition-colors">
              <MapIcon className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="font-display text-[28px] font-bold tracking-tight text-[#0B1524] mt-3 leading-none">
            <AnimatedNumber value={metrics.underAcquisition} />
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-3 flex items-center justify-between">
            <span>Active across stages 1–6</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#0F6B5C] transition-opacity" />
          </p>
        </Link>

        <Link
          to="/app/verification"
          className="group bg-white border border-[#0B1524]/10 hover:border-[#0B1524]/25 rounded-lg p-5 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium text-[#5A6577]">Verification Pending</p>
            <span className="p-1.5 rounded-[5px] bg-[#FFFBEB] text-[#B45309]">
              <ShieldAlert className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="font-display text-[28px] font-bold tracking-tight text-[#B45309] mt-3 leading-none">
            <AnimatedNumber value={metrics.pendingVerification} />
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-3 flex items-center justify-between">
            <span>Awaiting tehsil reconciliation</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#0F6B5C] transition-opacity" />
          </p>
        </Link>

        <Link
          to="/app/compensation"
          className="group bg-white border border-[#0B1524]/10 hover:border-[#0B1524]/25 rounded-lg p-5 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium text-[#5A6577]">Compensation Disbursed</p>
            <span className="p-1.5 rounded-[5px] bg-[#EFF5F3] text-[#0F6B5C]">
              <IndianRupee className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="font-mono-num text-[24px] font-bold tracking-tight text-[#0F6B5C] mt-3 leading-none">
            {formatINRFromLakhs(metrics.disbursedLakhs)}
          </p>
          <div className="mt-3 space-y-1.5">
            <div className="h-1 bg-[#EAEAE6] rounded-[2px] overflow-hidden">
              <div
                className="h-full bg-[#0F6B5C] transition-all duration-500"
                style={{ width: `${metrics.disbursedPct}%` }}
              />
            </div>
            <p className="text-[11.5px] text-[#64748B] tabular-nums">
              {metrics.disbursedPct}% of assessed demo awards
            </p>
          </div>
        </Link>

        <Link
          to="/app/compensation"
          className="group bg-white border border-[#0B1524]/10 hover:border-[#0B1524]/25 rounded-lg p-5 transition-colors flex flex-col justify-between"
        >
          <p className="text-[12.5px] font-medium text-[#5A6577]">Compensation Pending</p>
          <p className="font-mono-num text-[23px] font-bold tracking-tight text-[#0B1524] mt-3 leading-none">
            {formatINRFromLakhs(metrics.pendingLakhs)}
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-3">Assessed balance queued for release</p>
        </Link>

        <Link
          to="/app/projects"
          className="group bg-white border border-[#0B1524]/10 hover:border-[#0B1524]/25 rounded-lg p-5 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium text-[#5A6577]">Active Projects</p>
            <span className="p-1.5 rounded-[5px] bg-[#F5F5F2] text-[#475569]">
              <FolderKanban className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="font-display text-[26px] font-bold tracking-tight text-[#0B1524] mt-3 leading-none">
            <AnimatedNumber value={metrics.activeProjects} />
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-3">Lucknow & Gorakhpur corridors</p>
        </Link>

        <Link
          to="/app/grievances"
          className="group bg-white border border-[#0B1524]/10 hover:border-[#0B1524]/25 rounded-lg p-5 transition-colors sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <p className="text-[12.5px] font-medium text-[#5A6577]">Open Grievances</p>
            <div className="flex items-baseline gap-3 mt-2.5">
              <p className="font-display text-[28px] font-bold tracking-tight text-[#B91C1C] leading-none">
                <AnimatedNumber value={metrics.openGrievances} />
              </p>
              <span className="text-[12px] text-[#5A6577]">
                {metrics.highPriorityGrievances} high priority awaiting hearing
              </span>
            </div>
            <p className="text-[11.5px] text-[#64748B] mt-2">
              Every objection maintains a chronological timeline shared with claimants.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-semibold text-[#0F6B5C] bg-[#EFF5F3] border border-[#0F6B5C]/15 rounded-md whitespace-nowrap self-start sm:self-center">
            Open grievance desk
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white border border-[#0B1524]/10 rounded-lg p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#0B1524]/7">
            <div>
              <h2 className="font-display text-[15.5px] font-bold text-[#0B1524]">
                {chartMetric === 'parcels' ? 'Acquisition Progress' : 'Cumulative Disbursement'}
              </h2>
              <p className="text-[12.5px] text-[#5A6577] mt-0.5">
                {chartMetric === 'parcels'
                  ? 'Monthly parcel verification and handover milestones (demo series)'
                  : 'Illustrative cumulative release trend in ₹ Crore (demo series)'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center p-0.5 bg-[#F5F5F2] border border-[#0B1524]/8 rounded-md">
                {(['parcels', 'disbursed'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setChartMetric(m)}
                    className={`px-2.5 py-1 text-[11.5px] font-medium rounded-[4px] transition-colors ${
                      chartMetric === m
                        ? 'bg-white text-[#0B1524] shadow-[0_1px_2px_rgba(11,21,36,0.08)]'
                        : 'text-[#5A6577] hover:text-[#0B1524]'
                    }`}
                  >
                    {m === 'parcels' ? 'Parcels' : '₹ Disbursed'}
                  </button>
                ))}
              </div>
              <div className="flex items-center p-0.5 bg-[#F5F5F2] border border-[#0B1524]/8 rounded-md">
                {(['6m', '12m'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setChartRange(r)}
                    className={`px-2.5 py-1 text-[11.5px] font-medium rounded-[4px] transition-colors ${
                      chartRange === r
                        ? 'bg-white text-[#0B1524] shadow-[0_1px_2px_rgba(11,21,36,0.08)]'
                        : 'text-[#5A6577] hover:text-[#0B1524]'
                    }`}
                  >
                    {r === '6m' ? '6M' : '12M'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="h-[270px] w-full mt-5">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(11,21,36,0.07)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#5F6B7A', fontSize: 11.5 }}
                  axisLine={{ stroke: 'rgba(11,21,36,0.08)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#5F6B7A', fontSize: 11.5 }}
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
                      strokeWidth={1.9}
                      fill="#0B1524"
                      fillOpacity={0.05}
                      activeDot={{ r: 4, fill: '#0B1524', strokeWidth: 0 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="acquired"
                      name="Acquired"
                      stroke="#0F6B5C"
                      strokeWidth={2.1}
                      fill="#0F6B5C"
                      fillOpacity={0.1}
                      activeDot={{ r: 4, fill: '#0F6B5C', strokeWidth: 0 }}
                    />
                  </>
                ) : (
                  <Area
                    type="monotone"
                    dataKey="disbursedCr"
                    name="Disbursed"
                    stroke="#0F6B5C"
                    strokeWidth={2.2}
                    fill="#0F6B5C"
                    fillOpacity={0.1}
                    activeDot={{ r: 4, fill: '#0F6B5C', strokeWidth: 0 }}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center gap-5 mt-3 pt-3 border-t border-[#0B1524]/6 text-[12px] text-[#5A6577]">
            {chartMetric === 'parcels' ? (
              <>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-[2px] bg-[#0B1524]" />
                  Verified Parcels
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-[2px] bg-[#0F6B5C]" />
                  Acquired / Handed Over
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-[2px] bg-[#0F6B5C]" />
                Cumulative Disbursed Amount (₹ Crore)
              </span>
            )}
          </div>
        </div>

        {/* Status Distribution Donut with Center Metric */}
        <div className="lg:col-span-4 bg-white border border-[#0B1524]/10 rounded-lg p-5 sm:p-6 flex flex-col">
          <div className="pb-4 border-b border-[#0B1524]/7">
            <h2 className="font-display text-[15.5px] font-bold text-[#0B1524]">Status Distribution</h2>
            <p className="text-[12.5px] text-[#5A6577] mt-0.5">Demo parcels segmented by stage</p>
          </div>

          <div className="relative h-[185px] w-full mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={2}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {statusDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip unit="parcels" />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[22px] font-bold text-[#0B1524] leading-none tabular-nums">
                {metrics.totalParcels}
              </span>
              <span className="text-[11px] text-[#64748B] mt-1">parcels</span>
            </div>
          </div>

          <ul className="mt-2 pt-3 border-t border-[#0B1524]/6 space-y-2 flex-1">
            {statusDistribution.map((item) => (
              <li key={item.name}>
                <Link
                  to="/app/records"
                  className="flex items-center justify-between gap-2 text-[12.5px] hover:bg-[#F5F5F2] -mx-1.5 px-1.5 py-1 rounded-[4px] transition-colors"
                >
                  <StatusText label={item.name} color={item.color} />
                  <span className="font-mono-num font-medium text-[#0B1524]">{item.value}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom Operational Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Pending Approvals */}
        <div className="lg:col-span-5 bg-white border border-[#0B1524]/10 rounded-lg p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#0B1524]/7">
            <h2 className="font-display text-[15.5px] font-bold text-[#0B1524]">
              {role === 'citizen' ? 'My Parcel Statuses' : 'Pending Approvals'}
            </h2>
            <Link
              to={role === 'citizen' ? '/app/records' : '/app/verification'}
              className="text-[12px] font-semibold text-[#0F6B5C] hover:text-[#0B5448]"
            >
              View all
            </Link>
          </div>

          {role === 'citizen' ? (
            <div className="divide-y divide-[#0B1524]/6 mt-1">
              {scopedParcels.map((p) => (
                <Link
                  key={p.id}
                  to={`/app/map?parcel=${p.id}`}
                  className="py-3 flex items-start justify-between gap-3 hover:bg-[#FAFAF8] -mx-2 px-2 rounded-md transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-mono-num text-[12.5px] font-medium text-[#0B1524]">{p.parcelCode}</p>
                    <p className="text-[12px] text-[#5A6577] truncate">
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
            <p className="text-[13px] text-[#5A6577] py-10 text-center">
              All verification items have been reviewed.
            </p>
          ) : (
            <div className="divide-y divide-[#0B1524]/6 mt-1">
              {pendingApprovals.map((item) => (
                <div key={item.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#0B1524] truncate">{item.ownerName}</p>
                    <p className="text-[12px] text-[#5A6577] mt-0.5 truncate">
                      <span className="font-mono-num">{item.parcelCode}</span> · Khasra {item.khasraNo} ·{' '}
                      {item.district}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateVerification(item.id, 'Verified', 'Approved from dashboard queue.')}
                      title="Verify and approve"
                      className="p-1.5 rounded-md bg-[#EFF5F3] border border-[#0F6B5C]/20 text-[#0F6B5C] hover:bg-[#0F6B5C] hover:text-white transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateVerification(item.id, 'Clarification Needed', 'Returned for review.')}
                      title="Request clarification"
                      className="p-1.5 rounded-md bg-[#F5F5F2] border border-[#0B1524]/10 text-[#475569] hover:bg-[#B45309] hover:border-[#B45309] hover:text-white transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest Notifications */}
        <div className="lg:col-span-4 bg-white border border-[#0B1524]/10 rounded-lg p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#0B1524]/7">
            <h2 className="font-display text-[15.5px] font-bold text-[#0B1524]">Latest Notifications</h2>
            <Link to="/app/notifications" className="text-[12px] font-semibold text-[#0F6B5C] hover:text-[#0B5448]">
              Open inbox
            </Link>
          </div>
          <div className="divide-y divide-[#0B1524]/6 mt-1">
            {roleNotifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => markNotificationRead(n.id)}
                className="w-full text-left py-3 hover:bg-[#FAFAF8] -mx-2 px-2 rounded-md transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#0F6B5C]">{n.category}</span>
                  <span className="font-mono-num text-[11px] text-[#64748B]">{n.date}</span>
                </div>
                <p
                  className={`text-[13px] mt-1 leading-snug ${
                    n.read ? 'text-[#475569] font-normal' : 'text-[#0B1524] font-semibold'
                  }`}
                >
                  {n.title}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Project Activity Timeline */}
        <div className="lg:col-span-3 bg-white border border-[#0B1524]/10 rounded-lg p-5 sm:p-6">
          <h2 className="font-display text-[15.5px] font-bold text-[#0B1524] pb-3.5 border-b border-[#0B1524]/7">
            Activity Timeline
          </h2>
          <ol className="space-y-4 mt-4">
            {activities.slice(0, 5).map((act) => (
              <li key={act.id} className="relative pl-4 border-l border-[#0B1524]/12">
                <span className="w-1.5 h-1.5 rounded-[1px] bg-[#0F6B5C] absolute -left-[3.5px] top-1.5" />
                <p className="text-[12.5px] font-semibold text-[#0B1524] leading-snug">{act.action}</p>
                <p className="text-[11.5px] text-[#5A6577] mt-0.5 leading-snug">{act.detail}</p>
                <p className="font-mono-num text-[10.5px] text-[#7A8594] mt-1">
                  {act.actor} · {act.timestamp}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
};
