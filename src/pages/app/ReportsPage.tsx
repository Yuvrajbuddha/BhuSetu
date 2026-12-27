import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { PROGRESS_TIMELINE_DATA } from '../../data/demoData';
import { downloadCSV, formatINRFromLakhs } from '../../utils/format';
import { ChartTooltip, PageHeader } from '../../components/shared/Primitives';

export const ReportsPage: React.FC = () => {
  const { parcels, grievances, compensations } = useBhuSetu();

  const districtStats = useMemo(() => {
    const map = new Map<
      string,
      { district: string; parcels: number; areaHa: number; disbursedCr: number }
    >();
    parcels.forEach((p) => {
      const curr = map.get(p.district) || {
        district: p.district,
        parcels: 0,
        areaHa: 0,
        disbursedCr: 0,
      };
      curr.parcels += 1;
      curr.areaHa += p.areaHectares;
      curr.disbursedCr += p.disbursedAmountLakhs / 100;
      map.set(p.district, curr);
    });
    return Array.from(map.values()).map((d) => ({
      ...d,
      areaHa: Number(d.areaHa.toFixed(2)),
      disbursedCr: Number(d.disbursedCr.toFixed(2)),
    }));
  }, [parcels]);

  const exportSummary = () => {
    downloadCSV(
      'bhusetu-executive-summary-demo.csv',
      ['District', 'Mapped Parcels', 'Total Area (ha)', 'Disbursed (INR Cr, Demo)'],
      districtStats.map((d) => [d.district, d.parcels, d.areaHa, d.disbursedCr])
    );
  };

  const totalArea = parcels.reduce((s, p) => s + p.areaHectares, 0);
  const totalDisbursed = compensations.reduce((s, c) => s + c.disbursedLakhs, 0);
  const resolvedCount = grievances.filter((g) => g.status === 'Resolved').length;

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: 'BhuSetu', to: '/app' },
          { label: 'Governance' },
          { label: 'Reports & Analytics' },
        ]}
        title="Reports & Analytics"
        description="Live aggregations computed from the active Uttar Pradesh demo dataset."
        actions={
          <button
            type="button"
            onClick={exportSummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold bg-[#0B1524] text-white rounded-md hover:bg-[#152338] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export District Brief CSV
          </button>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5">
          <p className="text-[12px] font-medium text-[#5F6B7A]">Total Mapped Land Area</p>
          <p className="font-mono-num text-[24px] font-semibold text-[#0B1524] mt-1.5 tracking-tight">
            {totalArea.toFixed(2)} ha
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1">Across {parcels.length} mapped parcels</p>
        </div>
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5">
          <p className="text-[12px] font-medium text-[#5F6B7A]">Cumulative Disbursement (Demo)</p>
          <p className="font-mono-num text-[24px] font-semibold text-[#0F6B5C] mt-1.5 tracking-tight">
            {formatINRFromLakhs(totalDisbursed)}
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1">Verified settlement entries</p>
        </div>
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5">
          <p className="text-[12px] font-medium text-[#5F6B7A]">Grievance Resolution Ratio</p>
          <p className="font-mono-num text-[24px] font-semibold text-[#0B1524] mt-1.5 tracking-tight">
            {resolvedCount} / {grievances.length} resolved
          </p>
          <p className="text-[11.5px] text-[#64748B] mt-1">
            {grievances.length > 0 ? Math.round((resolvedCount / grievances.length) * 100) : 0}% closure rate
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[15.5px] font-bold text-[#0B1524] tracking-tight">
                Cumulative Disbursement Trend (₹ Cr, Demo)
              </h2>
              <p className="text-[12px] text-[#5F6B7A] mt-0.5">Monthly progress over the last 12 months.</p>
            </div>
          </div>
          <div className="h-[260px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={PROGRESS_TIMELINE_DATA}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(11,21,36,0.06)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#5F6B7A', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#5F6B7A', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip unit="₹ Cr" />} />
                <Line
                  type="monotone"
                  dataKey="disbursedCr"
                  name="Disbursed"
                  stroke="#0F6B5C"
                  strokeWidth={2.2}
                  dot={{ r: 2.5, fill: '#0F6B5C', strokeWidth: 0 }}
                  activeDot={{ r: 4.5, fill: '#0F6B5C' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#0B1524]/10 rounded-lg p-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-[15.5px] font-bold text-[#0B1524] tracking-tight">
                District Parcel Volume & Area (ha)
              </h2>
              <p className="text-[12px] text-[#5F6B7A] mt-0.5">Active comparison by pilot district.</p>
            </div>
            <div className="flex items-center gap-3 text-[12px] text-[#5F6B7A]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0B1524]" />
                Parcels
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0F6B5C]" />
                Area (ha)
              </span>
            </div>
          </div>
          <div className="h-[260px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={districtStats}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(11,21,36,0.06)" vertical={false} />
                <XAxis
                  dataKey="district"
                  tick={{ fill: '#5F6B7A', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#5F6B7A', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(11,21,36,0.03)' }} />
                <Bar
                  dataKey="parcels"
                  name="Parcels"
                  fill="#0B1524"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={44}
                />
                <Bar
                  dataKey="areaHa"
                  name="Area (ha)"
                  fill="#0F6B5C"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={44}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
