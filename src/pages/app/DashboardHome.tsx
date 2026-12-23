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
import { ArrowUpRight, Check, Map as MapIcon, MessageSquareWarning, X } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { PROGRESS_TIMELINE_DATA } from '../../data/demoData';
import { AnimatedNumber, StatusText } from '../../components/shared/Primitives';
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
    const pendingLakhs = scopedParcels.reduce(
      (s, p) => s + Math.max(0, p.assessedAmountLakhs - p.disbursedAmountLakhs),
      0
    );
    const activeProjects = projects.length;
    const openGrievances = grievances.filter((g) => g.status !== 'Resolved').length;

    return {
      totalParcels,
      underAcquisition,
      pendingVerification,
      disbursedLakhs,
      pendingLakhs,
      activeProjects,
      openGrievances,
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
    return Array.from(counts.entries()).map(([name, value]) => ({
      name,
      value,
      color: STATUS_COLORS[name as keyof typeof STATUS_COLORS]?.stroke || '#64748B',
    }));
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
      {/* Editorial Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] font-medium text-[#0F6B5C]">
            {currentProfile.label} · {currentProfile.jurisdiction}
          </p>
          <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-[-0.025em] text-[#0B1524] mt-1">
            {role === 'citizen'
              ? 'Your Landholding & Notice Summary'
              : role === 'agency'
              ? 'Corridor Readiness Overview'
              : role === 'officer'
              ? 'District Acquisition Desk'
              : 'National Acquisition Overview'}
          </h1>
          <p className="text-[13.5px] text-[#5A6577] mt-1">
            All metrics and records below reflect clearly labelled interactive DEMO DATA.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {role === 'citizen' ? (
            <Link
              to="/app/grievances"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-[#FAF9F6] rounded-lg hover:bg-[#142238] transition-colors whitespace-nowrap"
            >
              <MessageSquareWarning className="w-4 h-4" />
              Submit Grievance
            </Link>
          ) : (
            <Link
              to="/app/map"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold bg-[#0B1524] text-[#FAF9F6] rounded-lg hover:bg-[#142238] transition-colors whitespace-nowrap"
            >
              <MapIcon className="w-4 h-4" />
              Open GIS Map
            </Link>
          )}
        </div>
      </div>

      {/* 7 Requested Core Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-4 sm:p-5">
          <p className="text-[12.5px] text-[#5A6577]">Total Land Parcels</p>
          <p className="font-display text-[26px] font-bold text-[#0B1524] mt-1.5">
            <AnimatedNumber value={metrics.totalParcels} />
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1">Mapped in UP demo registry</p>
        </div>

        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-4 sm:p-5">
          <p className="text-[12.5px] text-[#5A6577]">Under Acquisition</p>
          <p className="font-display text-[26px] font-bold text-[#0B1524] mt-1.5">
            <AnimatedNumber value={metrics.underAcquisition} />
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1">Across stages 1–6</p>
        </div>

        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-4 sm:p-5">
          <p className="text-[12.5px] text-[#5A6577]">Verification Pending</p>
          <p className="font-display text-[26px] font-bold text-[#B45309] mt-1.5">
            <AnimatedNumber value={metrics.pendingVerification} />
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1">Awaiting tehsil confirmation</p>
        </div>

        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-4 sm:p-5">
          <p className="text-[12.5px] text-[#5A6577]">Compensation Disbursed</p>
          <p className="font-display text-[24px] font-bold text-[#0F6B5C] mt-1.5 font-mono-num">
            {formatINRFromLakhs(metrics.disbursedLakhs)}
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1">Illustrative settled awards</p>
        </div>

        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-4 sm:p-5">
          <p className="text-[12.5px] text-[#5A6577]">Compensation Pending</p>
          <p className="font-display text-[24px] font-bold text-[#0B1524] mt-1.5 font-mono-num">
            {formatINRFromLakhs(metrics.pendingLakhs)}
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1">Assessed / queued balance</p>
        </div>

        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-4 sm:p-5">
          <p className="text-[12.5px] text-[#5A6577]">Active Acquisition Projects</p>
          <p className="font-display text-[26px] font-bold text-[#0B1524] mt-1.5">
            <AnimatedNumber value={metrics.activeProjects} />
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1">Lucknow & Gorakhpur corridors</p>
        </div>

        <div className="bg-white border border-[#0B1524]/8 rounded-xl p-4 sm:p-5 col-span-2 sm:col-span-1 xl:col-span-2 flex items-center justify-between gap-4">
          <div>
            <p className="text-[12.5px] text-[#5A6577]">Open Grievances</p>
            <p className="font-display text-[26px] font-bold text-[#B91C1C] mt-1.5">
              <AnimatedNumber value={metrics.openGrievances} />
            </p>
            <p className="text-[11.5px] text-[#64748B] mt-1">Tracked with hearing timelines</p>
          </div>
          <Link
            to="/app/grievances"
            className="text-[12.5px] font-semibold text-[#0F6B5C] hover:text-[#0B5448] inline-flex items-center gap-1 whitespace-nowrap"
          >
            Review desk
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-[#0B1524]/8 rounded-xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-[16px] font-bold text-[#0B1524]">Acquisition Progress</h2>
              <p className="text-[12.5px] text-[#5A6577] mt-0.5">
                Monthly parcel progression across pilot corridors (demo series)
              </p>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-[#F4F2EC] rounded-lg">
              {(['6m', '12m'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setChartRange(r)}
                  className={`px-3 py-1 text-[12px] font-medium rounded-md transition-colors ${
                    chartRange === r ? 'bg-white text-[#0B1524] shadow-sm' : 'text-[#5A6577] hover:text-[#0B1524]'
                  }`}
                >
                  {r === '6m' ? '6 Months' : '12 Months'}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[265px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="bhusetuVerified" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0B1524" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#0B1524" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="bhusetuAcquired" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F6B5C" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0F6B5C" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(11,21,36,0.06)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#5A6577', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#5A6577', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1524',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#FAF9F6',
                    fontSize: '12.5px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="verified"
                  name="Verified"
                  stroke="#0B1524"
                  strokeWidth={2}
                  fill="url(#bhusetuVerified)"
                />
                <Area
                  type="monotone"
                  dataKey="acquired"
                  name="Acquired / Handed Over"
                  stroke="#0F6B5C"
                  strokeWidth={2.2}
                  fill="url(#bhusetuAcquired)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-5 mt-3 text-[12px] text-[#5A6577]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-[#0B1524]" />
              Verified Parcels
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-[#0F6B5C]" />
              Acquired / Handed Over
            </span>
          </div>
        </div>

        {/* Status Distribution */}
        <div className="lg:col-span-4 bg-white border border-[#0B1524]/8 rounded-xl p-5 sm:p-6 flex flex-col">
          <h2 className="font-display text-[16px] font-bold text-[#0B1524]">Status Distribution</h2>
          <p className="text-[12.5px] text-[#5A6577] mt-0.5">Current demo parcels by stage</p>

          <div className="h-[190px] w-full mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {statusDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1524',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#FAF9F6',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="mt-2 space-y-2 flex-1">
            {statusDistribution.map((item) => (
              <li key={item.name} className="flex items-center justify-between gap-2 text-[12.5px]">
                <StatusText label={item.name} color={item.color} />
                <span className="font-mono-num font-medium text-[#0B1524]">{item.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom Operational Row: Pending Approvals + Notifications + Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Pending Approvals */}
        <div className="lg:col-span-5 bg-white border border-[#0B1524]/8 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-[16px] font-bold text-[#0B1524]">
              {role === 'citizen' ? 'My Parcel Statuses' : 'Pending Approvals'}
            </h2>
            <Link
              to={role === 'citizen' ? '/app/records' : '/app/verification'}
              className="text-[12.5px] font-medium text-[#0F6B5C] hover:text-[#0B5448]"
            >
              View all
            </Link>
          </div>

          {role === 'citizen' ? (
            <div className="divide-y divide-[#0B1524]/6">
              {scopedParcels.map((p) => (
                <div key={p.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono-num text-[12.5px] font-medium text-[#0B1524]">{p.parcelCode}</p>
                    <p className="text-[12.5px] text-[#5A6577] truncate">
                      {p.village}, {p.tehsil} · Khasra {p.khasraNo}
                    </p>
                  </div>
                  <StatusText
                    label={p.acquisitionStatus}
                    color={STATUS_COLORS[p.acquisitionStatus].stroke}
                  />
                </div>
              ))}
            </div>
          ) : pendingApprovals.length === 0 ? (
            <p className="text-[13.5px] text-[#5A6577] py-8 text-center">
              No pending verification items remain in this queue.
            </p>
          ) : (
            <div className="divide-y divide-[#0B1524]/6">
              {pendingApprovals.map((item) => (
                <div key={item.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-[#0B1524] truncate">{item.ownerName}</p>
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
                      className="p-1.5 rounded-md bg-[#ECF5F3] text-[#0F6B5C] hover:bg-[#0F6B5C] hover:text-white transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateVerification(item.id, 'Clarification Needed', 'Returned for review.')}
                      title="Request clarification"
                      className="p-1.5 rounded-md bg-[#F4F2EC] text-[#475569] hover:bg-[#B45309] hover:text-white transition-colors"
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
        <div className="lg:col-span-4 bg-white border border-[#0B1524]/8 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-[16px] font-bold text-[#0B1524]">Latest Notifications</h2>
            <Link to="/app/notifications" className="text-[12.5px] font-medium text-[#0F6B5C] hover:text-[#0B5448]">
              Open inbox
            </Link>
          </div>
          <div className="divide-y divide-[#0B1524]/6">
            {roleNotifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => markNotificationRead(n.id)}
                className="w-full text-left py-3 hover:bg-[#FAF9F6] -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-[#0F6B5C] font-medium">{n.category}</span>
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
        <div className="lg:col-span-3 bg-white border border-[#0B1524]/8 rounded-xl p-5 sm:p-6">
          <h2 className="font-display text-[16px] font-bold text-[#0B1524] mb-4">Activity Timeline</h2>
          <ol className="space-y-4">
            {activities.slice(0, 5).map((act) => (
              <li key={act.id} className="relative pl-4 border-l border-[#0B1524]/12">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0F6B5C] absolute -left-[3.5px] top-1.5" />
                <p className="text-[12.5px] font-semibold text-[#0B1524] leading-snug">{act.action}</p>
                <p className="text-[11.5px] text-[#5A6577] mt-0.5 leading-snug">{act.detail}</p>
                <p className="font-mono-num text-[10.5px] text-[#94A3B8] mt-1">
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
